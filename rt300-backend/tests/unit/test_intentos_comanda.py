import pytest
from flask_jwt_extended import create_access_token

from app import create_app
from app.config import Config
from app.core.errors import Conflict, DomainError, GatewayError
from app.modules.comandas import routes
from app.modules.comandas.intentos import consultar_intento, descartar_intento, enviar_una_vez


def test_repetir_envio_exitoso_devuelve_la_misma_comanda(tmp_path):
    args = (tmp_path / "revocados.sqlite", "clave", "mesa", "pedido")
    resultado = {"ntmp": 10, "comanda": 20}
    assert enviar_una_vez(*args, lambda: resultado) == resultado
    assert enviar_una_vez(*args, lambda: pytest.fail("envío duplicado")) == resultado


def test_respuesta_incierta_no_reenvia(tmp_path):
    args = (tmp_path / "revocados.sqlite", "clave", "mesa", "pedido")

    def perder_respuesta():
        raise GatewayError("Timeout")

    with pytest.raises(GatewayError):
        enviar_una_vez(*args, perder_respuesta)
    with pytest.raises(Conflict) as error:
        enviar_una_vez(*args, lambda: pytest.fail("reenvío incierto"))
    assert error.value.code == "COMANDA_PENDIENTE"


def test_fallo_antes_de_llamar_al_servicio_libera_la_clave(tmp_path):
    args = (tmp_path / "revocados.sqlite", "clave", "mesa", "pedido")

    def caer():
        raise RuntimeError("base caída")

    with pytest.raises(RuntimeError):
        enviar_una_vez(*args, caer)
    assert consultar_intento(*args[:2], "mesa") == {"estado": "sin_registro"}
    assert enviar_una_vez(*args, lambda: {"ntmp": 1}) == {"ntmp": 1}


def test_rechazo_definitivo_libera_la_clave(tmp_path):
    args = (tmp_path / "revocados.sqlite", "clave", "mesa", "pedido")

    def rechazar():
        raise DomainError("rechazada", "COMANDA_RECHAZADA")

    with pytest.raises(DomainError):
        enviar_una_vez(*args, rechazar)
    assert enviar_una_vez(*args, lambda: {"ntmp": 2}) == {"ntmp": 2}


def test_descartar_solo_un_intento_sin_confirmar(tmp_path):
    ruta = tmp_path / "revocados.sqlite"

    def perder():
        raise GatewayError("Timeout")

    with pytest.raises(GatewayError):
        enviar_una_vez(ruta, "k1", "mesa", "pedido", perder)
    assert descartar_intento(ruta, "k1", "mesa") == {"estado": "descartado"}
    assert descartar_intento(ruta, "k1", "mesa") == {"estado": "sin_registro"}
    enviar_una_vez(ruta, "k2", "mesa", "pedido", lambda: {"ntmp": 3})
    with pytest.raises(Conflict) as error:
        descartar_intento(ruta, "k2", "mesa")
    assert error.value.code == "INTENTO_REGISTRADO"


def test_intentos_antiguos_se_eliminan(tmp_path):
    import sqlite3
    import time
    ruta = tmp_path / "revocados.sqlite"
    enviar_una_vez(ruta, "vieja", "mesa", "pedido", lambda: {"ntmp": 4})
    with sqlite3.connect(tmp_path / "intentos_comanda.sqlite") as db:
        db.execute("UPDATE intentos SET creado = ?", (time.time() - 8 * 24 * 3600,))
    enviar_una_vez(ruta, "nueva", "mesa", "pedido", lambda: {"ntmp": 5})
    assert consultar_intento(ruta, "vieja", "mesa") == {"estado": "sin_registro"}


def test_registrar_y_reintentar_por_http(tmp_path, monkeypatch):
    llamadas = []

    class ServicioSimulado:
        def enviar(self, usuario, folio, cuenta, comanda):
            llamadas.append((usuario.usuario, folio, cuenta))
            if folio == 11:
                raise GatewayError("Respuesta perdida")
            return {"ntmp": 10, "comanda": 20}

    monkeypatch.setattr(routes, "armar_comanda_service", ServicioSimulado)
    app = create_app(Config(env="development", gateway_mode="fake",
                            revocados_db=str(tmp_path / "revocados.sqlite")))
    with app.app_context():
        token = create_access_token("garzon", additional_claims={
            "usuario": "garzon", "cloc": 1, "calm": 1, "cmon": 1,
        })
    headers = {"Authorization": f"Bearer {token}", "Idempotency-Key": "a" * 32}
    cliente = app.test_client()
    datos = {"items": [{"cart": "01", "cant": 1}]}
    url = "/api/v1/folios/10/cuentas/1/comandas"
    assert cliente.get(url + "/intento", headers=headers).get_json() == {"estado": "sin_registro"}
    primero = cliente.post(url, json=datos, headers=headers)
    repetido = cliente.post(url, json=datos, headers=headers)
    assert primero.status_code == repetido.status_code == 201
    assert primero.get_json() == repetido.get_json() == {"ntmp": 10, "comanda": 20}
    assert cliente.get(url + "/intento", headers=headers).get_json() == {
        "estado": "registrada", "resultado": primero.get_json(),
    }
    otra_cuenta = "/api/v1/folios/10/cuentas/2/comandas/intento"
    assert cliente.get(otra_cuenta, headers=headers).get_json() == {"estado": "sin_registro"}
    assert cliente.post(url, json={"items": [{"cart": "01", "cant": 2}]}, headers=headers).status_code == 409
    incierto = "/api/v1/folios/11/cuentas/1/comandas"
    assert cliente.post(incierto, json=datos, headers=headers).status_code == 502
    assert cliente.get(incierto + "/intento", headers=headers).get_json() == {"estado": "sin_confirmar"}
    assert cliente.post(incierto, json=datos, headers=headers).status_code == 409
    directo = cliente.post("/api/v1/comandas/10/reintentar", json={"nfol": 11, "ncta": 1}, headers=headers)
    assert directo.status_code == 409
    assert directo.get_json()["error"]["code"] == "REINTENTO_NO_SEGURO"
    assert llamadas == [("garzon", 10, 1), ("garzon", 11, 1)]
    sin_clave = cliente.post(url, json=datos, headers={"Authorization": headers["Authorization"]})
    assert sin_clave.status_code == 422
    descartado = cliente.post(incierto + "/intento/descartar", headers=headers)
    assert descartado.get_json() == {"estado": "descartado"}
    assert cliente.get(incierto + "/intento", headers=headers).get_json() == {"estado": "sin_registro"}
    registrada = cliente.post(url + "/intento/descartar", headers=headers)
    assert registrada.status_code == 409

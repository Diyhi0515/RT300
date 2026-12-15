import sqlite3

from flask_jwt_extended import create_access_token
from sqlalchemy.exc import DBAPIError

from app import create_app
from app.config import Config
from app.modules.auth import routes as rutas_auth


def _app(tmp_path):
    return create_app(Config(env="development", gateway_mode="fake",
                             revocados_db=str(tmp_path / "revocados.sqlite")))


def _fallo_de_conexion():
    class Origen(Exception):
        pass

    return DBAPIError("SELECT 1", {}, Origen("08S01", "Communication link failure"))


def test_base_caida_responde_503_en_rutas_publicas(tmp_path, monkeypatch):
    class ServicioCaido:
        def listar_usuarios(self):
            raise _fallo_de_conexion()

    monkeypatch.setattr(rutas_auth, "auth_service", ServicioCaido)
    respuesta = _app(tmp_path).test_client().get("/api/v1/auth/usuarios")
    assert respuesta.status_code == 503
    assert respuesta.get_json()["error"]["code"] == "BASE_DE_DATOS_NO_DISPONIBLE"


def test_error_de_base_que_no_es_de_conexion_sigue_siendo_500(tmp_path, monkeypatch):
    class Origen(Exception):
        pass

    class ServicioConError:
        def listar_usuarios(self):
            raise DBAPIError("SELECT 1", {}, Origen("42000", "Sintaxis"))

    monkeypatch.setattr(rutas_auth, "auth_service", ServicioConError)
    app = _app(tmp_path)
    app.config["PROPAGATE_EXCEPTIONS"] = False
    respuesta = app.test_client().get("/api/v1/auth/usuarios")
    assert respuesta.status_code == 500
    assert respuesta.get_json()["error"]["code"] == "ERROR_INTERNO"


def test_almacen_local_no_disponible_responde_503(tmp_path, monkeypatch):
    def fallar(*args):
        raise sqlite3.OperationalError("unable to open database file")

    monkeypatch.setattr("app.modules.comandas.routes.consultar_intento", fallar)
    app = _app(tmp_path)
    with app.app_context():
        token = create_access_token("garzon", additional_claims={
            "usuario": "garzon", "cloc": 1, "calm": 1, "cmon": 1,
        })
    respuesta = app.test_client().get(
        "/api/v1/folios/10/cuentas/1/comandas/intento",
        headers={"Authorization": f"Bearer {token}", "Idempotency-Key": "a" * 32},
    )
    assert respuesta.status_code == 503
    assert respuesta.get_json()["error"]["code"] == "ALMACEN_LOCAL_NO_DISPONIBLE"


def test_salud_informa_la_carpeta_de_datos(tmp_path):
    respuesta = _app(tmp_path).test_client().get("/api/v1/health")
    assert respuesta.get_json()["datos"] is True

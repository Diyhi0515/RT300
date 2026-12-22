import pytest

from app.core.errors import Forbidden
from app.modules.comandas.administrar import AdministrarComandasService
from app.modules.comandas.bloqueo_autorizador import AutorizadorBloqueado, BloqueoAutorizador
from app.modules.comandas.ports import Autorizador
from app.modules.comandas.schemas import EliminarComandaIn, ReimprimirComandaIn
from tests.unit.fakes import GARZON, FakeUow, GatewayProgramable
from tests.unit.test_comandas_service import RepoComandas


def _pedido(uaut="sup", cont="123456"):
    return EliminarComandaIn.model_validate({
        "nfol": 1, "mesa": "M1", "uaut": uaut, "cont": cont, "mtvo": 1, "items": [{"ncom": 5, "item": 1}],
    })


def _servicio(tmp_path=None):
    repo = RepoComandas(autorizador=Autorizador("SUP", "314580", False))
    bloqueo = BloqueoAutorizador(tmp_path / "revocados.sqlite") if tmp_path else None
    return repo, AdministrarComandasService(repo, FakeUow(), GatewayProgramable(), bloqueo)


def test_eliminar_con_clave_correcta_funciona():
    repo, servicio = _servicio()
    assert servicio.eliminar(GARZON, _pedido())["ntmp"] == 9001
    assert repo.tmp


def test_eliminar_con_clave_incorrecta_no_toca_nada():
    repo, servicio = _servicio()
    with pytest.raises(Forbidden) as error:
        servicio.eliminar(GARZON, _pedido(cont="mala"))
    assert error.value.code == "AUTORIZADOR_INVALIDO" and repo.tmp == []


def test_por_defecto_el_solicitante_puede_autorizarse_como_en_el_original():
    _repo, servicio = _servicio()
    assert servicio.eliminar(GARZON, _pedido(uaut="gp1"))["ntmp"] == 9001


def test_con_la_regla_encendida_debe_autorizar_otra_persona():
    repo, _ = _servicio()
    servicio = AdministrarComandasService(repo, FakeUow(), GatewayProgramable(), exige_otro_autorizador=lambda: True)
    with pytest.raises(Forbidden) as error:
        servicio.eliminar(GARZON, _pedido(uaut="gp1"))
    assert error.value.code == "AUTORIZADOR_IGUAL" and repo.tmp == []


def test_cinco_claves_malas_bloquean_al_autorizador(tmp_path):
    repo, servicio = _servicio(tmp_path)
    for _ in range(5):
        with pytest.raises(Forbidden):
            servicio.eliminar(GARZON, _pedido(cont="mala"))
    with pytest.raises(AutorizadorBloqueado) as error:
        servicio.eliminar(GARZON, _pedido())
    assert error.value.status == 429 and repo.tmp == []


def test_una_clave_correcta_reinicia_la_cuenta_de_fallos(tmp_path):
    _, servicio = _servicio(tmp_path)
    for _ in range(4):
        with pytest.raises(Forbidden):
            servicio.eliminar(GARZON, _pedido(cont="mala"))
    servicio.eliminar(GARZON, _pedido())
    for _ in range(4):
        with pytest.raises(Forbidden):
            servicio.eliminar(GARZON, _pedido(cont="mala"))
    assert servicio.eliminar(GARZON, _pedido())["ntmp"] == 9001


def test_reimprimir_no_pide_autorizador_ni_motivo():
    """Como el sistema anterior: se reimprime directo y al servicio va "SAI" con motivo 1."""
    repo = RepoComandas(autorizador=None)
    gateway = GatewayProgramable()
    enviados = []
    original = gateway.reimprimir_comanda
    gateway.reimprimir_comanda = lambda req: (enviados.append(req), original(req))[1]
    pedido = ReimprimirComandaIn.model_validate({"nfol": 1, "mesa": "M1", "items": [{"ncom": 5, "item": 1}]})

    assert AdministrarComandasService(repo, FakeUow(), gateway).reimprimir(GARZON, pedido)["ntmp"] == 9001
    assert (enviados[0].uaut, enviados[0].mtvo, enviados[0].usrn) == ("SAI", 1, GARZON.usuario)

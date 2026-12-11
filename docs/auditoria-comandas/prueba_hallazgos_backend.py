"""Pruebas de auditoría con datos simulados (no tocan la base)."""
from dataclasses import replace

import pytest

from app.core.errors import Forbidden
from app.integrations.comandas.base import ResultadoGateway
from app.modules.comandas.administrar import AdministrarComandasService
from app.modules.comandas.guardar import GuardarComandaService
from app.modules.comandas.ports import Autorizador
from app.modules.comandas.schemas import GuardarComandaIn, EliminarComandaIn, ReimprimirComandaIn, ItemComandaRef
from tests.unit.fakes import GARZON, FakeUow


class GW:
    def __init__(self): self.alta = []; self.reimp = []; self.elim = []
    def alta_comanda(self, req): self.alta.append(req); return ResultadoGateway(True, len(self.alta), "OK", len(self.alta))
    def reimprimir_comanda(self, req): self.reimp.append(req); return ResultadoGateway(True, 1, "OK", 1)
    def eliminar_comanda(self, req): self.elim.append(req); return ResultadoGateway(True, 1, "OK", 1)


class Repo:
    def __init__(self): self.serial = 100; self.filas = []
    def local_de_folio(self, nfol): return GARZON.cloc
    def cuenta_abierta(self, nfol, ncta): return True
    def siguiente_transaccion(self): self.serial += 1; return self.serial
    def insertar_rttmp(self, ntra, tipo, filas): self.filas.append((ntra, tipo, len(filas)))
    def mesa_del_folio_abierto(self, nfol): return "M1"
    def motivos_eliminacion(self): return [{"codigo": 1}]
    def detalle_vigente(self, nfol): return [{"ncom": 1, "item": 1}]
    def autorizador(self, usuario): return Autorizador(usuario, "999999", False)


def _comanda():
    return GuardarComandaIn(nfol=1, ncta=1, rtcda=[{"cart": "A", "desc": "A", "cant": 1, "pvta": 1, "item": 1, "impt": 1, "cmon": 1}])


def test_A_reintentar_no_comprueba_a_quien_pertenece_la_transaccion():
    repo, gw = Repo(), GW()
    s = GuardarComandaService(repo, FakeUow(), gw)
    s.reintentar(GARZON, 12345, 77, 3, "robada")      # 12345 ni existe ni es de este usuario/cuenta
    assert gw.alta[0].ntra == 12345 and gw.alta[0].nfol == 77 and gw.alta[0].ncta == 3 and repo.filas == []


def test_B_reintentar_dos_veces_envia_dos_veces_la_misma_comanda():
    repo, gw = Repo(), GW()
    s = GuardarComandaService(repo, FakeUow(), gw)
    r = s.guardar(GARZON, _comanda())
    s.reintentar(GARZON, r["ntmp"], 1, 1, "")
    s.reintentar(GARZON, r["ntmp"], 1, 1, "")
    assert len(gw.alta) == 3 and {q.ntra for q in gw.alta} == {r["ntmp"]}


def test_C_enviar_dos_veces_lo_mismo_genera_dos_transacciones():
    repo, gw = Repo(), GW()
    s = GuardarComandaService(repo, FakeUow(), gw)
    a, b = s.guardar(GARZON, _comanda()), s.guardar(GARZON, _comanda())
    assert a["ntmp"] != b["ntmp"] and len(gw.alta) == 2


def test_D_reimprimir_no_pide_la_clave_del_autorizador():
    repo, gw = Repo(), GW()
    s = AdministrarComandasService(repo, FakeUow(), gw)
    s.reimprimir(GARZON, ReimprimirComandaIn(nfol=1, mesa="M1", uaut="CUALQUIERA", mtvo=1, items=[ItemComandaRef(ncom=1, item=1)]))
    assert len(gw.reimp) == 1                      # no se envió ninguna clave y aun así se imprimió


def test_E_un_garzon_puede_autorizar_su_propia_eliminacion():
    from app.core.legacy_password import clave_calcular
    repo, gw = Repo(), GW()
    repo.autorizador = lambda u: Autorizador(u, str(clave_calcular("123456")), False)
    s = AdministrarComandasService(repo, FakeUow(), gw)
    r = s.eliminar(GARZON, EliminarComandaIn(nfol=1, mesa="M1", uaut=GARZON.usuario, cont="123456", mtvo=1, items=[ItemComandaRef(ncom=1, item=1)]))
    assert r["ntmp"] and len(gw.elim) == 1         # el solicitante es también el autorizador


def test_F_clave_incorrecta_si_se_rechaza():
    repo, gw = Repo(), GW()
    s = AdministrarComandasService(repo, FakeUow(), gw)
    with pytest.raises(Forbidden):
        s.eliminar(GARZON, EliminarComandaIn(nfol=1, mesa="M1", uaut="X", cont="mala", mtvo=1, items=[ItemComandaRef(ncom=1, item=1)]))

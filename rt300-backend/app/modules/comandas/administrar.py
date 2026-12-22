"""Casos de uso del panel ADMIN: listar, eliminar (con usuario y clave de un autorizador) y reimprimir comandas."""
from __future__ import annotations

from collections.abc import Callable

from ...core.acceso import exigir_local
from ...core.errors import Conflict, DomainError, Forbidden, NotFound, ValidationFailed
from ...core.legacy_password import verificar
from ...domain.uow import UnitOfWork
from ...domain.usuario import Usuario
from ...integrations.comandas.base import (
    EliminarComandaReq,
    GestionComandaGateway,
    ReimprimirComandaReq,
    ResultadoGateway,
)
from ...integrations.comandas.seguro import invocar
from .ports import ComandasRepo
from .schemas import EliminarComandaIn, ItemComandaRef, ReimprimirComandaIn

TIPO_ELIMINAR = 90
TIPO_REIMPRIMIR = 91
# Al reimprimir el sistema anterior enviaba siempre este autorizador y este motivo (RT300a.js, Reimprimir_Comanda).
AUTORIZADOR_REIMPRESION = "SAI"
MOTIVO_REIMPRESION = 1


class AdministrarComandasService:
    def __init__(self, repo: ComandasRepo, uow: UnitOfWork, gateway: GestionComandaGateway, bloqueo=None,
                 exige_otro_autorizador: Callable[[], bool] = lambda: False):
        """`exige_otro_autorizador` es la regla que enciende el administrador; apagada, cada quien puede autorizarse."""
        self._repo, self._uow, self._gw, self._bloqueo = repo, uow, gateway, bloqueo
        self._exige_otro = exige_otro_autorizador

    # ───────────── Consulta ─────────────
    def listar(self, u: Usuario, nfol: int, mesa: str) -> dict:
        exigir_local(u, self._repo.local_de_folio(nfol))
        mesa_folio = self._repo.mesa_del_folio_abierto(nfol)
        if mesa_folio is None:
            raise NotFound(f"NO EXISTE FOLIO: {nfol}", "FOLIO_NO_EXISTE")
        if mesa_folio != mesa.strip():
            raise NotFound(f"NO EXISTE COMANDAS EN LA MESA: {mesa}", "SIN_COMANDAS")

        detalle = self._repo.detalle_vigente(nfol)
        con_detalle = {int(d["ncom"]) for d in detalle}
        cabeceras = [c for c in self._repo.comandas_vigentes(nfol) if int(c["ncom"]) in con_detalle]
        if not cabeceras:
            return {"comandas": [], "detalle": [], "motivos": []}
        return {"comandas": cabeceras, "detalle": detalle, "motivos": self._repo.motivos_eliminacion()}

    def motivos(self) -> list[dict]:
        return self._repo.motivos_eliminacion()

    # ───────────── Acciones ─────────────
    def eliminar(self, u: Usuario, b: EliminarComandaIn) -> dict:
        exigir_local(u, self._repo.local_de_folio(b.nfol))
        self._validar_autorizador(u, b.uaut, b.cont)
        self._validar_motivo(b.mtvo)
        self._validar_pedido(b.nfol, b.mesa, b.items)
        ntmp = self._registrar(TIPO_ELIMINAR, b.items)
        r = invocar(self._gw.eliminar_comanda, EliminarComandaReq(ntra=ntmp, nfol=b.nfol, mesa=b.mesa, uaut=b.uaut,
                                                                  cont=b.cont, mtvo=b.mtvo, usrn=u.usuario,
                                                                  sesion_id=u.sesion_id))
        return self._resultado(r, ntmp, "eliminar la comanda")

    def reimprimir(self, u: Usuario, b: ReimprimirComandaIn) -> dict:
        exigir_local(u, self._repo.local_de_folio(b.nfol))
        self._validar_pedido(b.nfol, b.mesa, b.items)
        ntmp = self._registrar(TIPO_REIMPRIMIR, b.items)
        r = invocar(self._gw.reimprimir_comanda, ReimprimirComandaReq(
            ntra=ntmp, nfol=b.nfol, mesa=b.mesa, uaut=AUTORIZADOR_REIMPRESION, mtvo=MOTIVO_REIMPRESION,
            usrn=u.usuario, sesion_id=u.sesion_id))
        return self._resultado(r, ntmp, "reimprimir la comanda")

    # ───────────── Internos ─────────────
    def _validar_autorizador(self, u: Usuario, uaut: str, clave: str) -> None:
        uaut = uaut.strip().upper()
        if uaut == u.usuario.strip().upper() and self._exige_otro():
            raise Forbidden("El autorizador debe ser otra persona.", "AUTORIZADOR_IGUAL")
        if self._bloqueo is not None:
            self._bloqueo.exigir_libre(uaut)
        a = self._repo.autorizador(uaut)
        if a is None or a.deshabilitado:
            raise Forbidden("Usuario autorizador no válido.", "AUTORIZADOR_INVALIDO")
        if not verificar(clave, a.clave_guardada):
            if self._bloqueo is not None:
                self._bloqueo.registrar_fallo(uaut)
            raise Forbidden("Clave del autorizador incorrecta.", "AUTORIZADOR_INVALIDO")
        if self._bloqueo is not None:
            self._bloqueo.limpiar(uaut)

    def _validar_motivo(self, mtvo: int) -> None:
        if mtvo not in {int(m["codigo"]) for m in self._repo.motivos_eliminacion()}:
            raise ValidationFailed("El motivo indicado no existe.", "MOTIVO_INVALIDO")

    def _validar_pedido(self, nfol: int, mesa: str, items: list[ItemComandaRef]) -> None:
        """El sistema antiguo dejaba elegir solo comandas vigentes de la mesa (el servicio de comandas lo volvía a
        comprobar). Aquí se exige antes de escribir nada, para que no se pueda tocar una comanda ajena al folio."""
        mesa_folio = self._repo.mesa_del_folio_abierto(nfol)
        if mesa_folio is None:
            raise NotFound(f"NO EXISTE FOLIO: {nfol}", "FOLIO_NO_EXISTE")
        if mesa_folio != mesa.strip():
            raise Conflict(f"El folio {nfol} no pertenece a la mesa {mesa}.", "MESA_NO_COINCIDE")
        vigentes = {(int(d["ncom"]), int(d["item"])) for d in self._repo.detalle_vigente(nfol)}
        if any((i.ncom, i.item) not in vigentes for i in items):
            raise ValidationFailed("Hay productos que no son de comandas vigentes de este folio.", "ITEMS_NO_VIGENTES")

    def _registrar(self, tipo: int, items: list[ItemComandaRef]) -> int:
        with self._uow:
            ntmp = self._repo.siguiente_transaccion()
            self._repo.insertar_rttmp(ntmp, tipo, [[i.ncom, i.item] for i in items])
        return ntmp

    @staticmethod
    def _resultado(r: ResultadoGateway, ntmp: int, accion: str) -> dict:
        if not r.ok:
            raise DomainError(f"El servicio no pudo {accion}: {r.mensaje} (transacción {ntmp}).", "SERVICIO_RECHAZO")
        return {"ntmp": ntmp, "resultado": r.codigo}

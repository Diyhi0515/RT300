"""Ajustes que cambia el administrador: el nombre del negocio y las reglas propias de esta aplicación."""
from __future__ import annotations

import logging
import sqlite3

from ...core.acceso import exigir_rol
from ...core.errors import ServicioNoDisponible
from ...domain.usuario import Usuario
from .ports import AjustesApp, NegocioRepo

_CLAVE = "nombre_negocio"
_CLAVE_OTRO_AUTORIZADOR = "autorizador_distinto"

log = logging.getLogger(__name__)


class NegocioService:
    def __init__(self, repo: NegocioRepo, ajustes: AjustesApp):
        self._repo, self._ajustes = repo, ajustes

    def nombre(self) -> str | None:
        return self._ajustes.leer(_CLAVE) or self._repo.nombre()

    def detalle(self, u: Usuario) -> dict:
        exigir_rol(u, "admin")
        propio, base = self._ajustes.leer(_CLAVE), self._repo.nombre()
        return {"nombre": propio or base, "nombre_base": base, "personalizado": bool(propio)}

    def cambiar_nombre(self, u: Usuario, nombre: str) -> dict:
        """Un texto vacío quita el nombre propio y vuelve a usarse el de la base."""
        exigir_rol(u, "admin")
        try:
            self._ajustes.guardar(_CLAVE, nombre.strip() or None)
        except (OSError, sqlite3.Error) as error:
            raise ServicioNoDisponible("No se pudo guardar el nombre en el servidor.", "AJUSTES_NO_DISPONIBLES") from error
        return self.detalle(u)

    # ───────────── Reglas de negocio ─────────────
    def exige_otro_autorizador(self) -> bool:
        """Apagada por defecto, como el sistema anterior. Si no se puede leer, se exige: ante la duda, el control."""
        try:
            return self._ajustes.leer(_CLAVE_OTRO_AUTORIZADOR, estricto=True) == "1"
        except sqlite3.Error:
            log.exception("No se pudo leer la regla del autorizador; se exige otra persona")
            return True

    def reglas(self, u: Usuario) -> dict:
        exigir_rol(u, "admin")
        return {"autorizador_distinto": self.exige_otro_autorizador()}

    def cambiar_reglas(self, u: Usuario, autorizador_distinto: bool) -> dict:
        exigir_rol(u, "admin")
        try:
            self._ajustes.guardar(_CLAVE_OTRO_AUTORIZADOR, "1" if autorizador_distinto else None)
        except (OSError, sqlite3.Error) as error:
            raise ServicioNoDisponible("No se pudo guardar la regla en el servidor.", "AJUSTES_NO_DISPONIBLES") from error
        log.warning("Regla 'autoriza otra persona' %s por %s", "activada" if autorizador_distinto else "desactivada", u.usuario)
        return self.reglas(u)

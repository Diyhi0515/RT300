"""Bloqueo temporal por usuario autorizador: frena el adivinado de claves aunque cambie la IP o el solicitante."""
import sqlite3
import time
from contextlib import closing
from pathlib import Path

from ...core.errors import DomainError

MAXIMO_FALLOS = 5
VENTANA_SEGUNDOS = 15 * 60


class AutorizadorBloqueado(DomainError):
    status, code = 429, "AUTORIZADOR_BLOQUEADO"


class BloqueoAutorizador:
    def __init__(self, ruta):
        self._ruta = Path(ruta).with_name("bloqueo_autorizador.sqlite")

    def _conexion(self):
        self._ruta.parent.mkdir(parents=True, exist_ok=True)
        db = sqlite3.connect(self._ruta, timeout=5)
        db.execute("CREATE TABLE IF NOT EXISTS fallos (usuario TEXT NOT NULL, marca REAL NOT NULL)")
        db.execute("DELETE FROM fallos WHERE marca < ?", (time.time() - VENTANA_SEGUNDOS,))
        return db

    def exigir_libre(self, usuario: str) -> None:
        with closing(self._conexion()) as db, db:
            cuenta = db.execute("SELECT COUNT(*) FROM fallos WHERE usuario = ?", (usuario,)).fetchone()[0]
        if cuenta >= MAXIMO_FALLOS:
            raise AutorizadorBloqueado(
                "Demasiados intentos con este autorizador. Espera unos minutos antes de volver a intentar."
            )

    def registrar_fallo(self, usuario: str) -> None:
        with closing(self._conexion()) as db, db:
            db.execute("INSERT INTO fallos VALUES (?, ?)", (usuario, time.time()))

    def limpiar(self, usuario: str) -> None:
        with closing(self._conexion()) as db, db:
            db.execute("DELETE FROM fallos WHERE usuario = ?", (usuario,))

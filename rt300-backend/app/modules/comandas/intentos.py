"""Registro duradero de envíos. Una respuesta incierta nunca se reenvía al SOAP."""
import json
import logging
import sqlite3
import time
from contextlib import closing
from pathlib import Path

from ...core.errors import Conflict, GatewayError

log = logging.getLogger(__name__)

VIGENCIA_SEGUNDOS = 7 * 24 * 3600


def _ruta(ruta):
    return Path(ruta).with_name("intentos_comanda.sqlite")


def _preparar(db):
    db.execute("""CREATE TABLE IF NOT EXISTS intentos (
        alcance TEXT, clave TEXT, huella TEXT NOT NULL, resultado TEXT,
        PRIMARY KEY (alcance, clave)
    )""")
    columnas = {fila[1] for fila in db.execute("PRAGMA table_info(intentos)")}
    if "creado" not in columnas:
        db.execute("ALTER TABLE intentos ADD COLUMN creado REAL NOT NULL DEFAULT 0")
        db.execute("UPDATE intentos SET creado = ? WHERE creado = 0", (time.time(),))
    db.execute("DELETE FROM intentos WHERE creado < ?", (time.time() - VIGENCIA_SEGUNDOS,))


def consultar_intento(ruta, clave, alcance):
    ruta = _ruta(ruta)
    if not ruta.exists():
        return {"estado": "sin_registro"}
    with closing(sqlite3.connect(ruta.resolve().as_uri() + "?mode=ro", uri=True)) as db:
        existe = db.execute("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'intentos'").fetchone()
        fila = db.execute(
            "SELECT resultado FROM intentos WHERE alcance = ? AND clave = ?", (alcance, clave)
        ).fetchone() if existe else None
    if fila is None:
        return {"estado": "sin_registro"}
    if fila[0] is None:
        return {"estado": "sin_confirmar"}
    return {"estado": "registrada", "resultado": json.loads(fila[0])}


def descartar_intento(ruta, clave, alcance):
    ruta = _ruta(ruta)
    if not ruta.exists():
        return {"estado": "sin_registro"}
    with closing(sqlite3.connect(ruta)) as db:
        _preparar(db)
        with db:
            fila = db.execute(
                "SELECT resultado FROM intentos WHERE alcance = ? AND clave = ?", (alcance, clave)
            ).fetchone()
            if fila is None:
                return {"estado": "sin_registro"}
            if fila[0] is not None:
                raise Conflict("La comanda ya fue registrada; no hay nada que descartar.", "INTENTO_REGISTRADO")
            db.execute("DELETE FROM intentos WHERE alcance = ? AND clave = ?", (alcance, clave))
    return {"estado": "descartado"}


def enviar_una_vez(ruta, clave, alcance, huella, enviar):
    ruta = _ruta(ruta)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(ruta)) as db:
        _preparar(db)
        with db:
            nuevo = db.execute(
                "INSERT OR IGNORE INTO intentos (alcance, clave, huella, resultado, creado) VALUES (?, ?, ?, NULL, ?)",
                (alcance, clave, huella, time.time()),
            ).rowcount
            if not nuevo:
                anterior, resultado = db.execute(
                    "SELECT huella, resultado FROM intentos WHERE alcance = ? AND clave = ?", (alcance, clave)
                ).fetchone()
                if anterior != huella:
                    raise Conflict("El intento anterior corresponde a otra comanda. Verifica el registro en la mesa.", "INTENTO_DISTINTO")
                if resultado is None:
                    raise Conflict(
                        "El envío sigue en curso o su resultado es desconocido. "
                        "Verifica las comandas de la mesa antes de volver a registrar.",
                        "COMANDA_PENDIENTE",
                    )
                return json.loads(resultado)

        try:
            resultado = enviar()
        except GatewayError:
            raise
        except BaseException:
            with db:
                db.execute("DELETE FROM intentos WHERE alcance = ? AND clave = ?", (alcance, clave))
            raise
        try:
            with db:
                db.execute("UPDATE intentos SET resultado = ? WHERE alcance = ? AND clave = ?",
                           (json.dumps(resultado), alcance, clave))
        except sqlite3.Error:
            log.exception("No se pudo guardar el resultado del intento")
        return resultado

"""Registro duradero de envíos. Una respuesta incierta nunca se reenvía al SOAP."""
import json
import sqlite3
from contextlib import closing
from pathlib import Path

from ...core.errors import Conflict, DomainError


def consultar_intento(ruta, clave, alcance):
    ruta = Path(ruta).with_name("intentos_comanda.sqlite")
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


def enviar_una_vez(ruta, clave, alcance, huella, enviar):
    ruta = Path(ruta).with_name("intentos_comanda.sqlite")
    ruta.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(ruta)) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS intentos (
            alcance TEXT, clave TEXT, huella TEXT NOT NULL, resultado TEXT,
            PRIMARY KEY (alcance, clave)
        )""")
        with db:
            nuevo = db.execute(
                "INSERT OR IGNORE INTO intentos VALUES (?, ?, ?, NULL)", (alcance, clave, huella)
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
        except DomainError as error:
            if error.status < 500 and error.code != "COMANDA_RECHAZADA":
                with db:
                    db.execute("DELETE FROM intentos WHERE alcance = ? AND clave = ?", (alcance, clave))
            raise
        with db:
            db.execute("UPDATE intentos SET resultado = ? WHERE alcance = ? AND clave = ?",
                       (json.dumps(resultado), alcance, clave))
        return resultado

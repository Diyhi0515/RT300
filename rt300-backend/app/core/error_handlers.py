import logging
import sqlite3

from flask import Flask, g, jsonify
from pydantic import ValidationError
from sqlalchemy.exc import DBAPIError
from sqlalchemy.exc import TimeoutError as PoolTimeout
from werkzeug.exceptions import HTTPException

from .db import es_fallo_de_conexion
from .errors import DomainError

log = logging.getLogger(__name__)

_MENSAJES_HTTP = {
    400: ("SOLICITUD_INVALIDA", "La solicitud no es válida."),
    404: ("NO_ENCONTRADO", "No se encontró lo que buscas."),
    405: ("METODO_NO_PERMITIDO", "Método no permitido."),
    413: ("CUERPO_DEMASIADO_GRANDE", "El envío es demasiado grande."),
    429: ("DEMASIADOS_INTENTOS", "Demasiados intentos. Espera un momento e intenta de nuevo."),
}


def _body(code: str, message: str, extra: dict | None = None) -> dict:
    err = {"code": code, "message": message, "request_id": getattr(g, "request_id", None)}
    if extra:
        err.update(extra)
    return {"error": err}


def register_error_handlers(app: Flask) -> None:
    @app.errorhandler(DomainError)
    def _domain(e: DomainError):
        return jsonify(_body(e.code, e.message, e.detalle or None)), e.status

    @app.errorhandler(DBAPIError)
    @app.errorhandler(PoolTimeout)
    def _base(e):
        if not es_fallo_de_conexion(e):
            return _unexpected(e)
        log.error("Base de datos no disponible: %s", e.__class__.__name__)
        return jsonify(_body("BASE_DE_DATOS_NO_DISPONIBLE",
                             "No se puede conectar a la base de datos. Intenta de nuevo en unos momentos.")), 503

    @app.errorhandler(sqlite3.Error)
    def _almacen_local(e: sqlite3.Error):
        log.exception("Almacén local no disponible")
        return jsonify(_body("ALMACEN_LOCAL_NO_DISPONIBLE",
                             "El almacenamiento local del servidor no está disponible. Avisa a sistemas.")), 503

    @app.errorhandler(ValidationError)
    def _pydantic(e: ValidationError):
        detalle = [{"campo": ".".join(str(p) for p in d["loc"]), "mensaje": d["msg"]} for d in e.errors()]
        return jsonify(_body("VALIDACION", "Datos inválidos.", {"detalle": detalle})), 422

    @app.errorhandler(HTTPException)
    def _http(e: HTTPException):
        code, msg = _MENSAJES_HTTP.get(e.code or 0, (e.name.upper().replace(" ", "_"), e.description or e.name))
        return jsonify(_body(code, msg)), e.code

    @app.errorhandler(Exception)
    def _unexpected(e: Exception):
        # Detalle solo en el log; al cliente, mensaje genérico + request_id.
        log.exception("Error no controlado")
        return jsonify(_body("ERROR_INTERNO", "Ocurrió un error interno.")), 500

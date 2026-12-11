from __future__ import annotations

import hashlib
import json
import re

from flask import Blueprint, current_app, jsonify, request

from ...composition import administrar_comandas_service, armar_comanda_service
from ...core.errors import Conflict, ValidationFailed
from ...core.respuesta import responder
from ...core.security import autenticado, usuario_actual
from ...extensions import limiter
from .intentos import consultar_intento, descartar_intento, enviar_una_vez
from .schemas import (
    AccionComandaOut,
    AdministrarComandasOut,
    ComandaGuardadaOut,
    EliminarComandaIn,
    EnviarComandaIn,
    MotivosOut,
    ReimprimirComandaIn,
    ReintentarIn,
)

bp = Blueprint("comandas", __name__)


@bp.post("/folios/<int:nfol>/cuentas/<int:ncta>/comandas")
@autenticado
def enviar(nfol: int, ncta: int):
    """Único camino para guardar una comanda: el cliente elige, el servidor valida y arma precios, insumos y textos."""
    b = EnviarComandaIn.model_validate(request.get_json(silent=True) or {})
    u = usuario_actual()
    clave = request.headers.get("Idempotency-Key", "")
    if not re.fullmatch(r"[0-9a-f]{32}", clave):
        raise ValidationFailed("Identificador de envío inválido o ausente.")
    alcance = json.dumps([u.cloc, u.usuario, nfol, ncta])
    huella = hashlib.sha256(b.model_dump_json().encode()).hexdigest()
    resultado = enviar_una_vez(
        current_app.config["APP_CONFIG"].revocados_db, clave, alcance, huella,
        lambda: armar_comanda_service().enviar(u, nfol, ncta, b),
    )
    return responder(ComandaGuardadaOut, resultado, 201)


@bp.get("/folios/<int:nfol>/cuentas/<int:ncta>/comandas/intento")
@autenticado
def estado_intento(nfol: int, ncta: int):
    u = usuario_actual()
    clave = request.headers.get("Idempotency-Key", "")
    if not re.fullmatch(r"[0-9a-f]{32}", clave):
        raise ValidationFailed("Identificador de envío inválido.")
    alcance = json.dumps([u.cloc, u.usuario, nfol, ncta])
    return jsonify(consultar_intento(current_app.config["APP_CONFIG"].revocados_db, clave, alcance))


@bp.post("/folios/<int:nfol>/cuentas/<int:ncta>/comandas/intento/descartar")
@autenticado
def descartar(nfol: int, ncta: int):
    u = usuario_actual()
    clave = request.headers.get("Idempotency-Key", "")
    if not re.fullmatch(r"[0-9a-f]{32}", clave):
        raise ValidationFailed("Identificador de envío inválido.")
    alcance = json.dumps([u.cloc, u.usuario, nfol, ncta])
    return jsonify(descartar_intento(current_app.config["APP_CONFIG"].revocados_db, clave, alcance))


@bp.post("/comandas/<int:ntmp>/reintentar")
@autenticado
def reintentar(ntmp: int):
    ReintentarIn.model_validate(request.get_json(silent=True) or {})
    raise Conflict("Verifica las comandas de la mesa. El reenvío directo de transacciones está deshabilitado.", "REINTENTO_NO_SEGURO")


@bp.get("/folios/<int:nfol>/comandas")
@autenticado
def administrar(nfol: int):
    return responder(AdministrarComandasOut, administrar_comandas_service().listar(usuario_actual(), nfol, request.args.get("mesa", "")))


@bp.get("/comandas/motivos-eliminacion")
@autenticado
def motivos():
    return responder(MotivosOut, {"motivos": administrar_comandas_service().motivos()})


@bp.post("/comandas/eliminar")
@autenticado
@limiter.limit("20/minute")
def eliminar():
    b = EliminarComandaIn.model_validate(request.get_json(silent=True) or {})
    return responder(AccionComandaOut, administrar_comandas_service().eliminar(usuario_actual(), b))


@bp.post("/comandas/reimprimir")
@autenticado
def reimprimir():
    b = ReimprimirComandaIn.model_validate(request.get_json(silent=True) or {})
    return responder(AccionComandaOut, administrar_comandas_service().reimprimir(usuario_actual(), b))

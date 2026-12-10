from __future__ import annotations

from flask import Blueprint, current_app, request

from ...composition import contexto_precio_cuenta, imagenes_platos_service, menu_service
from ...core.errors import ValidationFailed
from ...core.respuesta import responder
from ...core.security import autenticado, usuario_actual
from ...extensions import limiter
from . import images
from .almacen_imagenes import MAXIMO_BYTES
from .schemas import (
    AlternativosOut,
    CentrosOut,
    ExtrasOut,
    FichaPlatoOut,
    ImagenAsignadaOut,
    PlatosOut,
    SeccionesOut,
    TextosOut,
)

bp = Blueprint("menu", __name__)


def _cache() -> int:
    return current_app.config["APP_CONFIG"].menu_cache_seconds


def _cuenta(u):
    if "folio" not in request.args and "cuenta" not in request.args:
        return None
    folio = request.args.get("folio", type=int)
    cuenta = request.args.get("cuenta", type=int)
    if not folio or not cuenta or folio < 0 or cuenta < 0:
        raise ValidationFailed("Indica un folio y una cuenta válidos.")
    return contexto_precio_cuenta(u, folio, cuenta)


@bp.get("/secciones")
@autenticado
def secciones():
    return responder(SeccionesOut, {"secciones": menu_service().secciones(usuario_actual().cloc)}, cache_seg=_cache())


@bp.get("/secciones/<int:csme>/<int:cssm>/platos")
@autenticado
def platos(csme: int, cssm: int):
    u = usuario_actual()
    ctx = _cuenta(u)
    if ctx is not None:
        return responder(PlatosOut, {"platos": menu_service().platos_de_cuenta(u, csme, cssm, ctx.tent, ctx.entg, ctx.lpre)})
    # El administrador cambia las imágenes: si el navegador guardara la lista, seguiría viendo la anterior.
    cache_seg = 0 if u.rol == "admin" else _cache()
    return responder(PlatosOut, {"platos": menu_service().platos(u, csme, cssm)}, cache_seg=cache_seg)


@bp.get("/secciones/<int:csme>/<int:cssm>/extras")
@autenticado
def extras(csme: int, cssm: int):
    u = usuario_actual()
    if _cuenta(u) is not None:
        return responder(ExtrasOut, {"extras": menu_service().extras_de_cuenta(u, csme, cssm)})
    return responder(ExtrasOut, {"extras": menu_service().extras(csme, cssm)}, cache_seg=_cache())


@bp.get("/platos/<cart>")
@autenticado
def plato(cart: str):
    a = request.args
    ficha = menu_service().datos_plato(
        usuario_actual(), cart, entg=a.get("entg", 0, int), tent=a.get("tent", 0, int),
        lpre=a.get("lpre", 0, int), cpxc=a.get("cpxc", "N"))
    return responder(FichaPlatoOut, ficha)


@bp.get("/extras/<cart>")
@autenticado
def extra(cart: str):
    a = request.args
    ficha = menu_service().datos_extra(
        usuario_actual(), cart, pvta=a.get("pvta", 0, float), cmop=a.get("cmop", 0, int), cpxc=a.get("cpxc", "N"))
    return responder(FichaPlatoOut, ficha)


@bp.get("/insumos/<cins>/alternativos")
@autenticado
def alternativos(cins: str):
    return responder(AlternativosOut, menu_service().alternativos(cins))


@bp.get("/textos")
@autenticado
def textos():
    return responder(TextosOut, menu_service().textos(request.args.get("cart") or None), cache_seg=_cache())


@bp.get("/subtextos")
@autenticado
def subtextos():
    return responder(TextosOut, menu_service().subtextos(request.args.get("cart") or None, request.args.get("pref", 0, int)))


@bp.get("/platos/<cart>/centros-produccion")
@autenticado
def centros(cart: str):
    return responder(CentrosOut, {"centros": menu_service().centros_produccion(usuario_actual(), cart, request.args.get("ccpd", ""))})


@bp.get("/platos/<cart>/imagen")
@limiter.limit(lambda: current_app.config["APP_CONFIG"].rate_limit_imagenes)
def imagen(cart: str):
    """Pública a propósito: la consume <img src>, que no puede enviar el JWT. Solo sirve imágenes de producto de las carpetas
    configuradas (nunca otro archivo) y con un límite por IP, porque convertir una imagen cuesta CPU."""
    cfg = current_app.config["APP_CONFIG"]
    return images.servir(menu_service().nombre_imagen(cart), request.args.get("w", 480, int),
                         [cfg.imagenes_subidas_dir, cfg.imagenes_dir], cfg.imagenes_cache_dir)


@bp.post("/platos/<cart>/imagen")
@autenticado
@limiter.limit("60/hour")
def subir_imagen(cart: str):
    """Solo administradores. Recibe `imagen` (multipart); la vincula al producto únicamente si no tiene una."""
    contenido = _archivo_recibido()
    resultado = imagenes_platos_service().asignar(usuario_actual(), cart, contenido)
    return responder(ImagenAsignadaOut, resultado, 201)


@bp.put("/platos/<cart>/imagen")
@autenticado
@limiter.limit("60/hour")
def reemplazar_imagen(cart: str):
    """Solo administradores. Pone o reemplaza la imagen del producto (multipart, campo `imagen`)."""
    contenido = _archivo_recibido()
    return responder(ImagenAsignadaOut, imagenes_platos_service().reemplazar(usuario_actual(), cart, contenido))


@bp.post("/platos/<cart>/imagen/eliminar")
@autenticado
@limiter.limit("60/hour")
def eliminar_imagen(cart: str):
    """Solo administradores. Desvincula la imagen del producto."""
    return responder(ImagenAsignadaOut, imagenes_platos_service().eliminar(usuario_actual(), cart))


def _archivo_recibido() -> bytes:
    request.max_content_length = MAXIMO_BYTES + 64 * 1024     # el tope general de la API (1 MB) es muy chico para una foto
    archivo = request.files.get("imagen")
    if archivo is None:
        raise ValidationFailed("Falta el archivo en el campo 'imagen'.", "IMAGEN_FALTA")
    return archivo.read(MAXIMO_BYTES + 1)

"""Application factory del backend RT-300."""
from __future__ import annotations

import logging
import os
import sqlite3
from pathlib import Path

from flask import Flask, abort, jsonify, send_from_directory
from sqlalchemy import text
from werkzeug.middleware.proxy_fix import ProxyFix

from .config import Config
from .core.cache import CacheTTL
from .core.compresion import registrar_compresion
from .core.db import get_db, init_db
from .core.error_handlers import register_error_handlers
from .core.logging import init_logging
from .core.respuesta import responder
from .core.salidas_comunes import SaludOut
from .core.seguridad_http import registrar_cabeceras
from .core.sesion_cookie import NOMBRE_COOKIE, RUTA_COOKIE
from .extensions import (
    RevocadosEnMemoria,
    RevocadosEnRedis,
    RevocadosEnSqlite,
    configurar_revocados,
    cors,
    esta_revocado,
    jwt,
    limiter,
)

log = logging.getLogger(__name__)


def _almacen_revocados(cfg: Config):
    """Redis si hay REDIS_URL (varias máquinas); si no, un archivo SQLite; si ni eso se puede escribir, memoria."""
    if cfg.redis_url:
        import redis

        return RevocadosEnRedis(redis.Redis.from_url(cfg.redis_url, socket_timeout=2, socket_connect_timeout=2))
    if cfg.revocados_db:
        try:
            return RevocadosEnSqlite(cfg.revocados_db)
        except (OSError, sqlite3.Error):
            log.warning("No se puede usar %s para los tokens revocados; se guardan en memoria.", cfg.revocados_db)
    return RevocadosEnMemoria()


def create_app(config: Config | None = None) -> Flask:
    cfg = config or Config()
    cfg.validate()

    app = Flask(__name__)
    app.config.update(
        APP_CONFIG=cfg,
        SECRET_KEY=cfg.secret_key,
        JWT_SECRET_KEY=cfg.jwt_secret_key,
        JWT_ACCESS_TOKEN_EXPIRES=cfg.jwt_access_ttl,
        JWT_TOKEN_LOCATION=["headers", "cookies"],
        JWT_REFRESH_COOKIE_NAME=NOMBRE_COOKIE,
        JWT_REFRESH_COOKIE_PATH=RUTA_COOKIE,
        JWT_COOKIE_SECURE=cfg.cookie_segura,
        JWT_COOKIE_SAMESITE="Strict",
        JWT_COOKIE_CSRF_PROTECT=False,  # lo reemplaza la cabecera propia de core/sesion_cookie.py
        JWT_REFRESH_TOKEN_EXPIRES=cfg.jwt_refresh_ttl,
        MAX_CONTENT_LENGTH=1 * 1024 * 1024,  # 1 MB: evita cuerpos gigantes
        JSON_AS_ASCII=False,
        JSON_SORT_KEYS=False,
        RATELIMIT_DEFAULT=cfg.rate_limit_default,
        RATELIMIT_HEADERS_ENABLED=True,
        RATELIMIT_STORAGE_URI=cfg.redis_url or "memory://",
        RATELIMIT_IN_MEMORY_FALLBACK_ENABLED=True,  # si Redis cae, el login sigue con contadores locales
    )
    if cfg.proxy_hops:
        # detrás de un proxy inverso: IP real para los límites de intentos y esquema https para HSTS
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=cfg.proxy_hops, x_proto=cfg.proxy_hops, x_host=cfg.proxy_hops)
    configurar_revocados(_almacen_revocados(cfg))
    app.extensions["cache_menu"] = CacheTTL(cfg.menu_cache_seconds)

    init_logging(app)
    registrar_compresion(app)
    registrar_cabeceras(app)
    cors.init_app(app, resources={r"/api/*": {
        "origins": list(cfg.cors_origins),
        "methods": ["GET", "POST", "PUT", "PATCH", "OPTIONS"],
        "allow_headers": ["Authorization", "Content-Type", "X-Request-ID", "X-Requested-With", "Idempotency-Key"],
        "supports_credentials": True,
        "expose_headers": ["X-Request-ID", "Retry-After"],
        "max_age": 600,
    }})
    jwt.init_app(app)
    limiter.init_app(app)
    init_db(app, cfg)
    register_error_handlers(app)
    _register_jwt_errors()

    from .integrations.comandas.factory import build_gateway
    from .modules.auth.routes import bp as auth_bp
    from .modules.clientes.routes import bp as clientes_bp
    from .modules.comandas.routes import bp as comandas_bp
    from .modules.cuentas.routes import bp as cuentas_bp
    from .modules.menu.routes import bp as menu_bp
    from .modules.negocio.routes import bp as negocio_bp
    from .modules.salon.routes import bp as salon_bp

    app.extensions["comandas_gateway"] = build_gateway(cfg)
    app.register_blueprint(auth_bp, url_prefix="/api/v1/auth")
    app.register_blueprint(salon_bp, url_prefix="/api/v1/salon")
    app.register_blueprint(menu_bp, url_prefix="/api/v1/menu")
    app.register_blueprint(negocio_bp, url_prefix="/api/v1")
    app.register_blueprint(clientes_bp, url_prefix="/api/v1")
    app.register_blueprint(comandas_bp, url_prefix="/api/v1")
    app.register_blueprint(cuentas_bp, url_prefix="/api/v1")

    @app.get("/api/v1/health")
    @limiter.exempt
    def health():
        """Liveness + conectividad con la BD (SELECT 1)."""
        db_ok = True
        try:
            get_db().execute(text("SELECT 1"))
        except Exception:
            app.logger.exception("health: fallo de BD")
            db_ok = False
        datos_ok = _carpeta_con_escritura(cfg.revocados_db)
        impresion = "simulada" if cfg.gateway_mode.lower() == "fake" else "real"
        salud_ok = db_ok and datos_ok
        return responder(SaludOut, {"status": "ok" if salud_ok else "degraded", "db": db_ok, "datos": datos_ok,
                                    "impresion": impresion}, 200 if salud_ok else 503)

    _registrar_frontend(app, cfg)

    return app


def _carpeta_con_escritura(ruta: str) -> bool:
    if not ruta:
        return True
    carpeta = Path(ruta).resolve().parent
    return carpeta.is_dir() and os.access(carpeta, os.W_OK)


def _registrar_frontend(app: Flask, cfg: Config) -> None:
    """Sirve el build de React y su fallback SPA en la instalación sin Docker."""
    if not cfg.frontend_dir:
        return
    frontend = Path(cfg.frontend_dir).resolve()
    if not (frontend / "index.html").is_file():
        raise RuntimeError(f"FRONTEND_DIR no contiene index.html: {frontend}")

    @app.get("/")
    @app.get("/<path:ruta>")
    @limiter.exempt
    def frontend_spa(ruta: str = ""):
        if ruta.startswith("api/"):
            abort(404)
        archivo = frontend / ruta
        if ruta and archivo.is_file():
            return send_from_directory(frontend, ruta)
        return send_from_directory(frontend, "index.html")


def _register_jwt_errors() -> None:
    def _err(code: str, msg: str, status: int):
        return jsonify({"error": {"code": code, "message": msg}}), status

    jwt.token_in_blocklist_loader(lambda h, p: esta_revocado(p["jti"]))
    jwt.revoked_token_loader(lambda h, p: _err("TOKEN_REVOCADO", "Sesión cerrada.", 401))
    jwt.unauthorized_loader(lambda r: _err("NO_AUTENTICADO", "Falta el token de acceso.", 401))
    jwt.invalid_token_loader(lambda r: _err("TOKEN_INVALIDO", "Token inválido.", 401))
    jwt.expired_token_loader(lambda h, p: _err("TOKEN_EXPIRADO", "La sesión expiró.", 401))

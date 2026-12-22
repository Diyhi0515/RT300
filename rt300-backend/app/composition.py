"""Composition root: único lugar donde se eligen las implementaciones concretas y se inyectan.

Los routes piden aquí el servicio ya armado; los services solo conocen puertos (Protocol).
"""
from __future__ import annotations

from flask import current_app

from .core.acceso import exigir_local
from .core.db import SqlUnitOfWork, get_db
from .core.errors import NotFound
from .domain.uow import UnitOfWork
from .integrations.comandas.base import ComandasGateway
from .modules.auth.repository import SqlAuthRepository
from .modules.auth.service import AuthService, PoliticaRoles
from .modules.auth.tokens import EmisorTokens
from .modules.clientes.repository import SqlClientesRepository
from .modules.clientes.service import ClientesService
from .modules.comandas.administrar import AdministrarComandasService
from .modules.comandas.armar import ArmarComandaService
from .modules.comandas.bloqueo_autorizador import BloqueoAutorizador
from .modules.comandas.catalogo_menu import CatalogoDesdeMenu
from .modules.comandas.guardar import GuardarComandaService
from .modules.comandas.repository import SqlComandasRepository
from .modules.cuentas.repository import SqlCuentasRepository
from .modules.cuentas.service import CuentasService
from .modules.menu.administrar_imagenes import ImagenesPlatosService
from .modules.menu.almacen_imagenes import AlmacenImagenes
from .modules.menu.cache import MenuRepoConCache
from .modules.menu.repository import SqlMenuRepository
from .modules.menu.service import MenuService
from .modules.negocio.ajustes import AjustesSqlite
from .modules.negocio.repository import SqlNegocioRepository
from .modules.negocio.service import NegocioService
from .modules.salon.repository import SqlSalonRepository
from .modules.salon.service import SalonService


def _uow() -> UnitOfWork:
    return SqlUnitOfWork(get_db())


def _gateway() -> ComandasGateway:
    return current_app.extensions["comandas_gateway"]


def auth_service() -> AuthService:
    cfg = current_app.config["APP_CONFIG"]
    return AuthService(SqlAuthRepository(get_db()), PoliticaRoles(cfg.admin_users, cfg.cajero_users))


def emisor_tokens() -> EmisorTokens:
    return EmisorTokens()


def salon_service() -> SalonService:
    return SalonService(SqlSalonRepository(get_db()), _uow())


def negocio_service() -> NegocioService:
    cfg = current_app.config["APP_CONFIG"]
    return NegocioService(SqlNegocioRepository(get_db()), AjustesSqlite(cfg.ajustes_db))


def clientes_service() -> ClientesService:
    return ClientesService(SqlClientesRepository(get_db()), _uow())


def menu_service() -> MenuService:
    return MenuService(MenuRepoConCache(SqlMenuRepository(get_db()), current_app.extensions["cache_menu"]))


def contexto_precio_cuenta(usuario, folio: int, cuenta: int):
    repo = SqlComandasRepository(get_db())
    exigir_local(usuario, repo.local_de_folio(folio))
    if not repo.cuenta_abierta(folio, cuenta):
        raise NotFound("La cuenta no está abierta.", "CUENTA_NO_ABIERTA")
    return repo.contexto_precios(folio, cuenta, usuario.cloc)


def imagenes_platos_service() -> ImagenesPlatosService:
    repo = SqlMenuRepository(get_db())
    cache = MenuRepoConCache(repo, current_app.extensions["cache_menu"])
    almacen = AlmacenImagenes(current_app.config["APP_CONFIG"].imagenes_subidas_dir)
    return ImagenesPlatosService(repo, _uow(), almacen, cache.invalidar)


def guardar_comanda_service() -> GuardarComandaService:
    return GuardarComandaService(SqlComandasRepository(get_db()), _uow(), _gateway())


def armar_comanda_service() -> ArmarComandaService:
    repo = SqlComandasRepository(get_db())
    return ArmarComandaService(repo, CatalogoDesdeMenu(menu_service()), GuardarComandaService(repo, _uow(), _gateway()))


def administrar_comandas_service() -> AdministrarComandasService:
    bloqueo = BloqueoAutorizador(current_app.config["APP_CONFIG"].revocados_db)
    return AdministrarComandasService(SqlComandasRepository(get_db()), _uow(), _gateway(), bloqueo,
                                      exige_otro_autorizador=negocio_service().exige_otro_autorizador)


def cuentas_service() -> CuentasService:
    return CuentasService(SqlCuentasRepository(get_db()), _gateway())

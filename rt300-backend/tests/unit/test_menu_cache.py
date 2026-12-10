from app.core.cache import CacheTTL
from app.modules.menu.cache import MenuRepoConCache
from app.modules.menu.ports import Precio
from app.modules.menu.service import MenuService
from tests.unit.fakes import GARZON


class RepoMenuFalso:
    def __init__(self):
        self.llamadas: list[tuple] = []

    def _registrar(self, nombre, *args):
        self.llamadas.append((nombre, *args))
        return [{"n": len(self.llamadas)}]

    def secciones(self, cloc): return self._registrar("secciones", cloc)
    def subsecciones(self): return self._registrar("subsecciones")
    def platos(self, cloc, csme, cssm): return self._registrar("platos", cloc, csme, cssm)
    def extras(self, csme, cssm): return self._registrar("extras", csme, cssm)
    def precio(self, cart, tent, entg): return self._registrar("precio", cart, tent, entg)
    def insumos_de(self, carts): return self._registrar("insumos_de", tuple(carts))
    def tipo_cambio_venta(self): return self._registrar("tipo_cambio_venta")


def armar(ttl=60):
    interno = RepoMenuFalso()
    return MenuRepoConCache(interno, CacheTTL(ttl)), interno


def test_las_lecturas_del_menu_se_guardan():
    repo, interno = armar()
    assert repo.secciones(2) is repo.secciones(2)
    repo.platos(2, 8, 0)
    repo.platos(2, 8, 0)
    assert interno.llamadas == [("secciones", 2), ("platos", 2, 8, 0)]


def test_cada_local_y_seccion_tiene_su_propia_entrada():
    repo, interno = armar()
    repo.secciones(2)
    repo.secciones(3)
    repo.platos(2, 8, 0)
    repo.platos(2, 8, 5)
    assert len(interno.llamadas) == 4


def test_lo_que_cambia_con_cada_venta_nunca_se_guarda():
    repo, interno = armar()
    for _ in range(3):
        repo.precio("A1", 0, 0)
        repo.insumos_de(["A1"])
        repo.tipo_cambio_venta()
    assert len(interno.llamadas) == 9


def test_sin_cache_cuando_el_ttl_es_cero():
    repo, interno = armar(ttl=0)
    repo.secciones(2)
    repo.secciones(2)
    assert len(interno.llamadas) == 2


def test_menu_de_cuenta_y_ficha_de_cobro_coinciden_con_lista_y_conversion(monkeypatch):
    class RepoPrecios:
        def platos(self, cloc, csme, cssm, *, precio_cuenta):
            assert precio_cuenta == (1, 2, 3)
            return [{"cart": "A1", "pvta": 4, "moneda_origen": 2}]

        def precio(self, cart, tent, entg):
            assert (tent, entg) == (1, 2)
            return Precio(lista={0: 10, 3: 4}, moneda=2)

        def extras(self, csme, cssm):
            return [{"cart": "E1", "impt": 2, "cmon": 2}]

        def tipo_cambio_venta(self):
            return 7

    menu = MenuService(RepoPrecios())
    monkeypatch.setattr(menu, "_alb", lambda cart: cart)
    monkeypatch.setattr(menu, "_ficha", lambda u, alb, pvta, cpxc: {"pvta": pvta})
    plato = menu.platos_de_cuenta(GARZON, 1, 0, 1, 2, 3)[0]
    assert plato["pvta"] == menu.datos_plato(GARZON, "A1", 2, 1, 3, "N")["pvta"] == 28
    extra = menu.extras_de_cuenta(GARZON, 1, 0)[0]
    assert extra["impt"] == menu.datos_extra(GARZON, "E1", 2, 2, "N")["pvta"] == 14

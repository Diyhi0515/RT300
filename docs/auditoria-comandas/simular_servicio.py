import json
import time

from wsgi import app
from app.core.errors import GatewayError
from app.integrations.comandas.base import ResultadoGateway


class Servicio:
    def __init__(self, modo, espera=0):
        self.modo, self.espera, self.llamadas = modo, espera, []

    def alta_comanda(self, req):
        self.llamadas.append(req.ntra)
        if self.espera:
            time.sleep(self.espera)
        if self.modo == "caido":
            raise GatewayError("El servicio de comandas no responde.")
        if self.modo == "rechaza":
            return ResultadoGateway(False, 0, "Cuenta bloqueada en el servicio", 0)
        if self.modo == "excepcion":
            raise RuntimeError("fallo inesperado")
        return ResultadoGateway(True, 777, "OK", 777)


cliente = app.test_client()
sesion = cliente.post("/api/v1/auth/login", json={"usuario": "GP1", "clave": "123456"},
                      headers={"X-Requested-With": "rt300"}).get_json()
cab = {"Authorization": "Bearer " + sesion["access_token"], "X-Requested-With": "rt300"}
ruta = "/api/v1/folios/252535/cuentas/1/comandas"
cuerpo = {"glos": "AUDITORIA-RT300", "items": [{"cart": "01001", "cant": 1, "glos": "SIMULACION"}]}


def filas(ntmp):
    from sqlalchemy import text
    with app.app_context():
        from app.extensions import db
    return None


def ejecutar(nombre, servicio):
    app.extensions["comandas_gateway"] = servicio
    t0 = time.time()
    r = cliente.post(ruta, json=cuerpo, headers=cab)
    seg = round(time.time() - t0, 1)
    print(f"{nombre:34} HTTP {r.status_code} en {seg}s -> {json.dumps(r.get_json(), ensure_ascii=False)[:230]}")
    return r


a = ejecutar("S1 servicio caído", Servicio("caido"))
ntmp = None
msg = a.get_json()["error"]["message"]
import re
m = re.search(r"transacci[oó]n (\d+)", msg)
ntmp = int(m.group(1)) if m else None
print("   número de transacción en el mensaje:", ntmp)
b = ejecutar("S2 servicio rechaza la comanda", Servicio("rechaza"))
c = ejecutar("S3 error inesperado del servicio", Servicio("excepcion"))
d = ejecutar("S4 servicio lento (25 s, el front espera 20)", Servicio("ok", espera=25))
if ntmp:
    ok = Servicio("ok")
    app.extensions["comandas_gateway"] = ok
    r = cliente.post(f"/api/v1/comandas/{ntmp}/reintentar", json={"nfol": 252535, "ncta": 1, "glos": ""}, headers=cab)
    print(f"{'S5 reintentar la transacción de S1':34} HTTP {r.status_code} -> {r.get_json()}")
    r2 = cliente.post(f"/api/v1/comandas/{ntmp}/reintentar", json={"nfol": 252535, "ncta": 1, "glos": ""}, headers=cab)
    print(f"{'S6 reintentar otra vez la misma':34} HTTP {r2.status_code} -> {r2.get_json()}  llamadas al servicio: {ok.llamadas}")

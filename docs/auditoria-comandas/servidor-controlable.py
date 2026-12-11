import time
from pathlib import Path

from waitress import serve

from wsgi import app
from app.core.errors import GatewayError
from app.integrations.comandas.base import ResultadoGateway

ARCHIVO = Path("/auditoria/modo.txt")
LLAMADAS = Path("/auditoria/llamadas.log")


class Controlable:
    def _modo(self):
        try:
            return ARCHIVO.read_text().strip() or "ok"
        except OSError:
            return "ok"

    def _registrar(self, nombre, req):
        with LLAMADAS.open("a") as f:
            f.write(f"{time.strftime('%H:%M:%S')} {nombre} ntra={getattr(req, 'ntra', '?')}\n")

    def alta_comanda(self, req):
        self._registrar("alta", req)
        modo = self._modo()
        if modo.startswith("lento:"):
            time.sleep(float(modo.split(":")[1]))
        elif modo.startswith("lento-caido:"):
            time.sleep(float(modo.split(":")[1]))
            raise GatewayError("El servicio de comandas no responde.")
        elif modo == "caido":
            raise GatewayError("El servicio de comandas no responde.")
        elif modo == "rechaza":
            return ResultadoGateway(False, 0, "Cuenta bloqueada en el servicio", 0)
        elif modo == "error":
            raise RuntimeError("fallo inesperado")
        return ResultadoGateway(True, 777, "OK", 777)

    def eliminar_comanda(self, req):
        self._registrar("eliminar", req)
        return ResultadoGateway(True, 1, "OK", 1)

    def reimprimir_comanda(self, req):
        self._registrar("reimprimir", req)
        return ResultadoGateway(True, 1, "OK", 1)

    def estado_cuenta(self, req):
        return ResultadoGateway(True, 100, "OK", 100)


app.extensions["comandas_gateway"] = Controlable()
serve(app, host="0.0.0.0", port=5000, threads=8)

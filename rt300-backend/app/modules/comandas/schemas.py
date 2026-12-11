"""Entradas de comandas. Los nombres de campo internos siguen a las columnas de las tablas temporales del
sistema anterior (rtcda, rttac, rttco, rtcia, rtcic) para que los dueños los reconozcan."""
from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field, model_validator

from ...core.respuesta import Salida

Escalar = str | int | float | None


class _Base(BaseModel):
    model_config = ConfigDict(extra="ignore", str_strip_whitespace=True)


class DetalleComanda(_Base):  # rttmp tipo 1 (rtcda)
    cart: str = Field(min_length=1, max_length=30)
    desc: str = ""
    cant: float = Field(gt=0)
    pvta: float = Field(ge=0)
    item: int = Field(ge=1)
    impt: float = Field(ge=0)
    tcam: Escalar = None
    glos: Escalar = None
    cmon: int
    ccpd: Escalar = None
    iteo: Escalar = None
    tipo: Escalar = None


class TextoItem(_Base):  # tipo 2 (rttac)
    rttacitem: int
    rttaccart: str
    rttacpref: int
    rttaccorr: int
    rttactext: Escalar = None


class TextoComanda(_Base):  # tipo 3 (rttco)
    rttcopref: int
    rttcocorr: int


class InsumoItem(_Base):  # tipo 4 (rtcia)
    rtciancom: int = 0
    rtciaitem: int
    rtciacart: str
    rtciacins: str
    rtciacant: float
    rtciamdcg: Escalar = None
    rtciaccpd: Escalar = 0
    rtciadesc: Escalar = None
    cinsorigen: Escalar = None
    descorigen: Escalar = None
    quitado: Escalar = None
    rtciacost: float = 0
    rtciacanp: float = 0
    rtciacanm: float = 0
    rtciaoimp: Escalar = 0


class ComponenteInsumo(_Base):  # tipo 5 (rtcic)
    rtcicncom: int = 0
    rtcicitem: int
    rtciccart: str
    rtciccins: str
    rtciccinc: str
    rtciccant: float
    rtcicmdcg: Escalar = None
    rtcicoimp: Escalar = 0
    rtcicdesc: Escalar = None
    cincorigen: Escalar = None
    descorigen: Escalar = None
    quitado: Escalar = None
    rtciccost: float = 0
    rtciccanp: float = 0
    rtciccanm: float = 0


class GuardarComandaIn(_Base):
    nfol: int = Field(ge=1)
    ncta: int = Field(ge=1)
    glos: str = Field(default="", max_length=200)
    rtcda: list[DetalleComanda] = Field(min_length=1, max_length=300)
    rttac: list[TextoItem] = []
    rttco: list[TextoComanda] = []
    rtcia: list[InsumoItem] = []
    rtcic: list[ComponenteInsumo] = []


class TextoRef(_Base):
    """Un texto predefinido (rttxt): el texto en sí lo pone el servidor."""

    pref: int
    corr: int = Field(ge=1)


class AjusteInsumo(_Base):
    """Cambio sobre un insumo del plato: quitarlo o reemplazarlo por uno de sus alternativos (rtial)."""

    cins: str = Field(min_length=1, max_length=30)
    quitar: bool = False
    alternativo: str | None = Field(default=None, max_length=30)

    @model_validator(mode="after")
    def _una_sola_accion(self) -> AjusteInsumo:
        if self.quitar == (self.alternativo is not None):
            raise ValueError("Indique quitar el insumo o un alternativo, no ambos ni ninguno.")
        return self


class ExtraIn(_Base):
    cart: str = Field(min_length=1, max_length=30)
    cant: int = Field(default=1, ge=1, le=99)
    precio_visto: float | None = Field(default=None, allow_inf_nan=False)


class ItemEnviarIn(_Base):
    """Lo que decide el garzón sobre un plato. El precio, los insumos y los textos salen de la base: aquí solo se eligen."""

    cart: str = Field(min_length=1, max_length=30)
    cant: int = Field(ge=1, le=99)
    precio_visto: float | None = Field(default=None, allow_inf_nan=False)
    glos: str = Field(default="", max_length=100)
    ccpd: int | None = Field(default=None, description="Centro de producción alterno; si no se envía, el del local")
    textos: list[TextoRef] = Field(default_factory=list, max_length=20)
    insumos: list[AjusteInsumo] = Field(default_factory=list, max_length=50)
    extras: list[ExtraIn] = Field(default_factory=list, max_length=20)


class EnviarComandaIn(_Base):
    glos: str = Field(default="", max_length=200)
    items: list[ItemEnviarIn] = Field(min_length=1, max_length=100)
    textos: list[TextoRef] = Field(default_factory=list, max_length=20)


class ReintentarIn(_Base):
    nfol: int
    ncta: int
    glos: str = ""


class ItemComandaRef(_Base):
    ncom: int
    item: int


class EliminarComandaIn(_Base):
    nfol: int
    mesa: str
    uaut: str = Field(min_length=1, max_length=30)
    cont: str = Field(min_length=1, max_length=64)
    mtvo: int
    items: list[ItemComandaRef] = Field(min_length=1, max_length=300)


class ReimprimirComandaIn(_Base):
    nfol: int
    mesa: str
    uaut: str = Field(min_length=1, max_length=30)
    cont: str = Field(min_length=1, max_length=64)
    mtvo: int
    items: list[ItemComandaRef] = Field(min_length=1, max_length=300)


# ───────────── Salida ─────────────
class ComandaGuardadaOut(Salida):
    ntmp: int
    comanda: int | str | None = None


class ComandaCabeceraOut(Salida):
    ncom: int
    ncta: int | None = None
    cven: int | str | None = None
    nomb: str | None = None
    impt: float | None = None


class ComandaDetalleOut(Salida):
    ncom: int
    item: int
    ncta: int | None = None
    cart: str
    descripcion: str | None = None
    cant: float | None = None
    pvta: float | None = None


class MotivoOut(Salida):
    codigo: int
    descripcion: str | None = None


class MotivosOut(Salida):
    motivos: list[MotivoOut]


class AdministrarComandasOut(Salida):
    comandas: list[ComandaCabeceraOut]
    detalle: list[ComandaDetalleOut]
    motivos: list[MotivoOut]


class AccionComandaOut(Salida):
    ntmp: int
    resultado: int | str | None = None

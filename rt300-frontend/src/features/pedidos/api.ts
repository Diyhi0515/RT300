import { z } from 'zod'
import { ErrorApi, http } from '@/lib/http'
import {
  esquemaAccionComanda,
  esquemaComandaEnviada,
  esquemaCentros,
  esquemaComandasMesa,
  esquemaExtras,
  esquemaDetalleFolio,
  esquemaOcupacion,
  esquemaParametros,
  esquemaPlatos,
  esquemaRespuestaClientes,
  esquemaRespuestaMesas,
  esquemaSecciones,
} from './esquemas'
import {
  MAXIMO_CANTIDAD_PRODUCTO,
  MAXIMO_EXTRAS_PRODUCTO,
  MAXIMO_NOTA_PRODUCTO,
  MAXIMO_PRODUCTOS_COMANDA,
} from './limites'

const enRuta = (valor: string) => encodeURIComponent(valor)

export const obtenerParametros = async () => {
  const { data } = await http.get('/salon/parametros')
  return esquemaParametros.parse(data)
}

export const listarMesas = async () => {
  const { data } = await http.get('/salon/mesas')
  return esquemaRespuestaMesas.parse(data).mesas
}

export const obtenerDetalleFolio = async (folio: number) => {
  const { data } = await http.get(`/salon/folios/${folio}/detalle`)
  return esquemaDetalleFolio.parse(data).cuentas
}

export interface DatosOcupar {
  caco: number
  ccom: number
  ncta: number
}

export const ocuparMesa = async (mesa: string, datos: DatosOcupar) => {
  const { data } = await http.post(`/salon/mesas/${enRuta(mesa)}/ocupar`, datos)
  return esquemaOcupacion.parse(data)
}

export const habilitarMesa = async (mesa: string) => {
  await http.post(`/salon/mesas/${enRuta(mesa)}/habilitar`)
}

export interface DatosModificar {
  ccom: number
  ncta: number
}

export const modificarFolio = async (folio: number, datos: DatosModificar) => {
  await http.patch(`/salon/folios/${folio}`, datos)
}

export interface DatosActualizarCuenta {
  mesa: string
  cage: number
  nruc: string
  nomb: string
}

export const actualizarCuenta = async (
  folio: number,
  cuenta: number,
  datos: DatosActualizarCuenta,
) => {
  await http.put(`/folios/${folio}/cuentas/${cuenta}`, datos)
}

export const eliminarCuentas = async (folio: number, mesa: string, cuentas: number[]) => {
  if (cuentas.length === 1) {
    await http.delete(`/folios/${folio}/cuentas/${cuentas[0]}`, { params: { mesa } })
    return
  }
  await http.post(`/folios/${folio}/cuentas/eliminar`, { mesa, cuentas })
}

export const compactarCuentas = async (folio: number, mesa: string) => {
  await http.post(`/folios/${folio}/cuentas/compactar`, { mesa })
}

export interface FiltroClientes {
  nombre?: string
  codigo?: number
  documento?: string
}

export const buscarClientes = async (filtro: FiltroClientes) => {
  const { data } = await http.get('/clientes', { params: filtro })
  return esquemaRespuestaClientes.parse(data).clientes
}

export const listarSecciones = async () => {
  const { data } = await http.get('/menu/secciones')
  return esquemaSecciones.parse(data).secciones
}

export type CuentaPrecio = { folio: number; cuenta: number }

export const listarPlatos = async (seccion: number, subseccion: number, cuentaPrecio?: CuentaPrecio) => {
  const { data } = await http.get(`/menu/secciones/${seccion}/${subseccion}/platos`, { params: cuentaPrecio })
  return esquemaPlatos.parse(data).platos
}

export interface ItemEnvio {
  cart: string
  cant: number
  precio_visto?: number
  glos?: string
  ccpd?: number
  extras?: { cart: string; cant: number; precio_visto?: number }[]
}

export interface DatosEnvioComanda {
  glos: string
  items: ItemEnvio[]
}

const esquemaEnvioComanda = z.object({
  glos: z.string().max(200),
  items: z
    .array(
      z.object({
        cart: z.string().trim().min(1).max(30),
        cant: z.number().int().min(1).max(MAXIMO_CANTIDAD_PRODUCTO),
        precio_visto: z.number().optional(),
        glos: z.string().trim().max(MAXIMO_NOTA_PRODUCTO).optional(),
        ccpd: z.number().int().min(0).optional(),
        extras: z
          .array(
            z.object({
              cart: z.string().trim().min(1).max(30),
              cant: z.number().int().min(1).max(MAXIMO_CANTIDAD_PRODUCTO),
              precio_visto: z.number().optional(),
            }),
          )
          .max(MAXIMO_EXTRAS_PRODUCTO)
          .optional(),
      }),
    )
    .min(1)
    .max(MAXIMO_PRODUCTOS_COMANDA),
})

// El SOAP puede esperar 30 s por el WSDL y otros 30 s por la operación.
const TIEMPO_ENVIO_COMANDA_MS = 75_000

const registroIntentoComanda = (folio: number, cuenta: number) => `rt300-intento-comanda:${folio}:${cuenta}`

export const hayIntentoComanda = (folio: number, cuenta: number) =>
  sessionStorage.getItem(registroIntentoComanda(folio, cuenta)) !== null

const esquemaEstadoIntento = z.discriminatedUnion('estado', [
  z.object({ estado: z.literal('sin_registro') }),
  z.object({ estado: z.literal('sin_confirmar') }),
  z.object({ estado: z.literal('registrada'), resultado: esquemaComandaEnviada }),
])

export const consultarIntentoComanda = async (folio: number, cuenta: number) => {
  const registro = registroIntentoComanda(folio, cuenta)
  const clave = sessionStorage.getItem(registro)
  if (!clave) return { estado: 'sin_registro' } as const
  const { data } = await http.get(`/folios/${folio}/cuentas/${cuenta}/comandas/intento`, {
    headers: { 'Idempotency-Key': clave },
  })
  const estado = esquemaEstadoIntento.parse(data)
  if (estado.estado === 'registrada' && sessionStorage.getItem(registro) === clave) {
    sessionStorage.removeItem(registro)
  }
  return estado
}

export const descartarIntentoComanda = async (folio: number, cuenta: number) => {
  const registro = registroIntentoComanda(folio, cuenta)
  const clave = sessionStorage.getItem(registro)
  if (!clave) return
  await http.post(`/folios/${folio}/cuentas/${cuenta}/comandas/intento/descartar`, null, {
    headers: { 'Idempotency-Key': clave },
  })
  if (sessionStorage.getItem(registro) === clave) sessionStorage.removeItem(registro)
}

export const enviarComanda = async (folio: number, cuenta: number, datos: DatosEnvioComanda) => {
  const cuerpo = esquemaEnvioComanda.parse(datos)
  const registro = registroIntentoComanda(folio, cuenta)
  let clave = sessionStorage.getItem(registro)
  if (!clave) {
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    clave = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
    sessionStorage.setItem(registro, clave)
  }
  const resultado = await http.post(`/folios/${folio}/cuentas/${cuenta}/comandas`, cuerpo, {
    headers: { 'Idempotency-Key': clave },
    timeout: TIEMPO_ENVIO_COMANDA_MS,
  }).then(({ data }) => esquemaComandaEnviada.parse(data)).catch((error: unknown) => {
    const definitivo = error instanceof ErrorApi && error.code !== 'COMANDA_PENDIENTE' &&
      ![0, 502, 504].includes(error.status)
    if (definitivo) {
      sessionStorage.removeItem(registro)
      throw error
    }
    throw new ErrorApi(
      error instanceof ErrorApi ? error.status : 0,
      'COMANDA_RESULTADO_INCIERTO',
      'No pudimos confirmar si la comanda se registró. Revisa las comandas de la mesa antes de volver a registrar.',
      error instanceof ErrorApi ? error.requestId : undefined,
    )
  })
  sessionStorage.removeItem(registro)
  return resultado
}

export interface DatosImprimir {
  mesa: string
  cven: string
  caco: string
}

export const imprimirCuenta = async (folio: number, cuenta: number, datos: DatosImprimir) => {
  await http.post(`/folios/${folio}/cuentas/${cuenta}/imprimir`, datos)
}

export const listarComandasMesa = async (folio: number, mesa: string) => {
  try {
    const { data } = await http.get(`/folios/${folio}/comandas`, { params: { mesa } })
    return esquemaComandasMesa.parse(data)
  } catch (error) {
    if (error instanceof ErrorApi && error.code === 'SIN_COMANDAS') {
      return esquemaComandasMesa.parse({ comandas: [], detalle: [], motivos: [] })
    }
    throw error
  }
}

export interface ReferenciaItemComanda {
  ncom: number
  item: number
}

export interface DatosReimprimirComandas {
  nfol: number
  mesa: string
  items: ReferenciaItemComanda[]
}

/** Eliminar, a diferencia de reimprimir, pide usuario y clave de un autorizador y un motivo. */
export interface DatosEliminarComandas extends DatosReimprimirComandas {
  uaut: string
  cont: string
  mtvo: number
}

export const reimprimirComandas = async (datos: DatosReimprimirComandas) => {
  const { data } = await http.post('/comandas/reimprimir', datos)
  return esquemaAccionComanda.parse(data)
}

export const eliminarComandas = async (datos: DatosEliminarComandas) => {
  const { data } = await http.post('/comandas/eliminar', datos)
  return esquemaAccionComanda.parse(data)
}

export const listarExtras = async (seccion: number, subseccion: number, cuentaPrecio?: CuentaPrecio) => {
  const { data } = await http.get(`/menu/secciones/${seccion}/${subseccion}/extras`, { params: cuentaPrecio })
  return esquemaExtras.parse(data).extras
}

export const listarCentros = async (cart: string) => {
  const { data } = await http.get(`/menu/platos/${enRuta(cart)}/centros-produccion`)
  return esquemaCentros.parse(data).centros
}

export const obtenerModoImpresion = async () => {
  const { data } = await http.get('/health')
  return z.object({ impresion: z.enum(['simulada', 'real']) }).parse(data).impresion
}

const respuestaImagen = z.object({ cart: z.string(), imagen: z.string() })

export const reemplazarImagenPlato = async (cart: string, archivo: File) => {
  const formulario = new FormData()
  formulario.append('imagen', archivo)
  const { data } = await http.put(`/menu/platos/${enRuta(cart)}/imagen`, formulario, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60_000,
  })
  return respuestaImagen.parse(data)
}

export const eliminarImagenPlato = async (cart: string) => {
  const { data } = await http.post(`/menu/platos/${enRuta(cart)}/imagen/eliminar`)
  return respuestaImagen.parse(data)
}

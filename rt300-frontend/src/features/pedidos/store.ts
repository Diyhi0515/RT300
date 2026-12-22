import { create } from 'zustand'
import { useSesion } from '@/features/auth'

interface EstadoPedidos {
  areaId: string | null
  seleccionada: string | null
  cuentaActiva: number | null
  aperturas: number
  /** Última apertura cuya hoja cerró el usuario; vive aquí para recordarlo al volver a Pedidos. */
  cerradaEn: number
  cerrarHoja: () => void
  elegirArea: (id: string) => void
  seleccionar: (codigo: string | null) => void
  marcar: (codigo: string) => void
  abrirCuenta: (numero: number | null) => void
  mostrarMesa: (codigo: string, areaId: string) => void
}

const estadoInicial = () => ({
  areaId: null,
  seleccionada: null,
  cuentaActiva: null,
  aperturas: 0,
  cerradaEn: 0,
})

export const usePedidos = create<EstadoPedidos>((set, get) => ({
  ...estadoInicial(),
  elegirArea: (id) => set({ areaId: id, seleccionada: null, cuentaActiva: null }),
  seleccionar: (codigo) =>
    set({
      seleccionada: codigo,
      cuentaActiva: null,
      aperturas: codigo ? get().aperturas + 1 : get().aperturas,
    }),
  cerrarHoja: () => set({ cerradaEn: get().aperturas }),
  marcar: (codigo) => set({ seleccionada: codigo, cuentaActiva: null }),
  abrirCuenta: (numero) => set({ cuentaActiva: numero }),
  mostrarMesa: (codigo, areaId) =>
    set({ areaId, seleccionada: codigo, cuentaActiva: null, aperturas: get().aperturas + 1 }),
}))

useSesion.subscribe((estado, previo) => {
  if (previo.perfil && !estado.perfil) usePedidos.setState(estadoInicial())
})

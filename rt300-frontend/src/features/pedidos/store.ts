import { create } from 'zustand'
import { useSesion } from '@/features/auth'

interface EstadoPedidos {
  areaId: string | null
  seleccionada: string | null
  cuentaActiva: number | null
  aperturas: number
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
  marcar: (codigo) => set({ seleccionada: codigo, cuentaActiva: null }),
  abrirCuenta: (numero) => set({ cuentaActiva: numero }),
  mostrarMesa: (codigo, areaId) =>
    set({ areaId, seleccionada: codigo, cuentaActiva: null, aperturas: get().aperturas + 1 }),
}))

useSesion.subscribe((estado, previo) => {
  if (previo.perfil && !estado.perfil) usePedidos.setState(estadoInicial())
})

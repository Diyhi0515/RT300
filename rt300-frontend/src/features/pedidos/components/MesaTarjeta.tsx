import { useRef, type PointerEvent } from 'react'
import { Armchair, ReceiptText, Users } from 'lucide-react'
import { vibrar } from '@/lib/vibrar'
import { formatoMonedaEntera } from '@/features/salon/formato'
import { totalMesa } from '../calculos'
import type { EstadoMesaPlano, MesaPlano } from '../types'

interface MesaTarjetaProps {
  mesa: MesaPlano
  seleccionada: boolean
  indice: number
  alElegir: (codigo: string) => void
  alMarcar?: (codigo: string) => void
}

const ESPERA_PULSACION_LARGA_MS = 450
const MOVIMIENTO_MAXIMO_PX = 10

const ESTILO: Record<
  EstadoMesaPlano,
  { etiqueta: string; fondo: string; numero: string; insignia: string }
> = {
  libre: {
    etiqueta: 'Libre',
    fondo: 'border-success/35 bg-success/10 hover:border-success/70',
    numero: 'text-success',
    insignia: 'bg-success text-white dark:text-[#04140f]',
  },
  ocupada: {
    etiqueta: 'Ocupada',
    fondo: 'border-club-pc/40 bg-club-pc/10 hover:border-club-pc/80',
    numero: 'text-fg',
    insignia: 'bg-club-pc text-white',
  },
}

export function MesaTarjeta({ mesa, seleccionada, indice, alElegir, alMarcar }: MesaTarjetaProps) {
  const estilo = ESTILO[mesa.estado]
  const ocupada = mesa.estado === 'ocupada'
  const temporizador = useRef<number | null>(null)
  const inicio = useRef<{ x: number; y: number } | null>(null)
  const pulsacionLarga = useRef(false)

  const cancelarEspera = () => {
    if (temporizador.current !== null) window.clearTimeout(temporizador.current)
    temporizador.current = null
    inicio.current = null
  }

  const empezarEspera = (e: PointerEvent<HTMLButtonElement>) => {
    if (!alMarcar || (e.pointerType === 'mouse' && e.button !== 0)) return
    pulsacionLarga.current = false
    inicio.current = { x: e.clientX, y: e.clientY }
    temporizador.current = window.setTimeout(() => {
      temporizador.current = null
      pulsacionLarga.current = true
      vibrar('toque')
      alMarcar(mesa.codigo)
    }, ESPERA_PULSACION_LARGA_MS)
  }

  const vigilarMovimiento = (e: PointerEvent<HTMLButtonElement>) => {
    if (!inicio.current) return
    const dx = e.clientX - inicio.current.x
    const dy = e.clientY - inicio.current.y
    if (Math.hypot(dx, dy) > MOVIMIENTO_MAXIMO_PX) cancelarEspera()
  }

  const alPulsar = () => {
    if (pulsacionLarga.current) {
      pulsacionLarga.current = false
      return
    }
    alElegir(mesa.codigo)
  }

  return (
    <button
      type="button"
      onClick={alPulsar}
      onPointerDown={empezarEspera}
      onPointerMove={vigilarMovimiento}
      onPointerUp={cancelarEspera}
      onPointerLeave={cancelarEspera}
      onPointerCancel={cancelarEspera}
      onContextMenu={(e) => {
        if (alMarcar) e.preventDefault()
      }}
      aria-pressed={seleccionada}
      aria-label={`Mesa ${mesa.codigo}, ${estilo.etiqueta}, ${mesa.capacidad} sillas`}
      style={{ animationDelay: `${Math.min(indice, 8) * 15}ms` }}
      className={`flex min-h-[112px] animate-[chip-in_0.16s_ease-out_both] cursor-pointer flex-col justify-between rounded-2xl border-2 p-3.5 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.97] short:min-h-[92px] short:p-2.5 ${
        seleccionada
          ? 'border-primary bg-primary/10 shadow-[0_10px_26px_rgba(43,83,184,.28)]'
          : estilo.fondo
      }`}
    >
      <span className="flex items-start justify-between gap-1.5">
        <strong
          className={`text-3xl font-extrabold leading-none tracking-tight tabular-nums short:text-2xl ${estilo.numero}`}
        >
          {mesa.codigo.slice(-2)}
        </strong>
        <span className="flex flex-wrap justify-end gap-1">
          {seleccionada && (
            <span className="rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
              Activa
            </span>
          )}
          <span
            className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${estilo.insignia}`}
          >
            {estilo.etiqueta}
          </span>
        </span>
      </span>

      {ocupada ? (
        <span className="mt-3 block space-y-1 short:mt-1.5">
          <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs text-muted">
            <span className="flex min-w-0 items-center gap-1">
              <Users className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">
                {mesa.comensales} {mesa.comensales === 1 ? 'comensal' : 'comensales'}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <ReceiptText className="size-3.5 shrink-0" aria-hidden />
              {mesa.numeroCuentas} {mesa.numeroCuentas === 1 ? 'cuenta' : 'cuentas'}
            </span>
          </span>
          <strong className="truncate text-sm font-extrabold tabular-nums text-fg">
            {formatoMonedaEntera(totalMesa(mesa))}
          </strong>
        </span>
      ) : (
        <span className="mt-3 flex items-center justify-between gap-2 text-xs text-muted short:mt-1.5">
          <span className="flex items-center gap-1.5">
            <Armchair className="size-4 shrink-0" aria-hidden />
            {mesa.capacidad} {mesa.capacidad === 1 ? 'silla' : 'sillas'}
          </span>
          <span className="font-semibold tracking-wide">{mesa.codigo}</span>
        </span>
      )}
    </button>
  )
}

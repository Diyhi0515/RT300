import { useCallback, useEffect, useRef, useState } from 'react'
import { ClipboardList } from 'lucide-react'
import { EncabezadoPagina } from '@/features/salon/components/EncabezadoPagina'
import { useMediaQuery } from '@/shared/hooks/useMediaQuery'
import { HojaInferior } from '@/shared/ui/HojaInferior'
import { MarcoPanel } from '@/shared/ui/MarcoPanel'
import { PanelMesa } from '../components/PanelMesa'
import { PlanoMesas } from '../components/PlanoMesas'
import { usePedidos } from '../store'

const ALTO_ENCABEZADO_MAXIMO = 140

export function PedidosPage() {
  const dockeado = useMediaQuery('(min-width: 768px)')
  const seleccionada = usePedidos((s) => s.seleccionada)
  const aperturas = usePedidos((s) => s.aperturas)
  const cerradaEn = usePedidos((s) => s.cerradaEn)
  const cerrarHoja = usePedidos((s) => s.cerrarHoja)
  const hojaAbierta = aperturas > cerradaEn
  const [, refrescar] = useState(0)
  const [compacto, setCompacto] = useState(false)
  const tinte = useRef<HTMLDivElement>(null)
  const alDesplazar = useCallback(
    (arriba: number, sobrante: number) =>
      setCompacto((actual) =>
        actual ? arriba > 2 : arriba > 8 && sobrante > ALTO_ENCABEZADO_MAXIMO,
      ),
    [],
  )

  useEffect(() => {
    const id = window.setInterval(() => refrescar((n) => n + 1), 30_000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="space-y-5 short:space-y-3">
      <div
        className={`md:h-[calc(var(--alto-app,100dvh)-var(--tope)-var(--pie))] md:[--pie:88px] md:[--tope:88px] escritorio:md:[--pie:18px] short:md:[--pie:76px] short:md:[--tope:72px] short:escritorio:md:[--pie:18px] ${
          dockeado && seleccionada
            ? 'gap-4 md:grid md:grid-rows-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_360px] lg:grid-cols-[minmax(0,1fr)_400px]'
            : ''
        }`}
      >
        <div className="min-w-0 space-y-5 short:space-y-3 md:flex md:h-full md:flex-col">
          <div
            className={`grid md:shrink-0 ${
              compacto
                ? 'md:-mb-5 md:grid-rows-[0fr] md:opacity-0 short:md:-mb-3'
                : 'grid-rows-[1fr]'
            }`}
          >
            <div className="min-h-0 overflow-hidden">
              <EncabezadoPagina titulo="Pedidos" icono={ClipboardList} />
            </div>
          </div>
          <PlanoMesas alDesplazar={alDesplazar} />
        </div>
        {dockeado && seleccionada && (
          <aside
            aria-label="Detalle de la mesa"
            className="relative h-full min-h-0 overflow-hidden rounded-3xl bg-surface shadow-[0_12px_32px_rgba(1,21,38,.08)]"
          >
            <div
              ref={tinte}
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-52 translate-y-[calc(var(--desp,0px)*-1)] bg-[radial-gradient(ellipse_130%_200px_at_0%_0%,rgba(43,83,184,0.26),rgba(43,83,184,0.12)_65%,rgba(43,83,184,0.06))] [mask-image:linear-gradient(to_bottom,#000_75%,transparent)] short:h-40 short:bg-[radial-gradient(ellipse_130%_154px_at_0%_0%,rgba(43,83,184,0.26),rgba(43,83,184,0.12)_65%,rgba(43,83,184,0.06))]"
            />
            <div
              onScroll={(e) =>
                tinte.current?.style.setProperty('--desp', `${e.currentTarget.scrollTop}px`)
              }
              className="relative h-full overflow-y-auto overscroll-contain rounded-3xl [scrollbar-color:color-mix(in_srgb,var(--color-club-pc)_55%,transparent)_transparent] [scrollbar-width:thin]"
            >
              <PanelMesa cerrable={!!seleccionada} tinte={false} />
            </div>
            <MarcoPanel />
          </aside>
        )}
      </div>

      {!dockeado && (
        <HojaInferior
          abierta={hojaAbierta && !!seleccionada}
          alCerrar={cerrarHoja}
          titulo="Detalle de la mesa"
        >
          <PanelMesa />
        </HojaInferior>
      )}
    </div>
  )
}

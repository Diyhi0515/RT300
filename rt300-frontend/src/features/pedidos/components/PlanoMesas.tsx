import type { KeyboardEvent, Ref } from 'react'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DoorOpen, LayoutGrid, Map as IconoPlano, MousePointerClick, Rows3 } from 'lucide-react'
import { LayoutGroup, MotionConfig } from 'motion/react'
import { useSesion } from '@/features/auth'
import { vibrar } from '@/lib/vibrar'
import { notificar } from '@/shared/avisos/almacen'
import { resumenMesas } from '../calculos'
import { useAreaActual, useHabilitarMesa, useMesas } from '../hooks'
import { usePedidos } from '../store'
import { ConfirmarAccion } from './ConfirmarAccion'
import { DesplegableArea } from './DesplegableArea'
import { estilosMesa, ordenEstados } from './estilosMesa'
import { MesaPlano } from './MesaPlano'
import { MesaTarjeta } from './MesaTarjeta'
import { useMediaQuery } from '@/shared/hooks/useMediaQuery'
import { CargadorDiferido } from '@/shared/ui/Cargador'
import { MarcoPanel } from '@/shared/ui/MarcoPanel'

type Vista = 'tarjetas' | 'plano'
type Filtro = 'todos' | 'libre' | 'ocupada' | 'seleccion'

const ANCHO_FILA_FILTROS_PX = 580
const SEPARACION_PX = 6
const CLAVE_VISTA = 'rt300-vista-mesas'

const leerVista = (): Vista => {
  try {
    return localStorage.getItem(CLAVE_VISTA) === 'plano' ? 'plano' : 'tarjetas'
  } catch {
    return 'tarjetas'
  }
}

const chip =
  'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition active:scale-95 hover:brightness-95'
const activo = 'outline-2 -outline-offset-2 outline-primary shadow-md shadow-primary/20'

const VISTAS: { valor: Vista; etiqueta: string; icono: typeof Rows3 }[] = [
  { valor: 'tarjetas', etiqueta: 'Tarjetas', icono: Rows3 },
  { valor: 'plano', etiqueta: 'Plano', icono: IconoPlano },
]

const PASOS_TECLA: Record<string, { x: number; y: number }> = {
  w: { x: 0, y: -1 },
  a: { x: -1, y: 0 },
  s: { x: 0, y: 1 },
  d: { x: 1, y: 0 },
  arrowup: { x: 0, y: -1 },
  arrowleft: { x: -1, y: 0 },
  arrowdown: { x: 0, y: 1 },
  arrowright: { x: 1, y: 0 },
}

function moverFocoConTeclas(e: KeyboardEvent<HTMLDivElement>) {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const paso = PASOS_TECLA[e.key.toLowerCase()]
  if (!paso) return
  const botones = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>(':scope > button'))
  const actual = botones.indexOf(e.target as HTMLButtonElement)
  if (actual < 0) return
  e.preventDefault()
  const columnas = getComputedStyle(e.currentTarget).gridTemplateColumns.split(' ').length
  botones[actual + paso.x + paso.y * columnas]?.focus()
}

interface PlanoMesasProps {
  alDesplazar?: (arriba: number, sobrante: number) => void
}

export const PlanoMesas = memo(function PlanoMesas({ alDesplazar }: PlanoMesasProps) {
  const consulta = useMesas()
  const mesas = useMemo(() => consulta.data ?? [], [consulta.data])
  const area = useAreaActual()
  const areaId = area?.id ?? ''
  const seleccionada = usePedidos((s) => s.seleccionada)
  const seleccionar = usePedidos((s) => s.seleccionar)
  const perfil = useSesion((s) => s.perfil)
  const [vista, setVista] = useState<Vista>(leerVista)
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [confirmandoHabilitar, setConfirmandoHabilitar] = useState(false)
  const habilitar = useHabilitarMesa()
  const grupoFiltros = useRef<HTMLDivElement>(null)
  const seccion = useRef<HTMLElement>(null)
  const grupoVista = useRef<HTMLDivElement>(null)
  const botonArriba = useRef<HTMLButtonElement>(null)
  const [estrecho, setEstrecho] = useState(false)
  const horizontal = useMediaQuery('(orientation: landscape)')
  const habilitarArriba = horizontal && estrecho

  const alinearHabilitar = useCallback(() => {
    const boton = botonArriba.current
    const vista = grupoVista.current
    const seleccion = grupoFiltros.current?.querySelector('[data-seleccion]')
    if (!boton || !vista || !seleccion) return
    const margen =
      seleccion.getBoundingClientRect().left - vista.getBoundingClientRect().right - SEPARACION_PX
    boton.style.marginLeft = `${Math.max(0, Math.round(margen))}px`
  }, [])

  useEffect(() => {
    const el = seccion.current
    if (!el) return
    const observador = new ResizeObserver(([entrada]) => {
      setEstrecho(entrada.contentRect.width < ANCHO_FILA_FILTROS_PX)
      alinearHabilitar()
    })
    observador.observe(el)
    if (grupoFiltros.current) observador.observe(grupoFiltros.current)
    return () => observador.disconnect()
  }, [alinearHabilitar])

  useEffect(() => {
    if (habilitarArriba) alinearHabilitar()
  }, [habilitarArriba, alinearHabilitar, mesas, filtro, seleccionada])

  useEffect(() => {
    grupoFiltros.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView?.({ inline: 'nearest', block: 'nearest', behavior: 'smooth' })
  }, [filtro, seleccionada])

  const delArea = useMemo(() => mesas.filter((m) => m.areaId === areaId), [mesas, areaId])
  const conteo = resumenMesas(delArea).conteo
  const seleccionadaEnArea = delArea.some((m) => m.codigo === seleccionada)
  const mesaElegida = delArea.find((m) => m.codigo === seleccionada)
  const puedeHabilitar = mesaElegida?.estado === 'ocupada'
  const habilitarElegida = async () => {
    if (!mesaElegida) return
    try {
      await habilitar.mutateAsync({ mesa: mesaElegida.codigo, folio: mesaElegida.folio })
    } catch {
      return
    }
    vibrar('exito')
    notificar.exito('La mesa quedó libre.', `Mesa ${mesaElegida.codigo} habilitada`)
  }
  const botonHabilitar = (clase: string, ref?: Ref<HTMLButtonElement>) => (
    <button
      ref={ref}
      type="button"
      disabled={!puedeHabilitar || habilitar.isPending}
      onClick={() => setConfirmandoHabilitar(true)}
      className={`${chip} border-danger/40 bg-danger/5 text-danger hover:border-danger disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:brightness-100 ${clase}`}
    >
      <DoorOpen className="size-3.5" aria-hidden />
      Habilitar mesa
    </button>
  )
  const visibles = useMemo(() => {
    if (filtro === 'todos') return delArea
    if (filtro === 'seleccion') return delArea.filter((m) => m.codigo === seleccionada)
    return delArea.filter((m) => m.estado === filtro)
  }, [delArea, filtro, seleccionada])

  const cambiarVista = (nueva: Vista) => {
    setVista(nueva)
    try {
      localStorage.setItem(CLAVE_VISTA, nueva)
    } catch {
      return
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={seccion}
        aria-label={`Mesas de ${area?.nombre ?? 'el área'}`}
        className="@container relative overflow-hidden rounded-3xl bg-surface shadow-[0_12px_32px_rgba(1,21,38,.06)] md:flex md:min-h-0 md:flex-1 md:flex-col"
      >
        <MarcoPanel />
        {vista === 'plano' && (
          <div className="pointer-events-none absolute inset-0">
            <div className="rejilla-fondo absolute inset-0 opacity-[0.07] dark:opacity-[0.1]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_0%,rgba(43,83,184,0.10),transparent_70%)]" />
          </div>
        )}

        <header className="relative space-y-3 px-4 pb-1 pt-4 md:shrink-0 short:space-y-2 short:pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2.5">
              <DesplegableArea local={perfil?.local ?? 'Local'} />
            </div>
            <div className="flex items-center gap-1.5">
              <div
                role="group"
                ref={grupoVista}
                aria-label="Vista de las mesas"
                className="flex rounded-xl border border-line bg-bg p-1"
              >
                {VISTAS.map(({ valor, etiqueta, icono: Icono }) => {
                  const activa = vista === valor
                  return (
                    <button
                      key={valor}
                      type="button"
                      aria-pressed={activa}
                      onClick={() => cambiarVista(valor)}
                      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition active:scale-95 ${
                        activa
                          ? 'bg-primary text-white shadow-md shadow-primary/30'
                          : 'text-muted hover:text-fg'
                      }`}
                    >
                      <Icono className="size-3.5" />
                      {etiqueta}
                    </button>
                  )
                })}
              </div>
              {habilitarArriba && botonHabilitar('', botonArriba)}
            </div>
          </div>
          <div
            ref={grupoFiltros}
            role="group"
            aria-label="Filtrar mesas"
            className={`flex flex-wrap gap-1.5 [&::-webkit-scrollbar]:hidden ${
              habilitarArriba
                ? ''
                : 'landscape:flex-nowrap landscape:-m-1 landscape:overflow-x-auto landscape:p-1 landscape:[scrollbar-width:none] landscape:[&>button]:shrink-0 landscape:[&>button]:whitespace-nowrap'
            }`}
          >
            <button
              type="button"
              aria-pressed={filtro === 'todos'}
              onClick={() => setFiltro('todos')}
              className={`${chip} border-line bg-bg text-fg ${filtro === 'todos' ? activo : ''}`}
            >
              <LayoutGrid className="size-3.5" aria-hidden />
              Todos
              <span className="tabular-nums opacity-80">({delArea.length})</span>
            </button>
            {ordenEstados.map((estado) => {
              const { etiqueta, icono: Icono, insignia } = estilosMesa[estado]
              return (
                <button
                  key={estado}
                  type="button"
                  aria-pressed={filtro === estado}
                  onClick={() => setFiltro(estado)}
                  className={`${chip} border-transparent ${insignia} ${filtro === estado ? activo : ''}`}
                >
                  <Icono className="size-3.5" aria-hidden />
                  {etiqueta}
                  <span className="tabular-nums opacity-80">({conteo[estado]})</span>
                </button>
              )
            })}
            <button
              type="button"
              data-seleccion
              aria-pressed={filtro === 'seleccion'}
              onClick={() => setFiltro('seleccion')}
              className={`${chip} border-amber-500 ${filtro === 'seleccion' ? 'outline-2 -outline-offset-2 outline-amber-500 shadow-md shadow-amber-500/25 bg-amber-500 text-[#2b1a00]' : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'}`}
            >
              <MousePointerClick className="size-3.5" aria-hidden />
              Selección
              {seleccionada && seleccionadaEnArea && (
                <span className="tabular-nums opacity-80">
                  ({seleccionada.match(/\d+$/)?.[0] ?? seleccionada})
                </span>
              )}
            </button>
            {!habilitarArriba && botonHabilitar('ml-auto')}
          </div>
        </header>

        <div
          onScroll={(e) => {
            const el = e.currentTarget
            alDesplazar?.(el.scrollTop, el.scrollHeight - el.clientHeight)
          }}
          className="relative md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:pb-[72px] escritorio:md:pb-0"
        >
          {consulta.isPending ? (
            <CargadorDiferido label="Cargando mesas..." className="relative py-16" />
          ) : consulta.isError ? (
            <p role="alert" className="relative px-4 pb-8 pt-6 text-center text-sm text-muted">
              No se pudieron cargar las mesas.{' '}
              <button
                type="button"
                onClick={() => void consulta.refetch()}
                className="cursor-pointer font-bold text-primary underline"
              >
                Reintentar
              </button>
            </p>
          ) : visibles.length === 0 ? (
            <p className="relative px-4 pb-8 pt-6 text-center text-sm text-muted">
              {filtro === 'seleccion'
                ? 'Aún no has elegido una mesa.'
                : filtro === 'libre'
                  ? 'No hay mesas libres.'
                  : filtro === 'ocupada'
                    ? 'No hay mesas ocupadas.'
                    : 'No hay mesas en esta área.'}{' '}
              {filtro !== 'todos' && (
                <button
                  type="button"
                  onClick={() => setFiltro('todos')}
                  className="cursor-pointer font-bold text-primary underline"
                >
                  Ver todas
                </button>
              )}
            </p>
          ) : vista === 'tarjetas' ? (
            <div
              key={`${areaId}-tarjetas`}
              onKeyDown={moverFocoConTeclas}
              className="relative grid animate-[fade_0.15s_ease-out] grid-cols-2 gap-2.5 p-3 @lg:grid-cols-3 @3xl:grid-cols-4 @5xl:grid-cols-5 sm:p-4"
            >
              {visibles.map((mesa, i) => (
                <MesaTarjeta
                  key={mesa.codigo}
                  mesa={mesa}
                  indice={i}
                  seleccionada={mesa.codigo === seleccionada}
                  alElegir={seleccionar}
                />
              ))}
            </div>
          ) : (
            <LayoutGroup>
              <div
                key={`${areaId}-plano`}
                onKeyDown={moverFocoConTeclas}
                className="relative grid grid-cols-3 gap-1.5 p-3 @md:grid-cols-4 @2xl:grid-cols-5 @4xl:grid-cols-6 @6xl:grid-cols-8 sm:gap-2 sm:p-4"
              >
                {visibles.map((mesa, i) => (
                  <MesaPlano
                    key={mesa.codigo}
                    mesa={mesa}
                    indice={i}
                    seleccionada={mesa.codigo === seleccionada}
                    alElegir={seleccionar}
                  />
                ))}
              </div>
            </LayoutGroup>
          )}
        </div>
        <ConfirmarAccion
          abierto={confirmandoHabilitar}
          peligro
          titulo="Habilitar la mesa"
          mensaje={`Se cerrará la mesa ${mesaElegida?.codigo ?? ''} y quedará libre. Solo se puede si no tiene comandas.`}
          textoConfirmar="Habilitar"
          alCancelar={() => setConfirmandoHabilitar(false)}
          alConfirmar={() => {
            setConfirmandoHabilitar(false)
            void habilitarElegida()
          }}
        />
      </section>
    </MotionConfig>
  )
})

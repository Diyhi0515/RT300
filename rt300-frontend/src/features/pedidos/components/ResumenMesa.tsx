import { useEffect, useState } from 'react'
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LayoutList,
  Pencil,
  Plus,
  Printer,
  ReceiptText,
  UtensilsCrossed,
} from 'lucide-react'
import { formatoMoneda, formatoNumero } from '@/features/salon/formato'
import { useNavigate } from 'react-router-dom'
import { vibrar } from '@/lib/vibrar'
import { notificar } from '@/shared/avisos/almacen'
import { estadoCuenta, totalCuenta } from '../calculos'
import {
  useActualizarCuenta,
  useCompactarCuentas,
  useEliminarCuentas,
  useImprimirCuenta,
  useModificarMesa,
  useModoImpresion,
} from '../hooks'
import { usePedidos } from '../store'
import type { DatosCuenta, MesaDetalle } from '../types'
import { MAXIMO_COMENSALES, MAXIMO_CUENTAS } from '../limites'
import { ComandasMesaModal } from './ComandasMesaModal'
import { VistaImpresionCuenta } from './VistaImpresionCuenta'
import { Contador } from './Contador'
import { TodasLasCuentas } from './TodasLasCuentas'

interface ResumenMesaProps {
  mesa: MesaDetalle
}

const COLUMNAS = 'grid-cols-[minmax(0,1fr)_2rem_3.6rem_4.2rem]'

const accion =
  'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-club-pc/40 bg-surface px-3 text-sm font-semibold transition hover:border-club-pc/80 hover:bg-primary/5 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 short:h-10'

const baldosa =
  'group flex min-h-[4.75rem] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-club-pc/40 bg-surface px-2 py-2.5 text-center text-xs font-bold leading-tight max-lg:portrait:min-h-0 max-lg:portrait:flex-row max-lg:portrait:justify-start max-lg:portrait:gap-2 max-lg:portrait:rounded-xl max-lg:portrait:px-2.5 max-lg:portrait:py-1.5 max-lg:portrait:text-left max-lg:portrait:text-[11px] transition hover:-translate-y-0.5 hover:border-club-pc/80 hover:bg-club-pc/5 hover:shadow-md active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:bg-surface disabled:hover:shadow-none short:min-h-0 short:flex-row short:justify-start short:gap-2 short:px-3 short:py-2 short:text-sm'

const iconoBaldosa =
  'grid size-8 max-lg:portrait:size-6 shrink-0 place-items-center rounded-lg bg-club-pc/10 text-club-primary transition group-hover:bg-club-pc group-hover:text-white group-disabled:group-hover:bg-club-pc/10 group-disabled:group-hover:text-club-primary short:size-7'

const CUENTAS_POR_PAGINA = 2

const foliosOrdenados = new Set<number>()

export function ResumenMesa({ mesa }: ResumenMesaProps) {
  const cuentaActiva = usePedidos((s) => s.cuentaActiva)
  const { abrirCuenta } = usePedidos.getState()
  const modificar = useModificarMesa()
  const actualizar = useActualizarCuenta()
  const eliminar = useEliminarCuentas()
  const compactar = useCompactarCuentas()
  const imprimir = useImprimirCuenta()
  const modoImpresion = useModoImpresion()
  const [vistaImpresa, setVistaImpresa] = useState(false)
  const navigate = useNavigate()
  const [editando, setEditando] = useState(false)
  const [verTodas, setVerTodas] = useState(false)
  const [verComandas, setVerComandas] = useState(false)
  const [comensales, setComensales] = useState(mesa.comensales)
  const [cuentas, setCuentas] = useState(mesa.cuentas.length)
  const [paginaManual, setPaginaManual] = useState<{ activo: number | undefined; pagina: number }>()

  const cuenta = mesa.cuentas.find((c) => c.numero === cuentaActiva) ?? mesa.cuentas[0]
  const numeroActivo = cuenta?.numero
  const trabajando = modificar.isPending || actualizar.isPending || eliminar.isPending

  const hayHuecos = [...mesa.cuentas]
    .sort((a, b) => a.numero - b.numero)
    .some((c, i) => c.numero !== i + 1)
  const { mutate: ordenar, isPending: ordenando } = compactar

  useEffect(() => {
    if (!hayHuecos || ordenando || foliosOrdenados.has(mesa.folio)) return
    foliosOrdenados.add(mesa.folio)
    ordenar({ folio: mesa.folio, mesa: mesa.codigo })
  }, [hayHuecos, ordenando, ordenar, mesa.folio, mesa.codigo])

  const indiceActivo = mesa.cuentas.findIndex((c) => c.numero === numeroActivo)
  const totalPaginas = Math.max(1, Math.ceil(mesa.cuentas.length / CUENTAS_POR_PAGINA))
  const paginaDelActivo = Math.max(0, Math.floor(indiceActivo / CUENTAS_POR_PAGINA))
  const paginaVisible = Math.min(
    paginaManual?.activo === numeroActivo ? paginaManual.pagina : paginaDelActivo,
    totalPaginas - 1,
  )
  const irAPagina = (pagina: number) => setPaginaManual({ activo: numeroActivo, pagina })
  const cuentasVisibles = mesa.cuentas.slice(
    paginaVisible * CUENTAS_POR_PAGINA,
    paginaVisible * CUENTAS_POR_PAGINA + CUENTAS_POR_PAGINA,
  )
  const botonPagina =
    'grid h-12 w-9 shrink-0 cursor-pointer place-items-center rounded-xl border-2 border-club-pc/40 text-club-primary transition hover:bg-club-pc/10 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent'

  const posicionUltimaConConsumo = mesa.cuentas.reduce(
    (ultima, c, i) => (c.lineas.length > 0 || c.liquidada ? i : ultima),
    -1,
  )
  const minimoCuentas = Math.max(1, posicionUltimaConConsumo + 1)
  const puedeAgregar = mesa.cuentas.length < mesa.comensales
  const puedeEliminar = (numero: number) => {
    const c = mesa.cuentas.find((x) => x.numero === numero)
    return mesa.cuentas.length > 1 && !!c && c.lineas.length === 0 && !c.liquidada
  }
  const totalActiva = cuenta ? totalCuenta(cuenta) : 0

  const cambiarMesa = async (totalCuentas: number, totalComensales: number) => {
    try {
      await modificar.mutateAsync({
        folio: mesa.folio,
        ccom: totalComensales,
        ncta: totalCuentas,
      })
      return true
    } catch {
      return false
    }
  }

  const guardarDatos = async () => {
    if (!(await cambiarMesa(cuentas, comensales))) return
    setEditando(false)
    vibrar('exito')
    notificar.exito('Se actualizaron los datos de la mesa.', `Mesa ${mesa.codigo}`)
  }

  const actualizarDatos = async (numero: number, datos: DatosCuenta) => {
    try {
      await actualizar.mutateAsync({
        folio: mesa.folio,
        cuenta: numero,
        mesa: mesa.codigo,
        cage: Number(datos.codigoCliente) || 0,
        nruc: datos.nit,
        nomb: datos.nombre,
      })
    } catch {
      return false
    }
    vibrar('exito')
    notificar.exito(`Se actualizó la cuenta ${numero}.`, `Mesa ${mesa.codigo}`)
    return true
  }

  const eliminarCuentas = async (numeros: number[]) => {
    try {
      await eliminar.mutateAsync({ folio: mesa.folio, mesa: mesa.codigo, cuentas: numeros })
    } catch {
      return false
    }
    if (cuentaActiva !== null && numeros.includes(cuentaActiva)) abrirCuenta(null)
    vibrar('exito')
    notificar.exito(
      numeros.length === 1
        ? `Se eliminó la cuenta ${numeros[0]}.`
        : `Se eliminaron ${numeros.length} cuentas.`,
      `Mesa ${mesa.codigo}`,
    )
    return true
  }

  const agregarCuenta = async () => {
    if (mesa.cuentas.length >= mesa.comensales) {
      notificar.advertencia(
        'No puede haber más cuentas que comensales. Aumenta los comensales en los datos de la mesa.',
        `Mesa ${mesa.codigo}`,
      )
      return
    }
    if (await cambiarMesa(mesa.cuentas.length + 1, mesa.comensales)) vibrar('toque')
  }

  const imprimirCuenta = async () => {
    if (!cuenta) return
    try {
      await imprimir.mutateAsync({
        folio: mesa.folio,
        cuenta: cuenta.numero,
        mesa: mesa.codigo,
        cven: String(mesa.codigoMozo ?? 0),
        caco: mesa.areaId,
      })
    } catch {
      return
    }
    if (modoImpresion.data === 'simulada') {
      notificar.advertencia(
        'El servidor está en modo de prueba y no manda nada a la impresora. Usa "Vista impresa" para imprimir desde este equipo.',
        `Mesa ${mesa.codigo}`,
      )
      return
    }
    vibrar('exito')
    notificar.exito(`Se envió a imprimir la cuenta ${cuenta.numero}.`, `Mesa ${mesa.codigo}`)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 px-5 pb-4 pt-5 short:gap-2.5 short:p-3">
      {editando ? (
        <div className="space-y-3 rounded-2xl border border-line p-3">
          <h4 className="text-sm font-bold text-primary">Datos de la mesa</h4>
          <Contador
            etiqueta="Comensales"
            valor={comensales}
            minimo={Math.max(1, cuentas)}
            maximo={MAXIMO_COMENSALES}
            alCambiar={setComensales}
          />
          <Contador
            etiqueta="Cuentas"
            detalle={`Mínimo ${minimoCuentas} por consumo existente. No pueden ser más que los comensales`}
            valor={cuentas}
            minimo={minimoCuentas}
            maximo={Math.max(minimoCuentas, Math.min(MAXIMO_CUENTAS, comensales))}
            alCambiar={setCuentas}
          />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={accion} onClick={() => setEditando(false)}>
              Cancelar
            </button>
            <button
              type="button"
              disabled={trabajando}
              onClick={() => void guardarDatos()}
              className="flex h-11 cursor-pointer items-center justify-center rounded-xl bg-club-pc text-sm font-bold text-white transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {modificar.isPending ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </div>
      ) : verTodas ? (
        <TodasLasCuentas
          cuentas={mesa.cuentas}
          activa={numeroActivo}
          puedeAgregar={puedeAgregar}
          puedeEliminar={puedeEliminar}
          alElegir={(numero) => {
            abrirCuenta(numero)
            setVerTodas(false)
          }}
          alActualizar={actualizarDatos}
          alEditarCuentas={() => navigate(`/pedidos/cuentas/${encodeURIComponent(mesa.codigo)}`)}
          alEliminar={eliminarCuentas}
          alAgregar={() => void agregarCuenta()}
          alVolver={() => setVerTodas(false)}
        />
      ) : (
        <>
          {(cuenta || mesa.cuentas.length > 1) && (
            <div className="-mb-3 -mt-3 flex items-center justify-between gap-2">
              <h4 className="min-w-0 truncate text-sm font-bold">
                {cuenta && (
                  <>
                    Cuenta {cuenta.numero}
                    <span className="font-medium text-muted"> · {cuenta.nombre}</span>
                  </>
                )}
              </h4>
              {mesa.cuentas.length > 1 && (
                <button
                  type="button"
                  onClick={() => setVerTodas(true)}
                  className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-club-primary transition hover:bg-club-pc/10 active:scale-95"
                >
                  <LayoutList className="size-3.5" aria-hidden />
                  Ver más cuentas
                </button>
              )}
            </div>
          )}
          {cuenta && (
            <>
              <div className="flex min-h-[9rem] flex-col overflow-hidden rounded-2xl border-2 border-primary/70 md:flex-1">
                <div
                  className={`grid ${COLUMNAS} items-center gap-x-2 overflow-hidden bg-club-pc/10 px-3 py-2 text-center text-[10px] [scrollbar-gutter:stable] font-extrabold uppercase tracking-wide text-club-primary`}
                >
                  <span>Descripción</span>
                  <span>Cant</span>
                  <span>P. unit</span>
                  <span>Total</span>
                </div>
                {cuenta.lineas.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-7 text-center short:py-4">
                    <UtensilsCrossed className="size-6 text-muted" aria-hidden />
                    <p className="text-sm text-muted">Esta cuenta todavía no tiene pedidos.</p>
                  </div>
                ) : (
                  <ul className="max-h-[min(34dvh,16rem)] divide-y-2 divide-club-pc/40 overflow-y-auto overscroll-contain [scrollbar-gutter:stable] md:max-h-none md:min-h-0 md:flex-1 short:max-h-[28dvh]">
                    {cuenta.lineas.map((l) => (
                      <li
                        key={l.id}
                        className={`grid ${COLUMNAS} items-center gap-x-2 px-3 py-2.5 text-sm`}
                      >
                        <span className="min-w-0">
                          <strong className="block font-semibold leading-tight">{l.nombre}</strong>
                          {l.nota && (
                            <small className="mt-0.5 block text-[11px] font-medium leading-tight text-club-secondary">
                              {l.nota}
                            </small>
                          )}
                        </span>
                        <span className="text-center font-extrabold tabular-nums">
                          {l.cantidad}
                        </span>
                        <span className="text-center tabular-nums text-muted">
                          {formatoNumero(l.precio)}
                        </span>
                        <span className="text-center font-extrabold tabular-nums">
                          {formatoNumero(l.cantidad * l.precio)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-stretch gap-2">
                <button
                  type="button"
                  disabled={cuenta.liquidada}
                  onClick={() =>
                    navigate(`/pedidos/comanda/${encodeURIComponent(mesa.codigo)}/${cuenta.numero}`)
                  }
                  className="shrink-0 cursor-pointer whitespace-nowrap rounded-2xl bg-gradient-to-r from-club-pc to-club-tertiary px-4 text-sm font-bold text-white max-sm:rounded-xl max-sm:px-2.5 max-sm:text-[11px] md:max-lg:px-3 shadow-[0_10px_24px_rgba(43,83,184,.35)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                >
                  Nueva comanda
                </button>
                <div className="relative min-w-0 flex-1 overflow-hidden rounded-2xl bg-gradient-to-br from-club-pc to-club-tertiary p-4 text-white max-sm:rounded-xl max-sm:px-2.5 max-sm:py-1.5 md:max-lg:p-3 shadow-[0_14px_30px_rgba(43,83,184,.4)] short:px-3 short:py-2">
                  <div className="relative flex items-center justify-between gap-3">
                    <p className="text-sm short:text-xs max-sm:text-[10px] md:max-lg:text-[11px] font-extrabold uppercase tracking-wider text-white">
                      Total
                    </p>
                    <strong className="whitespace-nowrap text-sm font-extrabold leading-none tracking-wider tabular-nums short:text-xs max-sm:text-[10px] md:max-lg:text-[11px]">
                      {formatoMoneda(totalActiva)}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Cuentas anteriores"
                  disabled={paginaVisible === 0}
                  onClick={() => irAPagina(paginaVisible - 1)}
                  className={botonPagina}
                >
                  <ChevronLeft className="size-4" />
                </button>
                <div
                  role="tablist"
                  aria-label="Cuentas de la mesa"
                  className="grid min-w-0 flex-1 grid-cols-2 gap-1.5"
                >
                  {cuentasVisibles.map((c) => {
                    const activa = c.numero === numeroActivo
                    const enUso = estadoCuenta(c) === 'consumo'
                    return (
                      <button
                        key={c.numero}
                        id={`cta-${c.numero}`}
                        type="button"
                        role="tab"
                        aria-selected={activa}
                        onClick={() => {
                          abrirCuenta(c.numero)
                        }}
                        className={`flex h-12 min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl px-1.5 text-[13px] font-bold leading-tight tabular-nums transition duration-200 active:scale-95 ${
                          activa
                            ? 'bg-gradient-to-r from-club-pc to-club-tertiary text-white shadow-[0_4px_12px_rgba(43,83,184,.35)]'
                            : enUso
                              ? 'border-2 border-success/60 bg-success/15 text-fg hover:border-success'
                              : 'border-2 border-club-pc/40 bg-club-pc/10 text-fg hover:border-club-pc/80'
                        }`}
                      >
                        <span className="flex max-w-full items-center gap-1 truncate">
                          {c.liquidada && (
                            <BadgeCheck
                              className="size-3.5 shrink-0 text-emerald-400"
                              aria-hidden
                            />
                          )}
                          Cta {c.numero}
                        </span>
                        <span
                          className={`max-w-full truncate text-xs ${
                            activa
                              ? 'text-white/80'
                              : enUso
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-muted'
                          }`}
                        >
                          {formatoMoneda(totalCuenta(c))}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <button
                  type="button"
                  aria-label="Cuentas siguientes"
                  disabled={paginaVisible >= totalPaginas - 1}
                  onClick={() => irAPagina(paginaVisible + 1)}
                  className={botonPagina}
                >
                  <ChevronRight className="size-4" />
                </button>
                {puedeAgregar && (
                  <button
                    type="button"
                    aria-label="Agregar cuenta"
                    disabled={trabajando}
                    onClick={() => void agregarCuenta()}
                    className="grid h-12 w-9 shrink-0 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-club-pc/60 text-club-primary transition hover:bg-club-pc/10 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="size-4" />
                  </button>
                )}
              </div>

              <div className="grid gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className={baldosa}
                    disabled={cuenta.lineas.length === 0 || imprimir.isPending}
                    onClick={() => void imprimirCuenta()}
                  >
                    <span className={iconoBaldosa}>
                      <Printer className="size-4" aria-hidden />
                    </span>
                    {imprimir.isPending ? 'Enviando...' : 'Imprimir cuenta'}
                  </button>
                  <button
                    type="button"
                    className={baldosa}
                    disabled={cuenta.lineas.length === 0}
                    onClick={() => setVistaImpresa(true)}
                  >
                    <span className={iconoBaldosa}>
                      <ReceiptText className="size-4" aria-hidden />
                    </span>
                    Vista impresa
                  </button>
                  <button
                    type="button"
                    className={baldosa}
                    onClick={() => {
                      setComensales(mesa.comensales)
                      setCuentas(mesa.cuentas.length)
                      setEditando(true)
                    }}
                  >
                    <span className={iconoBaldosa}>
                      <Pencil className="size-4" aria-hidden />
                    </span>
                    Datos de mesa
                  </button>
                  <button type="button" className={baldosa} onClick={() => setVerComandas(true)}>
                    <span className={iconoBaldosa}>
                      <ClipboardList className="size-4" aria-hidden />
                    </span>
                    Comandas de la mesa
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}

      <ComandasMesaModal
        abierto={verComandas}
        folio={mesa.folio}
        mesa={mesa.codigo}
        alCerrar={() => setVerComandas(false)}
      />

      {vistaImpresa && cuenta && (
        <VistaImpresionCuenta mesa={mesa} cuenta={cuenta} alCerrar={() => setVistaImpresa(false)} />
      )}
    </div>
  )
}

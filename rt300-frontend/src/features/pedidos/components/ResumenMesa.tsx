import { useEffect, useState } from 'react'
import {
  BadgeCheck,
  ClipboardList,
  DoorOpen,
  LayoutList,
  Pencil,
  Plus,
  Printer,
  ReceiptText,
  UserRound,
  Users,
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
  useHabilitarMesa,
  useImprimirCuenta,
  useModificarMesa,
  useModoImpresion,
} from '../hooks'
import { usePedidos } from '../store'
import type { DatosCuenta, MesaDetalle } from '../types'
import { MAXIMO_COMENSALES, MAXIMO_CUENTAS } from '../limites'
import { ComandasMesaModal } from './ComandasMesaModal'
import { ConfirmarAccion } from './ConfirmarAccion'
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
  'group flex min-h-[4.75rem] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-club-pc/40 bg-surface px-2 py-2.5 text-center text-xs font-bold leading-tight transition hover:-translate-y-0.5 hover:border-club-pc/80 hover:bg-club-pc/5 hover:shadow-md active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:bg-surface disabled:hover:shadow-none short:min-h-0 short:flex-row short:justify-start short:gap-2 short:px-3 short:py-2 short:text-sm'

const iconoBaldosa =
  'grid size-8 shrink-0 place-items-center rounded-lg bg-club-pc/10 text-club-primary transition group-hover:bg-club-pc group-hover:text-white group-disabled:group-hover:bg-club-pc/10 group-disabled:group-hover:text-club-primary short:size-7'

const foliosOrdenados = new Set<number>()

export function ResumenMesa({ mesa }: ResumenMesaProps) {
  const cuentaActiva = usePedidos((s) => s.cuentaActiva)
  const { abrirCuenta } = usePedidos.getState()
  const modificar = useModificarMesa()
  const actualizar = useActualizarCuenta()
  const eliminar = useEliminarCuentas()
  const compactar = useCompactarCuentas()
  const habilitar = useHabilitarMesa()
  const imprimir = useImprimirCuenta()
  const modoImpresion = useModoImpresion()
  const [vistaImpresa, setVistaImpresa] = useState(false)
  const navigate = useNavigate()
  const [editando, setEditando] = useState(false)
  const [verTodas, setVerTodas] = useState(false)
  const [verComandas, setVerComandas] = useState(false)
  const [confirmando, setConfirmando] = useState<'liberar' | null>(null)
  const [comensales, setComensales] = useState(mesa.comensales)
  const [cuentas, setCuentas] = useState(mesa.cuentas.length)

  const cuenta = mesa.cuentas.find((c) => c.numero === cuentaActiva) ?? mesa.cuentas[0]
  const numeroActivo = cuenta?.numero
  const trabajando =
    modificar.isPending || actualizar.isPending || habilitar.isPending || eliminar.isPending

  const hayHuecos = [...mesa.cuentas]
    .sort((a, b) => a.numero - b.numero)
    .some((c, i) => c.numero !== i + 1)
  const { mutate: ordenar, isPending: ordenando } = compactar

  useEffect(() => {
    if (!hayHuecos || ordenando || foliosOrdenados.has(mesa.folio)) return
    foliosOrdenados.add(mesa.folio)
    ordenar({ folio: mesa.folio, mesa: mesa.codigo })
  }, [hayHuecos, ordenando, ordenar, mesa.folio, mesa.codigo])

  useEffect(() => {
    if (numeroActivo === undefined) return
    document
      .getElementById(`cta-${numeroActivo}`)
      ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [numeroActivo])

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

  const habilitarMesa = async () => {
    try {
      await habilitar.mutateAsync({ mesa: mesa.codigo, folio: mesa.folio })
    } catch {
      return
    }
    abrirCuenta(null)
    vibrar('exito')
    notificar.exito('La mesa quedó libre.', `Mesa ${mesa.codigo} habilitada`)
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-5 pb-4 pt-5 short:gap-2.5 short:p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs rounded-xl bg-club-pc/10 px-3 py-2">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5 text-primary" aria-hidden />
            Comensales: <strong className="text-fg">{mesa.comensales}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="size-3.5 text-primary" aria-hidden />
            Mozo: <strong className="text-fg">{mesa.mozo ?? '-'}</strong>
          </span>
        </p>
      </div>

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
          {mesa.cuentas.length > 1 && (
            <div className="-mb-1 -mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setVerTodas(true)}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-club-primary transition hover:bg-club-pc/10 active:scale-95"
              >
                <LayoutList className="size-3.5" aria-hidden />
                Ver más cuentas
              </button>
            </div>
          )}
          <div
            role="tablist"
            aria-label="Cuentas de la mesa"
            className="-mx-5 -my-1.5 flex gap-2 overflow-x-auto px-5 py-2 [scrollbar-width:none] short:-mx-3 short:px-3 [&::-webkit-scrollbar]:hidden"
          >
            {mesa.cuentas.map((c) => {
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
                  className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-sm font-bold tabular-nums transition duration-200 active:scale-95 ${
                    activa
                      ? 'bg-gradient-to-r from-club-pc to-club-tertiary text-white shadow-[0_4px_12px_rgba(43,83,184,.35)]'
                      : enUso
                        ? 'border-2 border-success/60 bg-success/15 text-fg hover:border-success'
                        : 'border-2 border-club-pc/40 bg-club-pc/10 text-fg hover:border-club-pc/80'
                  }`}
                >
                  {c.liquidada && <BadgeCheck className="size-4 text-emerald-400" aria-hidden />}
                  Cta {c.numero}
                  <span
                    className={
                      activa
                        ? 'text-white/80'
                        : enUso
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-muted'
                    }
                  >
                    · Bs {Math.round(totalCuenta(c))}
                  </span>
                </button>
              )
            })}
            {puedeAgregar && (
              <button
                type="button"
                aria-label="Agregar cuenta"
                disabled={trabajando}
                onClick={() => void agregarCuenta()}
                className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-club-pc/60 text-club-primary transition hover:bg-club-pc/10 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="size-4" />
              </button>
            )}
          </div>

          {cuenta && (
            <>
              <h4 className="mt-3 min-w-0 truncate text-sm font-bold">
                Cuenta {cuenta.numero}
                <span className="font-medium text-muted"> · {cuenta.nombre}</span>
              </h4>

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

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-club-pc to-club-tertiary p-4 text-white shadow-[0_14px_30px_rgba(43,83,184,.4)] short:px-3 short:py-2">
                <div className="relative flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm short:text-xs font-extrabold uppercase tracking-wider text-white">
                      Total consumo
                    </p>
                  </div>
                  <strong className="text-3xl font-extrabold leading-none tracking-tight tabular-nums short:text-xl">
                    {formatoMoneda(totalActiva)}
                  </strong>
                </div>
              </div>

              <div className="grid gap-2">
                <button
                  type="button"
                  disabled={cuenta.liquidada}
                  onClick={() =>
                    navigate(`/pedidos/comanda/${encodeURIComponent(mesa.codigo)}/${cuenta.numero}`)
                  }
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-club-pc to-club-tertiary text-base font-bold text-white shadow-[0_10px_24px_rgba(43,83,184,.35)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none short:h-10 short:text-sm"
                >
                  <UtensilsCrossed className="size-5" />
                  Nueva comanda
                </button>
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
                <button
                  type="button"
                  onClick={() => setConfirmando('liberar')}
                  className="mt-1 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-danger/40 bg-danger/5 text-sm font-bold text-danger transition hover:border-danger hover:bg-danger/10 active:scale-[0.98] short:h-10"
                >
                  <DoorOpen className="size-4" aria-hidden />
                  Habilitar mesa
                </button>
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
      <ConfirmarAccion
        abierto={confirmando === 'liberar'}
        peligro
        titulo="Habilitar la mesa"
        mensaje={`Se cerrará la mesa ${mesa.codigo} y quedará libre. Solo se puede si no tiene comandas.`}
        textoConfirmar="Habilitar"
        alCancelar={() => setConfirmando(null)}
        alConfirmar={() => {
          setConfirmando(null)
          void habilitarMesa()
        }}
      />
    </div>
  )
}

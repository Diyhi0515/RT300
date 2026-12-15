import { MarcoPanel } from '@/shared/ui/MarcoPanel'
import { useState } from 'react'
import { ChevronDown, LayoutGrid, ListFilter, Search, X } from 'lucide-react'
import { usePlatos } from '../hooks'
import type { CuentaPrecio } from '../api'
import { nombreLegible } from '../nombreLegible'
import type { ItemComanda, Plato, SeccionMenu } from '../types'
import { IconoSeccion } from './IconoSeccion'
import { TarjetaProducto } from './TarjetaProducto'
import { ModalSubsecciones } from './ModalSubsecciones'
import { CargadorDiferido } from '@/shared/ui/Cargador'

interface ProductosComandaProps {
  cuentaPrecio: CuentaPrecio
  seccion: SeccionMenu
  subseccion: number
  busqueda: string
  elegidos: Record<string, ItemComanda>
  alCambiarSubseccion: (codigo: number) => void
  alCambiarBusqueda: (texto: string) => void
  alCambiarCantidad: (plato: Plato, delta: number) => void
  alVolver: () => void
}

const SOBRANTE_MINIMO = 80

export function ProductosComanda({
  cuentaPrecio,
  seccion,
  subseccion,
  busqueda,
  elegidos,
  alCambiarSubseccion,
  alCambiarBusqueda,
  alCambiarCantidad,
  alVolver,
}: ProductosComandaProps) {
  const [verSubsecciones, setVerSubsecciones] = useState(false)
  const [compacto, setCompacto] = useState(false)
  const nombreSubseccion =
    subseccion === 0
      ? 'Subcategoría'
      : nombreLegible(
          seccion.subsecciones.find((x) => x.codigo === subseccion)?.nombre ?? 'Subcategoría',
        )
  const platos = usePlatos(seccion.codigo, subseccion, cuentaPrecio)
  const texto = busqueda.trim().toLowerCase()
  const visibles = (platos.data ?? []).filter(
    (p) => !texto || p.nombre.toLowerCase().includes(texto) || p.id.toLowerCase().includes(texto),
  )

  return (
    <section
      aria-label={`Productos de ${seccion.nombre}`}
      className="md:flex md:h-full md:min-h-0 md:flex-col"
    >
      <div
        className={`grid apaisado:hidden md:shrink-0 ${compacto ? 'md:-mb-3 md:grid-rows-[0fr] md:opacity-0 short:md:-mb-2' : 'grid-rows-[1fr]'}`}
      >
        <div className="min-h-0 overflow-hidden pb-3 pt-1 short:pb-2">
          <div className="flex items-center gap-2.5 lg:gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-club-pc to-club-tertiary text-white shadow-md shadow-club-pc/30 short:size-9 lg:size-12">
              <IconoSeccion nombre={seccion.nombre} className="size-5" />
            </span>
            <h2 className="line-clamp-2 min-w-0 text-base font-extrabold uppercase leading-tight break-words sm:text-lg lg:text-2xl">
              {nombreLegible(seccion.nombre)}
            </h2>
          </div>
        </div>
      </div>

      <div className="sticky top-[calc(73px+var(--enc))] z-20 -mx-4 space-y-2 bg-bg px-4 pb-1 pt-1 md:static md:mx-0 md:shrink-0 md:bg-transparent md:px-0 short:top-[calc(57px+var(--enc))] short:space-y-1">
        <div className="flex flex-wrap items-stretch gap-2 md:max-lg:[&>label]:basis-full md:max-lg:[&>button]:flex-1 md:max-lg:[&>button]:justify-center">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">Buscar en la categoría</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted lg:left-4 lg:size-5" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => alCambiarBusqueda(e.target.value.toUpperCase())}
              placeholder={`Buscar en ${nombreLegible(seccion.nombre).toLowerCase()}`}
              autoComplete="off"
              className="h-12 w-full rounded-xl border border-line bg-surface pl-9 pr-10 text-base outline-none lg:h-14 lg:pl-12 lg:text-lg transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10 short:h-10 [&::-webkit-search-cancel-button]:hidden"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => alCambiarBusqueda('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted transition hover:bg-primary/10 hover:text-fg active:scale-90"
              >
                <X className="size-4" />
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={alVolver}
            aria-label="Cambiar de categoría"
            className="inline-flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-xl border-2 border-club-pc/40 bg-club-pc/10 px-3 text-sm font-bold text-fg transition hover:border-club-pc/80 active:scale-95 lg:h-14 lg:px-4 short:h-10"
          >
            <LayoutGrid className="size-4 shrink-0" aria-hidden />
            <span className="hidden sm:inline">Categorías</span>
          </button>
          {seccion.subsecciones.length > 0 && (
            <button
              type="button"
              onClick={() => setVerSubsecciones(true)}
              aria-haspopup="dialog"
              className={`inline-flex h-12 max-w-[45%] shrink-0 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 text-sm font-bold transition active:scale-95 lg:h-14 lg:px-4 short:h-10 ${
                subseccion === 0
                  ? 'border-club-pc/40 bg-club-pc/10 text-fg hover:border-club-pc/80'
                  : 'border-primary bg-primary/10 text-primary'
              }`}
            >
              <ListFilter className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{nombreSubseccion}</span>
              <ChevronDown className="size-4 shrink-0" aria-hidden />
            </button>
          )}
        </div>
        {subseccion !== 0 && (
          <p className="flex h-6 items-center gap-2 text-xs text-muted lg:text-sm">
            Mostrando solo <strong className="text-fg">{nombreSubseccion}</strong>
            <button
              type="button"
              onClick={() => alCambiarSubseccion(0)}
              className="cursor-pointer font-semibold text-club-primary hover:underline"
            >
              Quitar filtro
            </button>
          </p>
        )}
      </div>

      <div className="md:min-h-0 md:flex-1">
        <div className="relative min-w-0 rounded-3xl shadow-[0_12px_32px_rgba(1,21,38,.06)] md:h-full">
          <ul
            onScroll={(e) => {
              const el = e.currentTarget
              const sobrante = el.scrollHeight - el.clientHeight
              setCompacto((actual) =>
                actual ? el.scrollTop > 2 : el.scrollTop > 8 && sobrante > SOBRANTE_MINIMO,
              )
            }}
            className="rounded-3xl bg-surface p-3 sm:p-3 grid min-w-0 grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] content-start md:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] max-lg:apaisado:pb-20 lg:grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] lg:max-xl:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] md:h-full md:overflow-y-auto md:overscroll-contain gap-2.5 lg:gap-3 short:gap-2"
          >
            {platos.isPending && (
              <li className="col-span-full">
                <CargadorDiferido label="Cargando productos..." className="py-14" />
              </li>
            )}
            {platos.isError && (
              <li role="alert" className="col-span-full py-10 text-center text-sm text-muted">
                No se pudieron cargar los productos.{' '}
                <button
                  type="button"
                  onClick={() => void platos.refetch()}
                  className="cursor-pointer font-bold text-primary underline"
                >
                  Reintentar
                </button>
              </li>
            )}
            {platos.isSuccess && visibles.length === 0 && (
              <li className="col-span-full py-10 text-center text-sm text-muted">
                No hay productos que coincidan.
              </li>
            )}
            {visibles.map((plato, i) => (
              <TarjetaProducto
                key={plato.id}
                plato={plato}
                cantidad={elegidos[plato.id]?.cantidad ?? 0}
                indice={i}
                alCambiarCantidad={alCambiarCantidad}
              />
            ))}
          </ul>
          <MarcoPanel />
        </div>
      </div>

      <ModalSubsecciones
        abierto={verSubsecciones}
        seccion={seccion}
        subseccion={subseccion}
        alElegir={alCambiarSubseccion}
        alCerrar={() => setVerSubsecciones(false)}
      />
    </section>
  )
}

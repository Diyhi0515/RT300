import { memo } from 'react'
import { Minus, Plus, Utensils } from 'lucide-react'
import { formatoMoneda } from '@/features/salon/formato'
import type { Plato } from '../types'
import { urlImagenPlato } from '../urlImagen'

interface TarjetaProductoProps {
  plato: Plato
  cantidad: number
  indice: number
  alCambiarCantidad: (plato: Plato, delta: number) => void
}

const recuadro =
  'h-full min-h-28 w-2/5 max-w-40 shrink-0 rounded-xl short:min-h-24 md:max-lg:h-32 md:max-lg:min-h-0 md:max-lg:w-full md:max-lg:max-w-none'

const boton =
  'grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl transition active:scale-90 short:size-9 lg:size-11'

function TarjetaProductoBase({ plato, cantidad, indice, alCambiarCantidad }: TarjetaProductoProps) {
  return (
    <li
      onClick={(e) => {
        if (!(e.target as Element).closest('button')) alCambiarCantidad(plato, 1)
      }}
      style={{ animationDelay: `${Math.min(indice, 8) * 15}ms` }}
      className={`flex cursor-pointer select-none animate-[chip-in_0.16s_ease-out_both] active:scale-[0.98] items-stretch gap-3 rounded-2xl border-2 p-2.5 transition duration-200 md:max-lg:flex-col md:max-lg:gap-2 short:gap-2 short:p-2 ${
        cantidad > 0
          ? 'border-primary bg-primary/10 shadow-[0_10px_26px_rgba(43,83,184,.28)]'
          : 'border-club-pc/40 bg-club-pc/10 hover:border-club-pc/80'
      }`}
    >
      {plato.imagen ? (
        <img
          src={urlImagenPlato(plato.id, plato.imagen, 320)}
          alt=""
          loading="lazy"
          decoding="async"
          className={`${recuadro} bg-white object-contain p-1 dark:bg-white/5 dark:p-0`}
        />
      ) : (
        <span
          aria-hidden
          className={`${recuadro} grid place-items-center bg-gradient-to-br from-club-pc/20 to-club-pc/5 text-club-primary`}
        >
          <Utensils className="size-10 lg:size-12 short:lg:size-10" />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <h3 className="line-clamp-3 text-sm font-bold leading-tight [overflow-wrap:anywhere] md:max-lg:line-clamp-2 md:max-lg:min-h-[2.5em] lg:text-base">
          {plato.nombre}
        </h3>
        <div className="flex flex-col items-start gap-1.5 md:max-lg:flex-row md:max-lg:flex-wrap md:max-lg:items-center md:max-lg:justify-between [&>:not(p)]:self-end md:max-lg:[&>:not(p)]:self-auto">
          <p className="shrink-0 text-sm font-extrabold tabular-nums text-primary lg:text-lg">
            {formatoMoneda(plato.precio, plato.moneda)}
          </p>
          {cantidad === 0 ? (
            <button
              type="button"
              aria-label={`Agregar ${plato.nombre}`}
              onClick={() => alCambiarCantidad(plato, 1)}
              className={`${boton} ml-auto bg-primary text-white shadow-md shadow-primary/30 hover:brightness-110`}
            >
              <Plus className="size-5" />
            </button>
          ) : (
            <div className="ml-auto flex shrink-0 items-center gap-1 md:max-lg:gap-1">
              <button
                type="button"
                aria-label={`Quitar ${plato.nombre}`}
                onClick={() => alCambiarCantidad(plato, -1)}
                className={`${boton} border border-line bg-surface hover:border-primary/60`}
              >
                <Minus className="size-4" />
              </button>
              <strong className="w-5 text-center text-base font-extrabold tabular-nums lg:w-7 lg:text-lg">
                {cantidad}
              </strong>
              <button
                type="button"
                aria-label={`Agregar ${plato.nombre}`}
                onClick={() => alCambiarCantidad(plato, 1)}
                className={`${boton} bg-primary text-white hover:brightness-110`}
              >
                <Plus className="size-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </li>
  )
}

export const TarjetaProducto = memo(TarjetaProductoBase)

import { useState } from 'react'
import { MarcoPanel } from '@/shared/ui/MarcoPanel'
import { ChevronRight } from 'lucide-react'
import { nombreLegible } from '../nombreLegible'
import type { SeccionMenu } from '../types'
import { IconoSeccion } from './IconoSeccion'
import { CargadorDiferido } from '@/shared/ui/Cargador'

interface CategoriasComandaProps {
  secciones: SeccionMenu[]
  cargando: boolean
  alElegir: (seccion: SeccionMenu) => void
}

const SOBRANTE_MINIMO = 80

export function CategoriasComanda({ secciones, cargando, alElegir }: CategoriasComandaProps) {
  const [compacto, setCompacto] = useState(false)

  return (
    <section
      aria-label="Categorías del menú"
      className="space-y-1 md:flex md:h-full md:min-h-0 md:flex-col"
    >
      <div
        className={`grid md:shrink-0 ${compacto ? 'md:-mb-1 md:grid-rows-[0fr] md:opacity-0' : 'grid-rows-[1fr]'}`}
      >
        <div className="min-h-0 overflow-hidden pb-1">
          <h2 className="text-base font-extrabold sm:text-lg lg:text-2xl short:lg:text-lg">
            Elige una categoría
          </h2>
          <p className="text-xs text-muted sm:text-sm lg:text-base short:lg:text-xs">
            Luego escoge los productos de la comanda.
          </p>
        </div>
      </div>
      {cargando && <CargadorDiferido label="Cargando categorías..." className="py-14" />}
      <div className="relative rounded-3xl shadow-[0_12px_32px_rgba(1,21,38,.06)] md:min-h-0 md:flex-1">
        <ul
          onScroll={(e) => {
            const el = e.currentTarget
            const sobrante = el.scrollHeight - el.clientHeight
            setCompacto((actual) =>
              actual ? el.scrollTop > 2 : el.scrollTop > 8 && sobrante > SOBRANTE_MINIMO,
            )
          }}
          className="md:h-full md:auto-rows-auto md:content-start md:overflow-y-auto md:overscroll-contain rounded-3xl bg-surface p-3 sm:p-4 grid auto-rows-fr grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))] lg:gap-4 short:lg:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] short:lg:gap-2.5"
        >
          {secciones.map((s, i) => {
            const subsecciones = s.subsecciones.length
            return (
              <li key={s.codigo} className="h-full">
                <button
                  type="button"
                  onClick={() => alElegir(s)}
                  style={{ animationDelay: `${Math.min(i, 8) * 15}ms` }}
                  className="group flex h-full min-h-[9.5rem] w-full animate-[chip-in_0.16s_ease-out_both] cursor-pointer flex-col gap-3 rounded-2xl border-2 border-club-pc/40 bg-club-pc/10 p-3.5 text-left shadow-[0_8px_22px_rgba(1,21,38,.05)] transition hover:-translate-y-0.5 hover:border-club-pc/80 hover:shadow-lg active:scale-95 md:max-lg:min-h-[8.5rem] lg:min-h-[11rem] lg:p-5 short:min-h-[6.5rem] short:gap-1.5 short:p-2.5 short:lg:min-h-[6.5rem] short:lg:p-2.5"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-club-pc to-club-tertiary text-white shadow-md shadow-club-pc/30 lg:size-14 short:size-9 short:lg:size-9">
                    <IconoSeccion nombre={s.nombre} className="size-5 lg:size-7 short:lg:size-5" />
                  </span>
                  <strong className="line-clamp-3 block flex-1 text-sm font-extrabold uppercase leading-tight break-words lg:text-base short:lg:text-sm">
                    {nombreLegible(s.nombre)}
                  </strong>
                  <span className="flex items-center justify-between gap-1 text-[11px] text-muted lg:text-sm short:lg:text-[11px]">
                    <small>
                      {subsecciones === 0
                        ? 'Todos los productos'
                        : `${subsecciones} ${subsecciones === 1 ? 'subcategoría' : 'subcategorías'}`}
                    </small>
                    <ChevronRight
                      className="size-4 shrink-0 transition group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden
                    />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <MarcoPanel />
      </div>
    </section>
  )
}

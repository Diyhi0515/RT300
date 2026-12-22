import { useState } from 'react'
import { ConfirmarAccion } from '@/features/pedidos/components/ConfirmarAccion'
import { notificar } from '@/shared/avisos/almacen'
import { useCambiarReglas, useReglas } from '../negocio'

export function ReglasNegocio() {
  const reglas = useReglas()
  const cambiar = useCambiarReglas()
  const [preguntando, setPreguntando] = useState(false)
  const activa = reglas.data?.autorizador_distinto ?? false

  const aplicar = () => {
    setPreguntando(false)
    cambiar.mutate(!activa, {
      onSuccess: () =>
        notificar.exito(
          activa ? 'Cada usuario puede volver a autorizarse.' : 'Ahora debe autorizar otra persona.',
          'Regla actualizada',
        ),
    })
  }

  return (
    <section
      aria-label="Reglas de negocio"
      className="mt-4 max-w-xl rounded-2xl border border-line bg-surface p-4 sm:p-5"
    >
      <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">
        Reglas de negocio
      </h2>
      {reglas.isError && (
        <p role="alert" className="text-sm text-muted">
          No se pudieron cargar las reglas.{' '}
          <button
            type="button"
            onClick={() => void reglas.refetch()}
            className="cursor-pointer font-bold text-primary underline"
          >
            Reintentar
          </button>
        </p>
      )}
      {reglas.isSuccess && (
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p id="regla-autorizador" className="text-sm font-bold">
              Al eliminar, debe autorizar otra persona
            </p>
            <p className="mt-1 text-xs text-muted">
              {activa
                ? 'Activada: el usuario que pide eliminar no puede autorizarse a sí mismo.'
                : 'Desactivada: se puede autorizar con el propio usuario y clave.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={activa}
            aria-labelledby="regla-autorizador"
            disabled={cambiar.isPending}
            onClick={() => setPreguntando(true)}
            className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition disabled:opacity-50 ${
              activa ? 'bg-primary' : 'bg-line'
            }`}
          >
            <span
              aria-hidden
              className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${
                activa ? 'left-6' : 'left-1'
              }`}
            />
          </button>
        </div>
      )}

      <ConfirmarAccion
        abierto={preguntando}
        titulo={activa ? 'Desactivar la regla' : 'Activar la regla'}
        mensaje={
          activa
            ? 'Cada usuario podrá autorizar sus propias eliminaciones.'
            : 'Para eliminar productos tendrá que autorizar otra persona.'
        }
        textoConfirmar={activa ? 'Desactivar' : 'Activar'}
        peligro={activa}
        alCancelar={() => setPreguntando(false)}
        alConfirmar={aplicar}
      />
    </section>
  )
}

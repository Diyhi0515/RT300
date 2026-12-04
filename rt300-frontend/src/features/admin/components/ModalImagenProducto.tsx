import { useEffect, useRef, useState, type DragEvent } from 'react'
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react'
import { useEliminarImagenPlato, useReemplazarImagenPlato } from '@/features/pedidos/hooks'
import { urlImagenPlato } from '@/features/pedidos/urlImagen'
import { notificar } from '@/shared/avisos/almacen'
import { Modal } from '@/shared/ui/Modal'
import { MAXIMO_MB_IMAGEN, motivoImagenInvalida, TIPOS_IMAGEN } from '../imagen'

interface ModalImagenProductoProps {
  cart: string
  nombre: string
  imagen?: string
  alCerrar: () => void
}

const boton =
  'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40'

export function ModalImagenProducto({ cart, nombre, imagen, alCerrar }: ModalImagenProductoProps) {
  const entrada = useRef<HTMLInputElement>(null)
  const [elegida, setElegida] = useState<{ archivo: File; vista?: string } | null>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const reemplazar = useReemplazarImagenPlato()
  const eliminar = useEliminarImagenPlato()
  const ocupado = reemplazar.isPending || eliminar.isPending
  const vista = elegida?.vista ?? (imagen ? urlImagenPlato(cart, imagen, 640) : undefined)

  useEffect(() => {
    const url = elegida?.vista
    return () => {
      if (url) URL.revokeObjectURL?.(url)
    }
  }, [elegida])

  const elegir = (archivo: File | undefined) => {
    if (entrada.current) entrada.current.value = ''
    if (!archivo) return
    const motivo = motivoImagenInvalida(archivo)
    if (motivo) {
      notificar.advertencia(motivo, 'Imagen no válida')
      return
    }
    setConfirmando(false)
    setElegida({ archivo, vista: URL.createObjectURL?.(archivo) })
  }

  const soltar = (evento: DragEvent) => {
    evento.preventDefault()
    setArrastrando(false)
    if (!ocupado) elegir(evento.dataTransfer.files[0])
  }

  const guardar = () => {
    if (!elegida) return
    reemplazar.mutate(
      { cart, archivo: elegida.archivo },
      {
        onSuccess: () => {
          notificar.exito(`Se guardó la imagen de ${nombre}.`, 'Imagen guardada')
          alCerrar()
        },
      },
    )
  }

  const quitar = () => {
    if (!confirmando) {
      setConfirmando(true)
      return
    }
    eliminar.mutate(cart, {
      onSuccess: () => {
        notificar.exito(`Se quitó la imagen de ${nombre}.`, 'Imagen eliminada')
        alCerrar()
      },
    })
  }

  return (
    <Modal open onClose={alCerrar} title={`Imagen de ${nombre}`} className="max-w-md">
      <div className="space-y-4 p-5 short:space-y-2.5 short:p-4">
        <div className="pr-10">
          <h3 className="text-base font-extrabold leading-tight">{nombre}</h3>
          <p className="text-xs text-muted">Código {cart}</p>
        </div>

        <button
          type="button"
          disabled={ocupado}
          onClick={() => entrada.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setArrastrando(true)
          }}
          onDragLeave={() => setArrastrando(false)}
          onDrop={soltar}
          aria-label="Arrastra una imagen aquí o haz clic para elegir"
          className={`flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-3 text-center transition ${
            arrastrando
              ? 'border-primary bg-primary/10'
              : 'border-club-pc/50 bg-club-pc/5 hover:border-club-pc'
          }`}
        >
          {vista ? (
            <img
              src={vista}
              alt={elegida ? 'Vista previa de la imagen elegida' : `Imagen actual de ${nombre}`}
              className="h-56 w-full rounded-xl bg-white object-contain short:h-36"
            />
          ) : (
            <span className="grid h-40 place-items-center short:h-28">
              <ImagePlus className="size-12 text-club-primary" aria-hidden />
            </span>
          )}
          <span className="text-sm font-bold text-club-primary">
            Arrastra una imagen aquí o haz clic para elegir
          </span>
          <span className="text-xs text-muted">
            JPG, PNG, WEBP, GIF o BMP, hasta {MAXIMO_MB_IMAGEN} MB
          </span>
        </button>
        <input
          ref={entrada}
          type="file"
          accept={TIPOS_IMAGEN.join(',')}
          aria-label={`Elegir imagen de ${nombre}`}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => elegir(e.target.files?.[0])}
        />

        <button
          type="button"
          disabled={!elegida || ocupado}
          onClick={guardar}
          className={`${boton} w-full bg-gradient-to-r from-club-pc to-club-tertiary text-white`}
        >
          {reemplazar.isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Upload className="size-4" aria-hidden />
          )}
          {imagen ? 'Actualizar imagen' : 'Guardar imagen'}
        </button>
        {imagen && (
          <button
            type="button"
            disabled={ocupado}
            onClick={quitar}
            className={`${boton} w-full border-2 ${
              confirmando
                ? 'border-danger bg-danger text-white'
                : 'border-danger/40 bg-danger/5 text-danger hover:border-danger'
            }`}
          >
            {eliminar.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Trash2 className="size-4" aria-hidden />
            )}
            {confirmando ? 'Confirmar eliminación' : 'Eliminar imagen'}
          </button>
        )}
      </div>
    </Modal>
  )
}

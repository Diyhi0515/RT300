import { useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { urlImagenPlato } from '@/features/pedidos/urlImagen'
import { ModalImagenProducto } from './ModalImagenProducto'

interface CeldaImagenProps {
  cart: string
  nombre: string
  imagen?: string
}

export function CeldaImagen({ cart, nombre, imagen }: CeldaImagenProps) {
  const [abierto, setAbierto] = useState(false)

  return (
    <>
      {imagen ? (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          aria-label={`Ver imagen de ${nombre}`}
          className="cursor-pointer rounded-xl border-2 border-club-pc/40 bg-white p-0.5 transition hover:border-club-pc/80 active:scale-95"
        >
          <img
            src={urlImagenPlato(cart, imagen, 160)}
            alt={`Imagen de ${nombre}`}
            loading="lazy"
            className="size-12 rounded-lg object-contain"
          />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border-2 border-dashed border-club-pc/40 px-2.5 text-xs font-semibold text-muted transition hover:border-club-pc/80 hover:text-primary active:scale-95"
        >
          <ImagePlus className="size-4" aria-hidden />
          Subir imagen
        </button>
      )}
      {abierto && (
        <ModalImagenProducto
          cart={cart}
          nombre={nombre}
          imagen={imagen}
          alCerrar={() => setAbierto(false)}
        />
      )}
    </>
  )
}

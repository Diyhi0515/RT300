import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http as rutaHttp } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAvisos } from '@/shared/avisos/almacen'
import { renderConProveedores } from '@/test/render'
import { servidor } from '@/test/servidor'
import { CeldaImagen } from './CeldaImagen'

const archivo = (nombre = 'foto.png', tipo = 'image/png', bytes = 10) =>
  new File([new Uint8Array(bytes)], nombre, { type: tipo })

describe('CeldaImagen', () => {
  beforeEach(() => useAvisos.getState().dismiss())

  it('con imagen abre el modal y permite eliminarla con confirmación', async () => {
    let llamadas = 0
    servidor.use(
      rutaHttp.post('*/api/v1/menu/platos/:cart/imagen/eliminar', () => {
        llamadas++
        return HttpResponse.json({ cart: 'A1', imagen: '' })
      }),
    )
    const usuario = userEvent.setup()
    renderConProveedores(<CeldaImagen cart="A1" nombre="AGUA" imagen="A1.jpg" />)

    await usuario.click(screen.getByRole('button', { name: 'Ver imagen de AGUA' }))
    expect(screen.getByRole('img', { name: 'Imagen actual de AGUA' })).toHaveAttribute(
      'src',
      expect.stringContaining('v=A1.jpg'),
    )
    await usuario.click(screen.getByRole('button', { name: 'Eliminar imagen' }))
    expect(llamadas).toBe(0)
    await usuario.click(screen.getByRole('button', { name: 'Confirmar eliminación' }))

    await waitFor(() => expect(useAvisos.getState().notice?.title).toBe('Imagen eliminada'))
    expect(llamadas).toBe(1)
  })

  it('sin imagen se elige un archivo y se guarda con PUT', async () => {
    let tipoContenido: string | null = null
    servidor.use(
      rutaHttp.put('*/api/v1/menu/platos/:cart/imagen', ({ request }) => {
        tipoContenido = request.headers.get('content-type')
        return HttpResponse.json({ cart: 'A1', imagen: 'A1-abc.jpg' })
      }),
    )
    const usuario = userEvent.setup()
    renderConProveedores(<CeldaImagen cart="A1" nombre="AGUA" />)

    await usuario.click(screen.getByRole('button', { name: 'Subir imagen' }))
    await usuario.upload(screen.getByLabelText('Elegir imagen de AGUA'), archivo())
    await usuario.click(screen.getByRole('button', { name: 'Guardar imagen' }))

    await waitFor(() => expect(useAvisos.getState().notice?.title).toBe('Imagen guardada'))
    expect(tipoContenido).toMatch(/^multipart\/form-data/)
  })

  it('no acepta un archivo que no es imagen o pesa demasiado', async () => {
    const usuario = userEvent.setup({ applyAccept: false })
    renderConProveedores(<CeldaImagen cart="A1" nombre="AGUA" />)
    await usuario.click(screen.getByRole('button', { name: 'Subir imagen' }))
    const entrada = screen.getByLabelText('Elegir imagen de AGUA')

    await usuario.upload(entrada, archivo('virus.exe', 'application/octet-stream'))
    expect(useAvisos.getState().notice?.message).toMatch(/jpg, png/i)
    await usuario.upload(entrada, archivo('enorme.png', 'image/png', 6 * 1024 * 1024))
    expect(useAvisos.getState().notice?.message).toMatch(/supera 5 mb/i)
    expect(screen.getByRole('button', { name: 'Guardar imagen' })).toBeDisabled()
  })
})

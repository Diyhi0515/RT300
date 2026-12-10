import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { expect, it, vi } from 'vitest'
import { renderConProveedores } from '@/test/render'
import { servidor } from '@/test/servidor'
import { ExtrasProductoModal } from './ExtrasProductoModal'

it.each([0, undefined])('consulta la subsección 0 y permite agregar extras con subsección %s', async (subseccion) => {
  servidor.use(http.get('*/api/v1/menu/secciones/1/0/extras', ({ request }) => {
    const params = new URL(request.url).searchParams
    expect(params.get('folio')).toBe('10')
    expect(params.get('cuenta')).toBe('2')
    return HttpResponse.json({ extras: [{ cart: 'E1', descripcion: 'QUESO', impt: 5, moneda: 'Bs.' }] })
  }))
  const guardar = vi.fn()
  renderConProveedores(
    <ExtrasProductoModal producto="HAMBURGUESA" seccion={1} subseccion={subseccion}
      cuentaPrecio={{ folio: 10, cuenta: 2 }} alGuardar={guardar} alCerrar={() => {}} />,
  )
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('button', { name: 'Agregar un QUESO' }))
  await usuario.click(screen.getByRole('button', { name: 'Guardar' }))
  expect(guardar).toHaveBeenCalledWith([{ codigo: 'E1', nombre: 'QUESO', precio: 5, cantidad: 1 }])
})

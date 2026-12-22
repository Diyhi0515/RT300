import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http as rutaHttp } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import detalle from '@/test/fixtures/detalle-folio.json'
import mesas from '@/test/fixtures/mesas.json'
import { renderConProveedores } from '@/test/render'
import { servidor } from '@/test/servidor'
import { usePedidos } from '../store'
import { PedidosPage } from './PedidosPage'

const ocupada = mesas.mesas.find((m) => m.folio)!
const hoja = () => screen.queryByRole('dialog', { name: 'Detalle de la mesa' })

beforeEach(() => {
  // celular: ninguna consulta de ancho coincide, así el detalle sale en una hoja inferior
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: false,
    media: consulta,
    addEventListener() {},
    removeEventListener() {},
  }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  Element.prototype.scrollIntoView = () => {}
  servidor.use(
    rutaHttp.get('*/api/v1/salon/mesas', () => HttpResponse.json(mesas)),
    rutaHttp.get('*/api/v1/salon/folios/:folio/detalle', () => HttpResponse.json(detalle)),
  )
})

afterEach(() => vi.unstubAllGlobals())

describe('PedidosPage en celular', () => {
  it('la hoja cerrada no se vuelve a abrir sola al regresar, y tocar la mesa la reabre', async () => {
    const usuario = userEvent.setup()
    const primera = renderConProveedores(<PedidosPage />)
    act(() => usePedidos.getState().seleccionar(ocupada.mesa))
    await screen.findByRole('dialog', { name: 'Detalle de la mesa' })

    await usuario.click(screen.getAllByRole('button', { name: 'Cerrar' })[0])
    await waitFor(() => expect(hoja()).toBeNull())
    primera.unmount()

    renderConProveedores(<PedidosPage />)
    expect(hoja()).toBeNull()

    act(() => usePedidos.getState().seleccionar(ocupada.mesa))
    expect(await screen.findByRole('dialog', { name: 'Detalle de la mesa' })).toBeInTheDocument()
  })
})

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http as rutaHttp } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { formatoMoneda } from '@/features/salon/formato'
import detalle from '@/test/fixtures/detalle-folio.json'
import mesas from '@/test/fixtures/mesas.json'
import platos from '@/test/fixtures/platos.json'
import secciones from '@/test/fixtures/secciones.json'
import { useAvisos } from '@/shared/avisos/almacen'
import { servidor } from '@/test/servidor'
import { nombreLegible } from '../nombreLegible'
import { ComandaPage } from './ComandaPage'

const ocupada = mesas.mesas.find((m) => m.folio)!
const primeraSeccion = secciones.secciones.find((s) => s.cssm === 0)!
const nombreCategoria = new RegExp(
  nombreLegible(primeraSeccion.descripcion).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  'i',
)
const plato = platos.platos[0]
const cuenta = detalle.cuentas[0].ncta

const abrirPagina = (precioDeCuenta?: number, subseccion = plato.cssm) => {
  servidor.use(
    rutaHttp.get('*/api/v1/salon/mesas', () => HttpResponse.json(mesas)),
    rutaHttp.get('*/api/v1/salon/folios/:folio/detalle', () => HttpResponse.json(detalle)),
    rutaHttp.get('*/api/v1/menu/secciones', () => HttpResponse.json(secciones)),
    rutaHttp.get('*/api/v1/menu/secciones/:s/:ss/platos', ({ request }) => {
      if (precioDeCuenta === undefined) {
        return HttpResponse.json({ platos: [{ ...plato, cssm: subseccion }, ...platos.platos.slice(1)] })
      }
      const { searchParams } = new URL(request.url)
      if (searchParams.get('folio') !== String(ocupada.folio) ||
          searchParams.get('cuenta') !== String(cuenta)) {
        return HttpResponse.json(platos)
      }
      return HttpResponse.json({ platos: [{ ...plato, pvta: precioDeCuenta }] })
    }),
  )
  const router = createMemoryRouter([
    { path: '/pedidos', element: <h1>Pedidos de la mesa</h1> },
    { path: '/pedidos/comanda/:codigo/:cuenta', element: <ComandaPage /> },
  ], { initialEntries: ['/pedidos', `/pedidos/comanda/${ocupada.mesa}/${cuenta}`] })
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return {
    ...render(
      <QueryClientProvider client={cliente}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
    router,
  }
}

const entrarALaCategoria = async (usuario: ReturnType<typeof userEvent.setup>) => {
  await usuario.click(await screen.findByRole('button', { name: nombreCategoria }, { timeout: 5000 }))
}

afterEach(() => sessionStorage.clear())

const hayBorrador = () =>
  Object.keys(sessionStorage).some((k) => k.startsWith('rt300:borrador-comanda:'))

describe('ComandaPage', () => {
  it('Atrás pide confirmar, conserva el borrador al cancelar y lo descarta al salir', async () => {
    const usuario = userEvent.setup()
    const { router } = abrirPagina()
    await entrarALaCategoria(usuario)
    await usuario.click(await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` }))
    await waitFor(() => expect(hayBorrador()).toBe(true))

    await act(() => router.navigate(-1))
    expect(await screen.findByRole('dialog', { name: '¿Salir sin registrar?' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(router.state.location.pathname).toContain('/pedidos/comanda/')
    expect(hayBorrador()).toBe(true)

    await act(() => router.navigate(-1))
    await usuario.click(await screen.findByRole('button', { name: 'Salir' }))
    expect(await screen.findByRole('heading', { name: 'Pedidos de la mesa' })).toBeInTheDocument()
    expect(hayBorrador()).toBe(false)
  }, 15_000)

  it('Atrás vuelve directamente si no se agregaron productos', async () => {
    const { router } = abrirPagina()
    await screen.findByRole('heading', { name: 'Nueva comanda' })
    await act(() => router.navigate(-1))
    expect(await screen.findByRole('heading', { name: 'Pedidos de la mesa' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: '¿Salir sin registrar?' })).toBeNull()
  })

  it.each([28, 0])('muestra y registra el precio de cuenta %s en lugar del precio base', async (precioDeCuenta) => {
    let enviado: unknown
    servidor.use(
      rutaHttp.post('*/api/v1/folios/:folio/cuentas/:cuenta/comandas', async ({ request }) => {
        enviado = await request.json()
        return HttpResponse.json({ ntmp: 1, comanda: '1' })
      }),
    )
    const usuario = userEvent.setup()
    abrirPagina(precioDeCuenta)
    await entrarALaCategoria(usuario)
    const agregar = await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` })
    const monto = (valor: number) => formatoMoneda(valor).replace(/\s/g, ' ')
    expect(screen.getAllByText(monto(precioDeCuenta)).length).toBeGreaterThan(0)
    expect(screen.queryByText(monto(plato.pvta))).toBeNull()
    await usuario.click(agregar)
    await usuario.click(screen.getByRole('button', { name: `Agregar ${plato.descripcion}` }))
    await usuario.click(screen.getAllByRole('button', { name: /^registrar$/i })[0])
    expect(await screen.findByText((texto) =>
      texto.includes(`por ${monto(2 * precioDeCuenta)} para la cuenta`),
    )).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Sí, registrar' }))
    await waitFor(() => expect(enviado).toEqual({
      glos: '', items: [{ cart: plato.cart, cant: 2, precio_visto: precioDeCuenta }],
    }))
  }, 15_000)

  it('verifica el intento desde la pantalla y bloquea Registrar mientras siga pendiente', async () => {
    let envios = 0
    let consultas = 0
    let clave: string | null = null
    servidor.use(
      rutaHttp.post('*/api/v1/folios/:folio/cuentas/:cuenta/comandas', ({ request }) => {
        envios += 1
        clave = request.headers.get('Idempotency-Key')
        return HttpResponse.json({ error: { code: 'GATEWAY_UNAVAILABLE' } }, { status: 502 })
      }),
      rutaHttp.get('*/api/v1/folios/:folio/cuentas/:cuenta/comandas/intento', ({ request }) => {
        expect(request.headers.get('Idempotency-Key')).toBe(clave)
        consultas += 1
        return HttpResponse.json(consultas === 1
          ? { estado: 'sin_confirmar' }
          : { estado: 'registrada', resultado: { ntmp: 42, comanda: '73' } })
      }),
    )
    const usuario = userEvent.setup()
    abrirPagina()
    await entrarALaCategoria(usuario)
    await usuario.click(await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` }))
    await usuario.click(screen.getAllByRole('button', { name: /^registrar$/i })[0])
    await usuario.click(await screen.findByRole('button', { name: 'Sí, registrar' }))

    const verificar = await screen.findByRole('button', { name: 'Verificar registro' })
    expect(clave).toMatch(/^[0-9a-f]{32}$/)
    await usuario.click(verificar)
    await waitFor(() => expect(useAvisos.getState().notice?.message).toMatch(/aún no confirmó/))
    expect(consultas).toBe(1)
    const registrar = screen.getAllByRole('button', { name: /^registrar$/i })
    registrar.forEach((boton) => expect(boton).toBeDisabled())
    await usuario.click(registrar[0])
    expect(envios).toBe(1)

    await usuario.click(verificar)
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Verificar registro' })).toBeNull())
    expect(useAvisos.getState().notice?.message).toMatch(/Registro confirmado.*73/)
    expect(consultas).toBe(2)
    expect(envios).toBe(1)
    expect(sessionStorage.getItem(`rt300-intento-comanda:${ocupada.folio}:${cuenta}`)).toBeNull()
  }, 15_000)

  it('descarta un intento pendiente tras confirmar y vuelve a permitir Registrar', async () => {
    let descartes = 0
    servidor.use(
      rutaHttp.post('*/api/v1/folios/:folio/cuentas/:cuenta/comandas', () =>
        HttpResponse.json({ error: { code: 'GATEWAY_UNAVAILABLE' } }, { status: 502 }),
      ),
      rutaHttp.post('*/api/v1/folios/:folio/cuentas/:cuenta/comandas/intento/descartar', () => {
        descartes += 1
        return HttpResponse.json({ estado: 'descartado' })
      }),
    )
    const usuario = userEvent.setup()
    abrirPagina()
    await entrarALaCategoria(usuario)
    await usuario.click(await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` }))
    await usuario.click(screen.getAllByRole('button', { name: /^registrar$/i })[0])
    await usuario.click(await screen.findByRole('button', { name: 'Sí, registrar' }))

    await usuario.click(await screen.findByRole('button', { name: 'Descartar intento' }))
    await usuario.click(await screen.findByRole('button', { name: 'Sí, descartar' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Verificar registro' })).toBeNull())
    expect(descartes).toBe(1)
    expect(sessionStorage.getItem(`rt300-intento-comanda:${ocupada.folio}:${cuenta}`)).toBeNull()
    screen.getAllByRole('button', { name: /^registrar$/i }).forEach((boton) => expect(boton).toBeEnabled())
  }, 15_000)

  it('al abrir muestra primero las categorías y no los productos', async () => {
    abrirPagina()

    expect(await screen.findByText('Elige una categoría')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: nombreCategoria })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `Agregar ${plato.descripcion}` })).toBeNull()
  })

  it('elegir una categoría muestra sus productos y se puede volver a las categorías', async () => {
    const usuario = userEvent.setup()
    abrirPagina()
    await entrarALaCategoria(usuario)

    expect(
      await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` }),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Cambiar de categoría' }))

    expect(await screen.findByText('Elige una categoría')).toBeInTheDocument()
  })

  it('envía a cocina solo el código y la cantidad de cada producto (el precio lo decide el servidor)', async () => {
    let cuerpo: unknown = null
    let ruta = ''
    servidor.use(
      rutaHttp.post('*/api/v1/folios/:folio/cuentas/:cuenta/comandas', async ({ request }) => {
        cuerpo = await request.json()
        ruta = new URL(request.url).pathname
        return HttpResponse.json({ comanda: 1, estado: 'ok' })
      }),
    )
    const usuario = userEvent.setup()
    abrirPagina()
    await entrarALaCategoria(usuario)

    await usuario.click(await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` }))
    await usuario.click(screen.getByRole('button', { name: `Agregar ${plato.descripcion}` }))
    await usuario.click(screen.getAllByRole('button', { name: /registrar/i })[0])
    expect(cuerpo).toBeNull()
    await usuario.click(await screen.findByRole('button', { name: 'Sí, registrar' }))

    await waitFor(() => expect(cuerpo).not.toBeNull())
    expect(ruta).toBe(`/api/v1/folios/${ocupada.folio}/cuentas/${cuenta}/comandas`)
    expect(cuerpo).toEqual({ glos: '', items: [{ cart: plato.cart, cant: 2, precio_visto: plato.pvta }] })
  })

  it('guarda lo elegido en un borrador, lo recupera al recargar, lo descarta al salir y lo borra al registrar', async () => {
    servidor.use(
      rutaHttp.post('*/api/v1/folios/:folio/cuentas/:cuenta/comandas', () =>
        HttpResponse.json({ ntmp: 1, comanda: '1' }),
      ),
    )
    const usuario = userEvent.setup()
    const primera = abrirPagina()
    await entrarALaCategoria(usuario)
    await usuario.click(await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` }))

    await waitFor(() => expect(hayBorrador()).toBe(true))
    const guardado = Object.entries(sessionStorage)
    primera.unmount()
    expect(hayBorrador()).toBe(false)
    guardado.forEach(([clave, valor]) => sessionStorage.setItem(clave, valor))

    abrirPagina()
    await entrarALaCategoria(usuario)
    expect(
      await screen.findByRole('button', { name: `Quitar ${plato.descripcion}` }),
    ).toBeInTheDocument()

    await usuario.click(screen.getAllByRole('button', { name: /registrar/i })[0])
    await usuario.click(await screen.findByRole('button', { name: 'Sí, registrar' }))

    await waitFor(() => expect(hayBorrador()).toBe(false))
  })

  it('permite eliminar un producto y vaciar toda la comanda', async () => {
    const usuario = userEvent.setup()
    abrirPagina()
    await entrarALaCategoria(usuario)
    const otro = platos.platos[1]

    await usuario.click(await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` }))
    await usuario.click(screen.getByRole('button', { name: `Agregar ${otro.descripcion}` }))

    await usuario.click(screen.getByRole('button', { name: `Eliminar ${plato.descripcion}` }))
    expect(
      screen.queryByRole('button', { name: `Eliminar ${plato.descripcion}` }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Eliminar ${otro.descripcion}` })).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: /vaciar comanda/i }))
    await usuario.click(await screen.findByRole('button', { name: 'Sí, vaciar' }))

    expect(await screen.findByText('Aún no hay productos')).toBeInTheDocument()
    expect(hayBorrador()).toBe(false)
  })

  it.each([1, 0])('envía la nota, el centro y los extras de un producto con subsección %s', async (subseccion) => {
    let cuerpo: { items: unknown[] } | null = null
    const subseccionesConsultadas: string[] = []
    servidor.use(
      rutaHttp.post('*/api/v1/folios/:folio/cuentas/:cuenta/comandas', async ({ request }) => {
        cuerpo = (await request.json()) as { items: unknown[] }
        return HttpResponse.json({ ntmp: 1, comanda: '1' })
      }),
      rutaHttp.get('*/api/v1/menu/platos/:cart/centros-produccion', () =>
        HttpResponse.json({ centros: [{ ccpd: 2, nombre: '2 - BARRA', seleccionado: false }] }),
      ),
      rutaHttp.get('*/api/v1/menu/secciones/:s/:ss/extras', ({ params }) => {
        subseccionesConsultadas.push(String(params.ss))
        return HttpResponse.json({
          extras: [{ cart: 'E1', impt: 5, descripcion: 'EXTRA QUESO', moneda: 'Bs.' }],
        })
      }),
    )
    const usuario = userEvent.setup()
    abrirPagina(undefined, subseccion)
    await entrarALaCategoria(usuario)
    await usuario.click(await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` }))

    await usuario.click(screen.getByRole('button', { name: `Nota de ${plato.descripcion}` }))
    await usuario.type(await screen.findByLabelText('Indicación para cocina'), 'sin sal')
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }))

    await usuario.click(
      screen.getByRole('button', { name: `Centro de producción de ${plato.descripcion}` }),
    )
    await usuario.click(await screen.findByRole('button', { name: /2 - BARRA/ }))
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }))

    await usuario.click(screen.getByRole('button', { name: `Extras de ${plato.descripcion}` }))
    const agregarExtra = await screen.findByRole('button', { name: 'Agregar un EXTRA QUESO' })
    await usuario.click(agregarExtra)
    await usuario.click(agregarExtra)
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }))

    await usuario.click(screen.getAllByRole('button', { name: /registrar/i })[0])
    await usuario.click(await screen.findByRole('button', { name: 'Sí, registrar' }))

    await waitFor(() => expect(cuerpo).not.toBeNull())
    expect(subseccionesConsultadas).toEqual([String(subseccion)])
    expect(cuerpo!.items).toEqual([
      {
        cart: plato.cart,
        cant: 1,
        precio_visto: plato.pvta,
        glos: 'SIN SAL',
        ccpd: 2,
        extras: [{ cart: 'E1', cant: 2, precio_visto: 5 }],
      },
    ])
  }, 15_000)

  it('la vista previa del pedido muestra el formato de 40 columnas sin registrar nada', async () => {
    let enviado = false
    servidor.use(
      rutaHttp.post('*/api/v1/folios/:folio/cuentas/:cuenta/comandas', () => {
        enviado = true
        return HttpResponse.json({ ntmp: 1, comanda: '1' })
      }),
    )
    const usuario = userEvent.setup()
    abrirPagina()
    await entrarALaCategoria(usuario)
    expect(screen.getByRole('button', { name: 'Vista previa del pedido' })).toBeDisabled()

    await usuario.click(await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` }))
    await usuario.click(screen.getByRole('button', { name: 'Vista previa del pedido' }))

    const texto = (await screen.findByLabelText('Texto del pedido')).textContent ?? ''
    expect(texto).toContain('PEDIDO DE MESA')
    expect(texto).toContain(`Mesa  : ${ocupada.mesa}`)
    expect(texto).toContain(plato.descripcion.slice(0, 34).trimEnd())
    expect(enviado).toBe(false)
  })

  it('sin productos el botón de enviar está deshabilitado', async () => {
    abrirPagina()

    await screen.findByText('Elige una categoría')

    expect(screen.getByRole('button', { name: /registrar comanda/i })).toBeDisabled()
  })

  it('si el usuario cancela la confirmación no se envía nada', async () => {
    let enviado = false
    servidor.use(
      rutaHttp.post('*/api/v1/folios/:folio/cuentas/:cuenta/comandas', () => {
        enviado = true
        return HttpResponse.json({ comanda: 1, estado: 'ok' })
      }),
    )
    const usuario = userEvent.setup()
    abrirPagina()
    await entrarALaCategoria(usuario)

    await usuario.click(await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` }))
    await usuario.click(screen.getAllByRole('button', { name: /registrar/i })[0])
    await usuario.click(await screen.findByRole('button', { name: /cancelar/i }))

    expect(enviado).toBe(false)
    expect(screen.queryByRole('button', { name: 'Sí, registrar' })).not.toBeInTheDocument()
  })

  it('la subcategoría se elige con un solo selector y se puede quitar el filtro', async () => {
    const usuario = userEvent.setup()
    abrirPagina()
    await entrarALaCategoria(usuario)
    const sub = secciones.secciones.find((x) => x.csme === primeraSeccion.csme && x.cssm > 0)!

    expect(screen.queryByRole('tab')).toBeNull() // ya no hay una fila de botones
    expect(screen.getAllByRole('button', { name: 'Cambiar de categoría' })).toHaveLength(1) // un solo control para volver
    await usuario.click(await screen.findByRole('button', { name: /subcategoría/i }))
    await usuario.click(
      await screen.findByRole('button', { name: new RegExp(`^${sub.descripcion}`, 'i') }),
    )

    expect(await screen.findByText(/mostrando solo/i)).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: /quitar filtro/i }))
    expect(screen.queryByText(/mostrando solo/i)).toBeNull()
  })

  it('en modo de prueba avisa que la comanda no llega a cocina ni al consumo', async () => {
    const usuario = userEvent.setup()
    servidor.use(
      rutaHttp.get('*/api/v1/health', () =>
        HttpResponse.json({ status: 'ok', db: true, impresion: 'simulada' }),
      ),
      rutaHttp.post('*/api/v1/folios/:folio/cuentas/:cuenta/comandas', () =>
        HttpResponse.json({ comanda: 1, ntmp: 5 }, { status: 201 }),
      ),
    )
    abrirPagina()
    await entrarALaCategoria(usuario)
    await usuario.click(await screen.findByRole('button', { name: `Agregar ${plato.descripcion}` }))
    await usuario.click(screen.getAllByRole('button', { name: /registrar/i })[0])
    await usuario.click(await screen.findByRole('button', { name: 'Sí, registrar' }))

    await waitFor(() => expect(useAvisos.getState().notice?.title).toMatch(/modo de prueba/i))
    expect(useAvisos.getState().notice?.message).toMatch(/no llega a cocina/i)
  })
})

import { delay, HttpResponse, http as rutaHttp } from 'msw'
import { describe, expect, it } from 'vitest'
import { servidor } from '@/test/servidor'
import { http } from '@/lib/http'
import { consultarIntentoComanda, descartarIntentoComanda, enviarComanda, hayIntentoComanda } from './api'

describe('enviarComanda: validación antes de salir del navegador', () => {
  it('verifica un intento pendiente por GET y conserva la clave hasta confirmarlo', async () => {
    const registro = 'rt300-intento-comanda:13:2'
    const clave = 'b'.repeat(32)
    sessionStorage.setItem(registro, clave)
    const claves: (string | null)[] = []
    servidor.use(
      rutaHttp.get('*/api/v1/folios/13/cuentas/2/comandas/intento', ({ request }) => {
        claves.push(request.headers.get('Idempotency-Key'))
        return HttpResponse.json(claves.length === 1
          ? { estado: 'sin_confirmar' }
          : { estado: 'registrada', resultado: { ntmp: 42, comanda: '42' } })
      }),
    )
    await expect(consultarIntentoComanda(13, 2)).resolves.toEqual({ estado: 'sin_confirmar' })
    expect(hayIntentoComanda(13, 2)).toBe(true)
    await expect(consultarIntentoComanda(13, 2)).resolves.toMatchObject({ estado: 'registrada' })
    expect(hayIntentoComanda(13, 2)).toBe(false)
    expect(claves).toEqual([clave, clave])
  })

  it('tras agotar la espera, vuelve a solicitar el resultado con la misma clave', async () => {
    const claves: (string | null)[] = []
    const tiempos: (number | undefined)[] = []
    const enviadas: unknown[] = []
    const interceptor = http.interceptors.request.use((config) => {
      tiempos.push(config.timeout)
      enviadas.push(config.headers.get('Idempotency-Key'))
      if (tiempos.length === 1) {
        config.adapter = 'fetch'
        config.timeout = 1500
      }
      return config
    })
    servidor.use(
      rutaHttp.post('*/api/v1/folios/12/cuentas/2/comandas', async ({ request }) => {
        claves.push(request.headers.get('Idempotency-Key'))
        if (claves.length === 1) await delay(2500)
        return HttpResponse.json({ ntmp: 42, comanda: '42' })
      }),
    )
    try {
      const datos = { glos: '', items: [{ cart: '5101004', cant: 1 }] }
      await expect(enviarComanda(12, 2, datos)).rejects.toMatchObject({
        code: 'COMANDA_RESULTADO_INCIERTO',
        message: expect.stringContaining('Revisa las comandas de la mesa'),
      })
      await expect(enviarComanda(12, 2, datos)).resolves.toMatchObject({ ntmp: 42 })
      expect(tiempos).toEqual([75_000, 75_000])
      expect(enviadas[0]).toMatch(/^[0-9a-f]{32}$/)
      expect(enviadas).toEqual([enviadas[0], enviadas[0]])
      expect(claves.every((c) => c === enviadas[0])).toBe(true)
    } finally {
      http.interceptors.request.eject(interceptor)
    }
  }, 15_000)

  it('avisa de un resultado incierto y conserva la clave hasta recibir confirmación', async () => {
    const claves: (string | null)[] = []
    servidor.use(
      rutaHttp.post('*/api/v1/folios/10/cuentas/2/comandas', ({ request }) => {
        claves.push(request.headers.get('Idempotency-Key'))
        if (claves.length === 1) {
          return HttpResponse.json({ error: { code: 'GATEWAY_UNAVAILABLE' } }, { status: 502 })
        }
        return HttpResponse.json({ ntmp: 12, comanda: '12' })
      }),
    )
    const datos = { glos: '', items: [{ cart: '5101004', cant: 1 }] }
    await expect(enviarComanda(10, 2, datos)).rejects.toMatchObject({
      code: 'COMANDA_RESULTADO_INCIERTO',
      message: expect.stringContaining('Revisa las comandas de la mesa'),
    })
    await expect(enviarComanda(10, 2, datos)).resolves.toMatchObject({ ntmp: 12 })
    expect(claves[0]).toMatch(/^[0-9a-f]{32}$/)
    expect(claves[1]).toBe(claves[0])
  })

  it('libera la clave local ante un fallo definitivo del servidor', async () => {
    servidor.use(
      rutaHttp.post('*/api/v1/folios/20/cuentas/1/comandas', () =>
        HttpResponse.json({ error: { code: 'ERROR_INTERNO' } }, { status: 500 }),
      ),
    )
    const datos = { glos: '', items: [{ cart: '5101004', cant: 1 }] }
    await expect(enviarComanda(20, 1, datos)).rejects.toMatchObject({ code: 'ERROR_INTERNO' })
    expect(hayIntentoComanda(20, 1)).toBe(false)
  })

  it('descarta un intento pendiente y libera la clave local', async () => {
    sessionStorage.setItem('rt300-intento-comanda:21:1', 'c'.repeat(32))
    const claves: (string | null)[] = []
    servidor.use(
      rutaHttp.post('*/api/v1/folios/21/cuentas/1/comandas/intento/descartar', ({ request }) => {
        claves.push(request.headers.get('Idempotency-Key'))
        return HttpResponse.json({ estado: 'descartado' })
      }),
    )
    await descartarIntentoComanda(21, 1)
    expect(claves).toEqual(['c'.repeat(32)])
    expect(hayIntentoComanda(21, 1)).toBe(false)
  })

  const espiar = () => {
    const llamadas: unknown[] = []
    servidor.use(
      rutaHttp.post('*/api/v1/folios/:folio/cuentas/:cuenta/comandas', async ({ request }) => {
        llamadas.push(await request.json())
        return HttpResponse.json({ ntmp: 1, comanda: '1' })
      }),
    )
    return llamadas
  }

  it('manda solo código y cantidad, descartando cualquier campo extra', async () => {
    const llamadas = espiar()

    await enviarComanda(1, 1, {
      glos: '',
      items: [{ cart: '5101004', cant: 2, pvta: 0.01 } as { cart: string; cant: number }],
    })

    expect(llamadas).toEqual([{ glos: '', items: [{ cart: '5101004', cant: 2 }] }])
  })

  it('rechaza cantidades fuera de rango, vacías o con demasiados productos', async () => {
    const llamadas = espiar()
    const unItem = (cant: number) => ({ glos: '', items: [{ cart: '5101004', cant }] })

    await expect(enviarComanda(1, 1, unItem(0))).rejects.toThrow()
    await expect(enviarComanda(1, 1, unItem(100))).rejects.toThrow()
    await expect(enviarComanda(1, 1, unItem(1.5))).rejects.toThrow()
    await expect(enviarComanda(1, 1, { glos: '', items: [] })).rejects.toThrow()
    await expect(
      enviarComanda(1, 1, {
        glos: '',
        items: Array.from({ length: 101 }, (_, i) => ({ cart: `P${i}`, cant: 1 })),
      }),
    ).rejects.toThrow()

    expect(llamadas).toHaveLength(0)
  })
})

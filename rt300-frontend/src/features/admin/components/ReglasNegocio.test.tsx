import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http as rutaHttp } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderConProveedores } from '@/test/render'
import { servidor } from '@/test/servidor'
import { ReglasNegocio } from './ReglasNegocio'

const abrir = () => {
  const enviados: boolean[] = []
  let activa = false
  servidor.use(
    rutaHttp.get('*/api/v1/negocio/reglas', () =>
      HttpResponse.json({ autorizador_distinto: activa }),
    ),
    rutaHttp.put('*/api/v1/negocio/reglas', async ({ request }) => {
      activa = ((await request.json()) as { autorizador_distinto: boolean }).autorizador_distinto
      enviados.push(activa)
      return HttpResponse.json({ autorizador_distinto: activa })
    }),
  )
  renderConProveedores(<ReglasNegocio />)
  return enviados
}

const interruptor = () =>
  screen.findByRole('switch', { name: 'Al eliminar, debe autorizar otra persona' })

describe('ReglasNegocio', () => {
  it('pregunta antes de activar la regla y la guarda al confirmar', async () => {
    const usuario = userEvent.setup()
    const enviados = abrir()
    expect(await interruptor()).toHaveAttribute('aria-checked', 'false')

    await usuario.click(await interruptor())
    expect(enviados).toEqual([])
    await usuario.click(await screen.findByRole('button', { name: 'Activar' }))

    await waitFor(async () =>
      expect(await interruptor()).toHaveAttribute('aria-checked', 'true'),
    )
    expect(enviados).toEqual([true])
  })

  it('si se cancela no cambia nada', async () => {
    const usuario = userEvent.setup()
    const enviados = abrir()

    await usuario.click(await interruptor())
    await usuario.click(await screen.findByRole('button', { name: 'Cancelar' }))

    expect(await interruptor()).toHaveAttribute('aria-checked', 'false')
    expect(enviados).toEqual([])
  })
})

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Plato } from '../types'
import { TarjetaProducto } from './TarjetaProducto'

const plato = { id: 'A 1', nombre: 'AGUA', precio: 8 } as Plato

const dibujar = (datos: Plato) =>
  render(
    <ul>
      <TarjetaProducto plato={datos} cantidad={0} indice={0} alCambiarCantidad={() => {}} />
    </ul>,
  )

describe('TarjetaProducto', () => {
  it('muestra la imagen del producto cuando tiene una', () => {
    const { container } = dibujar({ ...plato, imagen: 'agua.jpg' })

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      '/api/v1/menu/platos/A%201/imagen?w=320&v=agua.jpg',
    )
  })

  it('sin imagen solo muestra nombre y precio', () => {
    const { container } = dibujar(plato)

    expect(screen.getByText('AGUA')).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
  })

  it('al tocar la tarjeta agrega uno, y el botón no suma dos veces', () => {
    const alCambiar = vi.fn()
    render(
      <ul>
        <TarjetaProducto plato={plato} cantidad={0} indice={0} alCambiarCantidad={alCambiar} />
      </ul>,
    )

    fireEvent.click(screen.getByText('AGUA'))
    expect(alCambiar).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Agregar AGUA' }))
    expect(alCambiar).toHaveBeenCalledTimes(2)
    expect(alCambiar).toHaveBeenLastCalledWith(plato, 1)
  })
})

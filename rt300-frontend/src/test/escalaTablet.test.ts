import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import guion from '../../public/escala-inicial.js?raw'

const NORMAL = 'width=device-width, initial-scale=1.0, viewport-fit=cover'
const contenido = () => document.querySelector('meta[name="viewport"]')!.getAttribute('content')

const cargarEn = (ancho: number, alto: number, tactil: boolean) => {
  vi.stubGlobal('screen', { width: ancho, height: alto })
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: tactil && consulta === '(pointer: coarse)',
  }))
  new Function(guion)()
}

beforeEach(() => {
  document.head.innerHTML = `<meta name="viewport" content="${NORMAL}" />`
})

afterEach(() => vi.unstubAllGlobals())

describe('escala en tablets', () => {
  it.each([
    ['tablet del restaurante vertical', 610, 976],
    ['tablet del restaurante horizontal', 976, 610],
    ['tablet de 7 pulgadas', 600, 960],
  ])('%s se muestra a 75 %%', (_nombre, ancho, alto) => {
    cargarEn(ancho, alto, true)

    expect(contenido()).toBe('width=device-width, initial-scale=0.75, viewport-fit=cover')
  })

  it.each([
    ['celular vertical', 390, 844, true],
    ['celular horizontal', 844, 390, true],
    ['celular grande', 480, 1040, true],
    ['iPad', 768, 1024, true],
    ['tablet grande', 800, 1280, true],
    ['computadora', 1920, 1080, false],
    ['ventana de computadora de 610', 610, 976, false],
  ])('%s no cambia', (_nombre, ancho, alto, tactil) => {
    cargarEn(ancho, alto, tactil)

    expect(contenido()).toBe(NORMAL)
  })
})

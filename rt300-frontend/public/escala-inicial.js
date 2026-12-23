// En las tablets chicas (la del restaurante mide 610 x 976) la app se ve a 75 %, igual que con el zoom del navegador,
// sin que nadie tenga que configurarlo. Celulares, tablets más grandes y computadoras no cambian.
// Cuenta el lado menor de una pantalla táctil, entre LADO_MINIMO (por debajo es celular) y LADO_MAXIMO.
// Para cambiar la escala, ajustar ESCALA (1 = tamaño normal).
;(function () {
  var ESCALA = 0.75
  var LADO_MINIMO = 500
  var LADO_MAXIMO = 610
  try {
    var lado = Math.min(screen.width, screen.height)
    var esTabletChica =
      matchMedia('(pointer: coarse)').matches && lado >= LADO_MINIMO && lado <= LADO_MAXIMO
    if (!esTabletChica) return
    document
      .querySelector('meta[name="viewport"]')
      .setAttribute('content', 'width=device-width, initial-scale=' + ESCALA + ', viewport-fit=cover')
  } catch (e) {}
})()

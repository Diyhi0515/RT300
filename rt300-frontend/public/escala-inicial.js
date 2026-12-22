// En tablets la app se ve a 75 %, igual que con el zoom del navegador, sin que nadie tenga que configurarlo.
// Tablet = pantalla táctil cuyo lado menor mide al menos 600 px; celulares y computadoras no cambian.
// Para cambiar la escala, ajustar ESCALA (1 = tamaño normal).
;(function () {
  var ESCALA = 0.75
  try {
    var esTablet =
      matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) >= 600
    if (!esTablet) return
    document
      .querySelector('meta[name="viewport"]')
      .setAttribute('content', 'width=device-width, initial-scale=' + ESCALA + ', viewport-fit=cover')
  } catch (e) {}
})()

const dolares = new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'USD' })

const importe = new Intl.NumberFormat('de-DE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export const formatoNumero = (valor: number) => importe.format(valor)

export const formatoMoneda = (valor: number, codigo?: string) =>
  codigo === 'USD'
    ? dolares.format(valor)
    : `${valor < 0 ? '-' : ''}Bs${importe.format(Math.abs(valor))}`

export const formatoTotalMesa = (valor: number) => (valor === 0 ? 'Bs0' : formatoMoneda(valor))

export const formatoHora = (marca: number) =>
  new Date(marca).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })

export const tiempoTranscurrido = (marca: number) => {
  const minutos = Math.max(0, Math.round((Date.now() - marca) / 60_000))
  if (minutos < 1) return 'Recién abierta'
  if (minutos < 60) return `${minutos} min`
  const horas = Math.floor(minutos / 60)
  return `${horas} h ${minutos % 60} min`
}

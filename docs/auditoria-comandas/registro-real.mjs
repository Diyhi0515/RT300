import { llamar, entrar } from './api.mjs'

const usuario = process.env.USUARIO ?? 'GP1'
const folio = Number(process.env.FOLIO ?? 252535)
const cuenta = Number(process.env.CUENTA ?? 1)

const sesion = await entrar(usuario)
const token = sesion.token
const cuerpo = {
  glos: 'AUDITORIA-RT300',
  items: [{ cart: '01001', cant: 2, glos: 'PRUEBA NOTA' }],
}

const primera = await llamar('POST', `/folios/${folio}/cuentas/${cuenta}/comandas`, { token, cuerpo })
console.log('1 envío', primera.status, JSON.stringify(primera.datos))

const segunda = await llamar('POST', `/folios/${folio}/cuentas/${cuenta}/comandas`, { token, cuerpo })
console.log('2 envío idéntico', segunda.status, JSON.stringify(segunda.datos))

const reintento = await llamar('POST', `/comandas/${primera.datos?.ntmp}/reintentar`, {
  token,
  cuerpo: { nfol: folio, ncta: cuenta, glos: '' },
})
console.log('reintento de la primera', reintento.status, JSON.stringify(reintento.datos))

const paralelo = await Promise.all(
  Array.from({ length: 5 }, () =>
    llamar('POST', `/folios/${folio}/cuentas/${cuenta}/comandas`, { token, cuerpo }),
  ),
)
const numeros = paralelo.map((r) => r.datos?.ntmp)
console.log('5 envíos en paralelo', numeros.join(','), 'distintos:', new Set(numeros).size)
console.log('Verificar con SQL (solo lectura):')
console.log(
  `SELECT rttmpntra, rttmptipo, rttmpgl01, rttmpgl03, rttmpgl04, rttmpgl05, rttmpgl06, rttmpgl08, rttmpgl10, rttmpgl11, rttmpgl12 FROM rttmp WHERE rttmpntra >= ${primera.datos?.ntmp} ORDER BY rttmpntra, rttmptipo`,
)

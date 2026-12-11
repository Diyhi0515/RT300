import { llamar, entrar, clave } from './api.mjs'
const g = await entrar('GP1'); const t = g.token
const d = (r) => String(r.status).padEnd(4) + (r.datos?.error?.code ?? JSON.stringify(r.datos).slice(0, 110)) + (r.datos?.error?.message ? ' | ' + r.datos.error.message.slice(0, 80) : '')
const ok = { items: [{ cart: '01001', cant: 1 }] }
// Estas llamadas se rechazan ANTES de escribir: ver administrar.py / armar.py
console.log('otro local folio 252518 enviar     ', d(await llamar('POST', '/folios/252518/cuentas/1/comandas', { token: t, cuerpo: ok, cabeceras: { 'Idempotency-Key': clave() } })))
console.log('otro local folio 294 listar        ', d(await llamar('GET', '/folios/294/comandas?mesa=PI02', { token: t })))
console.log('cuenta cerrada folio 12 cta 1       ', d(await llamar('POST', '/folios/12/cuentas/1/comandas', { token: t, cuerpo: ok, cabeceras: { 'Idempotency-Key': clave() } })))
console.log('listar HPB01 (68 comandas)          ', d(await llamar('GET', '/folios/252438/comandas?mesa=HPB01', { token: t })).slice(0, 160))
console.log('listar mesa distinta               ', d(await llamar('GET', '/folios/252438/comandas?mesa=HPB02', { token: t })))
console.log('listar folio sin comandas HPB13    ', d(await llamar('GET', '/folios/252535/comandas?mesa=HPB13', { token: t })))
console.log('listar sin parámetro mesa          ', d(await llamar('GET', '/folios/252438/comandas', { token: t })))
console.log('motivos                            ', d(await llamar('GET', '/comandas/motivos-eliminacion', { token: t })))
const base = { nfol: 252438, mesa: 'HPB01', mtvo: 1, items: [{ ncom: 999999999, item: 1 }] }
console.log('eliminar autorizador inexistente   ', d(await llamar('POST', '/comandas/eliminar', { token: t, cuerpo: { ...base, uaut: 'NOEXISTE', cont: 'x' } })))
console.log('eliminar clave errada              ', d(await llamar('POST', '/comandas/eliminar', { token: t, cuerpo: { ...base, uaut: 'GP2', cont: 'mala' } })))
console.log('eliminar mesa no coincide          ', d(await llamar('POST', '/comandas/eliminar', { token: t, cuerpo: { ...base, mesa: 'HPB02', uaut: 'GP2', cont: '123456' } })))
console.log('eliminar motivo inválido           ', d(await llamar('POST', '/comandas/eliminar', { token: t, cuerpo: { ...base, mtvo: 987654, uaut: 'GP2', cont: '123456' } })))
console.log('eliminar items no vigentes         ', d(await llamar('POST', '/comandas/eliminar', { token: t, cuerpo: { ...base, uaut: 'GP2', cont: '123456' } })))
console.log('reimprimir con items falsos       ', d(await llamar('POST', '/comandas/reimprimir', { token: t, cuerpo: { ...base, uaut: 'GP2', cont: 'x' } })))
console.log('reimprimir autorizador inexistente ', d(await llamar('POST', '/comandas/reimprimir', { token: t, cuerpo: { ...base, uaut: 'NOEXISTE', cont: 'x' } })))
console.log('eliminar sin token                 ', d(await llamar('POST', '/comandas/eliminar', { cuerpo: { ...base, uaut: 'GP2', cont: 'x' } })))
console.log('eliminar items vacíos              ', d(await llamar('POST', '/comandas/eliminar', { token: t, cuerpo: { ...base, items: [], uaut: 'GP2', cont: 'x' } })))
// Fuerza bruta de la clave del autorizador: ¿cuántos intentos deja?
let bloqueo = null
for (let i = 1; i <= 25; i++) {
  const r = await llamar('POST', '/comandas/eliminar', { token: t, cuerpo: { ...base, uaut: 'GP2', cont: 'x' + i } })
  if (r.status === 429) { bloqueo = i; break }
}
console.log('intentos con clave errada antes del 429:', bloqueo ? bloqueo - 1 : 'sin bloqueo en 25')

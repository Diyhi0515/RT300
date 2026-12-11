import { llamar, entrar, clave, resumen } from './api.mjs'
const g1 = (await entrar('GP1')).token
const g3 = (await entrar('GP3')).token
const F = 252535
const ruta = `/folios/${F}/cuentas/1/comandas`
const cuerpo = { glos: 'AUDITORIA2', items: [{ cart: '01001', cant: 1, glos: 'A2-IDEM' }] }
const otro = { glos: 'AUDITORIA2', items: [{ cart: '01001', cant: 2, glos: 'A2-IDEM' }] }
const k1 = clave()
const p = (t, r) => console.log(t.padEnd(52), resumen(r))
p('1 primer envío con clave', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k1 } }))
p('2 mismo envío y misma clave', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k1 } }))
p('3 misma clave, otro contenido', await llamar('POST', ruta, { token: g1, cuerpo: otro, cabeceras: { 'Idempotency-Key': k1 } }))
p('4 misma clave, otro usuario (GP3)', await llamar('POST', ruta, { token: g3, cuerpo, cabeceras: { 'Idempotency-Key': k1 } }))
p('5 consulta intento (registrada)', await llamar('GET', `${ruta}/intento`, { token: g1, cabeceras: { 'Idempotency-Key': k1 } }))
p('6 consulta intento de otro usuario', await llamar('GET', `${ruta}/intento`, { token: g3, cabeceras: { 'Idempotency-Key': k1 } }))
p('7 consulta intento clave inexistente', await llamar('GET', `${ruta}/intento`, { token: g1, cabeceras: { 'Idempotency-Key': clave() } }))
for (const [n, k] of [['mayúsculas', clave().toUpperCase()], ['31 caracteres', clave().slice(1)], ['no hexadecimal', 'z'.repeat(32)], ['vacía', ''], ['con espacios', ' ' + clave().slice(1) + ' ']]) {
  p(`8 clave inválida (${n})`, await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k } }))
}
p('9 consulta sin cabecera', await llamar('GET', `${ruta}/intento`, { token: g1 }))
p('10 sin clave (compatibilidad), 1.º', await llamar('POST', ruta, { token: g1, cuerpo }))
p('11 sin clave (compatibilidad), 2.º', await llamar('POST', ruta, { token: g1, cuerpo }))
p('12 clave nueva, mismo contenido', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': clave() } }))
const kp = clave()
const par = await Promise.all(Array.from({ length: 6 }, () => llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': kp } })))
console.log('13 seis envíos paralelos, misma clave:', par.map((r) => `${r.status}${r.datos?.ntmp ? '/' + r.datos.ntmp : ''}${r.datos?.error?.code ? '/' + r.datos.error.code : ''}`).join('  '))
const kv = clave()
p('14 validación falla (cant 0) con clave', await llamar('POST', ruta, { token: g1, cuerpo: { items: [{ cart: '01001', cant: 0 }] }, cabeceras: { 'Idempotency-Key': kv } }))
p('15 misma clave ahora con cuerpo válido', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': kv } }))
p('16 cuenta cerrada/inexistente con clave', await llamar('POST', `/folios/${F}/cuentas/999/comandas`, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': clave() } }))

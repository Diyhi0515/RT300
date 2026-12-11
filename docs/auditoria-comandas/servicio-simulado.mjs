import { writeFileSync } from 'node:fs'
import { llamar, entrar, clave, resumen } from './api.mjs'
const modo = (m) => writeFileSync(new URL('./modo.txt', import.meta.url), m)
const g1 = (await entrar('GP1')).token
const F = 252535
const ruta = `/folios/${F}/cuentas/1/comandas`
const cuerpo = { glos: 'AUDITORIA2', items: [{ cart: '01001', cant: 1, glos: 'A2-SERV' }] }
const p = (t, r) => console.log(t.padEnd(58), resumen(r))

modo('caido'); const k1 = clave()
p('S1 servicio caído, clave K1', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k1 } }))
p('   consulta del intento K1', await llamar('GET', `${ruta}/intento`, { token: g1, cabeceras: { 'Idempotency-Key': k1 } }))
modo('ok')
p('   servicio recuperado, reintento con K1', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k1 } }))
p('   consulta del intento K1 otra vez', await llamar('GET', `${ruta}/intento`, { token: g1, cabeceras: { 'Idempotency-Key': k1 } }))
p('   reintento K1 con el contenido cambiado', await llamar('POST', ruta, { token: g1, cuerpo: { ...cuerpo, items: [{ cart: '01001', cant: 2 }] }, cabeceras: { 'Idempotency-Key': k1 } }))

modo('rechaza'); const k2 = clave()
p('S2 servicio rechaza, clave K2', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k2 } }))
modo('ok')
p('   reintento K2 (servicio ya acepta)', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k2 } }))
p('   consulta K2', await llamar('GET', `${ruta}/intento`, { token: g1, cabeceras: { 'Idempotency-Key': k2 } }))

modo('error'); const k3 = clave()
p('S3 error inesperado, clave K3', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k3 } }))
modo('ok')
p('   reintento K3', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k3 } }))

modo('lento:35'); const k4 = clave(); const t0 = Date.now()
const lento = llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k4 } })
await new Promise((r) => setTimeout(r, 3000))
p('S4 durante el envío lento (3 s), mismo K4', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k4 } }))
p('   consulta K4 durante el envío', await llamar('GET', `${ruta}/intento`, { token: g1, cabeceras: { 'Idempotency-Key': k4 } }))
const r4 = await lento
console.log('S4 respuesta final tras', ((Date.now() - t0) / 1000).toFixed(1), 's:', resumen(r4))
p('   consulta K4 al terminar', await llamar('GET', `${ruta}/intento`, { token: g1, cabeceras: { 'Idempotency-Key': k4 } }))
modo('ok')

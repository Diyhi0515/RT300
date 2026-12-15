import { execSync } from 'node:child_process'
import { llamar, entrar, clave, resumen } from './api.mjs'
const p = (t, r) => console.log(t.padEnd(52), resumen(r))
const g1 = (await entrar('GP1')).token
const ruta = '/folios/252535/cuentas/1/comandas'
const cuerpo = { glos: 'AUDITORIA2', items: [{ cart: '01001', cant: 1, glos: 'A2-BD' }] }
const k = clave()
execSync('docker stop rt-axon-db', { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
p('envío con la base apagada (clave K)', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k } }))
execSync('docker start rt-axon-db', { stdio: 'ignore' })
for (let i = 0; i < 40; i++) { try { if (execSync("docker inspect rt-axon-db --format '{{.State.Health.Status}}'").toString().includes('healthy')) break } catch {} await new Promise((r) => setTimeout(r, 3000)) }
p('consulta del intento K con la base de vuelta', await llamar('GET', `${ruta}/intento`, { token: g1, cabeceras: { 'Idempotency-Key': k } }))
p('reintento con K (nada se había enviado)', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': k } }))

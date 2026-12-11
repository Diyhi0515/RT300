import { execSync } from 'node:child_process'
import { llamar, entrar, clave, resumen } from './api.mjs'
const p = (t, r) => console.log(t.padEnd(46), resumen(r))
const g1 = (await entrar('GP1')).token
execSync('docker stop rt-axon-db', { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
console.log('--- con la base apagada (token obtenido antes) ---')
p('lista de usuarios del login', await llamar('GET', '/auth/usuarios'))
p('mesas', await llamar('GET', '/salon/mesas', { token: g1 }))
p('platos', await llamar('GET', '/menu/secciones/8/1/platos', { token: g1 }))
p('enviar comanda', await llamar('POST', '/folios/252535/cuentas/1/comandas', { token: g1, cuerpo: { items: [{ cart: '01001', cant: 1 }] }, cabeceras: { 'Idempotency-Key': clave() } }))
p('consulta de intento', await llamar('GET', '/folios/252535/cuentas/1/comandas/intento', { token: g1, cabeceras: { 'Idempotency-Key': clave() } }))
p('login', await entrar('GP1'))
execSync('docker start rt-axon-db', { stdio: 'ignore' })

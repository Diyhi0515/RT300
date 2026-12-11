import { execFileSync } from 'node:child_process'
import { llamar, entrar, clave, resumen } from './api.mjs'
const p = (t, r) => console.log(t.padEnd(56), resumen(r))
const g1 = (await entrar('GP1')).token
const ruta = '/folios/252535/cuentas/1/comandas'
const cuerpo = { glos: 'AUDITORIA2', items: [{ cart: '01001', cant: 1, glos: 'A2-PERM' }] }
const root = (...a) => execFileSync('docker', ['exec', '-u', 'root', 'rt300-auditoria', ...a]).toString().trim()
execFileSync('docker', ['exec', '-u', 'root', 'rt300-auditoria', 'chmod', '555', '/data/app'])
try {
  p('envío con clave, carpeta de datos sin escritura', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': clave() } }))
  p('envío sin clave (compatibilidad)', await llamar('POST', ruta, { token: g1, cuerpo }))
  p('consulta de intento', await llamar('GET', `${ruta}/intento`, { token: g1, cabeceras: { 'Idempotency-Key': clave() } }))
} finally { execFileSync('docker', ['exec', '-u', 'root', 'rt300-auditoria', 'chmod', '755', '/data/app']) }
p('envío con permisos restablecidos', await llamar('POST', ruta, { token: g1, cuerpo, cabeceras: { 'Idempotency-Key': clave() } }))
const py = 'import sqlite3;print(sqlite3.connect("/data/app/intentos_comanda.sqlite").execute("select count(*), sum(resultado is null) from intentos").fetchone())'
console.log('filas en la tabla de intentos (total, sin confirmar):', root('python', '-c', py))

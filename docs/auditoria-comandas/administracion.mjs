import { llamar, entrar, clave, resumen } from './api.mjs'
const p = (t, r) => console.log(t.padEnd(64), resumen(r))
const g4 = (await entrar('GP4')).token
const ruta = '/folios/252535/cuentas/1/comandas'
p('B-08 producto a Bs 0 (11008 CALDO DE PECHO)', await llamar('POST', ruta, { token: g4, cuerpo: { glos: 'AUDITORIA3', items: [{ cart: '11008', cant: 1, glos: 'A3-CERO', precio_visto: 0 }] }, cabeceras: { 'Idempotency-Key': clave() } }))
const lista = await llamar('GET', '/folios/252438/comandas?mesa=HPB01', { token: g4 })
const d = lista.datos.detalle[0]
const base = { nfol: 252438, mesa: 'HPB01', mtvo: 2, items: [{ ncom: d.ncom, item: d.item }] }
p('B-02 reimprimir SIN clave', await llamar('POST', '/comandas/reimprimir', { token: g4, cuerpo: { ...base, uaut: 'GP2' } }))
p('B-04 reimprimir: GP4 se autoriza a sí mismo', await llamar('POST', '/comandas/reimprimir', { token: g4, cuerpo: { ...base, uaut: 'GP4', cont: '123456' } }))
p('B-04 eliminar: GP4 se autoriza a sí mismo', await llamar('POST', '/comandas/eliminar', { token: g4, cuerpo: { ...base, uaut: 'GP4', cont: '123456' } }))
p('reimprimir con la clave correcta de GP2 (otra persona)', await llamar('POST', '/comandas/reimprimir', { token: g4, cuerpo: { ...base, uaut: 'GP2', cont: '123456' } }))
for (let i = 1; i <= 6; i++) p(`B-03 intento ${i} con clave mala para el autorizador GP5`, await llamar('POST', '/comandas/reimprimir', { token: g4, cuerpo: { ...base, uaut: 'GP5', cont: 'mala' + i } }))
p('B-03 clave CORRECTA de GP5 tras el bloqueo', await llamar('POST', '/comandas/reimprimir', { token: g4, cuerpo: { ...base, uaut: 'GP5', cont: '123456' } }))

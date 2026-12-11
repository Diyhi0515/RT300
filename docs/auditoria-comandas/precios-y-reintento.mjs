import { llamar, entrar, clave, resumen } from './api.mjs'
const g1 = (await entrar('GP1')).token
const F = 252535
const p = (t, r) => console.log(t.padEnd(56), resumen(r))
const base = await llamar('GET', '/menu/secciones/8/1/platos', { token: g1 })
const ctx = await llamar('GET', `/menu/secciones/8/1/platos?folio=${F}&cuenta=1`, { token: g1 })
const f = (r) => r.datos?.platos?.find((x) => x.cart.trim() === '01001')
console.log('lista base 01001:', JSON.stringify(f(base)), '\nlista con cuenta 01001:', JSON.stringify(f(ctx)))
console.log('platos base:', base.datos.platos.length, ' con cuenta:', ctx.datos.platos.length)
p('folio sin cuenta', await llamar('GET', `/menu/secciones/8/1/platos?folio=${F}`, { token: g1 }))
p('cuenta sin folio', await llamar('GET', `/menu/secciones/8/1/platos?cuenta=1`, { token: g1 }))
p('folio negativo', await llamar('GET', `/menu/secciones/8/1/platos?folio=-1&cuenta=1`, { token: g1 }))
p('folio de otro local', await llamar('GET', `/menu/secciones/8/1/platos?folio=252518&cuenta=1`, { token: g1 }))
p('cuenta inexistente', await llamar('GET', `/menu/secciones/8/1/platos?folio=${F}&cuenta=9999`, { token: g1 }))
p('folio texto', await llamar('GET', `/menu/secciones/8/1/platos?folio=abc&cuenta=1`, { token: g1 }))
const ex = await llamar('GET', `/menu/secciones/8/1/extras?folio=${F}&cuenta=1`, { token: g1 })
p('extras con cuenta', ex)
const ruta = `/folios/${F}/cuentas/1/comandas`
for (const [n, pv] of [['precio_visto igual (3)', 3], ['precio_visto distinto (2.5)', 2.5], ['precio_visto 0', 0], ['precio_visto negativo', -1], ['precio_visto 3.0000001', 3.0000001], ['precio_visto texto', 'x']]) {
  p(n, await llamar('POST', ruta, { token: g1, cuerpo: { glos: 'AUDITORIA2', items: [{ cart: '01001', cant: 1, glos: 'A2-PRECIO', precio_visto: pv }] }, cabeceras: { 'Idempotency-Key': clave() } }))
}
p('precio_visto en extra inexistente', await llamar('POST', ruta, { token: g1, cuerpo: { items: [{ cart: '01001', cant: 1, extras: [{ cart: 'X', cant: 1, precio_visto: 1 }] }] }, cabeceras: { 'Idempotency-Key': clave() } }))
const sinPrecio = await llamar('GET', '/menu/secciones/1/0/platos', { token: g1 })
p('producto inexistente', await llamar('POST', ruta, { token: g1, cuerpo: { items: [{ cart: 'NOEXISTE', cant: 1 }] }, cabeceras: { 'Idempotency-Key': clave() } }))
p('listar comandas mesa sin comandas', await llamar('GET', `/folios/${F}/comandas?mesa=HPB13`, { token: g1 }))
p('listar comandas mesa equivocada', await llamar('GET', `/folios/${F}/comandas?mesa=HPB99`, { token: g1 }))
p('listar folio inexistente', await llamar('GET', `/folios/99999999/comandas?mesa=X`, { token: g1 }))
p('reintentar (ruta deshabilitada) válido', await llamar('POST', '/comandas/312841/reintentar', { token: g1, cuerpo: { nfol: F, ncta: 1, glos: '' } }))
p('reintentar sin cuerpo', await llamar('POST', '/comandas/312841/reintentar', { token: g1, cuerpo: {} }))
p('reintentar sin token', await llamar('POST', '/comandas/312841/reintentar', { cuerpo: { nfol: F, ncta: 1 } }))

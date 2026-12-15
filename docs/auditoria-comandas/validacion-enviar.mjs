import { llamar, entrar, clave, BASE } from './api.mjs'
const g = await entrar('GP1'); const t = g.token
const F = 252535, URL = (f = F, c = 1) => `/folios/${f}/cuentas/${c}/comandas`
const ok = { items: [{ cart: '01001', cant: 1 }] }
const casos = [
  ['sin token', null, URL(), ok],
  ['cuerpo vacío', t, URL(), {}],
  ['items []', t, URL(), { items: [] }],
  ['items no es lista', t, URL(), { items: 'x' }],
  ['cant 0', t, URL(), { items: [{ cart: '01001', cant: 0 }] }],
  ['cant 100', t, URL(), { items: [{ cart: '01001', cant: 100 }] }],
  ['cant 1.5', t, URL(), { items: [{ cart: '01001', cant: 1.5 }] }],
  ['cant -1', t, URL(), { items: [{ cart: '01001', cant: -1 }] }],
  ['cant "abc"', t, URL(), { items: [{ cart: '01001', cant: 'abc' }] }],
  ['cant null', t, URL(), { items: [{ cart: '01001', cant: null }] }],
  ['cart vacío', t, URL(), { items: [{ cart: '', cant: 1 }] }],
  ['cart 31 chars', t, URL(), { items: [{ cart: 'A'.repeat(31), cant: 1 }] }],
  ['cart inexistente', t, URL(), { items: [{ cart: 'NOEXISTE', cant: 1 }] }],
  ['cart inyección SQL', t, URL(), { items: [{ cart: "' OR 1=1--", cant: 1 }] }],
  ['cart unicode', t, URL(), { items: [{ cart: 'ñandú✓', cant: 1 }] }],
  ['glos 101 chars', t, URL(), { items: [{ cart: '01001', cant: 1, glos: 'x'.repeat(101) }] }],
  ['glos comanda 201', t, URL(), { glos: 'x'.repeat(201), items: [{ cart: '01001', cant: 1 }] }],
  ['101 items', t, URL(), { items: Array.from({ length: 101 }, () => ({ cart: '01001', cant: 1 })) }],
  ['extra inválido', t, URL(), { items: [{ cart: '01001', cant: 1, extras: [{ cart: 'XXX', cant: 1 }] }] }],
  ['extra cant 0', t, URL(), { items: [{ cart: '01001', cant: 1, extras: [{ cart: 'XXX', cant: 0 }] }] }],
  ['centro inválido', t, URL(), { items: [{ cart: '01001', cant: 1, ccpd: 987654 }] }],
  ['texto inválido', t, URL(), { items: [{ cart: '01001', cant: 1, textos: [{ pref: 99999, corr: 1 }] }] }],
  ['texto comanda inválido', t, URL(), { textos: [{ pref: 99999, corr: 1 }], items: [{ cart: '01001', cant: 1 }] }],
  ['insumo no del plato', t, URL(), { items: [{ cart: '01001', cant: 1, insumos: [{ cins: 'ZZZ', quitar: true }] }] }],
  ['insumo quitar+alternativo', t, URL(), { items: [{ cart: '01001', cant: 1, insumos: [{ cins: 'ZZZ', quitar: true, alternativo: 'A' }] }] }],
  ['folio inexistente', t, URL(99999999), ok],
  ['cuenta 0', t, URL(F, 0), ok],
  ['cuenta 99999', t, URL(F, 99999), ok],
  ['cuenta negativa', t, URL(F, -1), ok],
  ['folio texto', t, `/folios/abc/cuentas/1/comandas`, ok],
]
for (const [nombre, tok, ruta, cuerpo] of casos) {
  const r = await llamar('POST', ruta, { token: tok, cuerpo, cabeceras: { 'Idempotency-Key': clave() } })
  console.log(String(r.status).padEnd(4), nombre.padEnd(26), r.datos?.error?.code ?? JSON.stringify(r.datos).slice(0, 80), '|', (r.datos?.error?.message ?? '').slice(0, 90))
}
const ctr = await fetch(BASE + URL(), { method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Idempotency-Key': clave(), 'Content-Type': 'text/plain' }, body: JSON.stringify(ok) })
console.log(ctr.status, 'content-type text/plain', JSON.stringify(await ctr.json()).slice(0, 120))
const lis = await fetch(BASE + URL(), { method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Idempotency-Key': clave(), 'Content-Type': 'application/json' }, body: '[1,2]' })
console.log(lis.status, 'cuerpo es una lista', JSON.stringify(await lis.json()).slice(0, 140))
const roto = await fetch(BASE + URL(), { method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Idempotency-Key': clave(), 'Content-Type': 'application/json' }, body: '{roto' })
console.log(roto.status, 'JSON roto', JSON.stringify(await roto.json()).slice(0, 140))
const grande = await fetch(BASE + URL(), { method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Idempotency-Key': clave(), 'Content-Type': 'application/json' }, body: JSON.stringify({ glos: 'x'.repeat(2_000_000), items: [] }) })
console.log(grande.status, 'cuerpo 2 MB', JSON.stringify(await grande.json()).slice(0, 140))

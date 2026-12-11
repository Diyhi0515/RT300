import { llamar, entrar } from './api.mjs'
const g1 = (await entrar('GP1')).token
let ok = 0, lim = 0, otros = {}
const t0 = Date.now()
const rs = await Promise.all(Array.from({ length: 360 }, () => llamar('GET', '/comandas/motivos-eliminacion', { token: g1 })))
for (const r of rs) { if (r.status === 200) ok++; else if (r.status === 429) lim++; else otros[r.status] = (otros[r.status] ?? 0) + 1 }
console.log(`360 consultas en ${((Date.now() - t0) / 1000).toFixed(1)} s -> 200: ${ok}, 429: ${lim}`, JSON.stringify(otros))
const r = await llamar('GET', '/comandas/motivos-eliminacion', { token: g1 })
console.log('siguiente consulta:', r.status, r.datos?.error?.code ?? '')

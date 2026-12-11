export const BASE = process.env.BASE ?? 'http://127.0.0.1:5000/api/v1'
export async function llamar(metodo, ruta, { token, cuerpo, cabeceras } = {}) {
  const r = await fetch(BASE + ruta, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'rt300', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...cabeceras },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  })
  let datos = null
  try { datos = await r.json() } catch {}
  return { status: r.status, datos }
}
export async function entrar(usuario, clave = '123456') {
  const r = await llamar('POST', '/auth/login', { cuerpo: { usuario, clave } })
  return { ...r, token: r.datos?.access_token }
}
export const clave = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
export const resumen = (r) => `${r.status} ${r.datos?.error?.code ?? JSON.stringify(r.datos).slice(0, 110)}${r.datos?.error?.message ? ' | ' + r.datos.error.message.slice(0, 100) : ''}`

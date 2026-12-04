export const urlImagenPlato = (cart: string, version: string | undefined, ancho: number) =>
  `/api/v1/menu/platos/${encodeURIComponent(cart)}/imagen?w=${ancho}${
    version ? `&v=${encodeURIComponent(version.trim())}` : ''
  }`

const anillo =
  'pointer-events-none absolute inset-0 z-20 rounded-[inherit] px-[3px] pb-[3px] pt-[5px] [-webkit-mask-composite:xor] [mask-clip:content-box,border-box] [mask-composite:exclude] [mask-image:linear-gradient(#000,#000),linear-gradient(#000,#000)]'
const LADOS = 'bg-club-pc/45'
const CIMA = 'bg-club-pc [clip-path:inset(0_0_calc(100%_-_24px)_0)]'

export function MarcoPanel() {
  return (
    <>
      <span aria-hidden className={`${anillo} ${LADOS}`} />
      <span aria-hidden className={`${anillo} ${CIMA}`} />
    </>
  )
}

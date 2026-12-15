// Thin convex lens maths. Distances are in focal lengths, measured outwards from the lens.

/** Where the image forms for an object at distance `u`. `v` below zero is a virtual image on the object's side. */
export function lensImage(u: number) {
  if (Math.abs(u - 1) < 0.015) return null
  const v = u / (u - 1)
  return { v, size: Math.abs(v / u), virtual: v < 0 }
}

export const LENS_IDS = ['lensrule', 'lens1', 'lens2', 'lens3', 'lens4', 'lens5'] as const
export type LensId = (typeof LENS_IDS)[number]
export const isLens = (id: string): id is LensId => (LENS_IDS as readonly string[]).includes(id)

type P = { x: number; y: number }
/** Printed diagrams in page units: lens centre, object tip, image tip, and the ends of the two rays. */
export type Print = { O: P; P: P; I?: P; e1: P; e2: P; f: number; dir: 1 | -1; tall: number; half: number; u: number }
const K = 1000 / 614
const print = (off: number, o: [number, number], p: [number, number], i: [number, number] | null, e1: [number, number] | null, e2: [number, number] | null, f: number, tall: number, u: number, dir: 1 | -1 = 1): Print => {
  const q = ([x, y]: [number, number]) => ({ x: (x - off) * K, y: y * K })
  return { O: q(o), P: q(p), I: i ? q(i) : undefined, e1: q(e1 ?? i!), e2: q(e2 ?? i!), f: f * K, dir, tall: tall * K, half: 12.5 * K, u }
}
export const PRINTS: Record<Exclude<LensId, 'lensrule'>, Print> = {
  lens1: print(0, [472.7, 496], [504.7, 477.7], [533.8, 462], [390, 499.5], [418.3, 526.6], 49, 47, 0.65, -1),
  lens2: print(0, [461, 616.7], [408.4, 593], null, [553, 635], [532, 649], 52, 47, 1),
  lens3: print(614, [914.5, 159], [824.5, 135], [1041, 192], null, null, 52.5, 47, 1.71),
  lens4: print(614, [925, 378.5], [820.5, 355], [1028.5, 401], null, null, 52.3, 47, 2),
  lens5: print(614, [937, 596.5], [815, 572.5], [1026.5, 613], null, null, 52.4, 47, 2.33),
}

/** What to show, as printed or worked out for a distance the student chose. Heights and distances in page units. */
export function lensLayout(id: Exclude<LensId, 'lensrule'>, figWidth: number, chosen?: number) {
  const p = PRINTS[id]
  const h = p.O.y - p.P.y
  if (chosen === undefined) {
    const image = p.I && { x: (p.I.x - p.O.x) * p.dir, h: p.O.y - p.I.y }
    return { ...p, u: Math.abs(p.P.x - p.O.x) / p.f, h, image: image ? { ...image, virtual: image.x < 0 } : null }
  }
  const f = Math.min(p.f, figWidth / 6.8)
  const r = lensImage(chosen)
  return { ...p, f, u: chosen, h, image: r && { x: r.v * f, h: r.virtual ? h * r.size : -h * r.size, virtual: r.virtual } }
}

/** The result in plain words. */
export function lensWords(u: number) {
  const r = lensImage(u)
  if (!r) return 'no image, parallel rays'
  const size = Math.abs(r.size - 1) < 0.04 ? 'same size' : r.size > 1 ? 'bigger' : 'smaller'
  return r.virtual ? `virtual, upright, ${size}` : `real, upside down, ${size}`
}

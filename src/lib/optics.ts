// 2D ray tracing through a triangular prism. Screen coordinates: y points down.
export type Vec = { x: number; y: number }
export type Tri = [Vec, Vec, Vec]

const D = 180 / Math.PI
const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y

/** `n` is the unit normal facing the incoming ray; `eta` is n1/n2. Null means total internal reflection. */
export function refract(d: Vec, n: Vec, eta: number): Vec | null {
  const cos = -dot(n, d)
  const k = 1 - eta * eta * (1 - cos * cos)
  if (k < 0) return null
  const s = eta * cos - Math.sqrt(k)
  return { x: eta * d.x + s * n.x, y: eta * d.y + s * n.y }
}

function edges(t: Tri) {
  const mid = { x: (t[0].x + t[1].x + t[2].x) / 3, y: (t[0].y + t[1].y + t[2].y) / 3 }
  return [0, 1, 2].map((i) => {
    const a = t[i], b = t[(i + 1) % 3]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    let n = { x: (b.y - a.y) / len, y: -(b.x - a.x) / len }
    if (dot(n, { x: a.x - mid.x, y: a.y - mid.y }) < 0) n = { x: -n.x, y: -n.y }
    return { a, n }
  })
}

export type Trace = { points: Vec[]; exit: Vec; reflections: number; bend: number }

/** Follows a ray travelling along unit vector `dir` that meets the first edge of `tri` at `entry`. */
export function trace(tri: Tri, entry: Vec, dir: Vec, index: number): Trace {
  const faces = edges(tri)
  let d = refract(dir, faces[0].n, 1 / index) ?? dir
  let pos = entry
  const points = [entry]
  let reflections = 0
  for (let i = 0; i < 12; i++) {
    let best: { t: number; n: Vec } | undefined
    for (const e of faces) {
      const towards = dot(d, e.n)
      if (towards <= 1e-9) continue
      const t = dot({ x: e.a.x - pos.x, y: e.a.y - pos.y }, e.n) / towards
      if (t > 1e-6 && (!best || t < best.t)) best = { t, n: e.n }
    }
    if (!best) break
    pos = { x: pos.x + d.x * best.t, y: pos.y + d.y * best.t }
    points.push(pos)
    const out = refract(d, { x: -best.n.x, y: -best.n.y }, index)
    if (out) return { points, exit: out, reflections, bend: Math.acos(Math.min(1, Math.max(-1, dot(dir, out)))) * D }
    reflections++
    const k = 2 * dot(d, best.n)
    d = { x: d.x - k * best.n.x, y: d.y - k * best.n.y }
  }
  return { points, exit: d, reflections, bend: 0 }
}

export type Material = { id: string; name: string; red: number; violet: number }
export const MATERIALS: Material[] = [
  { id: 'glass', name: 'Glass', red: 1.513, violet: 1.532 },
  { id: 'water', name: 'Water', red: 1.331, violet: 1.343 },
  { id: 'diamond', name: 'Diamond', red: 2.407, violet: 2.451 },
]

export const COLOURS = [
  { name: 'Red', at: 0, hex: '#e8322b', dash: [] as number[] },
  { name: 'Orange', at: 0.12, hex: '#f2851d', dash: [26, 8] },
  { name: 'Yellow', at: 0.27, hex: '#f3c613', dash: [17, 7] },
  { name: 'Green', at: 0.48, hex: '#2aa84f', dash: [11, 7] },
  { name: 'Blue', at: 0.75, hex: '#2173dc', dash: [6, 7] },
  { name: 'Violet', at: 1, hex: '#7a3fd1', dash: [2, 8] },
]

export const meanIndex = (m: Material) => (m.red + m.violet) / 2
/** `spread` above 1 exaggerates the colour separation so it is visible on a small screen. */
export const indexFor = (m: Material, at: number, spread = 1) => meanIndex(m) + (at - 0.5) * (m.violet - m.red) * spread

/** The prism printed in Fig. 258, in page units. The light enters through the first edge. */
export const PRINTED: Tri = [{ x: 571, y: 642 }, { x: 647, y: 588 }, { x: 654, y: 680 }]
export const ENTRY: Vec = { x: 598, y: 623 }
/** Angle between the printed horizontal beam and the line straight into the glass. */
export const PRINTED_ANGLE = 55

/** Beam direction for a lamp `angle` degrees from straight-on. */
export function lampDirection(angle: number): Vec {
  const inward = Math.atan2(76, 54)
  const a = inward - angle / D
  return { x: Math.cos(a), y: Math.sin(a) }
}

/** Seconds for one complete there-and-back swing. */
export const swingPeriod = (cm: number, g: number) => 2 * Math.PI * Math.sqrt(cm / 100 / g)
export const WORLDS = [
  { id: 'earth', name: 'Earth', g: 9.81 },
  { id: 'moon', name: 'Moon', g: 1.62 },
  { id: 'jupiter', name: 'Jupiter', g: 24.8 },
]

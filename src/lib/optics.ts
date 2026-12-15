// 2D ray tracing through a 60-degree prism. Screen coordinates: y points down.
export type Vec = { x: number; y: number }

const R = Math.PI / 180
export const APEX: Vec = { x: 210, y: 40 }
export const LEFT: Vec = { x: 110, y: 213.2 }
export const RIGHT: Vec = { x: 310, y: 213.2 }
export const ENTRY: Vec = { x: 160, y: 126.6 }

const c30 = Math.cos(30 * R)
const EDGES = [
  { a: LEFT, b: APEX, n: { x: -c30, y: -0.5 } },
  { a: APEX, b: RIGHT, n: { x: c30, y: -0.5 } },
  { a: RIGHT, b: LEFT, n: { x: 0, y: 1 } },
]

const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y
const along = (p: Vec, d: Vec, t: number): Vec => ({ x: p.x + d.x * t, y: p.y + d.y * t })

/** `n` is the unit normal facing the incoming ray; `eta` is n1/n2. Null means total internal reflection. */
export function refract(d: Vec, n: Vec, eta: number): Vec | null {
  const cos = -dot(n, d)
  const k = 1 - eta * eta * (1 - cos * cos)
  if (k < 0) return null
  const s = eta * cos - Math.sqrt(k)
  return { x: eta * d.x + s * n.x, y: eta * d.y + s * n.y }
}

/** Direction of the beam that meets the left face at `angle` degrees from its normal. */
export const beamDirection = (angle: number): Vec => ({
  x: Math.cos((30 - angle) * R),
  y: Math.sin((30 - angle) * R),
})

export type Trace = { points: Vec[]; exit: Vec; reflections: number; bend: number }

export function trace(angle: number, index: number): Trace {
  const start = beamDirection(angle)
  let dir = refract(start, EDGES[0].n, 1 / index)!
  let pos = ENTRY
  const points = [ENTRY]
  let reflections = 0

  for (let i = 0; i < 12; i++) {
    let best: { t: number; n: Vec } | undefined
    for (const e of EDGES) {
      const towards = dot(dir, e.n)
      if (towards <= 1e-9) continue
      const t = dot({ x: e.a.x - pos.x, y: e.a.y - pos.y }, e.n) / towards
      if (t > 1e-6 && (!best || t < best.t)) best = { t, n: e.n }
    }
    if (!best) break
    pos = along(pos, dir, best.t)
    points.push(pos)
    const out = refract(dir, { x: -best.n.x, y: -best.n.y }, index)
    if (out) {
      const cos = Math.min(1, Math.max(-1, dot(start, out)))
      return { points, exit: out, reflections, bend: Math.acos(cos) / R }
    }
    reflections++
    const k = 2 * dot(dir, best.n)
    dir = { x: dir.x - k * best.n.x, y: dir.y - k * best.n.y }
  }
  return { points, exit: dir, reflections, bend: 0 }
}

export type Material = { id: string; name: string; red: number; violet: number }

export const MATERIALS: Material[] = [
  { id: 'glass', name: 'Glass', red: 1.513, violet: 1.532 },
  { id: 'water', name: 'Water', red: 1.331, violet: 1.343 },
  { id: 'diamond', name: 'Diamond', red: 2.407, violet: 2.451 },
]

export const COLOURS = [
  { name: 'Red', at: 0, hex: '#ff6e63', dash: '' },
  { name: 'Orange', at: 0.12, hex: '#ff9d3c', dash: '14 4' },
  { name: 'Yellow', at: 0.27, hex: '#ffe04a', dash: '9 4' },
  { name: 'Green', at: 0.48, hex: '#54d977', dash: '6 4' },
  { name: 'Blue', at: 0.75, hex: '#4fa8ff', dash: '3 4' },
  { name: 'Violet', at: 1, hex: '#c79bff', dash: '2 5' },
]

export const meanIndex = (m: Material) => (m.red + m.violet) / 2

/** `spread` above 1 exaggerates the colour separation so it is visible on a small screen. */
export const indexFor = (m: Material, at: number, spread = 1) =>
  meanIndex(m) + (at - 0.5) * (m.violet - m.red) * spread

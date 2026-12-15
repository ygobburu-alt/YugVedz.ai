// Page recognition and tracking in plain JavaScript.
// A page is a small grey thumbnail. To find it, we compare that thumbnail with the part of the camera
// picture inside a four-cornered outline, then nudge the corners until the match is as good as it gets.

export type Pt = [number, number]
/** Corners in order: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [Pt, Pt, Pt, Pt]
export type Grey = { data: Float32Array; w: number; h: number }
/** The print of one page, spread or figure. `ratio` is height divided by width. */
export type Template = {
  id: string
  ratio: number
  cols: number
  rows: number
  data: Float32Array
  /** A blurred version on a coarse grid, for finding roughly where the print is. */
  rough: { cols: number; rows: number; data: Float32Array }
  /** The area covered, where a left page spans 0 to 1000 across and the right page 1000 to 2000. */
  rect: [number, number, number, number]
  /** Detail smaller than this share of the width is blurred. Pages of small text need more than figures. */
  soft: number
  /** Lessons whose figures lie in this area. */
  lessons: string[]
  spread: string
}

const CELLS = 33 * 48
/** Grid that keeps the cells of any shape roughly square. */
const ROUGH_CELLS = 300
export function grid(ratio: number, cells = CELLS) {
  const cols = Math.round(Math.sqrt(cells / ratio))
  return { cols, rows: Math.round(cells / cols) }
}
export const roughGrid = (ratio: number) => grid(ratio, ROUGH_CELLS)

/** Homography taking the unit square to `q`, as [a,b,c,d,e,f,g,h] with the last term 1. */
export function homography(q: Quad) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3
  const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3
  const det = dx1 * dy2 - dx2 * dy1 || 1e-9
  const g = (sx * dy2 - dx2 * sy) / det
  const h = (dx1 * sy - sx * dy1) / det
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h]
}

export function project(m: number[], u: number, v: number): Pt {
  const k = m[6] * u + m[7] * v + 1
  return [(m[0] * u + m[1] * v + m[2]) / k, (m[3] * u + m[4] * v + m[5]) / k]
}

/** CSS matrix3d that maps a w x h element onto the quad. */
export function cssMatrix(q: Quad, w: number, h: number) {
  const m = homography(q)
  return `matrix3d(${[m[0] / w, m[3] / w, 0, m[6] / w, m[1] / h, m[4] / h, 0, m[7] / h, 0, 0, 1, 0, m[2], m[5], 0, 1].join(',')})`
}

function normalise(v: Float32Array) {
  let sum = 0
  for (const x of v) sum += x
  const mean = sum / v.length
  let sq = 0
  for (let i = 0; i < v.length; i++) {
    v[i] -= mean
    sq += v[i] * v[i]
  }
  const n = Math.sqrt(sq) || 1
  for (let i = 0; i < v.length; i++) v[i] /= n
  return v
}

/** Removes slow lighting changes so shadows and paper colour matter less than print. */
export function flatten(g: Grey, radius: number, blur = radius / 9, even = false): Grey {
  radius = Math.max(2, Math.round(radius))
  const { w, h, data } = g
  const sum = new Float64Array((w + 1) * (h + 1))
  for (let y = 0; y < h; y++) {
    let row = 0
    for (let x = 0; x < w; x++) {
      row += data[y * w + x]
      sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row
    }
  }
  const box = (x: number, y: number, r: number) => {
    const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1)
    return (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0))
  }
  const small = Math.max(1, Math.round(blur))
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = box(x, y, small) - box(x, y, radius)
  // On whole pages, strong edges, such as a white page on a dark table, must not drown out the print.
  if (!even) return { data: out, w, h }
  let size = 0
  for (const v of out) size += Math.abs(v)
  const knee = (size / out.length) * 0.8 || 1
  for (let i = 0; i < out.length; i++) out[i] /= Math.abs(out[i]) + knee
  return { data: out, w, h }
}

const work = typeof document !== 'undefined' ? document.createElement('canvas') : null

export function toGrey(source: CanvasImageSource, w: number, h: number): Grey {
  const c = work!
  if (c.width !== w || c.height !== h) {
    c.width = w
    c.height = h
  }
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(source, 0, 0, w, h)
  const px = ctx.getImageData(0, 0, w, h).data
  const data = new Float32Array(w * h)
  for (let i = 0; i < data.length; i++) data[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11
  return { data, w, h }
}

export function sample(g: Grey, q: Quad, COLS: number, ROWS: number): Float32Array {
  const m = homography(q)
  const out = new Float32Array(COLS * ROWS)
  for (let j = 0, i = 0; j < ROWS; j++)
    for (let k = 0; k < COLS; k++, i++) {
      const [x, y] = project(m, (k + 0.5) / COLS, (j + 0.5) / ROWS)
      const xi = Math.floor(x), yi = Math.floor(y)
      if (xi < 0 || yi < 0 || xi >= g.w - 1 || yi >= g.h - 1) continue
      const fx = x - xi, fy = y - yi, p = yi * g.w + xi
      out[i] = (g.data[p] * (1 - fx) + g.data[p + 1] * fx) * (1 - fy) + (g.data[p + g.w] * (1 - fx) + g.data[p + g.w + 1] * fx) * fy
    }
  return normalise(out)
}

export const score = (g: Grey, q: Quad, t: Pick<Template, 'cols' | 'rows' | 'data'>) => {
  const s = sample(g, q, t.cols, t.rows)
  let dot = 0
  for (let i = 0; i < s.length; i++) dot += s[i] * t.data[i]
  return dot
}

/** Gets a camera picture ready to compare with a print that is `span` pixels wide in it. */
export const prepare = (g: Grey, span: number, soft: number) => flatten(g, span / 8, span * soft, soft > 1 / 70)

export function makeTemplate(page: Grey, about: Pick<Template, 'id' | 'rect' | 'lessons' | 'spread' | 'soft'>): Template {
  const { w, h } = page
  const ratio = h / w
  const { cols, rows } = grid(ratio)
  const r = roughGrid(ratio), whole: Quad = [[0, 0], [w, 0], [w, h], [0, h]]
  return {
    ...about, ratio, cols, rows,
    data: sample(prepare(page, w, about.soft), whole, cols, rows),
    rough: { ...r, data: sample(flatten(page, w / 5, w / 30, true), whole, r.cols, r.rows) },
  }
}

/** Prints that were measured in advance are stored as one signed byte per cell. */
export function unpackPrint(text: string) {
  return normalise(Float32Array.from(atob(text), (c) => (c.charCodeAt(0) << 24) >> 24))
}
export function packPrint(data: Float32Array) {
  const top = data.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9)
  return btoa(Array.from(data, (v) => String.fromCharCode(Math.round((v / top) * 127) & 255)).join(''))
}

const shift = (q: Quad, f: (p: Pt, i: number) => Pt) => q.map(f) as Quad

/** The small moves tried at each step: slide, scale, turn, stretch, and single corners. */
function moves(q: Quad, s: number): Quad[] {
  const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4
  const cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4
  const r = Math.hypot(q[0][0] - cx, q[0][1] - cy) || 1
  const out: Quad[] = []
  for (const d of [s, -s]) {
    const k = d / r
    out.push(
      shift(q, ([x, y]) => [x + d, y]),
      shift(q, ([x, y]) => [x, y + d]),
      shift(q, ([x, y]) => [cx + (x - cx) * (1 + k), cy + (y - cy) * (1 + k)]),
      shift(q, ([x, y]) => [x - (y - cy) * k, y + (x - cx) * k]),
      shift(q, ([x, y]) => [cx + (x - cx) * (1 + k), y]),
      shift(q, ([x, y]) => [x, cy + (y - cy) * (1 + k)]),
    )
    for (let c = 0; c < 4; c++)
      out.push(shift(q, (p, i) => (i === c ? [p[0] + d, p[1]] : p)), shift(q, (p, i) => (i === c ? [p[0], p[1] + d] : p)))
  }
  return out
}

/** Hill climb from `start`. Returns the best outline found and its match, from -1 to 1. */
export function refine(g: Grey, start: Quad, t: Pick<Template, 'cols' | 'rows' | 'data'>, step: number, min = 0.4, limit = 60) {
  let quad = start
  let best = score(g, quad, t)
  for (let n = 0; n < limit && step >= min; n++) {
    let improved = false
    for (const q of moves(quad, step)) {
      const s = score(g, q, t)
      if (s > best + 1e-4) {
        best = s
        quad = q
        improved = true
      }
    }
    if (!improved) step /= 2
  }
  return { quad, score: best }
}

/**
 * Compares the area around `centre` with each print: first blurred, to find roughly where it is,
 * then in detail for the most promising ones. `raw` is the camera picture before flattening.
 */
export function recognise(raw: Grey, centre: Pt, widthFor: (ratio: number) => number, pages: Template[]) {
  const made = new Map<string, Grey>()
  const view = (span: number, rough: boolean, soft = 0) => {
    const key = `${Math.round(span / 12)}${rough}${soft}`
    if (!made.has(key)) made.set(key, rough ? flatten(raw, span / 5, span / 30, true) : prepare(raw, span, soft))
    return made.get(key)!
  }
  const tries = pages.map((t) => {
    const span = widthFor(t.ratio), g = view(span, true)
    let best = { quad: null as unknown as Quad, score: -2 }
    // People rarely hold the page exactly in the frame, so try it smaller, larger and off centre.
    for (const k of [0.72, 0.8, 0.89, 0.98, 1.08, 1.2, 1.33])
      for (const dx of [-0.16, -0.08, 0, 0.08, 0.16])
        for (const dy of [-0.16, -0.08, 0, 0.08, 0.16]) {
          const w = (span * k) / 2, h = w * t.ratio
          const cx = centre[0] + dx * span, cy = centre[1] + dy * span
          const q: Quad = [[cx - w, cy - h], [cx + w, cy - h], [cx + w, cy + h], [cx - w, cy + h]]
          const s = score(g, q, t.rough)
          if (s > best.score) best = { quad: q, score: s }
        }
    return { t, span, ...best }
  })
  tries.sort((a, b) => b.score - a.score)
  const [first, second] = tries
    .slice(0, 4)
    .map((x) => ({ ...x, ...refine(view(x.span, true), x.quad, x.t.rough, x.span / 20, x.span / 120, 30) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => ({ t: x.t, span: x.span, ...refine(view(x.span, false, x.t.soft), x.quad, x.t, x.span / 50, 0.3, 30) }))
    .filter((x) => plausible(x.quad, x.t.ratio))
    .sort((a, b) => b.score - a.score)
  if (!first) return null
  // Two ray diagrams can look alike. Wait for a clearer view rather than guess.
  if (!first) return null
  if (second && first.score - second.score < 0.04 && !first.t.lessons.some((l) => second.t.lessons.includes(l))) return null
  return first
}

/** False when the corners could not be a flat page held at a sensible angle. */
export function plausible(q: Quad, ratio: number) {
  const side = (a: number, b: number) => Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1])
  const [top, right, bottom, left] = [side(0, 1), side(1, 2), side(2, 3), side(3, 0)]
  const even = (a: number, b: number) => Math.max(a, b) < Math.min(a, b) * 1.5
  const shape = (left + right) / (top + bottom) / ratio
  if (!even(top, bottom) || !even(left, right) || shape < 0.55 || shape > 1.45) return false
  // Every corner should be within about 30 degrees of square.
  return q.every((p, i) => {
    const a = q[(i + 1) % 4], b = q[(i + 3) % 4]
    const ux = a[0] - p[0], uy = a[1] - p[1], vx = b[0] - p[0], vy = b[1] - p[1]
    return Math.abs(ux * vx + uy * vy) < 0.5 * Math.hypot(ux, uy) * Math.hypot(vx, vy)
  })
}

export const FOUND = 0.56
/** A match this good is taken at once; weaker ones are first compared with every other print. */
export const SURE = 0.75
export const LOST = 0.34

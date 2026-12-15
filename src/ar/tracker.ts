// Page recognition and tracking in plain JavaScript.
// A page is a small grey thumbnail. To find it, we compare that thumbnail with the part of the camera
// picture inside a four-cornered outline, then nudge the corners until the match is as good as it gets.

export type Pt = [number, number]
/** Corners in order: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [Pt, Pt, Pt, Pt]
export type Grey = { data: Float32Array; w: number; h: number }
/** `ratio` is page height divided by width. */
export type Template = { id: string; ratio: number; data: Float32Array }

export const COLS = 33
export const ROWS = 48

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
export function flatten(g: Grey, radius: number): Grey {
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
  const small = Math.max(1, Math.round(radius / 9))
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = box(x, y, small) - box(x, y, radius)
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

export function sample(g: Grey, q: Quad): Float32Array {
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

export const score = (g: Grey, q: Quad, t: Template) => {
  const s = sample(g, q)
  let dot = 0
  for (let i = 0; i < s.length; i++) dot += s[i] * t.data[i]
  return dot
}

export function makeTemplate(id: string, page: Grey): Template {
  const { w, h } = page
  return { id, ratio: h / w, data: sample(flatten(page, Math.round(w / 8)), [[0, 0], [w, 0], [w, h], [0, h]]) }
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
export function refine(g: Grey, start: Quad, t: Template, step: number, min = 0.4, limit = 60) {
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

/** Compares the outlined area with every page, then refines the most promising ones. */
export function recognise(g: Grey, guide: Quad, pages: Template[]) {
  const span = Math.hypot(guide[1][0] - guide[0][0], guide[1][1] - guide[0][1])
  const tries = pages.map((t) => {
    let best = { quad: guide, score: -1 }
    const ox = (guide[0][0] + guide[2][0]) / 2, oy = (guide[0][1] + guide[2][1]) / 2
    // People rarely hold the page exactly in the frame, so try it smaller, larger and off centre.
    for (const k of [0.8, 0.89, 0.98, 1.08, 1.2, 1.33])
      for (const dx of [-0.1, -0.05, 0, 0.05, 0.1])
        for (const dy of [-0.1, -0.05, 0, 0.05, 0.1]) {
          const w = (span * k) / 2, h = w * t.ratio
          const cx = ox + dx * span, cy = oy + dy * span
          const q: Quad = [[cx - w, cy - h], [cx + w, cy - h], [cx + w, cy + h], [cx - w, cy + h]]
          const s = score(g, q, t)
          if (s > best.score) best = { quad: q, score: s }
        }
    return { t, ...best }
  })
  tries.sort((a, b) => b.score - a.score)
  return tries
    .slice(0, 3)
    .map((x) => ({ id: x.t.id, ...refine(g, x.quad, x.t, span / 24) }))
    .sort((a, b) => b.score - a.score)[0]
}

export const FOUND = 0.5
export const LOST = 0.34

// Draws each lesson on top of its printed figure, in page units (page width = 1000).
// The same code runs on the 3D book, on the flat page, on the live camera, and in the videos.
import { lens } from './lens2d'
import type { Place } from '../content/film'
import type { Lesson, LessonId } from '../content/lessons'
import { COLOURS, ENTRY, MATERIALS, PRINTED, WORLDS, indexFor, lampDirection, meanIndex, swingPeriod, trace } from '../lib/optics'

export type WhatIf = { on: boolean; value: number; choice: string }
export type Frame = {
  step: number
  /** Seconds since this step began. */
  t: number
  /** Seconds since the lesson began, for things that repeat. */
  clock: number
  still: boolean
  safe: boolean
  whatIf: WhatIf
  place?: Place
}
export type Art = { page: CanvasImageSource; monkey: HTMLImageElement; ink?: HTMLCanvasElement }

export const DEFAULT_WHATIF: Record<LessonId, WhatIf> = {
  light: { on: false, value: 55, choice: 'glass' },
  swing: { on: false, value: 100, choice: 'earth' },
  heart: { on: false, value: 70, choice: 'rest' },
  loop: { on: false, value: 70, choice: 'rest' },
  croc: { on: false, value: 0, choice: '' },
  // Object distance, as a percentage of the focal length.
  lensrule: { on: false, value: 100, choice: '' },
  lens1: { on: false, value: 65, choice: '' },
  lens2: { on: false, value: 100, choice: '' },
  lens3: { on: false, value: 171, choice: '' },
  lens4: { on: false, value: 200, choice: '' },
  lens5: { on: false, value: 233, choice: '' },
}

type Ctx = CanvasRenderingContext2D
const TAU = Math.PI * 2
export const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
const PAPER = '#f6ecc9'
const BLUE = '#2d6fd0', RED = '#d8343f'
const SAFE_LOW = '#0072b2', SAFE_HIGH = '#e69f00'

export function line(c: Ctx, pts: { x: number; y: number }[], upto = 1) {
  let total = 0
  const len = pts.slice(1).map((p, i) => { const l = Math.hypot(p.x - pts[i].x, p.y - pts[i].y); total += l; return l })
  let left = total * upto
  c.beginPath()
  c.moveTo(pts[0].x, pts[0].y)
  for (let i = 0; i < len.length && left > 0; i++) {
    const k = Math.min(1, left / len[i])
    c.lineTo(pts[i].x + (pts[i + 1].x - pts[i].x) * k, pts[i].y + (pts[i + 1].y - pts[i].y) * k)
    left -= len[i]
  }
  c.stroke()
}

export function tag(c: Ctx, text: string, x: number, y: number, size = 19, colour = '#17204a') {
  c.font = `600 ${size}px "Lexend Variable", sans-serif`
  const w = c.measureText(text).width + size * 0.9
  c.fillStyle = '#fffdf6'
  c.strokeStyle = colour
  c.lineWidth = 2
  c.beginPath()
  c.roundRect(x - w / 2, y - size * 0.85, w, size * 1.7, size * 0.45)
  c.fill()
  c.stroke()
  c.fillStyle = colour
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(text, x, y + 1)
}

/** Covers the printed figure with fresh paper so it can be redrawn. */
function patch(c: Ctx, [x, y, w, h]: number[]) {
  c.fillStyle = PAPER
  c.beginPath()
  c.roundRect(x + 3, y + 3, w - 6, h - 6, 14)
  c.fill()
}

function torch(c: Ctx, x: number, y: number, angle: number) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.fillStyle = '#2b3145'
  c.beginPath(); c.roundRect(-46, -10, 34, 20, 5); c.fill()
  c.fillStyle = '#f2b632'
  c.beginPath(); c.moveTo(-12, -10); c.lineTo(2, -15); c.lineTo(2, 15); c.lineTo(-12, 10); c.fill()
  c.restore()
}

function beam(c: Ctx, pts: { x: number; y: number }[], upto: number, clock: number, still: boolean) {
  c.lineCap = 'round'
  c.strokeStyle = '#ffcf3f66'; c.lineWidth = 15; line(c, pts, upto)
  c.strokeStyle = '#f5a800'; c.lineWidth = 7; line(c, pts, upto)
  c.strokeStyle = '#fffbe6'; c.lineWidth = 3; c.setLineDash([12, 10]); c.lineDashOffset = still ? 0 : -clock * 60
  line(c, pts, upto)
  c.setLineDash([])
}

/** Where the six printed rays leave the prism and where they meet the screen. */
const RAYS = [[652, 628, 880, 732], [652, 632, 867, 750], [652.5, 636, 855, 766], [653, 640, 841, 783], [653.5, 645, 829, 799], [654, 649, 817, 814]]

function light(c: Ctx, l: Lesson, f: Frame) {
  if (f.whatIf.on) return lightLab(c, l, f)
  const { step, t, still } = f
  const grow = (at: number, secs: number) => (still ? 1 : ease((t - at) / secs))
  const glass = step === 0 ? 0 : step === 1 ? grow(0, 0.8) : 1
  c.fillStyle = `rgba(90,160,235,${0.3 * glass + 0.06})`
  c.strokeStyle = '#1e4f9c'
  c.lineWidth = 4.5
  c.lineJoin = 'round'
  c.beginPath()
  PRINTED.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)))
  c.closePath(); c.fill(); c.stroke()

  beam(c, [{ x: 440, y: 623 }, ENTRY], step === 0 ? grow(0.4, 2) : 1, f.clock, still)
  torch(c, 474, 623, 0)
  if (step >= 1) {
    const inside = step === 1 ? grow(0.6, 1.6) : 1
    const out = step === 1 ? 0 : step === 2 ? grow(0.4, 2.6) : 1
    COLOURS.forEach((col, i) => {
      const [x0, y0, x1, y1] = RAYS[i]
      c.strokeStyle = col.hex
      c.lineCap = f.safe ? 'butt' : 'round'
      c.setLineDash(f.safe ? col.dash : [])
      c.lineWidth = 4; line(c, [ENTRY, { x: x0, y: y0 }], inside)
      if (out) { c.lineWidth = 8; line(c, [{ x: x0, y: y0 }, { x: x1, y: y1 }], out) }
    })
    c.setLineDash([])
    if (step === 1 && inside > 0.9) tag(c, 'slower in glass', 660, 716)
    if (out > 0.95) {
      c.lineWidth = 11; c.lineCap = 'butt'
      const ends = [[893, 716], [874, 741], [861, 758], [848, 775], [835, 791], [823, 807], [803, 833]]
      COLOURS.forEach((col, i) => { c.strokeStyle = col.hex; line(c, [{ x: ends[i][0], y: ends[i][1] }, { x: ends[i + 1][0], y: ends[i + 1][1] }]) })
    }
  }
  if (step === 3) { tag(c, 'bends least', 822, 655, 19, '#a81f1a'); tag(c, 'bends most', 690, 812, 19, '#5a2aa5') }
}

function lightLab(c: Ctx, l: Lesson, f: Frame) {
  patch(c, l.fig)
  const m = MATERIALS.find((x) => x.id === f.whatIf.choice) ?? MATERIALS[0]
  const S = 1.45, ox = 45 - 598 * (S - 1), oy = 20 - 623 * (S - 1)
  c.save()
  c.beginPath(); c.rect(...l.fig); c.clip()
  c.translate(ox, oy); c.scale(S, S)
  const dir = lampDirection(f.whatIf.value)
  const from = { x: ENTRY.x - dir.x * 84, y: ENTRY.y - dir.y * 84 }
  c.fillStyle = { glass: '#8fbdf055', water: '#39b6dd66', diamond: '#cfe9ff99' }[m.id] ?? '#8fbdf055'
  c.strokeStyle = '#1e4f9c'; c.lineWidth = 3; c.lineJoin = 'round'
  c.beginPath(); PRINTED.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); c.fill(); c.stroke()
  for (const col of COLOURS) {
    const r = trace(PRINTED, ENTRY, dir, indexFor(m, col.at, 4))
    const last = r.points[r.points.length - 1]
    c.strokeStyle = col.hex; c.lineWidth = 3.6; c.setLineDash(f.safe ? col.dash.map((d) => d * 0.6) : []); c.lineCap = f.safe ? 'butt' : 'round'
    line(c, [...r.points, { x: last.x + r.exit.x * 500, y: last.y + r.exit.y * 500 }])
  }
  c.setLineDash([])
  beam(c, [from, ENTRY], 1, f.clock, f.still)
  torch(c, from.x, from.y, Math.atan2(dir.y, dir.x))
  c.restore()
  const main = trace(PRINTED, ENTRY, dir, meanIndex(m))
  tag(c, main.reflections ? `${m.name}: bounces inside` : `${m.name}: bends ${Math.round(main.bend)}°`, l.fig[0] + 370, l.fig[1] + 28, 20)
}

/** Angle of the pendulum for a lesson step, in radians. Positive is to the right. */
export function swingAngle(f: Frame) {
  const max = 0.355
  if (f.still) return f.step === 0 ? max : 0.2
  if (f.whatIf.on) {
    const w = WORLDS.find((x) => x.id === f.whatIf.choice) ?? WORLDS[0]
    return max * 0.8 * Math.cos((TAU * f.clock) / swingPeriod(f.whatIf.value, w.g))
  }
  if (f.step === 0) return max * ease((f.t - 0.6) / 1.8)
  return max * Math.cos((TAU * f.t) / 2.4)
}

function ball(c: Ctx, x: number, y: number, r: number) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
  g.addColorStop(0, '#ffd98a'); g.addColorStop(0.5, '#dd8f1c'); g.addColorStop(1, '#8a4b06')
  c.fillStyle = g
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill()
  c.strokeStyle = '#5b3103'; c.lineWidth = 2; c.stroke()
}

function swing(c: Ctx, l: Lesson, f: Frame) {
  const a = swingAngle(f)
  let px = 290, py = 765, len = 436
  if (f.whatIf.on) {
    patch(c, l.fig)
    py = 790; len = 60 + f.whatIf.value * 1.6
    const w = WORLDS.find((x) => x.id === f.whatIf.choice) ?? WORLDS[0]
    tag(c, `${w.name}: ${swingPeriod(f.whatIf.value, w.g).toFixed(1)} s there and back`, 290, 1196, 21)
    c.strokeStyle = '#17204a'; c.lineWidth = 6; line(c, [{ x: 230, y: py }, { x: 350, y: py }])
  } else {
    c.strokeStyle = '#2d6fd099'; c.lineWidth = 5; c.setLineDash([3, 11]); c.lineCap = 'round'
    c.beginPath(); c.arc(px, py, len, Math.PI / 2 - 0.355, Math.PI / 2 + 0.355); c.stroke(); c.setLineDash([])
    // Lift the printed ball off the page while the live one swings.
    if (Math.abs(a) > 0.02) { c.fillStyle = '#f4e8c4'; c.beginPath(); c.arc(292, 1201, 21, 0, TAU); c.fill() }
  }
  const x = px + Math.sin(a) * len, y = py + Math.cos(a) * len
  if (!f.still && f.step > 0 && !f.whatIf.on) {
    for (let k = 1; k <= 5; k++) {
      const b = swingAngle({ ...f, t: Math.max(0, f.t - k * 0.05) })
      c.globalAlpha = 0.2 - k * 0.032
      ball(c, px + Math.sin(b) * len, py + Math.cos(b) * len, 25)
    }
    c.globalAlpha = 1
  }
  c.strokeStyle = '#b3631a'; c.lineWidth = 5; c.lineCap = 'round'; line(c, [{ x: px, y: py }, { x, y }])
  ball(c, x, y, 27)
  if (!f.whatIf.on) {
    if (f.step === 1 && Math.abs(a) < 0.1) tag(c, 'fastest', 292, 1150, 21)
    if (f.step === 2) tag(c, `${((f.still ? 2.4 : f.t) % 2.4).toFixed(1)} s`, 290, 900, 24)
    if (f.step === 3) tag(c, 'length', 290 + Math.sin(a) * 210, 765 + Math.cos(a) * 210, 21)
  }
}

const ATRIUM = new Path2D('M148 470 C180 510 225 530 248 525 L252 615 C225 630 200 655 192 682 L158 690 C140 672 112 672 98 666 C70 620 68 575 92 545 C120 520 134 500 132 478 Z')
const VENTRICLE = new Path2D('M158 692 L193 684 C205 655 230 635 256 628 L298 625 L298 812 C290 842 262 850 235 846 C185 833 140 768 110 688 C130 678 148 682 158 692 Z')
const ARTERY = new Path2D('M258 440 L292 428 L297 618 L256 618 Z')
const FLOW: [number, number][] = [[147, 455], [160, 520], [150, 590], [170, 680], [205, 770], [262, 780], [278, 690], [278, 600], [276, 440]]

function along(pts: [number, number][], u: number) {
  const x = Math.min(0.9999, Math.max(0, u)) * (pts.length - 1)
  const i = Math.floor(x), k = x - i
  const at = (n: number) => pts[Math.min(pts.length - 1, Math.max(0, n))]
  const mix = (d: 0 | 1) => {
    const [p0, p1, p2, p3] = [at(i - 1)[d], at(i)[d], at(i + 1)[d], at(i + 2)[d]]
    return 0.5 * (2 * p1 + (p2 - p0) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k + (3 * p1 - p0 - 3 * p2 + p3) * k * k * k)
  }
  return [mix(0), mix(1)] as const
}

const bpm = (f: Frame) => (f.whatIf.on ? f.whatIf.value : 70)
/** How hard the lower chambers are squeezing, 0 to 1. */
export function squeeze(f: Frame) {
  if (f.still) return 0
  const p = ((f.clock * bpm(f)) / 60) % 1
  return Math.exp(-(((p - 0.45) / 0.12) ** 2))
}

function cell(c: Ctx, x: number, y: number, r: number, fill: string, square: boolean) {
  c.fillStyle = fill; c.strokeStyle = '#ffffffdd'; c.lineWidth = 2
  c.beginPath()
  if (square) c.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7)
  else c.arc(x, y, r, 0, TAU)
  c.fill(); c.stroke()
}

function heart(c: Ctx, _l: Lesson, f: Frame) {
  const low = f.safe ? SAFE_LOW : BLUE, high = f.safe ? SAFE_HIGH : RED
  const s = squeeze(f)
  const appear = f.step === 0 && !f.whatIf.on && !f.still ? ease(f.t / 1.4) : 1
  const step = f.whatIf.on ? 3 : f.step
  for (const side of [0, 1]) {
    const colour = side ? high : low
    c.save()
    if (side) { c.translate(609, 0); c.scale(-1, 1) }
    const fill = (p: Path2D, strength: number) => { c.globalAlpha = strength * appear; c.fillStyle = colour; c.fill(p) }
    fill(ATRIUM, step === 1 ? 0.35 + 0.35 * (f.still ? 1 : 0.5 + 0.5 * Math.sin(f.clock * 3)) : step === 2 ? 0.22 : 0.45 + 0.15 * (1 - s))
    c.save()
    c.translate(230, 740); c.scale(1 - 0.07 * s, 1 - 0.05 * s); c.translate(-230, -740)
    fill(VENTRICLE, step === 1 ? 0.16 : 0.42 + 0.35 * s)
    c.restore()
    fill(ARTERY, step < 2 ? 0.2 : 0.3 + 0.45 * s)
    c.globalAlpha = 1
    if (step >= 1) {
      const from = step === 1 ? 0 : 0, to = step === 1 ? 0.42 : 1
      for (let i = 0; i < 11; i++) {
        const u = (i / 11 + (f.still ? 0 : (f.clock * bpm(f)) / 60 / 4.2)) % 1
        if (u < from || u > to) continue
        const [x, y] = along(FLOW, u)
        cell(c, x, y, 8, colour, !!side)
      }
    }
    if (step === 3) {
      // Valves: a bar across when shut, parted when open.
      const bar = (x0: number, y0: number, x1: number, y1: number, shut: boolean) => {
        const k = shut ? 0.5 : 0.22
        c.strokeStyle = '#17204a'; c.lineWidth = 8; c.lineCap = 'round'
        const a = { x: x0, y: y0 }, b = { x: x1, y: y1 }, dx = (x1 - x0) * k, dy = (y1 - y0) * k
        line(c, [a, { x: x0 + dx, y: y0 + dy + (shut ? 0 : 16) }]); line(c, [b, { x: x1 - dx, y: y1 - dy + (shut ? 0 : 16) }])
      }
      bar(112, 678, 196, 676, s > 0.3)
      bar(256, 620, 297, 620, s <= 0.3)
    }
    c.restore()
  }
  if (step === 0) { tag(c, 'right half', 150, 860, 20, low === BLUE ? '#1b4d99' : low); tag(c, 'left half', 458, 860, 20, high === RED ? '#a3202a' : '#7a5200') }
  if (step === 1) tag(c, 'receiving chambers', 304, 575, 20)
  if (step === 2) tag(c, 'pumping chambers', 304, 755, 20)
  if (f.whatIf.on) tag(c, `${f.whatIf.value} beats a minute`, 304, 865, 22)
  else if (step === 3) tag(c, s > 0.3 ? 'squeeze' : 'fill', 304, 865, 21)
}

const LOW: [number, number][] = [[715, 895], [640, 885], [585, 845], [545, 720], [535, 600], [548, 500], [600, 468], [645, 500], [672, 560], [684, 670], [718, 690], [726, 600], [698, 500], [692, 400], [708, 320], [779, 280]]
const HIGH: [number, number][] = [[779, 280], [845, 320], [868, 400], [852, 465], [835, 510], [815, 590], [795, 680], [765, 680], [764, 590], [768, 500], [800, 448], [860, 455], [895, 540], [905, 640], [885, 770], [835, 855], [715, 895]]

function loop(c: Ctx, _l: Lesson, f: Frame) {
  const low = f.safe ? SAFE_LOW : BLUE, high = f.safe ? SAFE_HIGH : RED
  const s = squeeze(f)
  const step = f.whatIf.on ? 3 : f.step
  const bands = [[0, 0.62], [0.62, 1], [1, 2], [0, 2]][step]
  const path = (pts: [number, number][], a: number, b: number, colour: string) => {
    c.strokeStyle = colour; c.lineWidth = 22; c.lineCap = 'round'; c.globalAlpha = 0.4
    c.beginPath()
    for (let i = 0; i <= 60; i++) { const [x, y] = along(pts, a + ((b - a) * i) / 60); if (i) c.lineTo(x, y); else c.moveTo(x, y) }
    c.stroke(); c.globalAlpha = 1
  }
  const grow = f.still || step === 3 ? 1 : ease(f.t / 2.2)
  if (bands[0] < 1) path(LOW, bands[0], bands[0] + (Math.min(1, bands[1]) - bands[0]) * grow, low)
  if (bands[1] > 1) path(HIGH, Math.max(0, bands[0] - 1), Math.max(0, bands[0] - 1) + grow * (bands[1] - 1 - Math.max(0, bands[0] - 1)), high)
  for (let i = 0; i < 34; i++) {
    const u = ((i / 34) * 2 + (f.still ? 0 : (f.clock * bpm(f)) / 60 / 5)) % 2
    if (u < bands[0] || u > bands[0] + (bands[1] - bands[0]) * grow) continue
    const oxy = u >= 1
    const [x, y] = along(oxy ? HIGH : LOW, oxy ? u - 1 : u)
    cell(c, x, y, 8.5 + 2 * s, oxy ? high : low, oxy)
  }
  tag(c, 'lungs', 779, 258, 22)
  tag(c, 'body', 715, 945, 22)
  if (f.whatIf.on) tag(c, `${f.whatIf.value} beats a minute`, 730, 800, 22)
}

/** The printed picture with its paper removed, leaving only the ink. */
export function inkOf(art: Art, [x, y, w, h]: number[]) {
  if (art.ink) return art.ink
  const k = document.createElement('canvas')
  k.width = w; k.height = h
  const g = k.getContext('2d', { willReadFrequently: true })!
  const p = art.page as HTMLImageElement
  const r = (p.naturalWidth || p.width) / 1000
  g.drawImage(art.page, x * r, y * r, w * r, h * r, 0, 0, w, h)
  const d = g.getImageData(0, 0, w, h)
  for (let i = 0; i < d.data.length; i += 4) {
    const v = d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11
    d.data[i + 3] = Math.max(0, Math.min(255, (165 - v) * 3))
    d.data[i] = 22; d.data[i + 1] = 24; d.data[i + 2] = 34
  }
  g.putImageData(d, 0, 0)
  // Keep the animals; drop the signature and the printed splash above them.
  g.clearRect(660, 232, 110, 70)
  g.clearRect(0, 0, w, 112)
  g.clearRect(395 + 95, 0, 130, 170)
  g.clearRect(0, 238, w, h)
  return (art.ink = k)
}

const SKIES: Record<Place, [string, string, string, string]> = {
  ride: ['#8fd0ea', '#fbe3b0', '#3f9bb8', '#1f6f8f'],
  under: ['#5c7fa8', '#b9c7cf', '#2a6a8c', '#123f5e'],
  river: ['#7fb2d6', '#f5d3b0', '#3787a8', '#1c5d7f'],
  home: ['#f7a55b', '#ffe2a6', '#4a8ea3', '#275f78'],
}

function croc(c: Ctx, l: Lesson, f: Frame, art: Art) {
  const [x, y, w, h] = l.fig
  const place = f.place ?? 'ride'
  const ck = f.still ? 1 : f.clock
  const enter = f.still ? 1 : ease(f.t / 1.2)
  const ink = inkOf(art, l.fig)
  const [sky, glow, sea, deep] = SKIES[place]
  c.save()
  c.beginPath(); c.roundRect(x + 2, y + 2, w - 4, h - 4, 12); c.clip()
  c.translate(x, y)
  const g = c.createLinearGradient(0, 0, 0, 220)
  g.addColorStop(0, sky); g.addColorStop(1, glow)
  c.fillStyle = g; c.fillRect(0, 0, w, h)
  c.fillStyle = '#fff3c9dd'; c.beginPath(); c.arc(630, 70, 30, 0, TAU); c.fill()
  c.fillStyle = '#ffffff99'
  for (const [cx, cy, r] of [[120, 50, 20], [350, 34, 15]]) {
    const dx = (cx + ck * 6) % (w + 120) - 60
    for (const k of [-1, 0, 1]) { c.beginPath(); c.ellipse(dx + k * r * 1.2, cy + Math.abs(k) * 5, r * 1.2, r * 0.7, 0, 0, TAU); c.fill() }
  }
  c.fillStyle = '#6fa77a'; c.beginPath(); c.moveTo(0, 196); c.bezierCurveTo(150, 130, 300, 190, 460, 165); c.bezierCurveTo(600, 140, 700, 180, w, 160); c.lineTo(w, 240); c.lineTo(0, 240); c.fill()
  const wave = (base: number, amp: number, speed: number, colour: string) => {
    c.fillStyle = colour; c.beginPath(); c.moveTo(0, h)
    for (let i = 0; i <= w; i += 14) c.lineTo(i, base + Math.sin(i / 46 + ck * speed) * amp)
    c.lineTo(w, h); c.fill()
  }
  wave(204, 5, 1.1, sea)
  const bob = f.still ? 0 : Math.sin(ck * 1.7) * 4
  const tilt = f.still ? 0 : Math.sin(ck * 1.2) * 0.012
  const beast = (dx: number, dy: number, withMonkey: boolean) => {
    c.save(); c.translate(dx + 380, dy + 220 + bob); c.rotate(tilt); c.translate(-380, -220)
    if (!withMonkey) {
      c.save(); c.beginPath(); c.rect(0, 0, 345, h); c.rect(500, 0, 270, h); c.rect(345, 214, 160, 60); c.clip(); c.drawImage(ink, 0, 0); c.restore()
      c.fillStyle = '#161822'; c.beginPath(); c.moveTo(300, 218); c.quadraticCurveTo(420, 196, 560, 230); c.lineTo(560, 250); c.lineTo(300, 250); c.fill()
    } else c.drawImage(ink, 0, 0)
    c.restore()
  }
  if (place === 'home') {
    beast(150 + (1 - enter) * 60, 6, false)
    c.fillStyle = '#5a3a22'; c.beginPath(); c.moveTo(28, 250); c.quadraticCurveTo(52, 130, 34, 0); c.lineTo(82, 0); c.quadraticCurveTo(78, 130, 100, 250); c.fill()
    c.strokeStyle = '#5a3a22'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(66, 122); c.quadraticCurveTo(150, 108, 245, 122); c.stroke()
    const jump = f.still ? 1 : ease(f.t / 1.5)
    const mx = 400 + (70 - 400) * jump, my = 150 + (28 - 150) * jump - Math.sin(jump * Math.PI) * 70
    c.drawImage(art.monkey, mx, my, 150, 94)
    c.fillStyle = '#3c7a4a'
    for (const [a, b, r] of [[30, 14, 60], [110, 4, 46], [190, 2, 34]]) { c.beginPath(); c.ellipse(a, b, r, r * 0.55, 0, 0, TAU); c.fill() }
    c.fillStyle = '#d9532f'; for (const [a, b] of [[60, 42], [130, 26], [186, 18], [100, 30]]) { c.beginPath(); c.arc(a, b, 7, 0, TAU); c.fill() }
  } else {
    const dive = place === 'under' ? (f.still ? 20 : 34 * Math.sin(Math.min(1, f.t / 1.8) * Math.PI) + 10) : 0
    beast(place === 'ride' ? (1 - enter) * 240 : 0, dive, true)
    if (place === 'under') {
      c.strokeStyle = '#eaf7ffdd'; c.lineWidth = 5; c.lineCap = 'round'
      for (let i = 0; i < 15; i++) {
        const p = f.still ? 0.4 : (ck * 0.9 + i / 15) % 1, side = i % 2 ? 1 : -1
        const sx = 420 + side * (50 + p * (50 + i * 11)), sy = 200 - Math.sin(p * Math.PI) * (70 + (i % 5) * 18)
        c.globalAlpha = 1 - p; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + side * 7, sy + 9); c.stroke()
      }
      c.globalAlpha = 1
    }
  }
  wave(236, 6, -1.5, deep + 'e6')
  wave(262, 5, 1.9, deep)
  c.restore()
  c.strokeStyle = '#17204a'; c.lineWidth = 4; c.beginPath(); c.roundRect(x + 2, y + 2, w - 4, h - 4, 12); c.stroke()
}

const DRAW = { light, swing, heart, loop, croc, lensrule: lens, lens1: lens, lens2: lens, lens3: lens, lens4: lens, lens5: lens }

/** Clears and redraws a canvas that covers exactly the printed figure. */
export function drawFigure(canvas: HTMLCanvasElement, l: Lesson, f: Frame, art: Art) {
  const c = canvas.getContext('2d')!
  const [x, y, w, h] = l.fig
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.translate(-x, -y)
  c.globalAlpha = 1
  DRAW[l.id](c, l, f, art)
}

const images = new Map<string, Promise<HTMLImageElement>>()
export function loadImage(src: string) {
  let p = images.get(src)
  if (!p) {
    p = new Promise((ok, fail) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => { images.delete(src); fail(new Error(`Could not load ${src}`)) }
      i.src = src
    })
    images.set(src, p)
  }
  return p
}

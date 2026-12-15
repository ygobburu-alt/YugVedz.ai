// The ray diagrams, drawn over the printed lens figures.
import type { Lesson } from '../content/lessons'
import { lensLayout, lensWords, type LensId } from '../lib/lens'
import { ease, line, tag, type Frame } from './figures'

type Ctx = CanvasRenderingContext2D
type P = { x: number; y: number }
const OBJECT = '#0b7a55', IMAGE = '#c2410c'

/** A ray with light running along it. `gone` is how much of it has been drawn. */
function ray(c: Ctx, pts: P[], gone: number, colour: string, f: Frame, dashed = false) {
  if (gone <= 0) return
  c.lineCap = 'round'; c.lineJoin = 'round'
  c.strokeStyle = colour + '40'; c.lineWidth = 15; line(c, pts, gone)
  c.strokeStyle = colour; c.lineWidth = 5.5; c.setLineDash(dashed ? [16, 9] : []); line(c, pts, gone); c.setLineDash([])
  if (f.still || gone < 1) return
  const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y))
  const total = seg.reduce((a, b) => a + b, 0)
  for (let d = (f.clock * 85) % 70; d < total; d += 70) {
    let left = d, i = 0
    while (left > seg[i]) left -= seg[i++]
    const k = left / seg[i], x = pts[i].x + (pts[i + 1].x - pts[i].x) * k, y = pts[i].y + (pts[i + 1].y - pts[i].y) * k
    c.fillStyle = '#fff'; c.strokeStyle = colour; c.lineWidth = 3
    c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.stroke()
  }
}

function ghost(c: Ctx, a: P, b: P, gone: number) {
  if (gone <= 0) return
  c.strokeStyle = '#6b4fb0'; c.lineWidth = 4; c.setLineDash([9, 9]); line(c, [a, b], gone); c.setLineDash([])
}

function glass(c: Ctx, o: P, tall: number, half: number, glow: number, concave = false) {
  const g = c.createLinearGradient(o.x - half, 0, o.x + half, 0)
  g.addColorStop(0, `rgba(64,156,255,${0.5 + glow * 0.2})`); g.addColorStop(0.45, 'rgba(225,245,255,.5)'); g.addColorStop(1, `rgba(40,120,230,${0.55 + glow * 0.2})`)
  c.fillStyle = g; c.strokeStyle = '#1e5bb8'; c.lineWidth = 4
  c.beginPath()
  if (concave) {
    c.moveTo(o.x - half * 1.5, o.y - tall); c.lineTo(o.x + half * 1.5, o.y - tall)
    c.quadraticCurveTo(o.x - half * 0.2, o.y, o.x + half * 1.5, o.y + tall)
    c.lineTo(o.x - half * 1.5, o.y + tall); c.quadraticCurveTo(o.x + half * 0.2, o.y, o.x - half * 1.5, o.y - tall)
  } else {
    c.moveTo(o.x, o.y - tall)
    c.quadraticCurveTo(o.x + half * 2, o.y, o.x, o.y + tall)
    c.quadraticCurveTo(o.x - half * 2, o.y, o.x, o.y - tall)
  }
  c.fill(); c.stroke()
}

function arrow(c: Ctx, x: number, base: number, tip: number, colour: string, faint = false) {
  const s = Math.sign(tip - base) || 1, head = Math.min(16, Math.abs(tip - base) * 0.5)
  c.strokeStyle = c.fillStyle = colour; c.lineWidth = 8; c.lineCap = 'butt'; c.setLineDash(faint ? [8, 6] : [])
  line(c, [{ x, y: base }, { x, y: tip - s * head * 0.8 }]); c.setLineDash([])
  c.beginPath(); c.moveTo(x, tip); c.lineTo(x - head * 0.75, tip - s * head); c.lineTo(x + head * 0.75, tip - s * head); c.fill()
}

/** The two printed examples of rays that leave parallel to the axis. */
function rule(c: Ctx, f: Frame) {
  const K = 1000 / 614, q = (x: number, y: number) => ({ x: x * K, y: y * K })
  const grow = (step: number, s = 1.6) => (f.whatIf.on || f.step > step ? 1 : f.step < step ? 0 : f.still ? 1 : ease((f.t - 0.2) / s))
  glass(c, q(160, 156.7), 49 * K, 9.5 * K, f.step < 2 ? 1 : 0)
  ray(c, [q(65, 175.6), q(102.8, 156.7), q(160, 127.7)], grow(0), '#d8343f', f)
  ray(c, [q(160, 127.7), q(248, 127.7)], grow(1), '#d8343f', f)
  glass(c, q(438, 156.7), 48.5 * K, 8 * K, f.step > 1 ? 1 : 0, true)
  ray(c, [q(384, 117.6), q(438, 135)], grow(2), '#2d6fd0', f)
  if (grow(2) >= 1) ghost(c, q(438, 135), q(507, 156.7), 1)
  ray(c, [q(438, 135), q(501, 135)], grow(3), '#2d6fd0', f)
  if (grow(0) >= 1 && f.step === 0) tag(c, 'first focus', 168, 302, 21)
  if (grow(1) >= 1) tag(c, 'parallel', 345, 180, 21, '#a81f1a')
  if (grow(3) >= 1) tag(c, 'parallel', 790, 192, 21, '#1e4f9c')
}

export function lens(c: Ctx, l: Lesson, f: Frame) {
  const id = l.id as LensId
  if (id === 'lensrule') return rule(c, f)
  const lab = f.whatIf.on
  const [bx, by, bw, bh] = l.fig
  const d = lensLayout(id, bw, lab ? f.whatIf.value / 100 : undefined)
  const { O, dir, h } = d
  const at = (x: number, y: number): P => ({ x: O.x + x * dir, y: O.y - y })
  const small = bw < 400 ? 0.72 : 1
  const red = f.safe ? '#d55e00' : '#d8343f', blue = f.safe ? '#0072b2' : '#2d6fd0'

  if (lab) {
    c.fillStyle = '#e3e2f3'; c.beginPath(); c.roundRect(bx + 2, by + 2, bw - 4, bh - 4, 8); c.fill()
    c.beginPath(); c.rect(bx + 2, by + 2, bw - 4, bh - 4); c.clip()
    c.strokeStyle = '#3b4160'; c.lineWidth = 2.5; line(c, [{ x: bx + 8, y: O.y }, { x: bx + bw - 8, y: O.y }])
    c.font = `600 ${17 * small}px "Lexend Variable", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = '#3b4160'
    for (const [k, name] of [[-2, '2F'], [-1, 'F'], [1, 'F′'], [2, '2F′']] as const) {
      const p = at(k * d.f, 0)
      line(c, [{ x: p.x, y: p.y - 7 }, { x: p.x, y: p.y + 7 }]); c.fillText(name, p.x, p.y + 9)
    }
  }
  const grow = (step: number, secs = 1.9) => (lab || f.step > step ? 1 : f.step < step ? 0 : f.still ? 1 : ease((f.t - 0.2) / secs))
  const tip = lab ? at(-d.u * d.f, h) : d.P
  const bend = { x: O.x, y: tip.y }
  const I = d.image && (lab ? at(d.image.x, d.image.h) : d.I!)
  const out = (a: P, b: P, reach: number): P => { const k = reach / (Math.abs(b.x - a.x) || 1); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k } }

  glass(c, O, d.tall, d.half, f.step === 3 ? 0.4 : 1)
  // Past the lens, real rays go on to the image. Otherwise they run to the edge, or to the printed end.
  let end1 = d.e1, end2 = d.e2
  if (lab) {
    const far = bw
    end1 = I && !d.image!.virtual ? I : out(bend, at(d.f, 0), far)
    end2 = I && !d.image!.virtual ? I : out(tip, O, far)
  }
  if (d.image?.virtual && I) { ghost(c, bend, I, grow(3)); ghost(c, tip, I, grow(3)) }
  ray(c, [tip, bend, end1], grow(1), red, f)
  ray(c, [tip, O, end2], grow(2), blue, f, f.safe)
  arrow(c, tip.x, O.y, tip.y, OBJECT)
  if (!lab && f.step === 0) {
    if (!f.still) { c.strokeStyle = OBJECT; c.lineWidth = 3; c.globalAlpha = 1 - ((f.clock * 0.7) % 1); c.beginPath(); c.arc(tip.x, (O.y + tip.y) / 2, 24 + ((f.clock * 0.7) % 1) * 24, 0, 7); c.stroke(); c.globalAlpha = 1 }
    tag(c, 'object', Math.max(bx + 50, tip.x), tip.y - 24 * small, 22 * small, OBJECT)
  }
  const done = grow(3, 1.4)
  if (done > 0) {
    if (I) arrow(c, I.x, O.y, O.y + (I.y - O.y) * done, IMAGE, d.image!.virtual)
    if (done > 0.95) tag(c, lab ? lensWords(d.u) : { lens1: 'virtual, upright, bigger', lens2: 'parallel rays, no meeting point', lens3: 'real, upside down, bigger', lens4: 'real, upside down, same size', lens5: 'real, upside down, smaller' }[id], bx + bw * 0.5, by + bh - 20 * small, 21 * small, I ? IMAGE : '#17204a')
  }
}

// Development tool: draws the lens practice sheets (our own words and drawings) into public/pages.
import puppeteer from 'puppeteer-core'
import { PRINTS } from '../src/lib/lens.ts'
import { LENS_LESSONS } from '../src/content/lens.ts'

const INK = '#22242e'
const ln = (a, b, d = '') => `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" ${d && 'stroke-dasharray="9 7"'}/>`
const head = (a, b, k = 0.5) => { const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, r = Math.atan2(b.y - a.y, b.x - a.x) * 57.3; return `<path d="M-7 -5L7 0L-7 5Z" fill="${INK}" transform="translate(${x} ${y}) rotate(${r})"/>` }
const t = (x, y, s) => `<text x="${x}" y="${y}">${s}</text>`
const frame = ([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e0e0f0" stroke="#7f84ad"/>`
const convex = (o, tall, half) => `<path d="M${o.x} ${o.y - tall}Q${o.x + half * 2} ${o.y} ${o.x} ${o.y + tall}Q${o.x - half * 2} ${o.y} ${o.x} ${o.y - tall}"/>${ln({ x: o.x, y: o.y - tall }, { x: o.x, y: o.y + tall }, 1)}`
function figure(l) {
  const [x, y, w] = l.fig
  if (l.id === 'lensrule') {
    const K = 1000 / 614, q = (a, b) => ({ x: a * K, y: b * K })
    return frame(l.fig) + ln(q(65, 156.7), q(252, 156.7)) + convex(q(160, 156.7), 80, 15) + ln(q(65, 175.6), q(160, 127.7)) + head(q(102.8, 156.7), q(160, 127.7), 0.6) + ln(q(160, 127.7), q(248, 127.7)) + head(q(160, 127.7), q(248, 127.7), 0.55) + t(160, 278, 'F') + t(268, 278, 'O')
      + ln(q(342, 156.7), q(535, 156.7)) + `<path d="M693 176L733 176Q708 255 735 334L691 334Q718 255 693 176"/>` + ln(q(384, 117.6), q(438, 135)) + head(q(384, 117.6), q(438, 135), 0.4) + ln(q(438, 135), q(501, 135)) + head(q(438, 135), q(501, 135), 0.6) + ln(q(438, 135), q(507, 156.7), 1) + t(718, 278, 'O') + t(826, 278, 'F′')
      + `<text x="150" y="365" class="s">In through the focus, out parallel.</text><text x="600" y="365" class="s">Aimed at the far focus, out parallel.</text>`
  }
  const p = PRINTS[l.id], f = p.f * p.dir, bend = { x: p.O.x, y: p.P.y }
  const marks = l.id === 'lens1' ? [[1, 'F', -1], [-1.4, 'F′', -1]] : l.id === 'lens2' ? [[-1, 'F'], [1, 'F′']] : [[-2, '2F'], [-1, 'F'], [1, 'F′'], [2, '2F′']]
  return frame(l.fig) + ln({ x: x + w * 0.1 + (w > 400 ? 60 : -8), y: p.O.y }, { x: x + w * 0.92 - (w > 400 ? 60 : 0), y: p.O.y }) + convex(p.O, p.tall, p.half)
    + marks.map(([k, n]) => { const mx = p.O.x + k * Math.abs(f); return ln({ x: mx, y: p.O.y - 5 }, { x: mx, y: p.O.y + 5 }) + t(mx - 6, p.O.y + 22, n) }).join('')
    + ln({ x: p.P.x, y: p.O.y }, p.P) + head({ x: p.P.x, y: p.O.y }, p.P, 0.85) + t(p.P.x - 18, p.P.y, 'P') + t(p.P.x + 5, p.O.y + (['lens2', 'lens4'].includes(l.id) ? -6 : 18), 'Q') + t(p.O.x - 18, p.O.y + 20, 'O')
    + ln(p.P, bend) + head(p.P, bend, 0.5) + ln(bend, p.e1) + head(bend, p.e1, 0.6) + ln(p.P, p.e2) + head(p.P, p.O, 0.5) + head(p.O, p.e2, 0.45)
    + (p.I ? ln({ x: p.I.x, y: p.O.y }, p.I, l.id === 'lens1') + head({ x: p.I.x, y: p.O.y }, p.I, 0.85) + t(p.I.x + 8, p.I.y + 6, 'P′') + t(p.I.x + 4, p.O.y + (p.I.y > p.O.y ? -8 : 20), 'Q′') : '')
    + (l.id === 'lens1' ? ln(bend, p.I, 1) + ln(p.P, p.I, 1) : '')
}
const para = (x, y, w, h, html) => `<div style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${html}</div>`
const get = (id) => LENS_LESSONS.find((l) => l.id === id)
const cap = (id) => { const l = get(id), [x, y, w, h] = l.fig; return `<div class="cap" style="left:${x - 40}px;top:${y + h + 4}px;width:${w + 80}px">${l.figName}</div>` }
const say = (id, n) => { const l = get(id); return `<b>${n}</b><br>${l.steps[0].say} ${l.steps[3].say}` }
const pages = {
  l: para(74, 24, 870, 130, '<p>Some rays are easy to draw because we always know where they go. A ray that passes through the first focus of a convex lens comes out parallel to the axis. A ray aimed at the far focus of a concave lens also comes out parallel to the axis.</p>') + cap('lensrule')
    + para(74, 440, 870, 280, '<h2>Finding an image with a convex lens</h2><p>Light leaves every point of an object in all directions. Two rays are enough to find the image. Draw the first from the tip, parallel to the axis. Parallel rays meet at the focus, so it bends there. Draw the second straight through the centre of the lens, where it does not bend. The image of the tip is where the two rays meet. A real image can be caught on a screen. If the rays spread apart, trace them backwards with dashed lines. They will seem to meet, and the image there is virtual.</p>')
    + para(74, 720, 490, 190, say('lens1', 'Case 1. Object inside the focus')) + cap('lens1') + para(74, 915, 490, 190, say('lens2', 'Case 2. Object at the focus')) + cap('lens2'),
  r: para(80, 22, 860, 130, say('lens3', 'Case 3. Object between F and 2F')) + cap('lens3') + para(80, 388, 860, 130, say('lens4', 'Case 4. Object at 2F')) + cap('lens4') + para(80, 746, 860, 130, say('lens5', 'Case 5. Object beyond 2F')) + cap('lens5'),
}
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
const p = await b.newPage()
for (const [side, html] of Object.entries(pages)) {
  const figs = LENS_LESSONS.filter((l) => l.side === side).map(figure).join('')
  const doc = `<style>body{margin:0;width:1000px;height:1137px;position:relative;background:#fbfaf6;color:${INK};font:21px/1.32 Georgia,serif;overflow:hidden}div{position:absolute}p{margin:0 0 8px;text-align:justify}h2{font:700 24px Arial;color:#2b3188;margin:0 0 8px}b{color:#2b3188}svg{position:absolute;inset:0}.cap{text-align:center;font-size:19px;color:#2b3188}svg text{font:15px Arial;fill:${INK}}svg .s{font:17px Arial}</style>${html}<svg width="1000" height="1137" fill="none" stroke="${INK}" stroke-width="2"><style>text{stroke:none}</style>${figs}</svg>`
  for (const [name, k, q] of [['', 1, 88], ['-s', 0.42, 80]]) { await p.setViewport({ width: 1000, height: 1137, deviceScaleFactor: k }); await p.setContent(doc); await p.screenshot({ path: `public/pages/lens-${side}${name}.jpg`, type: 'jpeg', quality: q }) }
}
await b.close()

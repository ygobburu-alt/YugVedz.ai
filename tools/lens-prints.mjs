// Development tool: node tools/lens-prints.mjs <scan of the spread>
// Saves only a coarse fingerprint of the textbook page, not the page. Needs the dev server.
import { readFileSync, writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
import { LENS_LESSONS } from '../src/content/lens.ts'
const scan = 'data:image/png;base64,' + readFileSync(process.argv[2]).toString('base64')
const all = LENS_LESSONS.map((l) => ({ id: l.id, side: l.side, fig: l.fig }))
const H = 1137, M = 26
const areas = [
  ['spread', [60, 30, 1880, H - 60], all.map((l) => l.id)],
  ['left', [50, 40, 900, H - 80], all.filter((l) => l.side === 'l').map((l) => l.id)],
  ['right', [1050, 40, 900, H - 80], all.filter((l) => l.side === 'r').map((l) => l.id)],
  ...all.map((l) => { const [x, y, w, h] = l.fig; return [l.id, [x + (l.side === 'r' ? 1000 : 0) - M, y - M, w + 2 * M, h + 2 * M], [l.id]] }),
]
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
const p = await b.newPage(); await p.goto('http://localhost:5173/studio.html')
const out = await p.evaluate(async (scan, areas) => {
  const t = await import('/src/ar/tracker.ts')
  const img = new Image(); img.src = scan; await img.decode()
  const k = img.width / 2000
  return areas.map(([id, rect, lessons]) => {
    const [x, y, w, h] = rect, c = document.createElement('canvas')
    c.width = 400; c.height = Math.round(400 * h / w)
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, x * k, y * k, w * k, h * k, 0, 0, c.width, c.height)
    const soft = w > 1500 ? 1 / 60 : w === 900 && h > 900 ? 1 / 40 : 1 / 72
    const m = t.makeTemplate(t.toGrey(c, c.width, c.height), { id, rect, lessons, soft, spread: 'lens' })
    return { id, rect, lessons, soft, ratio: m.ratio, data: t.packPrint(m.data), rough: t.packPrint(m.rough.data) }
  })
}, scan, areas)
writeFileSync('src/content/lens-prints.json', JSON.stringify(out, null, 1) + '\n'); console.log(out.length, 'prints'); await b.close()

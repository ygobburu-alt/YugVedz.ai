// Development tool: node tools/lens-test.mjs <scan> <out dir> [w h]   Films the textbook spread with a moving fake camera.
import { readFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
import { LENS_LESSONS } from '../src/content/lens.ts'
const [, , scan, dir, W = 390, H = 844, only] = process.argv
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] })
const src = 'data:image/png;base64,' + readFileSync(scan).toString('base64')
const figs = LENS_LESSONS.map((l) => ({ id: l.id, r: [l.fig[0] + (l.side === 'r' ? 1000 : 0), l.fig[1], l.fig[2], l.fig[3]] }))
const views = [...figs.map((f) => [f.id, f.r, f.id]), ['left page', [0, 0, 1000, 1137]], ['right page', [1000, 0, 1000, 1137]], ['spread', [0, 0, 2000, 1137]]]
let n = 0
for (const [name, r, want] of views) {
  if (only && only !== name) continue
  const p = await b.newPage(); await p.setViewport({ width: +W, height: +H })
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.text()))
  await p.evaluateOnNewDocument(() => localStorage.setItem('yv-support', JSON.stringify({ sound: false })))
  await p.goto('http://localhost:5173/#/')
  await p.evaluate(async (src, [x, y, w, h], figs, land) => {
    const THREE = await import('/node_modules/three/build/three.module.js')
    const vw = land ? 1280 : 720, vh = land ? 720 : 1280
    const g = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); g.setSize(vw, vh, false)
    const s = new THREE.Scene(); s.background = new THREE.Color('#1b1d24')
    const cam = new THREE.PerspectiveCamera(50, vw / vh, 0.01, 50)
    const t = await new THREE.TextureLoader().loadAsync(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 1.137), new THREE.MeshBasicMaterial({ map: t, color: '#e8eef8' })))
    const cx = (x + w / 2) / 1000 - 1, cy = 0.5685 - (y + h / 2) / 1000
    const vis = innerWidth / Math.max(innerWidth / vw, innerHeight / vh) / vw, visH = innerHeight / Math.max(innerWidth / vw, innerHeight / vh) / vh
    const tan = Math.tan(25 * Math.PI / 180), D = Math.max(w / 1000 / 0.82 / (2 * tan * (vw / vh) * vis), h / 1000 / 0.8 / (2 * tan * visH))
    const c2 = document.createElement('canvas'); c2.width = vw; c2.height = vh; const q = c2.getContext('2d'); const t0 = performance.now()
    ;(function draw() {
      const a = (performance.now() - t0) / 1000
      cam.position.set(cx + Math.sin(a * 0.7) * 0.1 * D, cy - 0.15 * D + Math.sin(a * 0.9) * 0.06 * D, D * (1 + Math.sin(a * 0.5) * 0.06)); cam.lookAt(cx + Math.sin(a) * 0.02 * D, cy, 0); cam.rotateZ(Math.sin(a * 0.8) * 0.04)
      cam.updateMatrixWorld(); g.render(s, cam); q.drawImage(g.domElement, 0, 0)
      const k = Math.max(innerWidth / vw, innerHeight / vh)
      window.__truth = Object.fromEntries(figs.map((f) => [f.id, [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => { const z = new THREE.Vector3((f.r[0] + u * f.r[2]) / 1000 - 1, 0.5685 - (f.r[1] + v * f.r[3]) / 1000, 0).project(cam); return [(z.x + 1) / 2 * vw * k + (innerWidth - vw * k) / 2, (1 - z.y) / 2 * vh * k + (innerHeight - vh * k) / 2] })]))
      setTimeout(draw, 33)
    })()
    navigator.mediaDevices.getUserMedia = async () => c2.captureStream(30)
  }, src, r, figs, +W > +H)
  const t0 = Date.now(); await p.evaluate(() => (location.hash = '#/scan'))
  const ok = await p.waitForFunction(() => document.querySelector('.caption'), { timeout: 12000 }).then(() => true, () => false)
  const took = Date.now() - t0
  await new Promise((x) => setTimeout(x, 1500))
  const out = ok && await p.evaluate(async (figs) => {
    const e = []; let lost = 0; const seen = new Set()
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 80))
      const cv = document.querySelector('.cam canvas'), title = document.querySelector('.pill').textContent; seen.add(title)
      if (cv.style.display === 'none') { lost++; continue }
      const id = figs.find((f) => f.title === title).id
      const m = new DOMMatrix(cv.style.transform), P = (x, y) => { const q = m.transformPoint(new DOMPoint(x, y)); return [q.x / q.w, q.y / q.w] }
      e.push(Math.max(...[P(0, 0), P(cv.width, 0), P(cv.width, cv.height), P(0, cv.height)].map(([x, y], i) => Math.hypot(x - window.__truth[id][i][0], y - window.__truth[id][i][1]))))
    }
    e.sort((a, b) => a - b); return { print: document.querySelector('.found').dataset.print, seen: [...seen], lost, med: e[e.length >> 1]?.toFixed(1), p90: e[Math.floor(e.length * 0.9)]?.toFixed(1) }
  }, LENS_LESSONS.map((l) => ({ id: l.id, title: l.title })))
  if (ok) await p.evaluate(async () => { for (let i = 0; i < 3; i++) { document.querySelector('[aria-label="Next"]').click(); await new Promise((r) => setTimeout(r, 300)) } await new Promise((r) => setTimeout(r, 1800)) })
  await p.screenshot({ path: `${dir}/lt${n++}.png` })
  const right = want && out && out.seen.length === 1 && out.seen[0] === LENS_LESSONS.find((l) => l.id === want).title
  console.log(name, ok ? `${took}ms` : 'NOT FOUND', want ? (right ? 'RIGHT' : 'WRONG') : '', JSON.stringify(out)); await p.close()
}
await b.close()

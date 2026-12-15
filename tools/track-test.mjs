// Development tool: films a moving 3D book as a fake camera and measures how closely the real scan screen follows it.
import puppeteer from 'puppeteer-core'
const shotDir = process.argv[2]
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] })
for (const [id, spread, side, H, fig] of [['light', 'light', 'r', 1611, [425,575,520,285]], ['swing', 'swing', 'l', 1611, [105,735,370,490]], ['heart', 'heart', 'l', 1598, [55,420,500,465]], ['loop', 'heart', 'r', 1598, [520,235,420,730]], ['croc', 'croc', 'r', 1368, [85,385,770,300]], ['none', null, 'r', 1500, [0,0,1,1]]]) {
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844 })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  await p.evaluateOnNewDocument(() => localStorage.setItem('yv-support', JSON.stringify({ sound: false })))
  await p.goto('http://localhost:5173/#/')
  await p.evaluate(async ({ spread, side, H, fig: [fx, fy, fw, fh] }) => {
    const THREE = await import('/node_modules/three/build/three.module.js')
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(720, 1280, false)
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#5a4636')
    const cam = new THREE.PerspectiveCamera(50, 720 / 1280, 0.1, 50)
    const tex = async (u) => { const t = await new THREE.TextureLoader().loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
    const wood = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: '#8a5a38' })); wood.position.z = -0.05; scene.add(wood)
    const h = H / 1000
    for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.02 + Math.random() * 0.3, 0.02 + Math.random() * 0.3), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(Math.random(), 0.3, 0.2 + Math.random() * 0.5) })); m.position.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, -0.04); scene.add(m) }
    if (spread) for (const s of ['l', 'r']) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, h), new THREE.MeshStandardMaterial({ map: await tex(`/pages/${spread}-${s}.jpg`) })); m.position.x = s === side ? 0 : s === 'l' ? -1 : 1; scene.add(m) }
    scene.add(new THREE.AmbientLight('#ffe8cc', 1.6)); const l = new THREE.PointLight('#fff', 9); l.position.set(0.9, 1.1, 1.6); scene.add(l)
    window.__log = []; const t0 = performance.now(); window.__away = false
    const c2 = document.createElement('canvas'); c2.width = 720; c2.height = 1280; const x2 = c2.getContext('2d')
    const draw = () => {
      const t = (performance.now() - t0) / 1000
      cam.position.set(Math.sin(t * 0.7) * 0.16 + (window.__away ? 6 : 0), -0.45 + Math.sin(t * 0.9) * 0.12, 2.0 + Math.sin(t * 0.5) * 0.15)
      cam.lookAt(Math.sin(t * 1.1) * 0.04 + (window.__away ? 6 : 0), -0.08, 0); cam.rotateZ(Math.sin(t * 0.8) * 0.06)
      cam.updateMatrixWorld(); r.render(scene, cam); x2.drawImage(r.domElement, 0, 0)
      x2.fillStyle = `rgba(${t * 50 % 255},120,90,.03)`; x2.fillRect(0, 0, 720, 1280)
      const q = [[fx, fy], [fx + fw, fy], [fx + fw, fy + fh], [fx, fy + fh]].map(([a, b]) => [a / 1000 - 0.5, h / 2 - b / 1000]).map(([a, b]) => { const v = new THREE.Vector3(a, b, 0).project(cam); return [(v.x + 1) * 360, (1 - v.y) * 640] })
      window.__truth = q; setTimeout(draw, 33)
    }
    draw()
    navigator.mediaDevices.getUserMedia = async () => c2.captureStream(30)
  }, { spread, side, H, fig })
  const t = Date.now()
  await p.evaluate(() => (location.hash = '#/scan'))
  const ok = await p.waitForFunction(() => document.querySelector('.found')?.style.display === '' && document.querySelector('.found').getAttribute('points'), { timeout: spread ? 12000 : 6000 }).then(() => true, () => false)
  const title = await p.evaluate(() => document.querySelector('.pill')?.textContent)
  if (!ok) { console.log(id, 'NOT FOUND', title); await p.screenshot({ path: `${shotDir}/track-${id}.png` }); await p.close(); continue }
  const took = Date.now() - t
  const errs = await p.evaluate(async () => {
    const out = []; let frames = 0, on = true; const f = () => { frames++; on && requestAnimationFrame(f) }; f(); const s = performance.now()
    for (let i = 0; i < 80; i++) {
      await new Promise((r) => setTimeout(r, 80))
      const el = document.querySelector('.found'); if (el.style.display === 'none') { out.push(null); continue }
      const cv = document.querySelector('.cam canvas'), m = new DOMMatrix(cv.style.transform), P = (x, y) => { const q = m.transformPoint(new DOMPoint(x, y)); return [q.x / q.w, q.y / q.w] }; const pts = [P(0, 0), P(cv.width, 0), P(cv.width, cv.height), P(0, cv.height)]
      const k = Math.max(390 / 720, 844 / 1280), ox = (390 - 720 * k) / 2, oy = (844 - 1280 * k) / 2
      out.push(Math.max(...pts.map(([x, y], i) => Math.hypot(x - (window.__truth[i][0] * k + ox), y - (window.__truth[i][1] * k + oy)))))
    }
    on = false; return { out, fps: frames / ((performance.now() - s) / 1000) }
  })
  const e = errs.out.filter((x) => x !== null).sort((a, b) => a - b)
  await p.screenshot({ path: `${shotDir}/track-${id}.png` })
  const back = await p.evaluate(async () => { window.__away = true; await new Promise((r) => setTimeout(r, 2500)); const lost = document.querySelector('.found').style.display === 'none'; window.__away = false; await new Promise((r) => setTimeout(r, 3000)); return [lost, document.querySelector('.found').style.display === ''] })
  console.log(id, title, `found ${took}ms`, `figure corner error px: median ${e[e.length >> 1]?.toFixed(1)} p90 ${e[Math.floor(e.length * 0.9)]?.toFixed(1)}`, `lost ${errs.out.length - e.length}/80`, `fps ${errs.fps.toFixed(0)}`, 'lost-when-away/refound', back.join())
  await p.evaluate(() => [...document.querySelectorAll('.act')].find((x) => x.textContent === 'Play by hand').click()); await new Promise((r) => setTimeout(r, 2000)); await p.screenshot({ path: `${shotDir}/track-${id}-desk.png` })
  await p.close()
}
await b.close()

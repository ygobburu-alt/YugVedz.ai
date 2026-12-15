// Development tool: node tools/hand-test.mjs <out dir> [w h]
// 1. Runs the real hand tracker on a drawn hand. 2. Plays with the model using scripted hands.
import puppeteer from 'puppeteer-core'
const [, , dir, W = 1280, H = 720] = process.argv
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] })
const FAKE = `window.Hands = class { setOptions(){} onResults(f){ this.f = f } async initialize(){} async send(){ this.f({ multiHandLandmarks: (window.__hands || []).map(([x, y, p]) => Array.from({ length: 21 }, (_, i) => { const a = [[0,.3],[-.05,.24],[-.08,.17],[-.07,.1],[p?-.004:-.06,.04],[-.03,.12],[-.03,.06],[-.015,.02],[p?.004:.04,p?.036:-.04],[0,.11],[.01,.04],[.015,0],[.02,-.03],[.03,.12],[.04,.06],[.045,.03],[.05,0],[.06,.14],[.07,.1],[.075,.07],[.08,.05]][i]; return { x: x + a[0], y: y + a[1], z: 0 } })) }) } close(){} reset(){} }`
for (const real of [true, false]) {
  const p = await b.newPage(); await p.setViewport({ width: +W, height: +H })
  p.on('pageerror', (e) => console.log('PAGEERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text().slice(0, 200)))
  if (!real) { await p.setRequestInterception(true); p.on('request', (r) => /\/hands\/hands\.js/.test(r.url()) ? r.respond({ contentType: 'text/javascript', body: FAKE }) : r.continue()) }
  await p.evaluateOnNewDocument(() => localStorage.setItem('yv-support', JSON.stringify({ sound: false })))
  await p.goto('http://localhost:5173/#/')
  await p.evaluate(async (real) => {
    const THREE = await import('/node_modules/three/build/three.module.js')
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1280, 720, false)
    const s = new THREE.Scene(); s.background = new THREE.Color('#7d8b86'); const c = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 50); c.position.z = 8
    s.add(new THREE.HemisphereLight('#fff', '#a88', 2)); const l = new THREE.DirectionalLight('#fff', 2); l.position.set(2, 3, 4); s.add(l)
    const skin = new THREE.MeshStandardMaterial({ color: '#c98f70', roughness: 0.7 }), hand = new THREE.Group()
    const bone = (a, z, w) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...z), m = new THREE.Mesh(new THREE.CapsuleGeometry(w, A.distanceTo(B), 8, 20), skin); m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); hand.add(m) }
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), skin); palm.scale.set(0.62, 0.72, 0.24); hand.add(palm)
    for (const [x, t, h] of [[-0.42, -0.62, 1.55], [-0.14, -0.2, 1.8], [0.14, 0.2, 1.68], [0.42, 0.62, 1.3]]) bone([x, 0.35, 0], [t, h, 0.05], 0.125)
    bone([-0.4, -0.35, 0.1], [-0.85, 0.1, 0.15], 0.16); bone([-0.85, 0.1, 0.15], [-1.1, 0.55, 0.15], 0.135); bone([0, -0.5, 0], [0, -2.6, 0], 0.36)
    if (real) s.add(hand)
    const o = document.createElement('canvas'); o.width = 1280; o.height = 720; const g = o.getContext('2d')
    ;(function draw() { hand.position.x = 1.4 + Math.sin(performance.now() / 900) * 0.3; hand.position.y = -0.3; r.render(s, c); g.drawImage(r.domElement, 0, 0); setTimeout(draw, 33) })()
    navigator.mediaDevices.getUserMedia = async () => o.captureStream(30)
    location.hash = '#/play/lens3'
  }, real)
  if (real) {
    const t = Date.now(); const ok = await p.waitForFunction(() => document.querySelector('.hands path'), { timeout: 40000 }).then(() => true, () => false)
    console.log('REAL tracker saw the drawn hand:', ok, Date.now() - t + 'ms', await p.$eval('.tip', (e) => e.textContent).catch(() => ''))
    await new Promise((r) => setTimeout(r, 1200)); await p.screenshot({ path: `${dir}/hand-real.png` })
  } else {
    await new Promise((r) => setTimeout(r, 3000))
    const shot = (n) => p.screenshot({ path: `${dir}/hand-${n}.png` })
    const put = (h) => p.evaluate(async (h) => { window.__hands = h; await new Promise((r) => setTimeout(r, 110)) }, h)
    const cap = () => p.$eval('.caption', (e) => e.innerText.replace(/\n/g, ' | ').slice(0, 130))
    await shot('a')
    // Sweep a pinch over the view until it catches the candle.
    let caught = null
    for (let y = 0.25; y < 0.75 && !caught; y += 0.08) for (let x = 0.2; x < 0.85 && !caught; x += 0.07) {
      await put([[x, y, false]]); await put([[x, y, true]]); await put([[x + 0.02, y, true]]); await put([[x + 0.03, y, true]])
      if (/Object at/.test(await cap())) caught = [x, y]; else await put([])
    }
    console.log('candle caught at', caught, '|', await cap())
    if (caught) { for (let i = 1; i < 14; i++) await put([[caught[0] + i * 0.015, caught[1], true]]); console.log('moved one way |', await cap()); await shot('b'); for (let i = 14; i > -14; i--) await put([[caught[0] + i * 0.015, caught[1], true]]); console.log('moved back |', await cap()); await shot('c') }
    await put([]); await put([])
    for (let i = 0; i < 12; i++) await put([[0.4 - i * 0.015, 0.85, true], [0.6 + i * 0.015, 0.85, true]])
    await shot('d')
  }
  await p.close()
}
await b.close()

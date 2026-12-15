// Development tool: contact sheet of the AR scenes.
import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); await p.setViewport({ width: 720, height: 1280 })
p.on('console', (m) => m.type() === 'error' && console.log(m.text())); p.on('pageerror', (e) => console.log('ERR', e.message))
await p.goto('http://localhost:5173/studio.html'); await p.waitForFunction('window.still')
const list = JSON.parse(process.argv[3]); const data = []
for (const a of list) { await p.evaluate((x) => window.still(...x), a); data.push(await p.evaluate(() => document.querySelector('#out').toDataURL('image/jpeg', 0.85))) }
await p.setViewport({ width: 400 * Math.min(5, list.length), height: 711 * Math.ceil(list.length / 5) })
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${Math.min(5, list.length)},400px)">${data.map((d) => `<img width=400 src="${d}">`).join('')}`)
await p.screenshot({ path: process.argv[2] }); console.log(await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? g.RENDERER) })); await b.close()

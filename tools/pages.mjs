// Development tool: node tools/pages.mjs out.png width height '[[route, support?, waitMs?, clickText?]]'
import puppeteer from 'puppeteer-core'
const [, , out, w, h, list] = process.argv
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--deny-permission-prompts'] })
const shots = []
for (const [route, support = {}, wait = 800, ...clicks] of JSON.parse(list)) {
  const p = await b.newPage(); await p.setViewport({ width: +w, height: +h })
  p.on('console', (m) => m.type() === 'error' && console.log(route, m.text().slice(0, 300), m.location().url)); p.on('pageerror', (e) => console.log(route, 'ERR', e.message))
  await p.evaluateOnNewDocument((s) => { if (location.protocol !== 'about:') localStorage.setItem('yv-support', JSON.stringify(s)) }, { sound: false, ...support })
  await p.goto((process.env.BASE ?? 'http://localhost:5173/') + '#/' + route); await new Promise((r) => setTimeout(r, wait))
  for (const c of clicks) { const ok = await p.evaluate((t) => { const e = [...document.querySelectorAll('button,a')].find((x) => (x.getAttribute('aria-label') || x.textContent).trim().startsWith(t)); e?.click(); return !!e }, c); if (!ok) console.log(route, 'missing', c); await new Promise((r) => setTimeout(r, 900)) }
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) console.log(route, 'overflow', over)
  shots.push(await p.screenshot({ encoding: 'base64', type: 'jpeg', quality: 85, fullPage: route === '' && +w < 500 ? false : false })); await p.close()
}
const p = await b.newPage(); const cols = Math.min(+w > 700 ? 2 : 5, shots.length), cw = Math.min(+w, +w > 700 ? 960 : 390)
await p.setViewport({ width: cols * cw, height: Math.ceil(Math.ceil(shots.length / cols) * (cw * h) / w) })
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${cw}px)">${shots.map((s) => `<img style="display:block" width=${cw} src="data:image/jpeg;base64,${s}">`).join('')}`)
await p.screenshot({ path: out }); await b.close()

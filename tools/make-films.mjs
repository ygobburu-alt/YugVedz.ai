// Development tool: node tools/make-films.mjs <temp dir> [lesson ...]   (needs the dev server and Windows)
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'
import { LESSONS } from '../src/content/lessons.ts'
import { FILM } from '../src/content/film.ts'

const [, , tmp, ...only] = process.argv
const extra = {
  light: [
    { title: 'What if the torch turns?', say: 'Turn the torch, and the colours follow.', whatIf: { choice: 'glass', from: 50, to: 75 } },
    { title: 'What if it were water?', say: 'A prism made of water bends the light less than glass does.', whatIf: { choice: 'water', from: 55, to: 55 } },
    { title: 'Now on your desk', say: 'And the diagram can stand on your desk, so you can look all the way around it.', view: 'desk' },
  ],
  swing: [
    { title: 'What if the thread grows?', say: 'Make the thread longer, and each swing takes more time.', whatIf: { choice: 'earth', from: 60, to: 180 } },
    { title: 'What if it were on the Moon?', say: 'On the Moon gravity is weaker, so the same pendulum swings much more slowly.', whatIf: { choice: 'moon', from: 100, to: 100 } },
    { title: 'Now on your desk', say: 'Stand it on your desk and watch it from any side.', view: 'desk' },
  ],
  heart: [
    { title: 'What if you run?', say: 'When you run, your heart beats faster to send more blood to your muscles.', whatIf: { choice: 'run', from: 70, to: 150 } },
    { title: 'Now on your desk', say: 'Here is a simple model of the heart on your desk. Blue shows blood with less oxygen, and red shows blood with more.', view: 'desk' },
  ],
  loop: [{ title: 'What if you run?', say: 'When you run, the whole journey speeds up.', whatIf: { choice: 'run', from: 70, to: 150 } }],
}
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, protocolTimeout: 900000, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
mkdirSync('public/media', { recursive: true }); mkdirSync('public/studio-tmp', { recursive: true })
for (const l of LESSONS.filter((x) => !only.length || only.includes(x.id))) {
  const raw = l.id === 'croc'
    ? ['ride', 'under', 'think', 'home', 'listen'].map((id, i) => ({ title: ['A ride', 'A trick', 'Stay calm', 'Home', 'Listen'][i], say: FILM[id].say, scene: id, step: 0 }))
    : [...l.steps.map((s, step) => ({ ...s, step })), ...(extra[l.id] ?? []).map((x) => ({ ...x, step: l.steps.length - 1 }))]
  const dir = join(tmp, 'voice-' + l.id); mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'lines.json'), JSON.stringify(raw.map((x) => x.say)))
  const voice = execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'tools/voice.ps1', join(dir, 'lines.json'), dir]).toString().trim()
  const pcm = raw.map((_, i) => { const w = readFileSync(join(dir, i + '.wav')); let at = 12; while (w.toString('ascii', at, at + 4) !== 'data') at += 8 + w.readUInt32LE(at + 4); const len = Math.min(w.readUInt32LE(at + 4), w.length - at - 8); return { rate: w.readUInt32LE(24), ch: w.readUInt16LE(22), bits: w.readUInt16LE(34), data: w.subarray(at + 8, at + 8 + len) } })
  const rate = pcm[0].rate; if (pcm[0].bits !== 16 || pcm[0].ch !== 1) throw new Error('unexpected voice format')
  const intro = 3.4; let t = intro; const cues = []; const parts = []
  raw.forEach((r, i) => {
    const secs = pcm[i].data.length / 2 / rate
    const len = Math.max(secs + 1.3, r.view === 'desk' || r.whatIf ? 6 : 4.4)
    cues.push({ view: 'page', model: false, ...r, hi: undefined, from: t, to: t + len }); parts.push([t + 0.45, pcm[i].data]); t += len
  })
  const all = Buffer.alloc(Math.ceil((t + 0.5) * rate) * 2); for (const [at, d] of parts) d.copy(all, Math.round(at * rate) * 2)
  const head = Buffer.alloc(44); head.write('RIFF'); head.writeUInt32LE(36 + all.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(all.length, 40)
  writeFileSync(`public/studio-tmp/${l.id}.wav`, Buffer.concat([head, all]))
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message))
  await p.goto('http://localhost:5173/studio.html'); await p.waitForFunction('window.film')
  const began = Date.now()
  const r = await p.evaluate((a, w, at) => window.film(a, w, at), { id: l.id, intro, cues, end: t }, `/studio-tmp/${l.id}.wav`, l.id === 'croc' ? cues[3].from + 3 : cues[l.steps.length - 1].from + 4)
  const save = (f, u) => writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'))
  save(`public/media/${l.id}.mp4`, r.video); save(`public/media/${l.id}.jpg`, r.poster)
  console.log(l.id, t.toFixed(1) + 's film', ((Date.now() - began) / 1000).toFixed(0) + 's to render', (readFileSync(`public/media/${l.id}.mp4`).length / 1e6).toFixed(1) + 'MB', voice); await p.close()
}
rmSync('public/studio-tmp', { recursive: true }); await b.close()

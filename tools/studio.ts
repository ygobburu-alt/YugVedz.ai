// Development tool: films a lesson with the app's own AR engine and returns an MP4. Not part of the built app.
import '@fontsource/baloo-2/700.css'
import '@fontsource-variable/lexend'
import { ArrayBufferTarget, Muxer } from 'mp4-muxer'
import { Desk } from '../src/ar/desk'
import { DEFAULT_WHATIF, loadImage, type Frame } from '../src/ar/figures'
import { FILM, type SceneId } from '../src/content/film'
import { getLesson, pageFile, type LessonId } from '../src/content/lessons'

const out = document.querySelector<HTMLCanvasElement>('#out')!
const c = out.getContext('2d')!
const W = 720, H = 1280, FPS = 30

type Cue = { from: number; to: number; say: string; step: number; view: 'page' | 'desk'; model?: boolean; whatIf?: { choice: string; from: number; to: number }; scene?: SceneId; title: string }
type Plan = { id: LessonId; intro: number; cues: Cue[]; end: number }

async function scene(id: LessonId) {
  const l = getLesson(id)!
  const [left, right, monkey] = await Promise.all([loadImage('/' + pageFile(l, 'l')), loadImage('/' + pageFile(l, 'r')), loadImage('/pages/monkey.png')])
  const desk = new Desk(undefined, { lesson: l, left, right, monkey })
  desk.resize(W, H, 1)
  return { l, desk }
}

function box(x: number, y: number, w: number, h: number, r: number, fill: string) {
  c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill()
}
function wrap(text: string, width: number) {
  const lines: string[] = []; let now = ''
  for (const w of text.split(' ')) { const n = now ? now + ' ' + w : w; if (c.measureText(n).width > width && now) { lines.push(now); now = w } else now = n }
  return [...lines, now]
}

function chrome(l: ReturnType<typeof getLesson> & object, t: number, plan: Plan) {
  const cue = plan.cues.find((q) => t >= q.from && t < q.to)
  c.textBaseline = 'middle'
  const g = c.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, '#000a'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(0, 0, W, 170)
  c.textAlign = 'left'; c.font = '700 34px "Baloo 2"'; c.fillStyle = '#fff'; c.fillText('YugVedz.ai', 34, 58)
  c.font = '600 22px "Lexend Variable"'; const tw = c.measureText(l.title).width
  box(W - tw - 74, 32, tw + 42, 50, 25, '#ffd257'); c.fillStyle = '#17204a'; c.fillText(l.title, W - tw - 53, 58)
  if (t < plan.intro) {
    const found = t > plan.intro - 1.5
    const p = 70 + (found ? 0 : Math.sin(t * 4) * 8)
    c.strokeStyle = found ? '#37e0a0' : '#fff'; c.lineWidth = 7; c.lineCap = 'round'
    for (const [x, y, a, b] of [[p, 200, 1, 1], [W - p, 200, -1, 1], [p, 1060, 1, -1], [W - p, 1060, -1, -1]]) { c.beginPath(); c.moveTo(x + a * 60, y); c.lineTo(x, y); c.lineTo(x, y + b * 60); c.stroke() }
    const msg = found ? `Found: page ${l.pageNo[l.side]}` : 'Looking for the page…'
    c.font = '600 28px "Lexend Variable"'; c.textAlign = 'center'; const mw = c.measureText(msg).width + 60
    box(W / 2 - mw / 2, 1112, mw, 66, 33, found ? '#128a5c' : '#17204aee'); c.fillStyle = '#fff'; c.fillText(msg, W / 2, 1147)
    return
  }
  if (!cue) return
  const k = Math.min(1, (t - cue.from) / 0.3)
  c.globalAlpha = k
  c.font = '500 29px "Lexend Variable"'
  const lines = wrap(cue.say, W - 130)
  const h = 92 + lines.length * 42
  const y = H - h - 64
  box(30, y, W - 60, h, 22, '#fffdf7f5')
  c.textAlign = 'left'; c.fillStyle = '#21368f'; c.font = '700 30px "Baloo 2"'; c.fillText(cue.title, 62, y + 42)
  c.fillStyle = '#17204a'; c.font = '500 29px "Lexend Variable"'; lines.forEach((s, i) => c.fillText(s, 62, y + 88 + i * 42))
  c.globalAlpha = 1
  const n = plan.cues.length, i = plan.cues.indexOf(cue)
  for (let d = 0; d < n; d++) box(W / 2 - (n * 22) / 2 + d * 22, H - 38, d === i ? 18 : 10, 10, 5, d === i ? '#ffd257' : '#ffffff99')
}

async function still(id: LessonId, t: number, o: Partial<Frame> & { view?: 'search' | 'page' | 'desk'; model?: boolean; turn?: number }) {
  await document.fonts.ready
  const { l, desk } = await scene(id)
  desk.view = o.view ?? 'page'; desk.turn = o.turn ?? 0
  desk.render(3, { step: 0, t, clock: t, still: false, safe: false, whatIf: DEFAULT_WHATIF[id], ...o }, 1, o.model)
  c.drawImage(desk.renderer.domElement, 0, 0)
  chrome(l, 9, { id, intro: 1, end: 20, cues: [{ from: 1, to: 20, title: 'Preview', say: l.summary, step: 0, view: 'page' }] })
  desk.dispose()
}

const ease = (x: number) => { const k = Math.min(1, Math.max(0, x * 1.25 - 0.1)); return k * k * (3 - 2 * k) }

async function film(plan: Plan, wav: string | undefined, posterAt: number) {
  await Promise.all(['700 30px "Baloo 2"', '600 22px "Lexend Variable"'].map((f) => document.fonts.load(f)))
  const { l, desk } = await scene(plan.id)
  let audio: AudioBuffer | undefined
  if (wav) {
    const bytes = await (await fetch(wav)).arrayBuffer()
    audio = await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(bytes)
  }
  const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width: W, height: H }, ...(audio ? { audio: { codec: 'aac' as const, numberOfChannels: 1, sampleRate: 48000 } } : {}) })
  let failed: unknown
  let poster = ''
  const ve = new VideoEncoder({ output: (a, b) => muxer.addVideoChunk(a, b), error: (e) => (failed = e) })
  ve.configure({ codec: 'avc1.640028', width: W, height: H, bitrate: 1_600_000, framerate: FPS })
  const total = Math.round(plan.end * FPS)
  for (let n = 0; n < total; n++) {
    const t = n / FPS
    const cue = plan.cues.find((q) => t >= q.from && t < q.to) ?? plan.cues[plan.cues.length - 1]
    const before = t < plan.intro
    desk.view = before ? 'search' : cue.view
    desk.turn = cue.view === 'desk' && !before ? (t - cue.from) * 0.35 - 0.5 : 0
    const first = plan.cues.find((q) => q.scene === cue.scene && q.step === cue.step)!
    const f: Frame = { step: before ? 0 : cue.step, t: before ? 0 : t - first.from, clock: Math.max(0, t - plan.intro), still: false, safe: false, whatIf: cue.whatIf ? { on: true, choice: cue.whatIf.choice, value: Math.round(cue.whatIf.from + (cue.whatIf.to - cue.whatIf.from) * ease((t - cue.from) / (cue.to - cue.from))) } : DEFAULT_WHATIF[plan.id], place: cue.scene ? FILM[cue.scene].place : undefined }
    desk.render(t, f, t / plan.intro, cue.model)
    c.drawImage(desk.renderer.domElement, 0, 0)
    chrome(l, t, plan)
    if (n === Math.round(posterAt * FPS)) poster = out.toDataURL('image/jpeg', 0.82)
    const vf = new VideoFrame(out, { timestamp: (n * 1e6) / FPS, duration: 1e6 / FPS })
    ve.encode(vf, { keyFrame: n % 60 === 0 }); vf.close()
    if (ve.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 4))
    if (failed) throw failed
  }
  await ve.flush()
  if (audio) {
    const ae = new AudioEncoder({ output: (a, b) => muxer.addAudioChunk(a, b), error: (e) => (failed = e) })
    ae.configure({ codec: 'mp4a.40.2', numberOfChannels: 1, sampleRate: 48000, bitrate: 96000 })
    const pcm = audio.getChannelData(0), end = Math.min(pcm.length, Math.floor(plan.end * 48000))
    for (let i = 0; i < end; i += 4800) {
      const part = pcm.slice(i, Math.min(end, i + 4800))
      const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: part.length, numberOfChannels: 1, timestamp: (i / 48000) * 1e6, data: part })
      ae.encode(ad); ad.close()
    }
    await ae.flush()
    if (failed) throw failed
  }
  muxer.finalize()
  desk.dispose()
  const url = await new Promise<string>((done) => { const r = new FileReader(); r.onload = () => done(r.result as string); r.readAsDataURL(new Blob([(muxer.target as ArrayBufferTarget).buffer])) })
  return { video: url, poster }
}

Object.assign(window, { still, film, DEFAULT_WHATIF, scene })

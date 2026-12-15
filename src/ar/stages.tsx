import { useEffect, useRef, useState, type PointerEvent, type RefObject, type WheelEvent } from 'react'
import { LESSONS, getLesson, pageFile, type Lesson, type LessonId } from '../content/lessons'
import { useCamera } from '../lib/useCamera'
import { Desk, type View } from './desk'
import { drawFigure, loadImage, type Art, type Frame } from './figures'
import { FOUND, LOST, cssMatrix, flatten, homography, makeTemplate, project, recognise, refine, score, toGrey, type Pt, type Quad, type Template } from './tracker'

/** Read every frame by a stage, so animation does not re-render React. */
export type Live = { frame: (dt: number) => Frame; view: View; model: boolean; look: number }
type Hand = { turn: number; size: number }

function useArt(lesson: Lesson) {
  const [art, setArt] = useState<{ left: HTMLImageElement; right: HTMLImageElement; monkey: HTMLImageElement } | 'failed' | null>(null)
  useEffect(() => {
    let on = true
    Promise.all([loadImage(pageFile(lesson, 'l')), loadImage(pageFile(lesson, 'r')), loadImage('pages/monkey.png')])
      .then(([left, right, monkey]) => on && setArt({ left, right, monkey }))
      .catch(() => on && setArt('failed'))
    return () => { on = false }
  }, [lesson])
  return art
}

function useGestures(hand: RefObject<Hand>) {
  const points = useRef(new Map<number, Pt>())
  const spread = () => { const [a, b] = [...points.current.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) }
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => { e.currentTarget.setPointerCapture(e.pointerId); points.current.set(e.pointerId, [e.clientX, e.clientY]) },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const p = points.current.get(e.pointerId)
      if (!p) return
      if (points.current.size === 2) {
        const before = spread()
        points.current.set(e.pointerId, [e.clientX, e.clientY])
        hand.current.size = Math.min(1.8, Math.max(0.5, hand.current.size * (spread() / (before || 1))))
      } else {
        hand.current.turn += (e.clientX - p[0]) * 0.01
        points.current.set(e.pointerId, [e.clientX, e.clientY])
      }
    },
    onWheel: (e: WheelEvent<HTMLElement>) => { hand.current.size = Math.min(1.8, Math.max(0.5, hand.current.size * (1 - e.deltaY * 0.001))) },
    onPointerUp: (e: PointerEvent<HTMLElement>) => { points.current.delete(e.pointerId) },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => { points.current.delete(e.pointerId) },
  }
}

/** The 3D desk. With `clear`, only the model is drawn, for placing over the camera. */
export function DeskStage({ lesson, live, hand, clear = false, onFail }: { lesson: Lesson; live: RefObject<Live>; hand: RefObject<Hand>; clear?: boolean; onFail: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  const art = useArt(lesson)
  const gestures = useGestures(hand)
  const fail = useRef(onFail)
  fail.current = onFail

  useEffect(() => {
    if (art === 'failed') fail.current()
    if (!art || art === 'failed') return
    const el = host.current!
    const canvas = document.createElement('canvas')
    let desk: Desk
    try {
      desk = new Desk(canvas, { lesson, ...art, clear })
    } catch {
      fail.current()
      return
    }
    el.append(canvas)
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (w && h) desk.resize(w, h, Math.min(devicePixelRatio, 2, 1500 / Math.max(w, h)))
    }
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    fit()
    let last = performance.now()
    let time = 0
    desk.renderer.setAnimationLoop((now) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      time += dt
      const v = live.current
      desk.view = v.view
      desk.turn = v.view === 'desk' ? hand.current.turn : 0
      desk.size = hand.current.size
      const dock = el.parentElement?.querySelector<HTMLElement>('.dock')
      desk.covered = dock ? dock.offsetHeight / (el.clientHeight || 1) : 0
      const f = v.frame(dt)
      desk.render(f.still ? 0 : time, f, v.look, v.model)
    })
    const lost = (e: Event) => { e.preventDefault(); fail.current() }
    canvas.addEventListener('webglcontextlost', lost)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      desk.renderer.setAnimationLoop(null)
      ro.disconnect()
      desk.dispose()
      canvas.remove()
    }
  }, [art, lesson, clear, live, hand])

  return <div ref={host} className={`stage3d ${clear ? 'clear' : ''}`} {...gestures}>{!art && <p className="wait">Opening the book…</p>}</div>
}

/** A flat page with the live figure on top, for Lite mode and devices without 3D. */
export function FlatStage({ lesson, live }: { lesson: Lesson; live: RefObject<Live> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const art = useArt(lesson)
  const [x, y, w, h] = lesson.fig
  const H = lesson.height
  useEffect(() => {
    if (!art || art === 'failed') return
    const a: Art = { page: lesson.side === 'l' ? art.left : art.right, monkey: art.monkey }
    let id = 0
    let last = performance.now()
    const tick = (now: number) => {
      id = requestAnimationFrame(tick)
      if (now - last < 30) return
      const f = live.current.frame(Math.min(0.1, (now - last) / 1000))
      last = now
      if (canvas.current && live.current.view !== 'search') drawFigure(canvas.current, lesson, f, a)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [art, lesson, live])
  if (art === 'failed') return <p className="wait">The page picture could not load. Check your connection and try again.</p>
  // Frame the figure with some page around it.
  const pad = 70
  const view = { x: Math.max(0, x - pad), y: Math.max(0, y - pad), w: Math.min(1000, w + pad * 2), h: h + pad * 2 }
  return (
    <div className="flat">
      <div className="flat-in" style={{ aspectRatio: `${view.w} / ${view.h}`, maxWidth: `calc(60vh * ${view.w / view.h})` }}>
        <img src={pageFile(lesson)} alt={lesson.figName} style={{ width: `${100000 / view.w}%`, left: `${(-view.x / view.w) * 100}%`, top: `${(-view.y / view.h) * 100}%` }} />
        <canvas ref={canvas} width={w * 1.6} height={h * 1.6} aria-hidden="true"
          style={{ left: `${((x - view.x) / view.w) * 100}%`, top: `${((y - view.y) / view.h) * 100}%`, width: `${(w / view.w) * 100}%`, height: `${(h / view.h) * 100}%` }} />
      </div>
      <span hidden>{H}</span>
    </div>
  )
}

let templates: Promise<Template[]> | undefined
export function pageTemplates() {
  templates ??= Promise.all(
    LESSONS.map(async (l) => {
      const img = await loadImage(pageFile(l).replace('.jpg', '-s.jpg'))
      return makeTemplate(l.id, toGrey(img, 210, Math.round(0.21 * l.height)))
    }),
  ).catch((e) => { templates = undefined; throw e })
  return templates
}

export type CameraNote = 'starting' | 'searching' | 'tracking' | 'lost' | 'unavailable'

/** The real camera. Finds a library page, follows it as it moves, and draws the lesson on it. */
export function CameraStage({ lesson, live, onFound, onNote, hideFigure }: { lesson: Lesson | null; live: RefObject<Live>; onFound: (id: LessonId) => void; onNote: (n: CameraNote) => void; hideFigure: boolean }) {
  const { videoRef, state } = useCamera(true)
  const canvas = useRef<HTMLCanvasElement>(null)
  const outline = useRef<SVGPolygonElement>(null)
  const guide = useRef<SVGPathElement>(null)
  const cb = useRef({ onFound, onNote, lesson })
  cb.current = { onFound, onNote, lesson }

  useEffect(() => {
    if (state === 'unavailable') cb.current.onNote('unavailable')
    if (state !== 'on') return
    cb.current.onNote('searching')
    const video = videoRef.current!
    let stop = false
    let id = 0
    let pages: Template[] = []
    let monkey: HTMLImageElement | undefined
    pageTemplates().then((t) => (pages = t)).catch(() => cb.current.onNote('unavailable'))
    loadImage('pages/monkey.png').then((m) => (monkey = m)).catch(() => {})
    let target: Template | undefined
    let quad: Quad | null = null
    let speed: Pt = [0, 0]
    let shown: Quad | null = null
    let misses = 0
    let lastLook = 0
    let last = performance.now()

    const tick = (now: number) => {
      if (stop) return
      id = requestAnimationFrame(tick)
      const vw = video.videoWidth, vh = video.videoHeight
      const box = video.getBoundingClientRect()
      if (!vw || !pages.length || !box.width) return
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      // The video fills its box and is cropped; work out which part is visible.
      const fit = Math.max(box.width / vw, box.height / vh)
      const ox = (box.width - vw * fit) / 2, oy = (box.height - vh * fit) / 2
      const gw = vw > vh ? 320 : 220, k = gw / vw, gh = Math.round(vh * k)
      const toScreen = ([x, y]: Pt): Pt => [(x / k) * fit + ox, (y / k) * fit + oy]
      const wide = Math.min(box.width * 0.8, (box.height * 0.68) / 1.6)
      const cx = box.width / 2, cy = box.height * 0.5
      const screenGuide: Quad = [[cx - wide / 2, cy - wide * 0.8], [cx + wide / 2, cy - wide * 0.8], [cx + wide / 2, cy + wide * 0.8], [cx - wide / 2, cy + wide * 0.8]]

      if (!quad) {
        shown = null
        if (guide.current) {
          const [a, b, c, d] = screenGuide, s = 34
          guide.current.setAttribute('d', `M${a[0]} ${a[1] + s}V${a[1]}h${s}M${b[0] - s} ${b[1]}h${s}v${s}M${c[0]} ${c[1] - s}v${s}h${-s}M${d[0] + s} ${d[1]}h${-s}v${-s}`)
        }
        if (now - lastLook > 260) {
          lastLook = now
          const grey = flatten(toGrey(video, gw, gh), Math.round(gw / 9))
          const start = screenGuide.map(([x, y]) => [((x - ox) / fit) * k, ((y - oy) / fit) * k]) as Quad
          const want = cb.current.lesson ? pages.filter((p) => p.id === cb.current.lesson!.id) : pages
          const hit = recognise(grey, start, want)
          if (hit && hit.score > FOUND) {
            quad = hit.quad
            target = pages.find((p) => p.id === hit.id)
            speed = [0, 0]
            misses = 0
            if (!cb.current.lesson) cb.current.onFound(hit.id as LessonId)
            cb.current.onNote('tracking')
          }
        }
      } else if (target) {
        const grey = flatten(toGrey(video, gw, gh), Math.round(gw / 9))
        const moved = quad.map(([x, y]) => [x + speed[0], y + speed[1]]) as Quad
        const start: Quad = score(grey, moved, target) > score(grey, quad, target) ? moved : quad
        const r = refine(grey, start, target, 3, 0.2, 14)
        if (r.score < LOST) {
          if (++misses > 8) {
            quad = null
            cb.current.onNote('lost')
          }
        } else {
          misses = 0
          speed = [(r.quad[0][0] + r.quad[2][0] - quad[0][0] - quad[2][0]) / 2, (r.quad[0][1] + r.quad[2][1] - quad[0][1] - quad[2][1]) / 2]
          quad = r.quad
        }
      }

      const l = cb.current.lesson
      const visible = !!quad && !!l && target?.id === l.id
      if (guide.current) guide.current.style.display = quad ? 'none' : ''
      if (outline.current) outline.current.style.display = quad ? '' : 'none'
      if (quad) {
        const goal = quad.map(toScreen) as Quad
        shown = shown ? (shown.map((p, i) => [p[0] + (goal[i][0] - p[0]) * 0.55, p[1] + (goal[i][1] - p[1]) * 0.55]) as Quad) : goal
        outline.current?.setAttribute('points', shown.map((p) => p.join(',')).join(' '))
      }
      const c = canvas.current
      if (c && l) {
        c.style.display = visible ? '' : 'none'
        const f = live.current.frame(dt)
        if (visible && shown && monkey) {
          const [x, y, w, h] = l.fig
          if (c.width !== Math.round(w * 1.5)) { c.width = Math.round(w * 1.5); c.height = Math.round(h * 1.5) }
          const m = homography(shown), H = l.height
          const corner = (u: number, v: number) => project(m, u / 1000, v / H)
          c.style.transform = cssMatrix([corner(x, y), corner(x + w, y), corner(x + w, y + h), corner(x, y + h)], c.width, c.height)
          drawFigure(c, l, f, artFor(l, monkey))
        }
      }
    }
    id = requestAnimationFrame(tick)
    return () => { stop = true; cancelAnimationFrame(id) }
  }, [state, live, videoRef])

  return (
    <div className="cam">
      <video ref={videoRef} muted playsInline aria-label="Camera view" hidden={state !== 'on'} />
      {state === 'on' && (
        <>
          <canvas ref={canvas} aria-hidden="true" style={{ opacity: hideFigure ? 0 : 1 }} />
          <svg aria-hidden="true"><path ref={guide} className="guide" /><polygon ref={outline} className="found" /></svg>
        </>
      )}
      {state === 'starting' && <p className="wait">Waiting for your camera. Your browser may ask for permission.</p>}
    </div>
  )
}

const arts = new Map<LessonId, Art>()
function artFor(l: Lesson, monkey: HTMLImageElement): Art {
  let a = arts.get(l.id)
  if (!a) {
    // The small page stands in until the sharp one has loaded.
    a = { page: new Image(1, 1), monkey }
    arts.set(l.id, a)
    loadImage(pageFile(getLesson(l.id)!)).then((page) => arts.set(l.id, { page, monkey })).catch(() => arts.delete(l.id))
  }
  return a
}

import { useEffect, useRef, useState, type PointerEvent, type RefObject, type WheelEvent } from 'react'
import { pageFile, type Lesson } from '../content/lessons'
import { Desk, type View } from './desk'
import { drawFigure, loadImage, type Art, type Frame } from './figures'
import type { Pt } from './tracker'

/** Read every frame by a stage, so animation does not re-render React. */
export type Live = { frame: (dt: number) => Frame; view: View; model: boolean; look: number }
export type Hand = { turn: number; size: number }
/** Fingers, the mouse and tracked hands all hold the model through the same three calls, in view pixels. */
export type Grips = { start: (id: number, at: Pt, reach: number) => void; move: (id: number, at: Pt) => void; end: (id: number) => void }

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

/** The 3D desk. With `clear`, only the model is drawn, for placing over the camera. */
export function DeskStage({ lesson, live, hand, clear = false, grips, onSlide, onFail }: { lesson: Lesson; live: RefObject<Live>; hand: RefObject<Hand>; clear?: boolean; grips?: RefObject<Grips | null>; onSlide: (value: number) => void; onFail: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  const art = useArt(lesson)
  const own = useRef<Grips | null>(null)
  const fail = useRef(onFail)
  fail.current = onFail
  const slide = useRef(onSlide)
  slide.current = onSlide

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
    const held = new Map<number, { at: Pt; slides: boolean; from: number }>()
    const turning = () => [...held.values()].filter((g) => !g.slides)
    const gap = () => { const [a, b] = turning(); return Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) }
    own.current = {
      start: (id, at, reach) => {
        const slides = live.current.view === 'desk' && desk.slideDistance(at) < reach && ![...held.values()].some((g) => g.slides)
        // Remember where on the candle it was held, so it does not jump.
        held.set(id, { at, slides, from: slides ? live.current.frame(0).whatIf.value - desk.slideValue(at) : 0 })
      },
      move: (id, at) => {
        const g = held.get(id)
        if (!g) return
        if (g.slides) { const { min, max } = desk.model.slide!; slide.current(Math.round(Math.min(max, Math.max(min, desk.slideValue(at) + g.from)))) }
        else if (turning().length === 2) {
          const before = gap()
          g.at = at
          hand.current.size = Math.min(1.8, Math.max(0.5, hand.current.size * (gap() / (before || 1))))
        } else hand.current.turn += (at[0] - g.at[0]) * 0.01
        g.at = at
      },
      end: (id) => { held.delete(id) },
    }
    if (grips) grips.current = own.current
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = el
      desk.lifted = clear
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
      own.current = null
      if (grips) grips.current = null
      desk.renderer.setAnimationLoop(null)
      ro.disconnect()
      desk.dispose()
      canvas.remove()
    }
  }, [art, lesson, clear, live, hand, grips])

  const at = (e: PointerEvent<HTMLElement>): Pt => { const b = e.currentTarget.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
  const end = (e: PointerEvent<HTMLElement>) => own.current?.end(e.pointerId)
  const gestures = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => { e.currentTarget.setPointerCapture(e.pointerId); own.current?.start(e.pointerId, at(e), 64) },
    onPointerMove: (e: PointerEvent<HTMLElement>) => own.current?.move(e.pointerId, at(e)),
    onPointerUp: end,
    onPointerCancel: end,
    onWheel: (e: WheelEvent<HTMLElement>) => { hand.current.size = Math.min(1.8, Math.max(0.5, hand.current.size * (1 - e.deltaY * 0.001))) },
  }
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

import { useEffect, useRef, type PointerEvent, type RefObject } from 'react'
import prints from '../content/lens-prints.json'
import { LESSONS, getLesson, pageFile, type Lesson, type LessonId } from '../content/lessons'
import { PRINTS, isLens, lensLayout } from '../lib/lens'
import { useCamera } from '../lib/useCamera'
import { drawFigure, loadImage, type Art } from './figures'
import { watchHands, type Hand } from './hands'
import { PopUp } from './popup'
import type { Grips, Live } from './stages'
import { FOUND, LOST, SURE, cssMatrix, grid, homography, makeTemplate, plausible, prepare, project, recognise, refine, roughGrid, score, toGrey, unpackPrint, type Pt, type Quad, type Template } from './tracker'

/** Prints in groups. One group is compared per look, so slow phones keep up. */
let templates: Promise<Template[][]> | undefined
function pageTemplates() {
  templates ??= (async () => {
    const sides = [...new Map(LESSONS.map((l) => [pageFile(l), l])).values()]
    const pages = await Promise.all(sides.map(async (l) => {
      const img = await loadImage(pageFile(l).replace('.jpg', '-s.jpg'))
      return makeTemplate(toGrey(img, 210, Math.round(0.21 * l.height)), {
        id: pageFile(l), spread: l.spread, soft: l.spread === 'lens' ? 1 / 40 : 1 / 72, rect: [l.side === 'r' ? 1000 : 0, 0, 1000, l.height],
        lessons: LESSONS.filter((x) => pageFile(x) === pageFile(l)).map((x) => x.id),
      })
    }))
    const known = prints.map((p): Template => ({ ...p, rect: p.rect as Template['rect'], spread: 'lens', ...grid(p.ratio), data: unpackPrint(p.data), rough: { ...roughGrid(p.ratio), data: unpackPrint(p.rough) } }))
    return [pages.filter((p) => p.spread !== 'lens'), known.filter((p) => p.lessons.length === 1), [...known.filter((p) => p.lessons.length > 1), ...pages.filter((p) => p.spread === 'lens')]]
  })().catch((e) => { templates = undefined; throw e })
  return templates
}

export type CameraNote = 'starting' | 'searching' | 'tracking' | 'lost' | 'unavailable'
export type HandNote = 'off' | 'loading' | 'ready' | 'seen' | 'failed'

type Props = {
  lesson: Lesson | null
  /** Only look for pages from this spread. */
  only?: string
  live: RefObject<Live>
  onFound: (id: LessonId) => void
  onNote: (n: CameraNote) => void
  /** True while the model floats over the camera; page tracking rests and hands take over. */
  playing: boolean
  grips: RefObject<Grips | null>
  onHands: (n: HandNote) => void
  onSlide: (value: number) => void
}

const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]]

/** The real camera. Finds a library page or figure, follows it as it moves, and draws the lesson on it. */
export function CameraStage(props: Props) {
  const { live, playing, grips } = props
  const { videoRef, state, rear } = useCamera(true)
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const pop = useRef<HTMLCanvasElement>(null)
  const outline = useRef<SVGPolygonElement>(null)
  const guide = useRef<SVGPathElement>(null)
  const handArt = useRef<SVGGElement>(null)
  /** Screen position of the lens centre and of one focal length towards the object. */
  const bench = useRef<{ o: Pt; f: Pt } | null>(null)
  const sliding = useRef(false)
  const cb = useRef(props)
  cb.current = props
  const mirrored = playing && !rear

  useEffect(() => {
    if (state === 'unavailable') cb.current.onNote('unavailable')
    if (state !== 'on' || playing) return
    cb.current.onNote('searching')
    const video = videoRef.current!
    let stop = false
    let id = 0
    let groups: Template[][] = []
    let monkey: HTMLImageElement | undefined
    pageTemplates().then((t) => (groups = t)).catch(() => cb.current.onNote('unavailable'))
    loadImage('pages/monkey.png').then((m) => (monkey = m)).catch(() => {})
    let target: Template | undefined
    let span = 0
    let quad: Quad | null = null
    let speed: Pt = [0, 0]
    let shown: Quad | null = null
    let misses = 0
    let look = 0
    let lastLook = 0
    let last = performance.now()
    let maybe: NonNullable<ReturnType<typeof recognise>> | null = null
    let rival = { id: '', since: 0 }
    let popup: PopUp | null | undefined

    const tick = (now: number) => {
      if (stop) return
      id = requestAnimationFrame(tick)
      const vw = video.videoWidth, vh = video.videoHeight
      const box = root.current!.getBoundingClientRect()
      if (!vw || !groups.length || !box.width) return
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      // The video fills its box and is cropped; work out which part is visible.
      const fit = Math.max(box.width / vw, box.height / vh)
      const ox = (box.width - vw * fit) / 2, oy = (box.height - vh * fit) / 2
      const gw = vw > vh ? 320 : 220, k = gw / vw, gh = Math.round(vh * k)
      const toScreen = ([x, y]: Pt): Pt => [(x / k) * fit + ox, (y / k) * fit + oy]
      const cx = box.width / 2, cy = box.height * 0.5
      const widthFor = (ratio: number) => Math.min(box.width * 0.8, (box.height * 0.8) / ratio)

      if (!quad) {
        shown = null
        if (guide.current) {
          const w = Math.min(box.width * 0.8, box.height * 0.9) / 2, h = Math.min(w * 1.5, box.height * 0.36), s = 34
          const [x0, x1, y0, y1] = [cx - w, cx + w, cy - h, cy + h]
          guide.current.setAttribute('d', `M${x0} ${y0 + s}V${y0}h${s}M${x1 - s} ${y0}h${s}v${s}M${x1} ${y1 - s}v${s}h${-s}M${x0 + s} ${y1}h${-s}v${-s}`)
        }
        if (now - lastLook > 130) {
          lastLook = now
          const only = cb.current.only
          const want = groups.map((g) => g.filter((t) => !only || t.spread === only)).filter((g) => g.length)
          const raw = toGrey(video, gw, gh)
          const hit = recognise(raw, [((cx - ox) / fit) * k, ((cy - oy) / fit) * k], (r) => (widthFor(r) / fit) * k, want[look++ % want.length])
          if (hit && hit.score > FOUND && (!maybe || hit.score > maybe.score)) maybe = hit
          const cycled = look % want.length === 0
          if (maybe && (maybe.score > SURE || cycled)) {
            // The camera may have moved since a weaker match was seen, so settle it on this picture.
            const r = refine(prepare(raw, maybe.span, maybe.t.soft), maybe.quad, maybe.t, 5, 0.2)
            if (r.score > FOUND && plausible(r.quad, maybe.t.ratio)) { quad = r.quad; target = maybe.t }
          }
          if (cycled || quad) maybe = null
          if (quad) {
            speed = [0, 0]
            misses = 0
            rival = { id: '', since: 0 }
            cb.current.onNote('tracking')
          }
        }
      } else if (target) {
        span = (Math.hypot(quad[1][0] - quad[0][0], quad[1][1] - quad[0][1]) + Math.hypot(quad[2][0] - quad[3][0], quad[2][1] - quad[3][1])) / 2
        const grey = prepare(toGrey(video, gw, gh), span, target.soft)
        const moved = quad.map(([x, y]) => [x + speed[0], y + speed[1]]) as Quad
        const start: Quad = score(grey, moved, target) > score(grey, quad, target) ? moved : quad
        const r = refine(grey, start, target, 3, 0.2, 14)
        if (r.score < LOST || !plausible(r.quad, target.ratio)) {
          if (++misses > 8) {
            quad = null
            cb.current.onNote('lost')
          }
        } else {
          misses = 0
          speed = [(r.quad[0][0] + r.quad[2][0] - quad[0][0] - quad[2][0]) / 2, (r.quad[0][1] + r.quad[2][1] - quad[0][1] - quad[2][1]) / 2]
          quad = r.quad
          // Now and then, look again from scratch in case the outline has settled slightly wrong.
          if (r.score < 0.93 && now - lastLook > 600) {
            lastLook = now
            const t = target, q = quad
            const again = recognise(toGrey(video, gw, gh), [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2], () => span, [t])
            if (again && again.score > r.score + 0.01) { quad = again.quad; speed = [0, 0] }
          }
        }
      }

      let box4: Quad | null = null
      const f = live.current.frame(dt)
      if (quad && target) {
        const goal = quad.map(toScreen) as Quad
        shown = shown ? (shown.map((p, i) => [p[0] + (goal[i][0] - p[0]) * 0.55, p[1] + (goal[i][1] - p[1]) * 0.55]) as Quad) : goal
        const m = homography(shown), [rx, ry, rw, rh] = target.rect
        const corners = (l: Lesson): Quad => {
          const [x, y, w, h] = l.fig, X = x + (l.side === 'r' ? 1000 : 0)
          return ([[X, y], [X + w, y], [X + w, y + h], [X, y + h]] as Pt[]).map(([a, b]) => project(m, (a - rx) / rw, (b - ry) / rh)) as Quad
        }
        // Several figures can be in view. Show the one nearest the middle, and change only when another is clearly nearer.
        const eye: Pt = [cx, box.height * 0.42]
        const far = (id: string) => { const q = corners(getLesson(id)!); return Math.hypot((q[0][0] + q[2][0]) / 2 - eye[0], (q[0][1] + q[2][1]) / 2 - eye[1]) }
        const nearest = target.lessons.reduce((a, b) => (far(b) < far(a) ? b : a))
        let l = cb.current.lesson
        if (!l || !target.lessons.includes(l.id)) { cb.current.onFound(nearest as LessonId); l = null }
        else if (nearest !== l.id && far(nearest) < far(l.id) * 0.75) {
          if (rival.id !== nearest) rival = { id: nearest, since: now }
          else if (now - rival.since > 600) cb.current.onFound(nearest as LessonId)
        } else rival = { id: '', since: 0 }
        if (l) box4 = corners(l)
      }

      const l = cb.current.lesson
      if (guide.current) guide.current.style.display = quad ? 'none' : ''
      if (outline.current) {
        outline.current.style.display = quad ? '' : 'none'
        outline.current.dataset.print = target?.id ?? ''
        const line = target && target.lessons.length > 1 ? box4 : shown
        if (line) outline.current.setAttribute('points', line.map((p) => p.join(',')).join(' '))
      }
      const c = canvas.current
      if (c) {
        c.style.display = box4 ? '' : 'none'
        if (box4 && l && monkey) {
          const [, , w, h] = l.fig, sharp = w < 400 ? 2.4 : 1.5
          if (c.width !== Math.round(w * sharp) || c.height !== Math.round(h * sharp)) { c.width = Math.round(w * sharp); c.height = Math.round(h * sharp) }
          c.style.transform = cssMatrix(box4, c.width, c.height)
          drawFigure(c, l, f, artFor(l, monkey))
        }
      }
      bench.current = null
      if (l && isLens(l.id) && l.id !== 'lensrule') {
        if (box4) {
          const m = homography(box4), [x, y, w, h] = l.fig
          const d = lensLayout(l.id, w, f.whatIf.on ? 1 : undefined), P = PRINTS[l.id]
          const at = (a: number, b: number) => project(m, (a - x) / w, (b - y) / h)
          bench.current = { o: at(P.O.x, P.O.y), f: at(P.O.x - d.f * d.dir, P.O.y) }
        }
        if (popup === undefined && pop.current) { try { popup = new PopUp(pop.current) } catch { popup = null } }
        popup?.render(l, f, box4, box.width, box.height, Math.max(vw, vh) * fit * 0.8)
      } else if (l && popup) popup.render(l, f, null, box.width, box.height, 1)
    }
    id = requestAnimationFrame(tick)
    return () => { stop = true; cancelAnimationFrame(id); popup?.dispose(); bench.current = null }
  }, [state, live, videoRef, playing])

  // Hands hold the floating model.
  useEffect(() => {
    if (state !== 'on' || !playing) return cb.current.onHands('off')
    cb.current.onHands('loading')
    const video = videoRef.current!
    const down = new Set<number>()
    let seen = false
    const place = ([x, y]: Pt): Pt => {
      const b = root.current!.getBoundingClientRect(), vw = video.videoWidth, vh = video.videoHeight
      const fit = Math.max(b.width / vw, b.height / vh)
      const px = x * vw * fit + (b.width - vw * fit) / 2
      return [mirrored ? b.width - px : px, y * vh * fit + (b.height - vh * fit) / 2]
    }
    // Steady the pinch point, and keep each hand's number between looks.
    let known: { n: number; at: Pt }[] = []
    const end = watchHands(video, (hands: Hand[]) => {
      if (!seen && hands.length) { seen = true; cb.current.onHands('seen') }
      const free = [...known]
      const now = hands.map((h) => {
        const at = place(h.at)
        free.sort((a, b) => Math.hypot(a.at[0] - at[0], a.at[1] - at[1]) - Math.hypot(b.at[0] - at[0], b.at[1] - at[1]))
        const was = free[0] && Math.hypot(free[0].at[0] - at[0], free[0].at[1] - at[1]) < 220 ? free.shift() : undefined
        return { h, at: was ? ([was.at[0] + (at[0] - was.at[0]) * 0.5, was.at[1] + (at[1] - was.at[1]) * 0.5] as Pt) : at, n: was?.n ?? -1 }
      })
      for (const x of now) if (x.n < 0) x.n = [101, 102, 103].find((n) => !now.some((y) => y.n === n))!
      for (const x of now) {
        if (x.h.pinch && !down.has(x.n)) { down.add(x.n); grips.current?.start(x.n, x.at, 120) }
        else if (x.h.pinch) grips.current?.move(x.n, x.at)
      }
      for (const n of [...down]) if (!now.some((x) => x.n === n && x.h.pinch)) { down.delete(n); grips.current?.end(n) }
      known = now
      if (handArt.current) handArt.current.innerHTML = now.map(({ h, at }) =>
        `<path d="${BONES.map((b) => 'M' + b.map((i) => place(h.marks[i]).map(Math.round).join(' ')).join('L')).join('')}"/><circle class="${h.pinch ? 'on' : ''}" cx="${at[0]}" cy="${at[1]}" r="${h.pinch ? 15 : 22}"/>`).join('')
    }, (ok) => cb.current.onHands(ok ? 'ready' : 'failed'))
    return () => { end(); down.forEach((n) => grips.current?.end(n)); if (handArt.current) handArt.current.innerHTML = '' }
  }, [state, playing, mirrored, videoRef, grips])

  // On the page itself, a finger or the mouse can drag the object along the axis.
  const reach = (e: PointerEvent<HTMLElement>, starting: boolean) => {
    const b = bench.current
    if (!b) return
    const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
    const dx = b.f[0] - b.o[0], dy = b.f[1] - b.o[1]
    const u = ((x - b.o[0]) * dx + (y - b.o[1]) * dy) / (dx * dx + dy * dy || 1)
    const off = Math.hypot(x - b.o[0] - dx * u, y - b.o[1] - dy * u)
    if (starting) sliding.current = off < 60 && u > 0.2 && u < 3.4
    if (sliding.current) props.onSlide(Math.round(Math.min(3, Math.max(0.4, u)) * 100))
  }

  return (
    <div className="cam" ref={root}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); reach(e, true) }}
      onPointerMove={(e) => sliding.current && reach(e, false)}
      onPointerUp={() => { sliding.current = false }} onPointerCancel={() => { sliding.current = false }}>
      <video ref={videoRef} muted playsInline aria-label="Camera view" hidden={state !== 'on'} style={mirrored ? { transform: 'scaleX(-1)' } : undefined} />
      {state === 'on' && !playing && (
        <>
          <canvas ref={canvas} aria-hidden="true" />
          <svg aria-hidden="true"><path ref={guide} className="guide" /><polygon ref={outline} className="found" /></svg>
          <canvas ref={pop} className="pop" aria-hidden="true" />
        </>
      )}
      {playing && <svg className="hands" aria-hidden="true"><g ref={handArt} /></svg>}
      {state === 'starting' && <p className="wait">Waiting for your camera. Your browser may ask for permission.</p>}
    </div>
  )
}

const arts = new Map<LessonId, Art>()
function artFor(l: Lesson, monkey: HTMLImageElement): Art {
  let a = arts.get(l.id)
  if (!a) {
    // A blank stands in until the page has loaded.
    a = { page: new Image(1, 1), monkey }
    arts.set(l.id, a)
    loadImage(pageFile(l)).then((page) => arts.set(l.id, { page, monkey })).catch(() => arts.delete(l.id))
  }
  return a
}

// Finds hands in the camera picture, on this device, and turns a pinch into a grip.
import type { Pt } from './tracker'

type Mark = { x: number; y: number; z: number }
type HandsApi = {
  setOptions: (o: object) => void
  onResults: (f: (r: { multiHandLandmarks?: Mark[][] }) => void) => void
  send: (i: { image: HTMLVideoElement }) => Promise<void>
  initialize: () => Promise<void>
  close: () => Promise<void>
}
export type Hand = { /** Fingertips and joints, from 0 to 1 across the video. */ marks: Pt[]; pinch: boolean; at: Pt }

let script: Promise<void> | undefined
const base = () => new URL('hands/', document.baseURI).href
function loadScript() {
  script ??= new Promise((ok, fail) => {
    const s = document.createElement('script')
    s.src = base() + 'hands.js'
    s.onload = () => ok()
    s.onerror = () => { script = undefined; s.remove(); fail(new Error('Hand tracking could not load')) }
    document.head.append(s)
  })
  return script
}

/** Calls `onHands` after every look. Returns a function that stops it. */
export function watchHands(video: HTMLVideoElement, onHands: (h: Hand[]) => void, onReady: (ok: boolean) => void) {
  let stop = false
  let api: HandsApi | undefined
  let held: { at: Pt; pinch: boolean }[] = []
  ;(async () => {
    try {
      await loadScript()
      if (stop) return
      api = new (window as unknown as { Hands: new (o: object) => HandsApi }).Hands({ locateFile: (f: string) => base() + f })
      api.setOptions({ maxNumHands: 2, modelComplexity: 0, minDetectionConfidence: 0.6, minTrackingConfidence: 0.55 })
      api.onResults((r) => {
        if (stop) return
        const ratio = video.videoHeight / (video.videoWidth || 1)
        const hands = (r.multiHandLandmarks ?? []).map((m): Hand => {
          const gap = (a: number, b: number) => Math.hypot(m[a].x - m[b].x, (m[a].y - m[b].y) * ratio)
          const at: Pt = [(m[4].x + m[8].x) / 2, (m[4].y + m[8].y) / 2]
          // A grip starts with fingers close together and ends only when they clearly part.
          const before = held.find((h) => Math.hypot(h.at[0] - at[0], h.at[1] - at[1]) < 0.16)
          const pinch = gap(4, 8) / (gap(0, 9) || 1) < (before?.pinch ? 0.5 : 0.3)
          return { marks: m.map((p): Pt => [p.x, p.y]), pinch, at }
        })
        held = hands
        onHands(hands)
      })
      await api.initialize()
      if (stop) return
      onReady(true)
      let seen = -1
      while (!stop) {
        if (video.readyState >= 2 && video.currentTime !== seen) { seen = video.currentTime; await api.send({ image: video }) }
        await new Promise((r) => requestAnimationFrame(r))
      }
    } catch {
      if (!stop) onReady(false)
    } finally {
      api?.close().catch(() => {})
    }
  })()
  return () => { stop = true }
}

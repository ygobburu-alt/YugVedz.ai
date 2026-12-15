// A working convex lens: candle, glass, light rays and the image they make.
// The same bench stands on the desk, is played with by hand, and rises out of the printed page.
import * as THREE from 'three'
import { lensImage, lensWords } from '../lib/lens'

/** Focal length of the bench in scene units. */
export const F = 0.32
const H = 0.15
export type Bench = { group: THREE.Group; candle: THREE.Group; set: (u: number, o?: { v?: number; m?: number; clock?: number; safe?: boolean; still?: boolean }) => void }

const glow = (color: string, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false })
const up = new THREE.Vector3(0, 1, 0)
function rod(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  const d = b.clone().sub(a), n = d.length()
  m.visible = n > 0.002
  m.position.copy(a).addScaledVector(d, 0.5)
  m.scale.set(1, Math.max(0.001, n), 1)
  m.quaternion.setFromUnitVectors(up, d.normalize())
}

/** A label that always faces the viewer. */
function label(w: number, px = 34) {
  const k = document.createElement('canvas'); k.width = 512; k.height = 96
  const c = k.getContext('2d')!
  const map = new THREE.CanvasTexture(k); map.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, toneMapped: false }))
  s.scale.set(w, w * 96 / 512, 1); s.renderOrder = 9
  let now = ''
  return { s, text(t: string, colour = '#17204a') {
    if (t === now) return
    now = t
    c.clearRect(0, 0, 512, 96); c.font = `600 ${px}px "Lexend Variable", sans-serif`
    const tw = Math.min(500, c.measureText(t).width + 44)
    c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(256 - tw / 2, 14, tw, 68, 18); c.fill()
    c.fillStyle = colour; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 256, 50, 460)
    map.needsUpdate = true
  } }
}

/** Base at the axis and flame tip one unit up, so it scales to any height, and flips when negative. */
function candle(ghost: boolean) {
  const g = new THREE.Group()
  const m = (color: string, o = 1) => ghost ? glow(color, 0.5 * o) : new THREE.MeshStandardMaterial({ color, roughness: 0.6 })
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number) => { const x = new THREE.Mesh(geo, mat); x.position.y = y; x.castShadow = !ghost; g.add(x); return x }
  add(new THREE.CylinderGeometry(0.15, 0.17, 0.6, 24), m('#f3ead2'), 0.3)
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), m('#33291f'), 0.64)
  const flame = add(new THREE.SphereGeometry(0.13, 20, 14), glow('#ff9d1e', ghost ? 0.6 : 0.95), 0.8); flame.scale.set(0.8, 1.55, 0.8); flame.castShadow = false
  const core = add(new THREE.SphereGeometry(0.07, 14, 10), glow('#fff3b0', ghost ? 0.7 : 1), 0.77); core.scale.set(0.8, 1.5, 0.8); core.castShadow = false
  return { g, flame }
}

export function buildBench(onPage = false): Bench {
  const group = new THREE.Group()
  const axis = onPage ? 0 : 0.42
  const all = new THREE.Group(); all.position.y = axis; group.add(all)
  const metal = new THREE.MeshStandardMaterial({ color: '#4b556d', roughness: 0.35, metalness: 0.6 })
  const part = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = all) => { const x = new THREE.Mesh(g, m); x.castShadow = true; parent.add(x); return x }

  // Convex glass, turned from a lens-shaped outline.
  const R = onPage ? 0.28 : 0.34, T = 0.075
  const outline = Array.from({ length: 25 }, (_, i) => { const a = -Math.PI / 2 + (i / 24) * Math.PI; return new THREE.Vector2(Math.max(0.0001, Math.cos(a) * R), T * Math.sign(a) * (1 - Math.cos(a) ** 2)) })
  const glass = part(new THREE.LatheGeometry(outline, 56), new THREE.MeshPhysicalMaterial({ color: '#a9d6ff', roughness: 0.03, transparent: true, opacity: 0.42, clearcoat: 1, envMapIntensity: 2.6, side: THREE.DoubleSide, depthWrite: false }))
  glass.rotation.z = Math.PI / 2
  const rim = part(new THREE.TorusGeometry(R, 0.012, 12, 64), new THREE.MeshStandardMaterial({ color: '#2d6fd0', roughness: 0.3, metalness: 0.5 })); rim.rotation.y = Math.PI / 2

  const stands: THREE.Mesh[] = []
  const line = part(new THREE.CylinderGeometry(0.0025, 0.0025, 1, 6), glow('#2b3350', 0.6)); line.castShadow = false
  if (!onPage) {
    const rail = part(new THREE.BoxGeometry(2.5, 0.05, 0.2), new THREE.MeshStandardMaterial({ color: '#2c3550', roughness: 0.45 }), group); rail.position.y = 0.025
    rod(line, new THREE.Vector3(-1.22, 0, 0), new THREE.Vector3(1.22, 0, 0))
    for (const [k, name] of [[-2, '2F'], [-1, 'F'], [1, 'F′'], [2, '2F′']] as const) {
      const dot = part(new THREE.SphereGeometry(0.014, 14, 10), glow('#ffd257')); dot.position.x = k * F
      const t = label(0.5, 62); t.text(name); t.s.position.set(k * F, -0.07, 0.02); all.add(t.s)
    }
    const post = part(new THREE.CylinderGeometry(0.014, 0.014, axis - R, 10), metal, group); post.position.y = (axis - R) / 2 + 0.03
    for (let i = 0; i < 2; i++) stands.push(part(new THREE.CylinderGeometry(0.012, 0.012, axis - 0.05, 10), metal))
  } else line.visible = false

  const real = candle(false), mirror = candle(true)
  all.add(real.g, mirror.g)
  const screen = part(new THREE.BoxGeometry(0.012, 0.62, 0.5), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, transparent: true, opacity: 0.55, depthWrite: false })); screen.visible = false
  const colours = ['#e5383b', '#2d6fd0', '#23a06b']
  const rays = colours.map((c) => Array.from({ length: 3 }, () => { const m = part(new THREE.CylinderGeometry(0.0075, 0.0075, 1, 8), glow(c)); m.castShadow = false; return m }))
  const ghosts = [0, 1].map(() => { const m = part(new THREE.CylinderGeometry(0.003, 0.003, 1, 6), glow('#8a6bd8', 0.55)); m.castShadow = false; return m })
  const beads = colours.map((c) => Array.from({ length: 7 }, () => { const m = part(new THREE.SphereGeometry(0.014, 10, 8), glow('#fffbe0')); m.castShadow = false; m.userData.c = c; return m }))
  const result = label(0.95); if (!onPage) { result.s.position.set(0, 0.56, 0); all.add(result.s) }

  const v3 = (x: number, y: number) => new THREE.Vector3(x, y, 0)
  return {
    group, candle: real.g,
    set(u, { v, m, clock = 0, still = false } = {}) {
      const im = lensImage(u)
      const x = -u * F
      const far = v ?? im?.v, size = m ?? im?.size ?? 0
      real.g.position.x = x; real.g.scale.setScalar(H)
      const flick = still ? 1 : 1 + Math.sin(clock * 11) * 0.05 + Math.sin(clock * 17) * 0.04
      real.flame.scale.y = 1.55 * flick
      const tip = v3(x, H), bend = v3(0, H), low = u > 1.05 ? -H / (u - 1) : 0
      const virtual = far !== undefined && far < 0
      // Very big images would fill the room, so the drawing stops at the end of the bench.
      const shown = far !== undefined && Math.abs(far) * F < 1.45 && size < 4.2
      const I = far === undefined ? null : v3(far * F, virtual ? H * size : -H * size)
      mirror.g.visible = shown
      if (shown && I) { mirror.g.position.x = I.x; mirror.g.scale.set(H * size, I.y, H * size) }
      screen.visible = shown && !virtual && !onPage
      if (I) screen.position.set(I.x + 0.02, 0, 0)

      const END = 1.22
      const reach = (a: THREE.Vector3, b: THREE.Vector3) => { const k = (END - a.x) / (b.x - a.x); return a.clone().lerp(b, k) }
      const go = (from: THREE.Vector3, via: THREE.Vector3) => (I && !virtual && I.x < END ? I.clone() : I && !virtual ? reach(from, I) : reach(from, via))
      const paths = [[tip, bend, go(bend, v3(F, 0))], [tip, v3(0, 0), go(v3(0, 0), v3(u * F, -H))]]
      if (low && Math.abs(low) < R * 0.96) paths.push([tip, v3(0, low), go(v3(0, low), v3(1, low))])
      rays.forEach((set, i) => {
        const p = paths[i]
        set.forEach((r, k) => { if (p && k < p.length - 1 && !onPage) rod(r, p[k], p[k + 1]); else r.visible = false })
        const total = p ? p.slice(1).reduce((n, q, k) => n + q.distanceTo(p[k]), 0) : 0
        beads[i].forEach((b, n) => {
          b.visible = !!p && !onPage && !still
          if (!p) return
          let d = ((clock * 0.35 + (n / 7) * total) % total), k = 0
          while (k < p.length - 2 && d > p[k].distanceTo(p[k + 1])) d -= p[k].distanceTo(p[k + 1]), k++
          b.position.copy(p[k]).lerp(p[k + 1], Math.min(1, d / p[k].distanceTo(p[k + 1])))
        })
      })
      ghosts.forEach((g, i) => { if (virtual && I && shown && !onPage) rod(g, [bend, tip][i], I); else g.visible = false })
      if (stands.length) { stands[0].position.set(x, -(axis - 0.05) / 2, 0); stands[1].position.set(I?.x ?? 0, -(axis - 0.05) / 2, 0); stands[1].visible = screen.visible }
      if (!onPage) result.text(lensWords(u).replace(/^./, (c) => c.toUpperCase()), '#a33208')
    },
  }
}

// The 3D models that stand on the page or on the student's desk.
import * as THREE from 'three'
import { getLesson, type LessonId } from '../content/lessons'
import { COLOURS, MATERIALS, indexFor, trace, type Tri } from '../lib/optics'
import { F, buildBench } from './lens3d'
import { isLens } from '../lib/lens'
import { inkOf, squeeze, swingAngle, type Art, type Frame } from './figures'

export type Model = { group: THREE.Group; pageScale: number; deskScale: number; update: (f: Frame) => void
  /** Something the student can slide: its position at 0 and at 100 on the what-if scale. */
  slide?: { object: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; min: number; max: number } }

const std = (color: string, roughness = 0.5, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra })
function mesh(g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, shadow = true) {
  const x = new THREE.Mesh(g, m)
  x.castShadow = shadow
  parent.add(x)
  return x
}
/** Stretches a unit cylinder between two points. */
function rod(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  const d = b.clone().sub(a)
  m.position.copy(a).addScaledVector(d, 0.5)
  m.scale.set(1, Math.max(0.001, d.length()), 1)
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
}

function prism(): Model {
  const group = new THREE.Group()
  const base = mesh(new THREE.BoxGeometry(0.62, 0.1, 0.5), std('#2c3550', 0.5), group)
  base.position.y = 0.05
  const R = Math.PI / 180, side = 0.56, high = side * Math.cos(30 * R), y0 = 0.1
  const shape = new THREE.Shape([new THREE.Vector2(-side / 2, 0), new THREE.Vector2(side / 2, 0), new THREE.Vector2(0, high)])
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: false })
  g.translate(0, y0, -0.2)
  const glass = new THREE.MeshPhysicalMaterial({ color: '#b9dcff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.38, clearcoat: 1, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false })
  mesh(g, glass, group)
  group.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: '#e9f5ff', transparent: true, opacity: 0.85 })))
  const torch = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 20), std('#272c3d', 0.35, { metalness: 0.5 }), group)
  const head = mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.1, 20), std('#e7ab27', 0.3, { metalness: 0.4 }), group)
  const stand = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 10), std('#555d70', 0.4, { metalness: 0.6 }), group)
  const glow = (c: string) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, toneMapped: false })
  const beam = mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 8), glow('#ffe9a3'), group, false)
  const rays = COLOURS.map((c) => [0, 1].map(() => mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 1, 6), glow(c.hex), group, false)))
  const card = mesh(new THREE.BoxGeometry(0.02, 0.62, 0.46), std('#f7f5ee', 0.9), group)
  card.position.set(0.92, 0.31, 0)
  const bands = COLOURS.map((c) => mesh(new THREE.BoxGeometry(0.012, 1, 0.3), glow(c.hex), group, false))
  // Optics use y down, so heights are negated.
  const tri: Tri = [{ x: -side / 2, y: 0 }, { x: 0, y: -high }, { x: side / 2, y: 0 }]
  const entry = { x: -side / 4, y: -high / 2 }
  const v = (p: { x: number; y: number }, z = 0) => new THREE.Vector3(p.x, y0 - p.y, z)
  return {
    group, pageScale: 0.34, deskScale: 0.82,
    update(f) {
      const angle = f.whatIf.on ? f.whatIf.value : 50
      const m = (f.whatIf.on && MATERIALS.find((x) => x.id === f.whatIf.choice)) || MATERIALS[0]
      const a = Math.max(22, angle)
      const dir = { x: Math.cos((30 - a) * R), y: Math.sin((30 - a) * R) }
      const src = { x: entry.x - dir.x * 0.5, y: entry.y - dir.y * 0.5 }
      rod(beam, v(src), v(entry))
      const back = v({ x: src.x - dir.x * 0.16, y: src.y - dir.y * 0.16 })
      rod(torch, back, v(src)); torch.scale.y = 1
      torch.position.copy(back)
      head.position.copy(v(src)); head.quaternion.copy(torch.quaternion)
      rod(stand, new THREE.Vector3(back.x, 0, 0), back)
      const ends: number[] = []
      COLOURS.forEach((c, i) => {
        const t = trace(tri, entry, dir, indexFor(m, c.at, 6))
        const inside = t.points[t.points.length - 1]
        rod(rays[i][0], v(entry), v(t.points[1]))
        const reach = t.exit.x > 0.05 ? (0.905 - inside.x) / t.exit.x : 0.5
        const len = Math.min(reach, t.exit.y > 0 ? (inside.y * -1 + y0 - 0.004) / t.exit.y : 9)
        const end = { x: inside.x + t.exit.x * len, y: inside.y + t.exit.y * len }
        rod(rays[i][1], v(inside), v(end))
        ends.push(len >= reach - 1e-6 && t.exit.x > 0.05 ? y0 - end.y : NaN)
      })
      bands.forEach((b, i) => {
        const y = ends[i], n = i < ends.length - 1 ? ends[i + 1] : ends[i - 1]
        b.visible = !Number.isNaN(y)
        b.position.set(0.906, y || 0, 0)
        b.scale.y = Number.isNaN(n) ? 0.02 : Math.max(0.012, Math.abs(y - n) * 1.05)
      })
    },
  }
}

function pendulum(): Model {
  const group = new THREE.Group()
  const metal = std('#8d95a5', 0.3, { metalness: 0.8 })
  mesh(new THREE.BoxGeometry(0.74, 0.06, 0.4), std('#6b3f22', 0.6), group).position.y = 0.03
  mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.12, 14), metal, group).position.set(0, 0.6, -0.14)
  const arm = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 12), metal, group)
  arm.rotation.x = Math.PI / 2; arm.position.set(0, 1.13, -0.06)
  const pivot = new THREE.Vector3(0, 1.13, 0.03)
  const thread = mesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 6), std('#efe6d2', 0.9), group)
  const bob = mesh(new THREE.SphereGeometry(0.075, 32, 24), std('#d18a1f', 0.22, { metalness: 0.85 }), group)
  const arc = new THREE.Mesh(new THREE.TorusGeometry(1, 0.004, 6, 40, 0.71), new THREE.MeshBasicMaterial({ color: '#2d6fd0', toneMapped: false }))
  group.add(arc)
  return {
    group, pageScale: 0.36, deskScale: 0.95,
    update(f) {
      const len = f.whatIf.on ? 0.2 + (f.whatIf.value / 200) * 0.72 : 0.88
      const a = swingAngle(f)
      const p = pivot.clone().add(new THREE.Vector3(Math.sin(a) * len, -Math.cos(a) * len, 0))
      rod(thread, pivot, p); bob.position.copy(p)
      arc.position.copy(pivot); arc.scale.set(len, len, 1); arc.rotation.z = -Math.PI / 2 - 0.355
    },
  }
}

type V3 = [number, number, number]
const CHAMBERS: { side: 0 | 1; pos: V3; scale: V3; tilt: number; pump: boolean }[] = [
  { side: 0, pos: [-0.78, 0.5, 0.05], scale: [0.56, 0.58, 0.52], tilt: 0, pump: false },
  { side: 0, pos: [-0.28, -0.5, 0.36], scale: [0.64, 0.92, 0.56], tilt: 0.3, pump: true },
  { side: 1, pos: [0.55, 0.55, -0.25], scale: [0.6, 0.5, 0.5], tilt: 0, pump: false },
  { side: 1, pos: [0.42, -0.52, 0], scale: [0.7, 1.08, 0.68], tilt: 0.36, pump: true },
]
const TUBES: { side: 0 | 1; r: number; path: V3[] }[] = [
  { side: 0, r: 0.19, path: [[-0.88, 1.95, -0.1], [-0.88, 1.2, -0.08], [-0.82, 0.6, 0]] },
  { side: 0, r: 0.19, path: [[-0.85, -1.5, -0.4], [-0.85, -0.6, -0.35], [-0.8, 0.3, -0.1]] },
  { side: 0, r: 0.19, path: [[-0.3, 0, 0.55], [-0.12, 0.75, 0.5], [0.25, 1.2, 0.15], [1.05, 1.35, -0.2]] },
  { side: 1, r: 0.22, path: [[0.2, 0.1, 0.1], [-0.12, 1.1, 0.02], [0, 1.8, -0.1], [0.45, 1.95, -0.35], [0.75, 1.5, -0.6], [0.72, 0.2, -0.85], [0.6, -1.3, -0.85]] },
  { side: 1, r: 0.11, path: [[0.7, 0.7, -0.35], [1.2, 0.85, -0.45], [1.65, 0.9, -0.5]] },
  { side: 1, r: 0.11, path: [[0.7, 0.45, -0.35], [1.2, 0.4, -0.45], [1.65, 0.35, -0.5]] },
]

function heart(): Model {
  const group = new THREE.Group()
  const body = new THREE.Group()
  body.scale.setScalar(0.28); body.position.y = 0.66
  group.add(body)
  mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 36), std('#2c3550', 0.5), group).position.y = 0.025
  mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 10), std('#8d95a5', 0.3, { metalness: 0.8 }), group).position.y = 0.2
  const mats = ['#3f6fd0', '#cf2f3b'].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.3 }))
  const pumps: [THREE.Mesh, V3][] = []
  for (const c of CHAMBERS) {
    const m = mesh(new THREE.SphereGeometry(1, 40, 28), mats[c.side], body)
    m.position.set(...c.pos); m.scale.set(...c.scale); m.rotation.z = c.tilt
    if (c.pump) pumps.push([m, c.scale])
  }
  for (const t of TUBES) mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t.path.map((p) => new THREE.Vector3(...p))), 48, t.r, 18), mats[t.side], body)
  return {
    group, pageScale: 0.32, deskScale: 1,
    update(f) {
      mats[0].color.set(f.safe ? '#0072b2' : '#3f6fd0'); mats[1].color.set(f.safe ? '#e69f00' : '#cf2f3b')
      const s = squeeze(f)
      for (const [m, k] of pumps) m.scale.set(k[0] * (1 - 0.09 * s), k[1] * (1 - 0.06 * s), k[2] * (1 - 0.09 * s))
    },
  }
}

/** A standing paper theatre made from the book's own ink drawings. */
function theatre(art: Art): Model {
  const group = new THREE.Group()
  const paper = (w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) => {
    const k = document.createElement('canvas'); k.width = w; k.height = h
    paint(k.getContext('2d')!)
    const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.95 })
  }
  mesh(new THREE.BoxGeometry(1.5, 0.05, 0.75), std('#2c7f9e', 0.5), group).position.y = 0.025
  const back = mesh(new THREE.PlaneGeometry(1.44, 0.8), paper(720, 400, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, '#f7a55b'); g.addColorStop(1, '#ffe9b8'); c.fillStyle = g; c.fillRect(0, 0, 720, 400)
    c.fillStyle = '#fff3c9'; c.beginPath(); c.arc(530, 110, 46, 0, 7); c.fill()
    c.fillStyle = '#6fa77a'; c.beginPath(); c.moveTo(0, 290); c.bezierCurveTo(180, 200, 420, 310, 720, 230); c.lineTo(720, 400); c.lineTo(0, 400); c.fill()
  }), group)
  back.position.set(0, 0.45, -0.32)
  const tree = mesh(new THREE.PlaneGeometry(0.6, 0.74), paper(300, 370, (c) => {
    c.fillStyle = '#5a3a22'; c.fillRect(70, 100, 34, 270); c.fillRect(80, 168, 170, 16)
    c.fillStyle = '#3c7a4a'; for (const [x, y, r] of [[80, 80, 76], [150, 60, 60], [220, 88, 44]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
    c.fillStyle = '#d9532f'; for (const [x, y] of [[60, 110], [120, 90], [180, 84], [225, 104], [95, 50]]) { c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill() }
  }), group)
  tree.position.set(-0.44, 0.42, -0.18)
  const monkey = mesh(new THREE.PlaneGeometry(0.32, 0.2), paper(322, 202, (c) => c.drawImage(art.monkey, 0, 0)), group)
  const ink = inkOf(art, getLesson('croc')!.fig)
  // The crocodile with Monkey on his back, and the crocodile alone.
  const [together, alone] = [false, true].map((solo) => mesh(new THREE.PlaneGeometry(1.0, 0.27), paper(720, 190, (c) => {
    if (solo) { c.beginPath(); c.rect(0, 0, 330, 190); c.rect(485, 0, 235, 190); c.rect(330, 104, 160, 60); c.clip() }
    c.drawImage(ink, -15, -110)
  }), group))
  const waves = [0, 1].map((n) => {
    const w = mesh(new THREE.PlaneGeometry(1.44, 0.16), paper(720, 80, (c) => {
      c.fillStyle = n ? '#1f6f8f' : '#3f9bb8'; c.beginPath(); c.moveTo(0, 80)
      for (let x = 0; x <= 720; x += 6) c.lineTo(x, 22 + Math.sin(x / 26 + n * 2) * 13)
      c.lineTo(720, 80); c.fill()
    }), group)
    w.position.set(0, 0.12, n ? 0.28 : -0.02)
    return w
  })
  return {
    group, pageScale: 0.4, deskScale: 0.86,
    update(f) {
      const t = f.still ? 0 : f.clock
      const home = f.place === 'home'
      together.visible = !home; alone.visible = monkey.visible = home
      for (const b of [together, alone]) {
        b.position.set(0.14, 0.24 + Math.sin(t * 1.7) * 0.012 - (f.place === 'under' ? 0.06 : 0), 0.12)
        b.rotation.z = Math.sin(t * 1.2) * 0.02
      }
      monkey.position.set(-0.3, 0.52 + Math.abs(Math.sin(t * 2)) * 0.02, -0.14)
      waves[0].position.x = Math.sin(t) * 0.03; waves[1].position.x = -Math.sin(t * 1.3) * 0.03
    },
  }
}

function lens(): Model {
  const b = buildBench()
  return {
    group: b.group, pageScale: 0.3, deskScale: 0.82,
    slide: { object: b.candle, from: new THREE.Vector3(0, 0.49, 0), to: new THREE.Vector3(-F, 0.49, 0), min: 40, max: 300 },
    update: (f) => b.set(f.whatIf.value / 100, { clock: f.clock, still: f.still }),
  }
}

export function buildModel(id: LessonId, art: Art): Model {
  if (id === 'light') return prism()
  if (id === 'swing') return pendulum()
  if (id === 'croc') return theatre(art)
  if (isLens(id)) return lens()
  return heart()
}

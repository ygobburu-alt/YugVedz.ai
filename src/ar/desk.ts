// The 3D desk: an open book of real scanned pages, filmed by a slightly unsteady handheld camera.
// Used for the practice view, the model-on-your-desk view, and the generated videos.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Lesson } from '../content/lessons'
import { drawFigure, type Art, type Frame } from './figures'
import { buildModel, type Model } from './models'

export type View = 'search' | 'page' | 'desk'
export type DeskOptions = { lesson: Lesson; left: HTMLImageElement; right: HTMLImageElement; monkey: HTMLImageElement; clear?: boolean; shadows?: boolean }

const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

/** Height of an open page at distance `u` (0 to 1) from the spine. */
const lift = (u: number) => 0.012 + 0.085 * Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, u)), 0.62)) * (1 - 0.35 * u)

/** A sheet following the page curve. Coordinates are fractions of the page; u runs outwards from the spine. */
function sheet(side: 1 | -1, ratio: number, u0: number, u1: number, v0: number, v1: number, up = 0, grow = 1) {
  const g = new THREE.PlaneGeometry(1, 1, 48, 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const s = p.getX(i) + 0.5, v = 0.5 - p.getY(i)
    const pageX = u0 + (u1 - u0) * s
    const u = side > 0 ? pageX : 1 - pageX
    p.setXYZ(i, side * u * grow, lift(u) + up, (v0 + (v1 - v0) * v - 0.5) * ratio * grow)
  }
  g.computeVertexNormals()
  return g
}

function canvasTexture(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const k = document.createElement('canvas')
  k.width = w; k.height = h
  paint(k.getContext('2d')!)
  const t = new THREE.CanvasTexture(k)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function seeded(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

function wood() {
  const r = seeded(7)
  return canvasTexture(1024, 1024, (c) => {
    c.fillStyle = '#7a4f30'; c.fillRect(0, 0, 1024, 1024)
    for (let p = 0; p < 5; p++) {
      const y0 = p * 205
      c.fillStyle = ['#7d5233', '#74492b', '#84593a', '#6f4629', '#7b5031'][p]; c.fillRect(0, y0, 1024, 205)
      for (let i = 0; i < 110; i++) {
        const y = y0 + r() * 205, a = r() * 7, k = r() * 6
        c.strokeStyle = r() > 0.5 ? `rgba(48,24,10,${0.05 + r() * 0.16})` : `rgba(206,150,98,${0.04 + r() * 0.1})`
        c.lineWidth = 0.6 + r() * 2.4
        c.beginPath(); c.moveTo(0, y)
        for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + Math.sin(x / (90 + a * 24) + k) * a)
        c.stroke()
      }
      c.fillStyle = 'rgba(28,12,4,.6)'; c.fillRect(0, y0, 1024, 2.5)
    }
  })
}

function edgeTexture() {
  const r = seeded(3)
  return canvasTexture(64, 64, (c) => {
    c.fillStyle = '#e4d6ad'; c.fillRect(0, 0, 64, 64)
    for (let y = 0; y < 64; y += 2) { c.fillStyle = `rgba(90,66,30,${0.1 + r() * 0.3})`; c.fillRect(0, y, 64, 1) }
  })
}

/** Smooth, repeatable hand movement. */
const sway = (t: number, k: number) => Math.sin(t * 0.83 + k * 2.1) * 0.5 + Math.sin(t * 1.71 + k * 4.3) * 0.28 + Math.sin(t * 3.1 + k) * 0.08

export class Desk {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(42, 1, 0.05, 40)
  view: View = 'search'
  /** Where the viewer has turned or sized the model. */
  turn = 0
  size = 1
  private lesson: Lesson
  private ratio: number
  private book = new THREE.Group()
  model: Model
  private figure: HTMLCanvasElement
  private figureMap: THREE.CanvasTexture
  private overlay: THREE.Mesh
  private dots: THREE.Points
  private art: Art
  private blend = { page: 0, desk: 0, model: 0, show: 0 }
  private last = -1
  private clear: boolean
  private props = new THREE.Group()
  private env: THREE.Texture

  constructor(canvas: HTMLCanvasElement | undefined, o: DeskOptions) {
    this.lesson = o.lesson
    this.ratio = o.lesson.height / 1000
    this.clear = !!o.clear
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: this.clear, preserveDrawingBuffer: false })
    const r = this.renderer
    r.toneMapping = THREE.ACESFilmicToneMapping
    r.toneMappingExposure = 0.98
    r.shadowMap.enabled = o.shadows !== false
    r.shadowMap.type = THREE.PCFSoftShadowMap
    const pm = new THREE.PMREMGenerator(r)
    this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture
    pm.dispose()
    this.scene.environment = this.env
    this.scene.environmentIntensity = 0.42
    if (!this.clear) { this.scene.background = new THREE.Color('#c9b8a4'); this.scene.fog = new THREE.Fog('#c9b8a4', 4.5, 11) }

    const lamp = new THREE.DirectionalLight('#fff0d8', 2.5)
    lamp.position.set(-2.2, 4.2, -1.4)
    lamp.castShadow = true
    lamp.shadow.mapSize.set(1024, 1024)
    Object.assign(lamp.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 9 })
    lamp.shadow.radius = 7
    lamp.shadow.bias = -0.0008
    lamp.shadow.normalBias = 0.02
    const fill = new THREE.DirectionalLight('#cfe0ff', 0.5)
    fill.position.set(3, 3, 3)
    this.scene.add(lamp, fill)

    this.buildDesk()
    this.buildBook(o.left, o.right)

    const [fx, fy, fw, fh] = o.lesson.fig
    const H = o.lesson.height
    this.figure = document.createElement('canvas')
    const k = Math.min(2.2, 1100 / Math.max(fw, fh))
    this.figure.width = Math.round(fw * k)
    this.figure.height = Math.round(fh * k)
    this.figureMap = new THREE.CanvasTexture(this.figure)
    this.figureMap.colorSpace = THREE.SRGBColorSpace
    this.figureMap.anisotropy = 8
    const s = o.lesson.side === 'r' ? 1 : -1
    this.overlay = new THREE.Mesh(
      sheet(s, this.ratio, fx / 1000, (fx + fw) / 1000, fy / H, (fy + fh) / H, 0.0255),
      new THREE.MeshBasicMaterial({ map: this.figureMap, transparent: true, toneMapped: false, side: THREE.DoubleSide, opacity: 0 }),
    )
    this.book.add(this.overlay)
    this.art = { page: o.lesson.side === 'r' ? o.right : o.left, monkey: o.monkey }

    this.dots = this.buildDots()
    this.book.add(this.dots)

    this.model = buildModel(o.lesson.id, this.art)
    this.scene.add(this.model.group)
  }

  private buildDesk() {
    const map = wood()
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(5, 5)
    const top = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), this.clear ? new THREE.ShadowMaterial({ opacity: 0.35 }) : new THREE.MeshStandardMaterial({ map, roughness: 0.55 }))
    top.rotation.x = -Math.PI / 2
    top.receiveShadow = true
    this.scene.add(top)
    if (this.clear) return
    const pencil = new THREE.Group()
    const wrap = (g: THREE.BufferGeometry, color: string, y: number, roughness = 0.45) => {
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness }))
      m.position.y = y; m.castShadow = true
      pencil.add(m)
    }
    wrap(new THREE.CylinderGeometry(0.028, 0.028, 1.05, 6), '#e0a21b', 0)
    wrap(new THREE.CylinderGeometry(0.004, 0.028, 0.1, 12), '#e6c69a', 0.575, 0.8)
    wrap(new THREE.CylinderGeometry(0.0005, 0.009, 0.032, 10), '#222', 0.61)
    wrap(new THREE.CylinderGeometry(0.029, 0.029, 0.06, 16), '#b9bec4', -0.55, 0.25)
    wrap(new THREE.CylinderGeometry(0.027, 0.027, 0.05, 16), '#d7757a', -0.6, 0.9)
    pencil.rotation.set(Math.PI / 2, 0, 0.5)
    pencil.position.set(this.lesson.side === 'r' ? 1.3 : -1.3, 0.026, 0.25)
    const rubber = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.12), new THREE.MeshStandardMaterial({ color: '#eceae4', roughness: 0.95 }))
    rubber.position.set(this.lesson.side === 'r' ? 1.28 : -1.22, 0.035, -0.42)
    rubber.rotation.y = 0.5
    rubber.castShadow = true
    this.props.add(pencil, rubber)
    this.scene.add(this.props)
  }

  private buildBook(left: HTMLImageElement, right: HTMLImageElement) {
    const tex = (img: HTMLImageElement) => {
      const t = new THREE.Texture(img)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = this.renderer.capabilities.getMaxAnisotropy()
      t.needsUpdate = true
      return t
    }
    const edges = edgeTexture()
    const cover = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.02, this.ratio + 0.07), new THREE.MeshStandardMaterial({ color: { gorton: '#23426b', gruenberg: '#2f5d46', babbitt: '#8c3b2e' }[this.lesson.book] ?? '#333', roughness: 0.75 }))
    cover.position.y = 0.01
    cover.castShadow = cover.receiveShadow = true
    this.book.add(cover)
    for (const [side, img] of [[-1, left], [1, right]] as const) {
      for (let i = 1; i <= 7; i++) {
        const m = new THREE.Mesh(sheet(side, this.ratio, 0, 1, 0, 1, 0.02 - i * 0.0042, 1 + i * 0.0035), new THREE.MeshStandardMaterial({ map: edges, roughness: 0.95, side: THREE.DoubleSide }))
        m.receiveShadow = true
        this.book.add(m)
      }
      const page = new THREE.Mesh(sheet(side, this.ratio, 0, 1, 0, 1, 0.022), new THREE.MeshStandardMaterial({ map: tex(img), roughness: 0.92, side: THREE.DoubleSide }))
      page.castShadow = page.receiveShadow = true
      this.book.add(page)
    }
    this.scene.add(this.book)
  }

  /** Marks placed on real ink, shown while the page is being recognised. */
  private buildDots() {
    const r = seeded(11)
    const k = document.createElement('canvas')
    k.width = 250; k.height = Math.round(250 * this.ratio)
    const c = k.getContext('2d', { willReadFrequently: true })!
    c.drawImage(this.art.page, 0, 0, k.width, k.height)
    const d = c.getImageData(0, 0, k.width, k.height).data
    const pos: number[] = []
    for (let n = 0; n < 9000 && pos.length < 260 * 3; n++) {
      const x = Math.floor(r() * k.width), y = Math.floor(r() * k.height)
      if (d[(y * k.width + x) * 4] > 130) continue
      const px = x / k.width, u = this.lesson.side === 'r' ? px : 1 - px
      pos.push((this.lesson.side === 'r' ? 1 : -1) * u, lift(u) + 0.03, (y / k.height - 0.5) * this.ratio)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    const spot = canvasTexture(32, 32, (q) => { q.strokeStyle = '#fff'; q.lineWidth = 5; q.beginPath(); q.arc(16, 16, 11, 0, 7); q.stroke() })
    return new THREE.Points(g, new THREE.PointsMaterial({ map: spot, color: '#37e0a0', size: 0.028, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }))
  }

  /** Centre of the printed figure, on the desk. */
  private focus() {
    const [x, y, w, h] = this.lesson.fig
    const px = (x + w / 2) / 1000
    return new THREE.Vector3(this.lesson.side === 'r' ? px : px - 1, 0.07, ((y + h / 2) / this.lesson.height - 0.5) * this.ratio)
  }

  /** Share of the height hidden by controls at the bottom; the picture moves up to stay in view. */
  covered = 0
  lifted = false

  resize(w: number, h: number, dpr = 1) {
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    // Over the camera, lift the model clear of the caption.
    if (this.lifted) this.camera.setViewOffset(w, h, 0, h * 0.1, w, h)
    this.camera.updateProjectionMatrix()
  }

  private onScreen(p: THREE.Vector3): [number, number] {
    const v = p.project(this.camera), s = this.renderer.getSize(new THREE.Vector2())
    return [((v.x + 1) / 2) * s.x, ((1 - v.y) / 2) * s.y]
  }

  /** Pixels from a point to the part of the model that can be slid along. */
  slideDistance([x, y]: [number, number]) {
    const s = this.model.slide
    if (!s) return Infinity
    const [a, b] = this.onScreen(s.object.getWorldPosition(new THREE.Vector3()))
    return Math.hypot(x - a, y - b)
  }

  /** The what-if value for a point before limits, measured along the model's rail as it appears on screen. */
  slideValue([x, y]: [number, number]) {
    const s = this.model.slide!
    const a = this.onScreen(this.model.group.localToWorld(s.from.clone())), b = this.onScreen(this.model.group.localToWorld(s.to.clone()))
    const dx = b[0] - a[0], dy = b[1] - a[1]
    const t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)
    return t * 100
  }

  /** Corners of the target page in screen pixels, for checking the tracker. */
  corners(w: number, h: number) {
    const s = this.lesson.side === 'r'
    return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, v]) => {
      const u = s ? x : 1 - x
      const p = new THREE.Vector3((s ? 1 : -1) * u, lift(u) + 0.022, (v - 0.5) * this.ratio).project(this.camera)
      return [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h]
    })
  }

  /** `time` is seconds. `look` is how far recognition has got, from 0 to 1. */
  render(time: number, f: Frame, look = 1, showModel = false) {
    const dt = this.last < 0 ? 0 : Math.min(0.1, Math.max(0, time - this.last))
    const first = this.last < 0
    this.last = time
    const k = f.still || first ? 1 : 1 - Math.exp(-dt * 3.2)
    const to = { page: this.view === 'search' ? 0 : 1, desk: this.view === 'desk' ? 1 : 0, model: this.view === 'desk' || (showModel && this.view === 'page') ? 1 : 0, show: this.view === 'page' ? 1 : 0 }
    for (const key of ['page', 'desk', 'model', 'show'] as const) this.blend[key] += (to[key] - this.blend[key]) * k
    const b = this.blend

    drawFigure(this.figure, this.lesson, f, this.art)
    this.figureMap.needsUpdate = true
    ;(this.overlay.material as THREE.MeshBasicMaterial).opacity = b.show
    this.overlay.visible = b.show > 0.01
    const dm = this.dots.material as THREE.PointsMaterial
    dm.opacity = this.view === 'search' ? ease(look * 3) * (0.65 + 0.35 * Math.sin(time * 9)) : Math.max(0, 1 - b.show * 1.6)
    this.dots.visible = dm.opacity > 0.01 && !f.still

    this.book.visible = b.desk < 0.98 && !this.clear
    this.book.position.y = -b.desk * 0.22
    this.props.visible = !this.clear

    // Camera: over the whole page while searching, then closer to the figure.
    const tall = Math.max(1, 0.78 / this.camera.aspect)
    const target = this.focus()
    const near = this.lesson.fig[2] < 400 && this.lesson.spread === 'lens' ? 0.62 : this.lesson.spread === 'lens' ? 0.98 : this.lesson.id === 'loop' ? 1.5 : this.lesson.id === 'swing' ? 1.12 : this.lesson.id === 'light' ? 0.84 : 1.02
    const pageX = this.lesson.side === 'r' ? 0.5 : -0.5
    const a = { at: new THREE.Vector3(pageX * 0.8, 0, 0.02), from: new THREE.Vector3(pageX * 0.55, 2.5 * tall, 1.05 * tall) }
    const c = { at: target.clone().add(new THREE.Vector3(0, 0.05 * b.model, 0.1)), from: target.clone().add(new THREE.Vector3(-0.1, near * tall * (1 - 0.22 * b.model), near * 0.62 * tall * (1 + 0.3 * b.model))) }
    const d = { at: new THREE.Vector3(0, 0.42, 0), from: new THREE.Vector3(0, 1.5 * Math.pow(tall, 0.8), 2.1 * Math.pow(tall, 0.8)) }
    const at = a.at.lerp(c.at, b.page).lerp(d.at, b.desk)
    const from = a.from.lerp(c.from, b.page).lerp(d.from, b.desk)
    const hand = f.still ? 0 : 0.03
    from.add(new THREE.Vector3(sway(time, 1) * hand, sway(time, 2) * hand, sway(time, 3) * hand))
    at.add(new THREE.Vector3(sway(time, 4) * hand * 0.5, 0, sway(time, 5) * hand * 0.5))
    this.camera.position.copy(from)
    this.camera.lookAt(at)
    this.camera.rotateZ(sway(time, 6) * hand * 0.4)

    const size = this.renderer.getSize(new THREE.Vector2())
    this.camera.setViewOffset(size.x, size.y, 0, Math.max(0, this.covered - 0.4 + 0.14 * b.desk) * 0.75 * size.y, size.x, size.y)

    const m = this.model.group
    m.visible = b.model > 0.02
    const small = this.model.pageScale, big = this.size
    const spot = target.clone()
    m.position.copy(spot.lerp(new THREE.Vector3(0, 0, 0), b.desk))
    m.position.y += (1 - b.desk) * 0.02
    m.scale.setScalar(Math.max(0.001, (small + (big * this.model.deskScale - small) * b.desk) * b.model))
    m.rotation.y = this.turn + (1 - b.desk) * (f.still ? 0 : Math.sin(time * 0.7) * 0.25)
    if (m.visible) this.model.update(f)

    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
        ;(x as THREE.MeshStandardMaterial).map?.dispose()
        x.dispose()
      }
    })
    this.env.dispose()
    this.renderer.dispose()
  }
}

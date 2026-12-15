// Stands a glass lens, candle and image up out of the printed ray diagram, following the page in the camera.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Lesson } from '../content/lessons'
import { isLens, lensLayout } from '../lib/lens'
import type { Frame } from './figures'
import { F, buildBench } from './lens3d'
import { homography, type Quad } from './tracker'

export class PopUp {
  private r: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private cam = new THREE.PerspectiveCamera(50, 1, 1, 100000)
  private root = new THREE.Group()
  private bench = buildBench(true)

  constructor(canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    this.r.toneMapping = THREE.ACESFilmicToneMapping
    const pm = new THREE.PMREMGenerator(this.r)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    pm.dispose()
    const sun = new THREE.DirectionalLight('#fff', 2); sun.position.set(-1, 2, 3)
    this.scene.add(sun, this.root)
    this.root.add(this.bench.group)
    this.root.matrixAutoUpdate = false
  }

  /** `page` maps 0..1 across and down the figure box to the screen. */
  render(l: Lesson, f: Frame, figure: Quad | null, w: number, h: number, focal: number) {
    const on = !!figure && isLens(l.id) && l.id !== 'lensrule'
    this.root.visible = on
    if (this.r.domElement.width !== Math.round(w * Math.min(2, devicePixelRatio))) { this.r.setPixelRatio(Math.min(2, devicePixelRatio)); this.r.setSize(w, h, false) }
    if (on && figure && isLens(l.id) && l.id !== 'lensrule') {
      const [bx, by, bw, bh] = l.fig
      const d = lensLayout(l.id, bw, f.whatIf.on ? f.whatIf.value / 100 : undefined)
      // Page plane to camera space, from the homography and the camera's focal length.
      const m = homography(figure)
      const col = (x: number, y: number, k: number) => new THREE.Vector3((x - (w / 2) * k) / focal, ((h / 2) * k - y) / focal, -k)
      const c1 = col(m[0] / bw, m[3] / bw, m[6] / bw), c2 = col(m[1] / bh, m[4] / bh, m[7] / bh), c0 = col(m[2], m[5], 1)
      const scale = 2 / (c1.length() + c2.length())
      const x = c1.clone().multiplyScalar(scale * d.dir), y = c2.clone().multiplyScalar(-scale)
      const z = new THREE.Vector3().crossVectors(x, y).normalize()
      if (z.z < 0) z.negate()
      const o = c0.addScaledVector(c1, d.O.x - bx).addScaledVector(c2, d.O.y - by).multiplyScalar(scale)
      this.root.matrix.makeBasis(x, y, z).setPosition(o)
      const s = d.f / F
      this.bench.group.scale.setScalar(s)
      this.bench.set(d.u, { clock: f.clock, still: f.still, ...(f.whatIf.on || !d.image ? {} : { v: d.image.x / d.f, m: Math.abs(d.image.h / d.h) }) })
      this.cam.fov = (2 * Math.atan(h / 2 / focal) * 180) / Math.PI
      this.cam.aspect = w / h
      this.cam.updateProjectionMatrix()
    }
    this.r.render(this.scene, this.cam)
  }

  dispose() {
    this.scene.environment?.dispose()
    this.r.dispose()
  }
}

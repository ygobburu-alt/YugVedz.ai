import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { PARTS, type HeartViewProps } from './heartParts'

type V3 = [number, number, number]
type Props = HeartViewProps & { still: boolean; bpm: number; onFail: () => void }

const CHAMBERS: { id: string; pos: V3; scale: V3; tilt: number }[] = [
  { id: 'ra', pos: [-0.78, 0.5, 0.05], scale: [0.56, 0.58, 0.52], tilt: 0 },
  { id: 'rv', pos: [-0.28, -0.5, 0.36], scale: [0.64, 0.92, 0.56], tilt: 0.3 },
  { id: 'la', pos: [0.55, 0.55, -0.25], scale: [0.6, 0.5, 0.5], tilt: 0 },
  { id: 'lv', pos: [0.42, -0.52, 0], scale: [0.7, 1.08, 0.68], tilt: 0.36 },
]

const TUBES: { id: string; r: number; path: V3[] }[] = [
  { id: 'cava', r: 0.19, path: [[-0.88, 1.95, -0.1], [-0.88, 1.2, -0.08], [-0.82, 0.6, 0]] },
  { id: 'cava', r: 0.19, path: [[-0.85, -1.5, -0.4], [-0.85, -0.6, -0.35], [-0.8, 0.3, -0.1]] },
  { id: 'pa', r: 0.19, path: [[-0.3, 0, 0.55], [-0.12, 0.75, 0.5], [0.25, 1.2, 0.15], [1.05, 1.35, -0.2]] },
  { id: 'aorta', r: 0.22, path: [[0.2, 0.1, 0.1], [-0.12, 1.1, 0.02], [0, 1.8, -0.1], [0.45, 1.95, -0.35], [0.75, 1.5, -0.6], [0.72, 0.2, -0.85], [0.6, -1.3, -0.85]] },
  { id: 'pv', r: 0.11, path: [[0.7, 0.7, -0.35], [1.2, 0.85, -0.45], [1.65, 0.9, -0.5]] },
  { id: 'pv', r: 0.11, path: [[0.7, 0.45, -0.35], [1.2, 0.4, -0.45], [1.65, 0.35, -0.5]] },
]

export default function Heart3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const live = useRef(props)
  live.current = props
  const api = useRef<{ paint: () => void; turn: (a: number) => void; zoom: (f: number) => void } | null>(null)

  useEffect(() => {
    const el = host.current!
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      live.current.onFail()
      return
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    el.prepend(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50)
    camera.position.set(0, 0.6, 7)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8d7f8f, 2))
    const key = new THREE.DirectionalLight(0xffffff, 2.2)
    key.position.set(3, 4, 5)
    scene.add(key)

    const heart = new THREE.Group()
    scene.add(heart)
    const meshes: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = []
    const add = (id: string, geometry: THREE.BufferGeometry) => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.42 }))
      mesh.name = id
      meshes.push(mesh)
      heart.add(mesh)
      return mesh
    }
    for (const c of CHAMBERS) {
      const m = add(c.id, new THREE.SphereGeometry(1, 40, 28))
      m.position.set(...c.pos)
      m.scale.set(...c.scale)
      m.rotation.z = c.tilt
    }
    for (const t of TUBES) {
      const curve = new THREE.CatmullRomCurve3(t.path.map((p) => new THREE.Vector3(...p)))
      add(t.id, new THREE.TubeGeometry(curve, 48, t.r, 18))
    }

    const paint = () => {
      const { selected, colours } = live.current
      for (const m of meshes) {
        const side = PARTS.find((p) => p.id === m.name)!.side
        const dim = selected !== null && selected !== m.name
        m.material.color.set(colours[side])
        m.material.emissive.set(selected === m.name ? colours[side] : '#000000')
        m.material.emissiveIntensity = 0.45
        m.material.opacity = dim ? 0.28 : 1
        if (m.material.transparent !== dim) {
          m.material.transparent = dim
          m.material.needsUpdate = true
        }
        m.material.depthWrite = !dim
      }
    }
    paint()

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0.1, 0.25, 0)
    controls.enablePan = false
    controls.enableZoom = false // the wheel keeps scrolling the page; buttons zoom
    controls.update()

    const orbit = (angle: number, factor: number) => {
      const offset = camera.position.clone().sub(controls.target)
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle)
      offset.setLength(Math.min(10, Math.max(4.5, offset.length() * factor)))
      camera.position.copy(controls.target).add(offset)
      controls.update()
    }
    api.current = { paint, turn: (a) => orbit(a, 1), zoom: (f) => orbit(0, f) }

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    resize()

    // A tap selects; a drag turns the model.
    let down = { x: 0, y: 0 }
    const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY })
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return
      const r = renderer.domElement.getBoundingClientRect()
      const p = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2)
      const ray = new THREE.Raycaster()
      ray.setFromCamera(p, camera)
      const hit = ray.intersectObjects(meshes)[0]
      if (hit) live.current.onSelect(hit.object.name)
    }
    renderer.domElement.addEventListener('pointerdown', onDown)
    renderer.domElement.addEventListener('pointerup', onUp)

    let phase = 0
    let last = performance.now()
    renderer.setAnimationLoop((now) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (live.current.still) {
        heart.scale.setScalar(1)
      } else {
        phase = (phase + (dt * live.current.bpm) / 60) % 1
        const squeeze = Math.exp(-(((phase - 0.2) / 0.09) ** 2)) + 0.5 * Math.exp(-(((phase - 0.45) / 0.08) ** 2))
        heart.scale.setScalar(1 - 0.05 * squeeze)
      }
      renderer.render(scene, camera)
    })

    return () => {
      renderer.setAnimationLoop(null)
      ro.disconnect()
      controls.dispose()
      for (const m of meshes) {
        m.geometry.dispose()
        m.material.dispose()
      }
      renderer.dispose()
      renderer.domElement.remove()
      api.current = null
    }
  }, [])

  useEffect(() => api.current?.paint(), [props.selected, props.colours])

  return (
    <div className="three" ref={host} role="group" aria-label="3D model of the heart. Choose parts from the list below.">
      <div className="three-tools">
        <button onClick={() => api.current?.turn(-0.4)} aria-label="Turn left">↺</button>
        <button onClick={() => api.current?.turn(0.4)} aria-label="Turn right">↻</button>
        <button onClick={() => api.current?.zoom(0.85)} aria-label="Closer">+</button>
        <button onClick={() => api.current?.zoom(1.18)} aria-label="Further away">−</button>
      </div>
    </div>
  )
}

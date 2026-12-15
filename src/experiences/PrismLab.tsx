import { useRef, useState, type PointerEvent } from 'react'
import Measure from '../components/Measure'
import { APEX, COLOURS, ENTRY, LEFT, MATERIALS, RIGHT, beamDirection, indexFor, meanIndex, trace, type Vec } from '../lib/optics'
import { useSupport } from '../support/SupportContext'

const W = 440
const H = 290
const SPREAD = 4
const MAX = 80

/** How far a ray can travel from `p` along `d` before it meets the frame. */
function reach(p: Vec, d: Vec, margin: number) {
  const tx = d.x > 0 ? (W - margin - p.x) / d.x : d.x < 0 ? (margin - p.x) / d.x : Infinity
  const ty = d.y > 0 ? (H - margin - p.y) / d.y : d.y < 0 ? (margin - p.y) / d.y : Infinity
  return Math.max(0, Math.min(tx, ty))
}

const bendWords = (b: number) =>
  b < 15 ? 'The light turns a little.' : b < 35 ? 'The light turns by less than half of a square corner.' : b < 55 ? 'The light turns by about half of a square corner.' : 'The light turns by more than half of a square corner.'

export default function PrismLab() {
  const { s } = useSupport()
  const svg = useRef<SVGSVGElement>(null)
  const [angle, setAngle] = useState(50)
  const [material, setMaterial] = useState(MATERIALS[0])

  const dir = beamDirection(angle)
  const lamp = { x: ENTRY.x - dir.x * 128, y: ENTRY.y - dir.y * 128 }
  const main = trace(angle, meanIndex(material))
  const trapped = main.reflections > 0

  const rays = COLOURS.map((c) => {
    const t = trace(angle, indexFor(material, c.at, SPREAD))
    const last = t.points[t.points.length - 1]
    const len = reach(last, t.exit, 34)
    const end = { x: last.x + t.exit.x * len, y: last.y + t.exit.y * len }
    return { ...c, t, end, d: 'M' + [...t.points, end].map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L') }
  })

  const drag = (e: PointerEvent) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const m = svg.current!.getScreenCTM()!.inverse()
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m)
    const theta = (Math.atan2(ENTRY.y - p.y, ENTRY.x - p.x) * 180) / Math.PI
    setAngle(Math.round(Math.min(MAX, Math.max(0, 30 - theta))))
  }

  const summary = trapped
    ? `In ${material.name.toLowerCase()} at this angle, light bounces off the inside before it gets out.`
    : `The light goes through the ${material.name.toLowerCase()} and spreads into colours. Violet bends the most.`

  return (
    <div className="lab">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="stage" role="img" aria-label={summary}>
        <path d={`M${APEX.x} ${APEX.y} L${RIGHT.x} ${RIGHT.y} L${LEFT.x} ${LEFT.y} Z`} className={`prism ${material.id}`} />
        <path d={`M${lamp.x} ${lamp.y} L${ENTRY.x} ${ENTRY.y}`} className="beam" />
        {rays.map((r) => (
          <path key={r.name} d={r.d} className="ray" stroke={r.hex} strokeDasharray={s.colour ? r.dash : undefined} />
        ))}
        {!trapped &&
          [rays[0], rays[rays.length - 1]].map((r, i) => (
            <text key={r.name} x={Math.min(W - 24, r.end.x)} y={Math.min(H - 8, r.end.y + (i ? 18 : -10))} textAnchor="middle" fill={r.hex}>{r.name}</text>
          ))}
        <g className="lamp" transform={`translate(${lamp.x} ${lamp.y}) rotate(${30 - angle})`}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={drag}>
          <circle r="30" fill="transparent" />
          <rect x="-20" y="-9" width="26" height="18" rx="4" />
          <path d="M6 -9 L15 -13 L15 13 L6 9 Z" />
        </g>
      </svg>

      <p className="status" role="status">{summary}</p>

      <div className="controls">
        <label className="slider">
          <span>Lamp angle <strong>{angle}°</strong></span>
          <input type="range" min={0} max={MAX} value={angle} onChange={(e) => setAngle(+e.target.value)} />
          <span className="what">Drag the lamp or this slider. 0° means straight at the glass.</span>
        </label>
        <div role="group" aria-label="What is the prism made of?">
          <p className="q">What if the prism were made of…</p>
          <div className="chips">
            {MATERIALS.map((m) => (
              <button key={m.id} className="chip" aria-pressed={m.id === material.id} onClick={() => setMaterial(m)}>{m.name}</button>
            ))}
          </div>
        </div>
        <Measure label="Light turned by" value={main.bend} unit="°" max={180} compare={{ label: 'A square corner', value: 90 }}
          words={trapped ? 'This turn includes the bounce inside.' : bendWords(main.bend)} />
        {s.colour && (
          <ul className="legend" aria-label="Line pattern for each colour">
            {COLOURS.map((c) => (
              <li key={c.name}>
                <svg viewBox="0 0 44 8" aria-hidden="true"><path d="M0 4 H44" stroke={c.hex} strokeWidth="4" strokeDasharray={c.dash} /></svg>
                {c.name}
              </li>
            ))}
          </ul>
        )}
        <p className="fine">The colours are drawn wider apart than in real life, so you can see them.</p>
      </div>
    </div>
  )
}

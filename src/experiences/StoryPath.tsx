import { useEffect, useRef, useState } from 'react'
import ReadAloud from '../components/ReadAloud'
import { STORY, type Scene, type SceneId } from '../content/story'
import { useSupport } from '../support/SupportContext'

function Monkey({ x, y }: { x: number; y: number }) {
  return (
    <g style={{ transform: `translate(${x}px, ${y}px)` }} className="actor">
      <path d="M-12 14 C-34 18 -30 -8 -22 -4" fill="none" stroke="#6b4327" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="0" cy="12" rx="13" ry="16" fill="#7d5030" />
      <circle cx="-12" cy="-12" r="6" fill="#7d5030" /><circle cx="12" cy="-12" r="6" fill="#7d5030" />
      <circle cx="0" cy="-12" r="13" fill="#7d5030" /><ellipse cx="0" cy="-9" rx="9" ry="8" fill="#e9c49b" />
      <circle cx="-4" cy="-12" r="1.8" fill="#2a1a10" /><circle cx="4" cy="-12" r="1.8" fill="#2a1a10" />
      <path d="M-3.5 -5.5 Q0 -3.5 3.5 -5.5" fill="none" stroke="#2a1a10" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  )
}

function Crocodile({ x, y }: { x: number; y: number }) {
  return (
    <g style={{ transform: `translate(${x}px, ${y}px)` }} className="actor">
      <path d="M-62 12 C-50 -6 -20 -12 14 -8 L30 -6 C48 -4 66 2 74 6 C76 12 70 14 62 14 L-40 18 Z" fill="#4e8f63" />
      <path d="M-40 -2 l6 -8 5 7 6 -8 5 7 6 -8 5 7" fill="#3b7550" />
      <circle cx="22" cy="-9" r="6" fill="#4e8f63" /><circle cx="23" cy="-10" r="2.2" fill="#12251a" />
      <path d="M30 8 H68" stroke="#2d5c3f" strokeWidth="1.8" />
    </g>
  )
}

const PLACES: Record<Scene['place'], { m: [number, number]; c: [number, number] }> = {
  tree: { m: [128, 92], c: [270, 188] },
  river: { m: [282, 150], c: [290, 188] },
  bank: { m: [112, 66], c: [225, 192] },
}

function Picture({ place }: { place: Scene['place'] }) {
  const { m, c } = PLACES[place]
  const alt = {
    tree: 'Monkey sits in a fruit tree. Crocodile waits in the river below.',
    river: 'Monkey sits on Crocodile’s back in the middle of the river.',
    bank: 'Monkey is high in the tree. Crocodile is in the water near the bank.',
  }[place]
  return (
    <svg viewBox="0 0 440 250" className="stage scene" role="img" aria-label={alt}>
      <rect width="440" height="250" fill="#d9ebf2" />
      <path d="M0 150 C90 120 180 146 260 130 S400 128 440 140 V250 H0 Z" fill="#b3d2b4" />
      <path d="M72 190 C80 150 74 120 66 92 L92 92 C94 120 96 150 106 190 Z" fill="#80583a" />
      <path d="M84 116 C110 112 130 112 152 120" stroke="#80583a" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M18 84 C0 50 34 24 62 34 C76 8 122 14 128 40 C164 44 164 88 132 92 C104 110 44 108 18 84 Z" fill="#4c8a57" />
      {[[40, 70], [62, 54], [84, 78], [148, 80], [96, 40], [140, 64]].map(([x, y]) => (
        <ellipse key={`${x}${y}`} cx={x} cy={y} rx="5" ry="7" fill="#4b2a66" />
      ))}
      <path d="M0 186 C50 180 120 186 160 194 V250 H0 Z" fill="#a98a5c" />
      <Monkey x={m[0]} y={m[1]} />
      <Crocodile x={c[0]} y={c[1]} />
      <path d="M140 200 C180 192 210 206 250 199 S330 206 370 199 S420 203 440 199 V250 H140 Z" fill="#4d93b5" />
      <path d="M200 220 q14 -6 28 0 t28 0 M320 230 q14 -6 28 0 t28 0" stroke="#d9ebf2" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}

export default function StoryPath() {
  const { s } = useSupport()
  const [path, setPath] = useState<SceneId[]>(['tree'])
  const id = path[path.length - 1]
  const scene = STORY[id]
  const textRef = useRef<HTMLDivElement>(null)
  const moved = useRef(false)

  useEffect(() => {
    if (moved.current) textRef.current?.focus({ preventScroll: true })
  }, [path])

  const go = (next: SceneId[]) => {
    moved.current = true
    setPath(next)
  }

  return (
    <div className="lab">
      <Picture place={scene.place} />
      <div className="scene-text" ref={textRef} tabIndex={-1}>
        <ReadAloud key={id} sentences={scene.text} blocks />
        {s.calm && <p className="feelings"><strong>How they feel:</strong> {scene.feelings}</p>}
      </div>
      <div className="controls">
        {scene.ask && <p className="q">{scene.ask}</p>}
        <div className="row">
          {scene.choices.map((c) => (
            <button key={c.to} className="btn" onClick={() => go([...path, c.to])}>{c.label}</button>
          ))}
          {!scene.choices.length && <button className="btn" onClick={() => go(['tree'])}>Read again, choose differently</button>}
          {path.length > 1 && <button className="btn quiet" onClick={() => go(path.slice(0, -1))}>Go back one scene</button>}
        </div>
        <p className="fine">Scene {path.length} of 5</p>
      </div>
    </div>
  )
}

import { DEFAULT_WHATIF, type WhatIf as Value } from '../ar/figures'
import type { SceneId } from '../content/film'
import type { Lesson } from '../content/lessons'
import { COLOURS, ENTRY, MATERIALS, PRINTED, WORLDS, lampDirection, meanIndex, swingPeriod, trace } from '../lib/optics'
import { isLens, lensImage, lensWords } from '../lib/lens'
import { useSupport } from '../support/SupportContext'
import Measure from './Measure'

const PACES = [{ id: 'rest', name: 'Resting', v: 70 }, { id: 'walk', name: 'Walking', v: 100 }, { id: 'run', name: 'Running', v: 150 }]

function Chips({ label, options, value, onPick }: { label: string; options: { id: string; name: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <div role="group" aria-label={label}>
      <p className="q">{label}</p>
      <div className="chips">
        {options.map((o) => <button key={o.id} className="chip" aria-pressed={o.id === value} onClick={() => onPick(o.id)}>{o.name}</button>)}
      </div>
    </div>
  )
}

function Slider({ label, shown, min, max, value, onChange, step = 1 }: { label: string; shown: string; min: number; max: number; value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <label className="slider">
      <span>{label} <strong>{shown}</strong></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
    </label>
  )
}

export default function WhatIf({ lesson, value, onChange, onScene }: { lesson: Lesson; value: Value; onChange: (v: Value) => void; onScene: (path: SceneId[]) => void }) {
  const { s } = useSupport()
  const set = (p: Partial<Value>) => onChange({ ...value, ...p, on: true })

  if (lesson.id === 'croc')
    return (
      <div className="whatif">
        <p className="muted">Jump to a choice and see where it leads.</p>
        <button className="ask" onClick={() => onScene(['ride', 'under', 'think'])}>What if Monkey stays calm?</button>
        <button className="ask" onClick={() => onScene(['ride', 'under', 'shout'])}>What if Monkey shouts?</button>
        <button className="ask" onClick={() => onScene(['ride', 'under', 'think', 'home', 'part'])}>What if Monkey ends the friendship?</button>
        <button className="ask" onClick={() => onScene(['ride', 'under', 'think', 'home', 'listen'])}>What if Monkey listens?</button>
      </div>
    )

  let body
  if (lesson.id === 'light') {
    const m = MATERIALS.find((x) => x.id === value.choice) ?? MATERIALS[0]
    const r = trace(PRINTED, ENTRY, lampDirection(value.value), meanIndex(m))
    const words = r.reflections ? 'The light bounces inside before it gets out.' : r.bend < 30 ? 'The light turns by about a quarter of a square corner.' : r.bend < 60 ? 'The light turns by about half of a square corner.' : 'The light turns by more than half of a square corner.'
    body = (
      <>
        <Slider label="Torch angle" shown={`${value.value}°`} min={0} max={75} value={value.value} onChange={(v) => set({ value: v })} />
        <Chips label="Make the prism from" options={MATERIALS} value={value.choice} onPick={(choice) => set({ choice })} />
        <Measure label="The light turns by" value={r.bend} unit="°" max={180} compare={{ label: 'A square corner', value: 90 }} words={words} />
        {s.colour && (
          <ul className="legend" aria-label="Line pattern for each colour">
            {COLOURS.map((c) => <li key={c.name}><svg viewBox="0 0 44 8" aria-hidden="true"><path d="M0 4H44" stroke={c.hex} strokeWidth="5" strokeDasharray={c.dash.map((d) => d / 2).join(' ')} /></svg>{c.name}</li>)}
          </ul>
        )}
        <p className="fine">Angles are calculated. The colours are drawn wider apart than in real life so you can see them.</p>
      </>
    )
  } else if (lesson.id === 'swing') {
    const w = WORLDS.find((x) => x.id === value.choice) ?? WORLDS[0]
    const secs = swingPeriod(value.value, w.g)
    body = (
      <>
        <Slider label="Thread length" shown={`${value.value} cm`} min={20} max={200} step={5} value={value.value} onChange={(v) => set({ value: v })} />
        <Chips label="Swing it on" options={WORLDS} value={value.choice} onPick={(choice) => set({ choice })} />
        <Measure label="There and back takes" value={secs} digits={1} unit=" s" max={7.5} compare={{ label: 'One metre of thread on Earth', value: 2 }} words={secs < 1.6 ? 'A quick swing.' : secs < 2.6 ? 'About as long as saying “one elephant, two elephant”.' : 'A slow swing.'} />
      </>
    )
  } else if (isLens(lesson.id)) {
    const u = value.value / 100, r = lensImage(u)
    const spots = [{ id: '65', name: 'Inside F' }, { id: '100', name: 'At F' }, { id: '150', name: 'Between F and 2F' }, { id: '200', name: 'At 2F' }, { id: '270', name: 'Beyond 2F' }]
    body = (
      <>
        <Slider label="Object distance" shown={`${u.toFixed(2)} F`} min={40} max={300} value={value.value} onChange={(v) => set({ value: v })} />
        <Chips label="Put the object" options={spots} value={String(value.value)} onPick={(id) => set({ value: +id })} />
        <p className="q" role="status">{lensWords(u).replace(/^./, (c) => c.toUpperCase())}.</p>
        {r && <Measure label="The image is" value={r.size} digits={1} unit=" times the object" max={4} compare={{ label: 'The object', value: 1 }} words={r.size > 1.04 ? 'Bigger than the object.' : r.size < 0.96 ? 'Smaller than the object.' : 'The same size as the object.'} />}
        <p className="fine">Worked out with the thin lens rule. F is the focal length.</p>
      </>
    )
  } else {
    body = (
      <>
        <Slider label="Heartbeats each minute" shown={`${value.value}`} min={50} max={180} step={5} value={value.value} onChange={(v) => set({ value: v, choice: PACES.find((p) => p.v === v)?.id ?? '' })} />
        <Chips label="What if you are" options={PACES} value={value.choice} onPick={(choice) => set({ choice, value: PACES.find((p) => p.id === choice)!.v })} />
        <Measure label="Beats each minute" value={value.value} unit="" max={200} compare={{ label: 'Resting, about', value: 70 }} words={value.value < 90 ? 'About one beat each second.' : value.value < 130 ? 'About three beats every two seconds.' : 'More than two beats each second.'} />
        <p className="fine">Typical examples. Everyone’s heart rate is a little different.</p>
      </>
    )
  }
  return (
    <div className="whatif">
      {body}
      <button className="btn quiet small" onClick={() => onChange({ ...DEFAULT_WHATIF[lesson.id], on: true })}>Start again</button>
    </div>
  )
}

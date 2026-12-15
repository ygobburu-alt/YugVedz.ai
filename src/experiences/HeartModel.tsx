import { Suspense, lazy, useMemo, useState } from 'react'
import Measure from '../components/Measure'
import { useCamera } from '../lib/useCamera'
import { useSupport } from '../support/SupportContext'
import HeartFlat from './HeartFlat'
import { PARTS, type Side } from './heartParts'

const Heart3D = lazy(() => import('./Heart3D'))

const ACTIVITIES = [
  { name: 'Resting', bpm: 70, words: 'A bit more than one beat each second.' },
  { name: 'Walking', bpm: 100, words: 'More than three beats every two seconds.' },
  { name: 'Running', bpm: 150, words: 'Five beats every two seconds. About twice as fast as resting.' },
]

export default function HeartModel() {
  const { s, still, flat } = useSupport()
  const [selected, setSelected] = useState<string | null>(null)
  const [activity, setActivity] = useState(ACTIVITIES[0])
  const [desk, setDesk] = useState(false)
  const [failed, setFailed] = useState(false)
  const { videoRef, state } = useCamera(desk)

  const colours = useMemo<Record<Side, string>>(
    () => (s.colour ? { right: '#0072b2', left: '#e69f00' } : { right: '#4a6fc4', left: '#cf3f4a' }),
    [s.colour],
  )
  const index = PARTS.findIndex((p) => p.id === selected)
  const part = PARTS[index]
  const view = { selected, onSelect: setSelected, colours }

  return (
    <div className="lab">
      <div className={`stage heart ${desk ? 'desk' : ''}`}>
        {desk && <video ref={videoRef} className="feed" muted playsInline hidden={state !== 'on'} aria-hidden="true" />}
        {flat || failed ? (
          <HeartFlat {...view} />
        ) : (
          <Suspense fallback={<p className="loading">Loading the 3D model…</p>}>
            <Heart3D {...view} still={still} bpm={activity.bpm} onFail={() => setFailed(true)} />
          </Suspense>
        )}
      </div>

      <div className="status" role="status">
        {desk && state === 'unavailable' && <p>The camera is not available, so here is a drawn desk instead.</p>}
        {part ? (
          <p><strong>{index + 1}. {part.name}.</strong> {part.text}</p>
        ) : (
          <p>Tap a part of the heart, or follow the blood one step at a time.</p>
        )}
      </div>

      <div className="controls">
        <div className="row">
          <button className="btn" onClick={() => setSelected(PARTS[(index + 1) % PARTS.length].id)}>
            {part ? 'Next stop' : 'Follow the blood'}
          </button>
          {part && <button className="btn quiet" onClick={() => setSelected(null)}>Show whole heart</button>}
          <button className="btn quiet" onClick={() => setDesk(!desk)}>{desk ? 'Take off the desk' : 'Place on my desk'}</button>
        </div>

        <ol className="parts" aria-label="Parts, in the order blood travels">
          {PARTS.map((p) => (
            <li key={p.id}>
              <button className="chip" aria-pressed={p.id === selected} onClick={() => setSelected(p.id)}>
                <i className={`swatch ${p.side}`} style={{ background: colours[p.side] }} aria-hidden="true" />
                {p.name}
              </button>
            </li>
          ))}
        </ol>
        <p className="fine">
          <i className="swatch right" style={{ background: colours.right }} aria-hidden="true" /> Round: low in oxygen.{' '}
          <i className="swatch left" style={{ background: colours.left }} aria-hidden="true" /> Square: rich in oxygen. Simplified model, not to scale. The heart’s right side is on your left.
        </p>

        <div role="group" aria-label="What if your activity changes?">
          <p className="q">What if you are…</p>
          <div className="chips">
            {ACTIVITIES.map((a) => (
              <button key={a.name} className="chip" aria-pressed={a === activity} onClick={() => setActivity(a)}>{a.name}</button>
            ))}
          </div>
        </div>
        <Measure label="Heartbeats each minute, about" value={activity.bpm} unit="" max={200} compare={{ label: 'Resting', value: 70 }} words={activity.words} />
      </div>
    </div>
  )
}

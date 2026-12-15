import { useEffect, useRef } from 'react'
import { canSpeak } from '../lib/speech'
import { hasWebGL } from '../lib/webgl'
import { MODES, useSupport } from './SupportContext'

export function ModeSwitches() {
  const { s, set } = useSupport()
  return (
    <div className="modes">
      {MODES.map((m) => (
        <button
          key={m.id}
          role="switch"
          aria-checked={s[m.id]}
          className="mode"
          onClick={() => set({ [m.id]: !s[m.id] })}
        >
          <span className="tick" aria-hidden="true">{s[m.id] ? '✓' : ''}</span>
          <span>
            <strong>{m.name}</strong>
            <span className="what">{m.what}</span>
          </span>
        </button>
      ))}
    </div>
  )
}

const SIZES = [
  { v: 1, name: 'Standard' },
  { v: 1.15, name: 'Large' },
  { v: 1.3, name: 'Largest' },
]

export default function SupportPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { s, set, reset, still, systemStill } = useSupport()

  useEffect(() => {
    const d = ref.current!
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const motionNote = systemStill
    ? 'On, because your device asks for less motion.'
    : s.calm
      ? 'On, because Calm and predictable is on.'
      : 'Stops animation, such as the swinging pendulum.'

  return (
    <dialog ref={ref} className="panel" aria-labelledby="panel-title" onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}>
      <div className="panel-in">
        <header>
          <h2 id="panel-title">Learning support</h2>
          <button className="btn quiet" onClick={onClose}>Close</button>
        </header>
        <p className="muted">Use any mix. Changes apply straight away and stay on this device.</p>
        <ModeSwitches />

        <fieldset className="sizes">
          <legend>Text size</legend>
          {SIZES.map((z) => (
            <label key={z.v}>
              <input type="radio" name="size" checked={s.textScale === z.v} onChange={() => set({ textScale: z.v })} />
              {z.name}
            </label>
          ))}
        </fieldset>

        <label className="check">
          <input type="checkbox" checked={still} disabled={systemStill || s.calm}
            onChange={(e) => set({ lessMotion: e.target.checked })} />
          <span><strong>Less motion</strong><span className="what">{motionNote}</span></span>
        </label>
        <fieldset className="sizes">
          <legend>Lesson language</legend>
          {([['en', 'English'], ['hi', 'हिंदी']] as const).map(([v, name]) => (
            <label key={v} lang={v}>
              <input type="radio" name="lang" checked={s.lang === v} onChange={() => set({ lang: v })} />
              {name}
            </label>
          ))}
        </fieldset>
        <label className="check">
          <input type="checkbox" checked={s.sound && canSpeak} disabled={!canSpeak}
            onChange={(e) => set({ sound: e.target.checked })} />
          <span><strong>Read lessons aloud</strong>
            <span className="what">{canSpeak ? 'Everything spoken is also shown as text.' : 'This browser has no voice. Text still works.'}</span></span>
        </label>
        <label className="check">
          <input type="checkbox" checked={s.lite || !hasWebGL()} disabled={!hasWebGL()}
            onChange={(e) => set({ lite: e.target.checked })} />
          <span><strong>Lite mode</strong>
            <span className="what">{hasWebGL() ? 'Flat pages instead of 3D. Good for slow phones.' : 'On, because this device cannot show 3D.'}</span></span>
        </label>
        <button className="btn quiet" onClick={reset}>Reset to standard</button>
      </div>
    </dialog>
  )
}

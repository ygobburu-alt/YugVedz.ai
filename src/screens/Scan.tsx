import { useEffect, useState } from 'react'
import NextNote from '../components/NextNote'
import Sketch from '../components/Sketch'
import type { Page } from '../content/pages'
import { isSaved, savePage } from '../lib/cache'
import { go } from '../lib/go'
import { useCamera } from '../lib/useCamera'
import { useSupport } from '../support/SupportContext'

// Simulated. In production this is page recognition, then a library lookup or one-time generation.
const STEPS = ['Reading the page', 'Finding the figure', 'Preparing your lesson']

export default function Scan({ page }: { page: Page }) {
  const { s } = useSupport()
  const [camera, setCamera] = useState(false)
  const [step, setStep] = useState(-1)
  const [saved] = useState(() => isSaved(page.id))
  const { videoRef, state } = useCamera(camera)
  const working = step >= 0 && step < STEPS.length
  const ready = step >= STEPS.length
  const lesson = `/lesson/${page.id}`

  useEffect(() => {
    if (!working) return
    const t = setTimeout(() => setStep(step + 1), 900)
    return () => clearTimeout(t)
  }, [step, working])

  useEffect(() => {
    if (!ready) return
    savePage(page.id)
    if (saved || !s.calm) go(lesson)
  }, [ready, saved, s.calm, page.id, lesson])

  const live = camera && state === 'on'

  return (
    <div className="scan">
      <h1 tabIndex={-1}>Scan “{page.title}”</h1>
      <NextNote>
        {saved
          ? 'This page is saved. It opens when you press the button.'
          : 'After you press the button, getting ready takes about three seconds. Then a new button appears to open the page.'}
      </NextNote>

      <div className={`finder ${working ? 'working' : ''}`}>
        {camera && <video ref={videoRef} muted playsInline hidden={!live} aria-label="Camera view" />}
        {!live && (
          <div className="sheet mini">
            <p className="runhead">{page.chapter} <span>{page.pageNo}</span></p>
            <p className="t">{page.title}</p>
            <p>{page.passage.slice(0, 2).join(' ')}</p>
            <Sketch id={page.id} />
          </div>
        )}
        <span className="corners" aria-hidden="true" />
      </div>

      <div role="status" className="scan-status">
        {working && <p><strong>{STEPS[step]}…</strong> Step {step + 1} of {STEPS.length}</p>}
        {ready && <p><strong>Your page is ready.</strong></p>}
        {step < 0 && camera && state === 'starting' && <p>Waiting for your camera. Your browser may ask for permission.</p>}
        {step < 0 && camera && state === 'unavailable' && <p>The camera is not available. You can use the sample page instead.</p>}
        {step < 0 && live && <p>Prototype: any photo opens “{page.title}”. The camera picture stays on this device.</p>}
      </div>

      <div className="row centre">
        {ready ? (
          <button className="btn big" onClick={() => go(lesson)}>Open the page</button>
        ) : (
          <button className="btn big" disabled={working} onClick={() => setStep(saved ? STEPS.length : 0)}>
            {saved ? 'Open saved page' : 'Scan this page'}
          </button>
        )}
        {step < 0 && <button className="btn quiet" onClick={() => setCamera(!camera)}>{camera ? 'Use the sample page' : 'Use my camera'}</button>}
      </div>
    </div>
  )
}

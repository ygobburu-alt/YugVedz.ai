import { useEffect, useRef, useState } from 'react'
import NextNote from '../components/NextNote'
import ReadAloud from '../components/ReadAloud'
import Tutor from '../components/Tutor'
import type { Page } from '../content/pages'
import HeartModel from '../experiences/HeartModel'
import PrismLab from '../experiences/PrismLab'
import StoryPath from '../experiences/StoryPath'
import { useSupport } from '../support/SupportContext'

const FIGURES = { prism: PrismLab, heart: HeartModel, story: StoryPath }
const STEPS = ['Read', 'Explore', 'Ask']
const BREAK_AFTER = 5 * 60 * 1000

function Figure({ page }: { page: Page }) {
  const { s } = useSupport()
  const [watch, setWatch] = useState(false)
  const [broken, setBroken] = useState(false)
  const Live = FIGURES[page.id]
  const video = s.lite || broken ? undefined : page.video
  return (
    <figure className="figure">
      <figcaption>
        <span><strong>Live figure.</strong> {page.figure}</span>
        {video && (
          <span className="chips">
            <button className="chip" aria-pressed={!watch} onClick={() => setWatch(false)}>Explore</button>
            <button className="chip" aria-pressed={watch} onClick={() => setWatch(true)}>Watch</button>
          </span>
        )}
      </figcaption>
      {watch && video ? (
        <div className="lab">
          <video className="stage" src={video.src} controls playsInline preload="metadata" aria-label={video.description} onError={() => setBroken(true)} />
          <p className="status">{video.description}</p>
        </div>
      ) : (
        <Live />
      )}
    </figure>
  )
}

function Break() {
  const [due, setDue] = useState(false)
  const [round, setRound] = useState(0)
  const [resting, setResting] = useState(false)
  useEffect(() => {
    if (resting) return
    const t = setTimeout(() => setDue(true), BREAK_AFTER)
    return () => clearTimeout(t)
  }, [round, resting])
  const resume = () => {
    setResting(false)
    setDue(false)
    setRound(round + 1)
  }
  return (
    <div className={`rest ${resting ? '' : 'quietly'}`} role="status">
      {resting ? (
        <>
          <p><strong>You are on a break.</strong> Look away from the screen, stretch, or drink some water. Your place is kept.</p>
          <button className="btn" onClick={resume}>I am ready</button>
        </>
      ) : (
        <>
          {due && <p>You have been learning for five minutes. Would a break help?</p>}
          <button className="btn quiet small" onClick={() => setResting(true)}>Take a break</button>
          {due && <button className="btn quiet small" onClick={resume}>Keep going</button>}
        </>
      )}
    </div>
  )
}

export default function Lesson({ page }: { page: Page }) {
  const { s } = useSupport()
  const [step, setStep] = useState(0)
  const stepRef = useRef<HTMLParagraphElement>(null)
  const show = (i: number) => !s.focus || step === i

  const move = (i: number) => {
    setStep(i)
    scrollTo(0, 0)
    stepRef.current?.focus({ preventScroll: true })
  }

  return (
    <div className={`lesson ${s.focus ? 'single' : ''}`}>
      {s.focus && (
        <div className="steps">
          <p ref={stepRef} tabIndex={-1}>
            <strong>Step {step + 1} of 4: {STEPS[step]}.</strong> <span className="muted">Then: {STEPS[step + 1] ?? 'Quiz'}</span>
          </p>
          <div className="pips" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
          <Break />
        </div>
      )}

      <article className="sheet">
        <p className="runhead">{page.chapter} <span>{page.pageNo}</span></p>
        <h1 tabIndex={-1}>{page.title}</h1>
        {show(0) && (
          <>
            <NextNote>{page.next} After that there are three quiz questions with no time limit.</NextNote>
            <ReadAloud sentences={page.passage} />
          </>
        )}
        {show(1) && <Figure page={page} />}
        {s.focus && show(2) && <Tutor page={page} />}
      </article>

      {!s.focus && <Tutor page={page} />}

      <div className="row onward">
        {s.focus && step > 0 && <button className="btn quiet" onClick={() => move(step - 1)}>Back to {STEPS[step - 1]}</button>}
        {s.focus && step < 2 ? (
          <button className="btn big" onClick={() => move(step + 1)}>Next: {STEPS[step + 1]}</button>
        ) : (
          <a className="btn big" href={`#/quiz/${page.id}`}>Try three questions</a>
        )}
      </div>
    </div>
  )
}

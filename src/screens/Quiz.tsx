import { useRef, useState } from 'react'
import NextNote from '../components/NextNote'
import type { Page } from '../content/pages'
import { go } from '../lib/go'

export default function Quiz({ page }: { page: Page }) {
  const [at, setAt] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const question = useRef<HTMLHeadingElement>(null)
  const item = page.quiz[at]
  const right = pick === item.answer
  const last = at === page.quiz.length - 1

  const next = () => {
    if (last) return go(`/recap/${page.id}`)
    setAt(at + 1)
    setPick(null)
    question.current?.focus()
  }

  return (
    <div className="quiz">
      <h1 tabIndex={-1}>Check what you know</h1>
      <p className="muted">Question {at + 1} of {page.quiz.length}. Take as long as you like.</p>
      <NextNote>Pick an answer. If it fits, you will see why. If not, you can pick again as often as you want.</NextNote>
      <div className="sheet">
        <h2 ref={question} tabIndex={-1}>{item.q}</h2>
        <div className="options">
          {item.options.map((o, i) => {
            const chosen = pick === i
            return (
              <button key={o} className={`option ${chosen ? (right ? 'yes' : 'no') : ''}`} aria-pressed={chosen} disabled={right && !chosen} onClick={() => setPick(i)}>
                <span className="mark" aria-hidden="true">{chosen ? (right ? '✓' : '○') : ''}</span>{o}
              </button>
            )
          })}
        </div>
        <div role="status" className="why">
          {pick !== null && (right ? <p><strong>Yes.</strong> {item.why}</p> : <p><strong>Not this one.</strong> Have another look and pick again.</p>)}
        </div>
      </div>
      <div className="row onward">
        <button className={right ? 'btn big' : 'btn quiet'} onClick={next}>{right ? (last ? 'Finish' : 'Next question') : 'Skip this question'}</button>
        <a className="btn quiet" href={`#/lesson/${page.id}`}>Look at the page again</a>
      </div>
    </div>
  )
}

import { useRef, useState } from 'react'
import { LESSONS, type Lesson } from '../content/lessons'
import { mark } from '../lib/saved'

export default function Quiz({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const [at, setAt] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const head = useRef<HTMLHeadingElement>(null)
  const item = lesson.quiz[at]
  const next = LESSONS[(LESSONS.indexOf(lesson) + 1) % LESSONS.length]

  const go = () => {
    if (at + 1 === lesson.quiz.length) mark('done', lesson.id)
    setAt(at + 1)
    setPick(null)
    requestAnimationFrame(() => head.current?.focus())
  }

  if (!item)
    return (
      <div className="quiz">
        <h3 ref={head} tabIndex={-1}>You finished this page</h3>
        <ul>{lesson.recap.map((r) => <li key={r}>{r}</li>)}</ul>
        <a className="btn" href={`#/lesson/${next.id}`}>Next: {next.title}</a>
        <button className="btn quiet" onClick={onClose}>Back to the page</button>
      </div>
    )
  const right = pick === item.answer
  return (
    <div className="quiz">
      <p className="muted">Question {at + 1} of {lesson.quiz.length}. Take as long as you like.</p>
      <h3 ref={head} tabIndex={-1}>{item.q}</h3>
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
      <button className={right ? 'btn' : 'btn quiet'} onClick={go}>{right ? (at + 1 === lesson.quiz.length ? 'Finish' : 'Next question') : 'Skip this question'}</button>
    </div>
  )
}

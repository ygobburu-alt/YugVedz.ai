import { useState, type FormEvent } from 'react'
import { findAnswer, type Page, type QA } from '../content/pages'
import { canSpeak, useSpeech } from '../lib/speech'
import { useSupport } from '../support/SupportContext'

type Entry = { typed?: string; qa: QA | null }

export default function Tutor({ page }: { page: Page }) {
  const { s } = useSupport()
  const { speak, stop, speaking } = useSpeech()
  const [hindi, setHindi] = useState(false)
  const [entry, setEntry] = useState<Entry | null>(null)
  const [text, setText] = useState('')
  const { tutor } = page

  const inHindi = hindi && !!entry?.qa
  const answer = (e: Entry) =>
    e.qa ? (hindi ? e.qa.hi.a : e.qa.a) : 'This page does not cover that. Try one of the questions above, or ask your teacher.'
  const read = (e: Entry) => speak([answer(e)], hindi && e.qa ? 'hi-IN' : 'en-IN')

  const ask = (e: Entry) => {
    stop()
    setEntry(e)
    if (s.speakAnswers) read(e)
  }
  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    const typed = text.trim()
    if (!typed) return
    ask({ typed, qa: findAnswer(page, typed) })
    setText('')
  }

  return (
    <section className="tutor" aria-labelledby="tutor-title">
      <header>
        <h2 id="tutor-title">{page.id === 'story' ? 'Talk to Monkey' : 'Ask the tutor'}</h2>
        <button className="btn quiet small" lang={hindi ? 'en' : 'hi'} onClick={() => { stop(); setHindi(!hindi) }}>
          {hindi ? 'English' : 'हिंदी'}
        </button>
      </header>
      <p className="muted">{tutor.intro}</p>
      <div className="asks">
        {tutor.qas.map((qa) => (
          <button key={qa.q} className="ask" lang={hindi ? 'hi' : 'en'} onClick={() => ask({ qa })}>{hindi ? qa.hi.q : qa.q}</button>
        ))}
      </div>
      <div aria-live="polite">
        {entry && (
          <div className="answer">
            <p className="asked" lang={inHindi && !entry.typed ? 'hi' : 'en'}>{entry.typed ?? (hindi ? entry.qa!.hi.q : entry.qa!.q)}</p>
            <p lang={inHindi ? 'hi' : 'en'}>{answer(entry)}</p>
            {entry.qa && <blockquote>From page {page.pageNo}: “{entry.qa.cite}”</blockquote>}
            {canSpeak && (
              <button className="btn quiet small" onClick={() => (speaking ? stop() : read(entry))}>{speaking ? 'Stop' : 'Listen'}</button>
            )}
          </div>
        )}
      </div>
      <form onSubmit={submit}>
        <label htmlFor="ask-box">Your own question, in English</label>
        <div className="row">
          <input id="ask-box" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
          <button className="btn">Ask</button>
        </div>
      </form>
      <p className="fine">Prototype: answers are written in advance.</p>
    </section>
  )
}

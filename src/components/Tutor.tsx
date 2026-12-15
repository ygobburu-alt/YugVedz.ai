import { useState, type FormEvent } from 'react'
import { findAnswer, type Lesson, type QA } from '../content/lessons'
import { canListen, canSpeak, useListen, useSpeech } from '../lib/speech'
import { useSupport } from '../support/SupportContext'
import { Icon } from './icons'

const MISSING = {
  en: 'This page does not cover that. Try one of the questions here, or ask your teacher.',
  hi: 'इस पन्ने पर इसका उत्तर नहीं है। यहाँ दिए गए सवालों में से एक चुनो, या अपने शिक्षक से पूछो।',
}

export default function Tutor({ lesson }: { lesson: Lesson }) {
  const { s } = useSupport()
  const hi = s.lang === 'hi'
  const { speak, stop, speaking } = useSpeech()
  const [entry, setEntry] = useState<{ typed?: string; qa: QA | null } | null>(null)
  const [text, setText] = useState('')
  const answer = (qa: QA | null) => (qa ? (hi ? qa.hi.a : qa.a) : MISSING[s.lang])

  const ask = (e: { typed?: string; qa: QA | null }) => {
    setEntry(e)
    if (s.sound) speak(answer(e.qa), s.lang)
  }
  const typed = (q: string) => q.trim() && ask({ typed: q.trim(), qa: findAnswer(lesson, q) })
  const mic = useListen(typed)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    typed(text)
    setText('')
  }

  return (
    <div className="tutor">
      <p className="muted">{lesson.id === 'croc' ? 'You are talking to Monkey. The film is paused.' : 'The lesson is paused while you ask.'}</p>
      {canListen && (
        <button className={`btn mic ${mic.state === 'listening' ? 'on' : ''}`} onClick={() => { if (mic.state === 'listening') return mic.cancel(); stop(); mic.listen(s.lang) }}>
          <Icon name="mic" /> {mic.state === 'listening' ? 'Listening… tap to stop' : 'Ask out loud'}
        </button>
      )}
      {mic.state === 'failed' && <p role="status">I could not hear that. Try again, or type your question.</p>}
      <div aria-live="polite">
        {entry && (
          <div className="answer">
            <p className="asked" lang={entry.typed ? undefined : s.lang}>{entry.typed ?? (hi ? entry.qa!.hi.q : entry.qa!.q)}</p>
            <p lang={s.lang}>{answer(entry.qa)}</p>
            {entry.qa && <blockquote>{lesson.book === 'lens' ? 'In short' : `Page ${lesson.pageNo[lesson.side]}`}: “{entry.qa.cite}”</blockquote>}
            {canSpeak && <button className="btn quiet small" onClick={() => (speaking ? stop() : speak(answer(entry.qa), s.lang))}>{speaking ? 'Stop' : 'Listen again'}</button>}
          </div>
        )}
      </div>
      <div className="asks">
        {lesson.qas.map((qa) => (
          <button key={qa.q} className="ask" lang={s.lang} onClick={() => ask({ qa })}>{hi ? qa.hi.q : qa.q}</button>
        ))}
      </div>
      <form onSubmit={submit}>
        <label htmlFor="ask-box">Or type it, in English, Hindi or Hinglish</label>
        <div className="row tight">
          <input id="ask-box" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
          <button className="btn">Ask</button>
        </div>
      </form>
      {canListen && <p className="fine">Asking out loud uses your browser’s own speech service, which may process your voice online.</p>}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { LESSONS, getBook, type LessonId } from '../content/lessons'


export default function Teach({ tab }: { tab: string }) {
  const api = tab === 'api'
  return (
    <div className="teach">
      <h1 tabIndex={-1}>For teachers and apps</h1>
      <nav className="tabs" aria-label="Teacher tools">
        <a href="#/teach" aria-current={api ? undefined : 'page'}>Class films</a>
        <a href="#/teach/api" aria-current={api ? 'page' : undefined}>Embed and data</a>
      </nav>
      {api ? <Api /> : <Films />}
    </div>
  )
}

function Films() {
  const [id, setId] = useState<LessonId>('light')
  const l = LESSONS.find((x) => x.id === id)!
  return (
    <div className="two start">
      <div>
        <label htmlFor="film">Choose a page</label>
        <select id="film" value={id} onChange={(e) => setId(e.target.value as LessonId)}>
          {LESSONS.filter((x) => x.book !== 'lens').map((x) => <option key={x.id} value={x.id}>{getBook(x.book).subject}: {x.title}</option>)}
        </select>
        <h2>{l.title}</h2>
        <p>{l.summary}</p>
        {l.steps.length > 0 && <ol>{l.steps.map((x) => <li key={x.title}><strong>{x.title}.</strong> {x.say}</li>)}</ol>}
        <h3>Ask the class</h3>
        <ul>{l.quiz.map((x) => <li key={x.q}>{x.q}</li>)}</ul>
        <div className="row">
          <a className="btn" href={`media/${id}.mp4`} download={`yugvedz-${id}.mp4`}>Download the film</a>
          <a className="btn quiet" href={`#/lesson/${id}`}>Open the live page</a>
        </div>
      </div>
      <div className="phone"><video key={id} src={`media/${id}.mp4`} poster={`media/${id}.jpg`} controls playsInline preload="metadata" aria-label={`Class film: ${l.title}. ${l.summary}`} /></div>
    </div>
  )
}

function Api() {
  const base = location.href.split('#')[0].replace(/index\.html$/, '')
  const [reply, setReply] = useState('')
  const [id, setId] = useState<LessonId>('heart')
  const [copied, setCopied] = useState(false)
  const snippet = `<iframe src="${base}#/embed/${id}"\n  width="390" height="720" allow="camera"\n  title="YugVedz living page"></iframe>`
  useEffect(() => setCopied(false), [id])
  const call = async () => {
    setReply('Loading…')
    try {
      const r = await fetch(`api/v1/lessons/${id}.json`)
      if (!r.ok) throw new Error(String(r.status))
      setReply(JSON.stringify(await r.json(), null, 2))
    } catch {
      setReply('The data could not be loaded. Check your connection and try again.')
    }
  }
  return (
    <div className="api">
      <label htmlFor="which">Page</label>
      <select id="which" value={id} onChange={(e) => { setId(e.target.value as LessonId); setReply('') }}>{LESSONS.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>

      <h2>Put a live page on your website</h2>
      <pre tabIndex={0}><code>{snippet}</code></pre>
      <button className="btn quiet small" onClick={() => navigator.clipboard.writeText(snippet).then(() => setCopied(true), () => setCopied(false))}>{copied ? 'Copied' : 'Copy'}</button>

      <h2>Read the lesson data</h2>
      <p>Open JSON files, with no key. They are read-only.</p>
      <dl>
        <dt><code>GET api/v1/lessons.json</code></dt><dd>Every lesson, with its book, page and figure position.</dd>
        <dt><code>GET api/v1/lessons/{id}.json</code></dt><dd>One lesson with its steps in English and Hindi, questions and quiz.</dd>
      </dl>
      <button className="btn" onClick={call}>Try it</button>
      {reply && <pre tabIndex={0} className="reply" aria-live="polite"><code>{reply}</code></pre>}
      <p className="muted">Planned, not available yet: sending a photo and getting a lesson back, and packages for Android and iOS.</p>
    </div>
  )
}

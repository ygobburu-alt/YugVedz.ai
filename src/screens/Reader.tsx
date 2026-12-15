import { useState } from 'react'
import { Icon } from '../components/icons'
import { LESSONS, getBook, pageFile, type Lesson, type Side } from '../content/lessons'
import { useSupport } from '../support/SupportContext'

/** The book itself: two real pages, with the figures that can come alive. */
export default function Reader({ lesson }: { lesson: Lesson }) {
  const { s } = useSupport()
  const book = getBook(lesson.book)
  const [figures, setFigures] = useState(true)
  const [text, setText] = useState(false)
  const [big, setBig] = useState(false)
  const here = LESSONS.filter((l) => l.spread === lesson.spread)
  const spreads = [...new Map(LESSONS.filter((l) => l.book === lesson.book).map((l) => [l.spread, l])).values()]

  return (
    <div className="reader">
      <div className="bar">
        <a className="round plain" href="#/library" aria-label="Back to the library"><Icon name="back" /></a>
        <div><h1 tabIndex={-1}>{book.title}</h1><p className="muted">{lesson.chapter}, pages {lesson.pageNo.l} and {lesson.pageNo.r}</p></div>
        <span className="gap" />
        <button className="btn quiet small" aria-pressed={big} onClick={() => setBig(!big)}>{big ? 'Fit the page' : 'Enlarge'}</button>
      </div>

      {spreads.length > 1 && (
        <nav className="spreads" aria-label="Pages in this book">
          {spreads.map((l) => (
            <a key={l.spread} href={`#/read/${l.id}`} aria-current={l.spread === lesson.spread ? 'page' : undefined}>
              <img src={pageFile(l).replace('.jpg', '-s.jpg')} alt="" /><span>{l.pageNo.l}–{l.pageNo.r}</span>
            </a>
          ))}
        </nav>
      )}

      <div className={`spread ${big ? 'big' : ''}`} tabIndex={big ? 0 : undefined} role="group" aria-label="Open book">
        {(['l', 'r'] as Side[]).map((side) => (
          <div key={side} className={`leaf ${side}`}>
            <img src={pageFile(lesson, side)} alt={`Page ${lesson.pageNo[side]} of ${book.title}`} width={1000} height={lesson.height} />
            {figures && here.filter((l) => l.side === side).map((l) => (
              <a key={l.id} className="spot" href={`#/lesson/${l.id}`} aria-label={`Bring to life: ${l.figName}`}
                style={{ left: `${l.fig[0] / 10}%`, top: `${(l.fig[1] / l.height) * 100}%`, width: `${l.fig[2] / 10}%`, height: `${(l.fig[3] / l.height) * 100}%` }}>
                <span>Bring to life</span>
              </a>
            ))}
          </div>
        ))}
      </div>

      {text && here.map((l) => (
        <section key={l.id} className="plain-text">
          <h2>{l.title}</h2>
          <p>{l.summary}</p>
          {l.steps.length > 0 && <ol lang={s.lang}>{l.steps.map((x) => <li key={x.title}>{s.lang === 'hi' ? x.hi : x.say}</li>)}</ol>}
        </section>
      ))}

      <div className="tools">
        {here.map((l) => <a key={l.id} className="btn" href={`#/lesson/${l.id}`}>Open “{l.title}”</a>)}
        <a className="btn quiet" href={`#/camera/${lesson.id}`}><Icon name="camera" /> On my book</a>
        <button className="btn quiet" aria-pressed={figures} onClick={() => setFigures(!figures)}>{figures ? 'Hide figure marks' : 'Show figure marks'}</button>
        <button className="btn quiet" aria-pressed={text} onClick={() => setText(!text)}>{text ? 'Hide text version' : 'Text version'}</button>
      </div>
      <p className="fine">{book.source ? <>{book.author}, {book.year}. Public domain. <a href={book.source}>See the original scan on the Internet Archive</a></> : 'Drawn by YugVedz.ai. The diagrams match Figs. 5.14 to 5.19 of the textbook chapter on lenses, so the camera recognises both.'}</p>
    </div>
  )
}

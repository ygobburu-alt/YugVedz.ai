import LessonCard from '../components/LessonCard'
import SearchBox from '../components/SearchBox'
import { BOOKS, LESSONS, pageFile, placeOf, search } from '../content/lessons'
import { useProgress } from '../lib/saved'

export default function Library({ query }: { query: string }) {
  const hits = query ? search(query) : []
  return (
    <div className="library">
      <div className="head wide"><h1 tabIndex={-1}>{query ? 'Search' : 'Library'}</h1><SearchBox key={query} value={query} /></div>
      {query ? (
        <section aria-live="polite">
          <p className="lead">{hits.length ? `${hits.length} ${hits.length === 1 ? 'page' : 'pages'} for “${query}”` : `Nothing in the library matches “${query}” yet.`}</p>
          <div className="cards">{(hits.length ? hits : LESSONS).map((l) => <LessonCard key={l.id} lesson={l} />)}</div>
          <p><a href="#/library">Show all books</a></p>
        </section>
      ) : (
        <>
          <p className="lead">{BOOKS.length} books, {LESSONS.length} living figures. Open a book to read the pages, or go straight to a lesson.</p>
          <ul className="shelf">
            {BOOKS.map((b) => {
              const mine = LESSONS.filter((l) => l.book === b.id)
              return (
                <li key={b.id}>
                  <a className="book" href={`#/read/${mine[0].id}`} style={{ '--cover': b.colour } as React.CSSProperties}>
                    <img src={pageFile(mine[0]).replace('.jpg', '-s.jpg')} alt="" />
                    <span className="label"><small>{b.subject}</small><strong>{b.title}</strong><small>{b.author}, {b.year}</small></span>
                  </a>
                  <ul>{mine.map((l) => <li key={l.id}><a href={`#/lesson/${l.id}`}>{l.title}</a> <span className="muted">{placeOf(l).replace(/^Page/, 'page')}</span></li>)}</ul>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}

export function Saved() {
  const { saved } = useProgress()
  const mine = LESSONS.filter((l) => saved.includes(l.id))
  return (
    <div className="library">
      <h1 tabIndex={-1}>Saved lessons</h1>
      {mine.length ? (
        <><p className="lead">Kept on this device.</p><div className="cards">{mine.map((l) => <LessonCard key={l.id} lesson={l} />)}</div></>
      ) : (
        <><p className="lead">Nothing saved yet. Press Save in any lesson to keep it here.</p><a className="btn" href="#/library">Open the library</a></>
      )}
    </div>
  )
}

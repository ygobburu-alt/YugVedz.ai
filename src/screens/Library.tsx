import { useState } from 'react'
import NextNote from '../components/NextNote'
import { PAGES } from '../content/pages'
import { clearPages, savedPages } from '../lib/cache'

export default function Library() {
  const [saved, setSaved] = useState(savedPages)
  return (
    <div className="library">
      <h1 tabIndex={-1}>Choose a page</h1>
      <p className="lead">Three sample books to try.</p>
      <NextNote>Pick a book. You will see its page, and nothing is scanned until you press the button.</NextNote>
      <ul className="shelf">
        {PAGES.map((p) => (
          <li key={p.id}>
            <a className="book" href={`#/scan/${p.id}`}>
              <span className="label">
                <span className="line"><small>Subject</small>{p.subject}</span>
                <span className="line title"><small>Page {p.pageNo}</small>{p.title}</span>
              </span>
            </a>
            <p className="muted">{saved.includes(p.id) ? '✓ Saved. Opens at once.' : 'Not scanned yet'}</p>
          </li>
        ))}
      </ul>
      {saved.length > 0 && (
        <button className="btn quiet small" onClick={() => { clearPages(); setSaved([]) }}>Clear saved pages</button>
      )}
    </div>
  )
}

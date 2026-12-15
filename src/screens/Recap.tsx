import { PAGES, type Page } from '../content/pages'

export default function Recap({ page }: { page: Page }) {
  const next = PAGES[(PAGES.indexOf(page) + 1) % PAGES.length]
  return (
    <div className="recap">
      <h1 tabIndex={-1}>You finished “{page.title}”</h1>
      <div className="sheet">
        <h2>What this page taught</h2>
        <ul>{page.recap.map((r) => <li key={r}>{r}</li>)}</ul>
      </div>
      <div className="row onward">
        <a className="btn big" href={`#/scan/${next.id}`}>Next: {next.title}</a>
        <a className="btn quiet" href={`#/lesson/${page.id}`}>Go back to this page</a>
        <a className="btn quiet" href="#/library">All books</a>
      </div>
    </div>
  )
}

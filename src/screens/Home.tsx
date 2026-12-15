import LessonCard from '../components/LessonCard'
import SearchBox from '../components/SearchBox'
import { LESSONS, getLesson } from '../content/lessons'
import { ModeSwitches } from '../support/SupportPanel'
import { useSupport } from '../support/SupportContext'

export default function Home() {
  const { still, s } = useSupport()
  // The film is about 12 MB, so it only starts by itself when motion is welcome and data is not being saved.
  const saving = !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  const quiet = still || s.lite || saving
  return (
    <div className="home">
      <section className="hero">
        <div>
          <h1 tabIndex={-1}>Your textbook, moving.</h1>
          <p className="lead">Point your camera at a page. The printed figure starts to move, right there on the paper, and a tutor explains it in English or Hindi.</p>
          <div className="row">
            <a className="btn big" href="#/scan">Scan a page</a>
            <a className="btn big quiet" href="#/play/lens3">Play with your hands</a>
          </div>
          <p className="muted">Free for students. Nothing to install, and no account.</p>
        </div>
        <div className="phone">
          <video key={String(quiet)} src="media/light.mp4" poster="media/light.jpg" controls playsInline muted={!quiet} loop autoPlay={!quiet} preload={quiet ? 'none' : 'metadata'} aria-label="A printed prism diagram in a 1910 physics book comes to life: sunlight enters, bends, and spreads into colours." />
        </div>
      </section>

      <section aria-labelledby="pages">
        <div className="head"><h2 id="pages">Pages you can open now</h2><a href="#/library">See the library</a></div>
        <div className="cards">{[getLesson('lens3')!, ...LESSONS.filter((l) => l.book !== 'lens')].map((l) => <LessonCard key={l.id} lesson={l} />)}</div>
      </section>

      <section className="two" aria-labelledby="words">
        <div>
          <h2 id="words">Search the way you speak</h2>
          <p>Type in English, in Hindi, or in Hindi with English letters. Small spelling slips are fine.</p>
        </div>
        <div>
          <SearchBox />
          <p className="tries">Try: <a href="#/library/dil%20kaise%20dhadakta%20hai">dil kaise dhadakta hai</a>, <a href={`#/library/${encodeURIComponent('इंद्रधनुष')}`} lang="hi">इंद्रधनुष</a>, <a href="#/library/pendulm">pendulm</a></p>
        </div>
      </section>

      <section aria-labelledby="how">
        <h2 id="how">Set it up the way you learn</h2>
        <p className="muted">Turn on anything that helps. The whole app changes at once, and you can change it again from any screen.</p>
        <ModeSwitches />
      </section>

      <section className="two" aria-labelledby="teach">
        <div>
          <h2 id="teach">For teachers and app makers</h2>
          <p>Show a page as a class film, or put a live page inside your own website with one line.</p>
        </div>
        <div className="row"><a className="btn quiet" href="#/teach">Class films</a><a className="btn quiet" href="#/teach/api">Embed and data</a></div>
      </section>

      <footer className="foot">
        <p>YugVedz.ai is an early version. Camera recognition covers the pages in its own library, and tutor answers are written in advance. Pages come from public-domain books on the Internet Archive.</p>
      </footer>
    </div>
  )
}

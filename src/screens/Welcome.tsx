import Sketch from '../components/Sketch'
import { ModeSwitches } from '../support/SupportPanel'

const RAYS = ['#e2493f', '#e8862a', '#c9a400', '#2f9e57', '#2f77d0', '#7c4bd0']

export default function Welcome() {
  return (
    <div className="welcome">
      <section className="hero">
        <div>
          <h1 tabIndex={-1}>Open your textbook. Bring the page to life.</h1>
          <p className="lead">Scan a page you are studying. Move its pictures, ask it questions, and see what changes.</p>
          <a className="btn big" href="#/library">Choose a page</a>
        </div>
        <div className="herofig" aria-hidden="true">
          <Sketch id="prism" />
          <svg viewBox="0 0 200 120" className="heroray">
            {RAYS.map((c, i) => <path key={c} d={`M124 60 L192 ${70 + i * 6}`} stroke={c} />)}
          </svg>
          <p>Fig. 1. White light entering a glass prism</p>
        </div>
      </section>
      <section aria-labelledby="how">
        <h2 id="how">How do you like to learn?</h2>
        <p className="muted">Turn on anything that helps, or nothing at all. You can change it later from Learning support.</p>
        <ModeSwitches />
      </section>
    </div>
  )
}

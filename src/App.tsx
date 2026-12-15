import { useEffect, useRef, useState } from 'react'
import { getPage } from './content/pages'
import Lesson from './screens/Lesson'
import Library from './screens/Library'
import Quiz from './screens/Quiz'
import Recap from './screens/Recap'
import Scan from './screens/Scan'
import Welcome from './screens/Welcome'
import SupportPanel from './support/SupportPanel'

function useHash() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const on = () => setHash(location.hash)
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return hash
}

export default function App() {
  const hash = useHash()
  const [panel, setPanel] = useState(false)
  const [, screen = '', id = ''] = hash.split('/')
  const page = getPage(id)
  const shown = useRef(hash)

  // Move focus to the new screen's heading so keyboard and screen-reader users keep their place.
  useEffect(() => {
    if (shown.current === hash) return
    shown.current = hash
    scrollTo(0, 0)
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
  }, [hash])

  const view = () => {
    if (screen === 'library') return <Library />
    if (page && screen === 'scan') return <Scan key={id} page={page} />
    if (page && screen === 'lesson') return <Lesson key={id} page={page} />
    if (page && screen === 'quiz') return <Quiz key={id} page={page} />
    if (page && screen === 'recap') return <Recap page={page} />
    return <Welcome />
  }

  return (
    <>
      <header className="top">
        <a className="brand" href="#/">Living Textbook</a>
        <span className="proto">Prototype</span>
        <nav aria-label="Main">
          <a href="#/library">My books</a>
          <button className="btn small" aria-haspopup="dialog" onClick={() => setPanel(true)}>Learning support</button>
        </nav>
      </header>
      <main>{view()}</main>
      <SupportPanel open={panel} onClose={() => setPanel(false)} />
    </>
  )
}

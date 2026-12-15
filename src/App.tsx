import { useEffect, useRef, useState } from 'react'
import { Icon } from './components/icons'
import { getLesson } from './content/lessons'
import Home from './screens/Home'
import Library, { Saved } from './screens/Library'
import Player from './screens/Player'
import Reader from './screens/Reader'
import Teach from './screens/Teach'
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

const decode = (s: string) => { try { return decodeURIComponent(s) } catch { return s } }
const NAV = [['home', '', 'Home'], ['page', 'library', 'Library'], ['camera', 'scan', 'Scan'], ['save', 'saved', 'Saved'], ['teach', 'teach', 'Teachers']] as const

export default function App() {
  const hash = useHash()
  const [panel, setPanel] = useState(false)
  const [, screen = '', arg = ''] = hash.split('/')
  const lesson = getLesson(arg)
  const shown = useRef(hash)

  // Move focus to the new screen's heading so keyboard and screen-reader users keep their place.
  useEffect(() => {
    document.title = `${document.querySelector('main h1')?.textContent ?? 'Learn'} | YugVedz.ai`
    if (shown.current === hash) return
    shown.current = hash
    scrollTo(0, 0)
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
  }, [hash])

  const support = () => setPanel(true)
  const ar =
    screen === 'scan' ? <Player key="scan" source="camera" onSupport={support} />
    : lesson && screen === 'camera' ? <Player key={hash} source="camera" start={lesson} onSupport={support} />
    : lesson && screen === 'play' ? <Player key={hash} source="camera" start={lesson} play onSupport={support} />
    : lesson && screen === 'lesson' ? <Player key={hash} source="book" start={lesson} onSupport={support} />
    : lesson && screen === 'embed' ? <Player key={hash} source="book" start={lesson} onSupport={support} embed />
    : null

  return (
    <>
      {ar ? <main className="full">{ar}</main> : (
        <>
          <header className="top">
            <a className="brand" href="#/"><b>YugVedz</b>.ai</a>
            <nav aria-label="Main">
              {NAV.map(([icon, to, name]) => <a key={to} href={`#/${to}`} aria-current={screen === to ? 'page' : undefined}><Icon name={icon} /><span>{name}</span></a>)}
            </nav>
            <button className="btn quiet small" aria-haspopup="dialog" onClick={support}><Icon name="person" /> Learning support</button>
          </header>
          <main className="page">
            {screen === 'library' ? <Library query={decode(arg)} />
              : screen === 'saved' ? <Saved />
              : screen === 'teach' ? <Teach tab={arg} />
              : screen === 'read' && lesson ? <Reader key={lesson.spread} lesson={lesson} />
              : <Home />}
          </main>
        </>
      )}
      <SupportPanel open={panel} onClose={() => setPanel(false)} />
    </>
  )
}

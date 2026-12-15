import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_WHATIF, type Frame } from '../ar/figures'
import { CameraStage, type CameraNote, type HandNote } from '../ar/camera'
import { DeskStage, FlatStage, type Grips, type Live } from '../ar/stages'
import { Icon, type IconName } from '../components/icons'
import Quiz from '../components/Quiz'
import Tutor from '../components/Tutor'
import WhatIf from '../components/WhatIf'
import { FILM, type SceneId } from '../content/film'
import { getLesson, pageFile, placeOf, type Lesson } from '../content/lessons'
import { isLens, lensWords } from '../lib/lens'
import { mark, toggleSaved, useProgress } from '../lib/saved'
import { useSpeech } from '../lib/speech'
import { useSupport } from '../support/SupportContext'

type Sheet = 'ask' | 'try' | 'quiz' | null
const SHEETS = { ask: 'Ask', try: 'What if…', quiz: 'Quick quiz' }
const SEARCH_SECONDS = 2.8

export default function Player({ start, source, play = false, onSupport, embed = false }: { start?: Lesson; source: 'book' | 'camera'; /** Begin with the model over the camera, ready for hands. */ play?: boolean; onSupport: () => void; embed?: boolean }) {
  const { s, still, flat } = useSupport()
  const { speak, stop } = useSpeech()
  const progress = useProgress()
  const [lesson, setLesson] = useState<Lesson | null>(start ?? null)
  const [found, setFound] = useState(play)
  const [step, setStep] = useState(0)
  const [path, setPath] = useState<SceneId[]>(['ride'])
  const [playing, setPlaying] = useState(!s.calm)
  const [ended, setEnded] = useState(false)
  const [sheet, setSheet] = useState<Sheet>(null)
  const [desk, setDesk] = useState(play)
  const [hands, setHands] = useState<HandNote>('off')
  /** The student has moved something in the model, so the lesson waits. */
  const [moved, setMoved] = useState(false)
  const [rest, setRest] = useState(false)
  const [what, setWhat] = useState(DEFAULT_WHATIF[start?.id ?? 'light'])
  const [note, setNote] = useState<CameraNote>('starting')
  const [no3d, setNo3d] = useState(false)
  const hand = useRef({ turn: -0.4, size: 1 })
  const grips = useRef<Grips | null>(null)
  const clock = useRef({ t: 0, clock: 0, look: 0 })
  const sheetHead = useRef<HTMLHeadingElement>(null)
  const caption = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLElement | null>(null)

  const film = lesson?.id === 'croc'
  const sceneId = path[path.length - 1]
  const scene = FILM[sceneId]
  const steps = lesson?.steps ?? []
  const total = film ? 5 : steps.length
  const index = film ? path.length - 1 : step
  const now = film ? scene : steps[step]
  const hi = s.lang === 'hi'
  const camera = source === 'camera'
  const use2d = flat || no3d
  const onDesk = desk && !use2d

  // What the stages read on every frame.
  const live = useRef<Live>(null!)
  const held = sheet === 'ask' || sheet === 'quiz' || rest || (!playing && !ended && sheet !== 'try' && !desk && !moved)
  const makeFrame = (dt: number): Frame => {
    const c = clock.current
    if (!found) c.look = Math.min(1, c.look + dt / SEARCH_SECONDS)
    else if (!held) { c.t += dt; c.clock += dt }
    return { step, t: c.t, clock: c.clock, still, safe: s.colour, whatIf: { ...what, on: (sheet === 'try' || moved) && !film }, place: film ? scene.place : undefined }
  }
  live.current = {
    frame: makeFrame,
    view: !found ? 'search' : onDesk ? 'desk' : 'page',
    model: !!steps[step]?.model && sheet !== 'try',
    look: clock.current.look,
  }
  useEffect(() => { clock.current.t = 0 }, [step, sceneId, lesson])
  const slide = (value: number) => { setWhat((w) => (w.value === value ? w : { ...w, value })); setMoved(true) }
  const settle = () => { setMoved(false); if (lesson) setWhat(DEFAULT_WHATIF[lesson.id]) }

  // The practice book is "found" after a short look; the camera reports its own matches.
  useEffect(() => {
    if (camera || found) return
    const t = setTimeout(() => setFound(true), still || use2d ? 300 : SEARCH_SECONDS * 1000)
    return () => clearTimeout(t)
  }, [camera, found, still, use2d])
  useEffect(() => { if (found && lesson) mark('seen', lesson.id) }, [found, lesson])

  const advance = useCallback(() => {
    if (film) {
      const next = FILM[sceneId].next
      if (next.length === 1) setPath((p) => [...p, next[0].to])
      else if (!next.length) setEnded(true)
    } else if (step + 1 < total) setStep(step + 1)
    else setEnded(true)
  }, [film, sceneId, step, total])

  const manual = s.calm || s.focus
  const line = now ? (hi ? now.hi : now.say) : ''
  useEffect(() => {
    if (!found || !playing || ended || sheet || rest || moved || !line) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const after = (ms: number) => { if (!manual) timer = setTimeout(advance, ms) }
    const reading = 2600 + line.length * 62
    if (s.sound) speak(line, s.lang, (ok) => after(ok ? 900 : reading))
    else after(reading)
    return () => { stop(); clearTimeout(timer) }
  }, [found, playing, ended, sheet, rest, moved, line, manual, advance, s.sound, s.lang, speak, stop])

  const jump = (i: number) => {
    setEnded(false)
    if (film) setPath(path.slice(0, i + 1))
    else setStep(i)
  }
  const forward = () => {
    if (index + 1 >= total && !film) return setEnded(true)
    setEnded(false)
    advance()
  }
  const open = (x: Sheet) => {
    opener.current = document.activeElement as HTMLElement
    setSheet(x === sheet ? null : x)
    requestAnimationFrame(() => sheetHead.current?.focus())
  }
  const close = () => {
    setSheet(null)
    requestAnimationFrame(() => opener.current?.focus())
  }
  useEffect(() => {
    if (!sheet) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && close()
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [sheet])

  const restart = () => { setEnded(false); setPlaying(true); setStep(0); setPath(['ride']) }
  const choices = film && scene.next.length > 1 ? scene.next : []
  const showActions = found && (!s.focus || ended)
  const isSaved = !!lesson && progress.saved.includes(lesson.id)

  const action = (icon: IconName, label: string, on: boolean | undefined, click: () => void) => (
    <button className="act" aria-pressed={on} onClick={click}><Icon name={icon} />{label}</button>
  )

  const status = onDesk ? '' : camera
    ? { starting: 'Starting the camera…', searching: lesson ? `Point at ${placeOf(lesson).replace(/^Page/, 'page')} and fill the frame` : 'Fit a library page in the frame', tracking: '', lost: 'Point back at the page to carry on', unavailable: '' }[note]
    : !found ? (clock.current.look > 0.9 ? 'Page found' : 'Looking for the page…') : ''

  return (
    <div className={`player ${sheet ? 'with-sheet' : ''} ${use2d && !camera ? 'is-flat' : ''}`}>
      <div className="view">
        {camera && note !== 'unavailable' && (
          <CameraStage lesson={lesson} only={start?.spread} live={live} playing={onDesk} grips={grips} onHands={setHands} onSlide={slide}
            onFound={(id) => {
              // Keep the lesson that is being read, asked about or changed.
              if (id === lesson?.id || (lesson && (sheet || moved))) return
              setLesson(getLesson(id)!); setWhat(DEFAULT_WHATIF[id]); setStep(0); setPath(['ride']); setEnded(false); setMoved(false)
            }}
            onNote={(n) => { setNote(n); if (n === 'tracking') setFound(true) }} />
        )}
        {lesson && !camera && (use2d ? <FlatStage lesson={lesson} live={live} /> : <DeskStage lesson={lesson} live={live} hand={hand} onSlide={slide} onFail={() => setNo3d(true)} />)}
        {lesson && camera && onDesk && note !== 'unavailable' && <DeskStage lesson={lesson} live={live} hand={hand} grips={grips} onSlide={slide} clear onFail={() => { setNo3d(true); setDesk(false) }} />}
        {camera && note === 'unavailable' && (
          <div className="nocam">
            <h1 tabIndex={-1}>The camera is not available</h1>
            <p>Allow camera access in your browser, or use a practice book instead. Everything else works the same.</p>
            <div className="row centre">
              <a className="btn" href={lesson ? `#/lesson/${lesson.id}` : '#/library'}>Use a practice book</a>
            </div>
          </div>
        )}

        <header className="hud">
          {!embed && <a className="round" href={lesson && !camera ? `#/read/${lesson.id}` : '#/library'} aria-label="Leave the lesson"><Icon name="back" /></a>}
          <h1 className="pill" tabIndex={-1}>{lesson ? lesson.title : 'Scan a page'}</h1>
          <span className="gap" />
          {lesson && !embed && (
            <a className="round" href={camera ? `#/lesson/${lesson.id}` : `#/camera/${lesson.id}`} aria-label={camera ? 'Use the practice book' : 'Use my camera and my own book'}><Icon name={camera ? 'page' : 'camera'} /></a>
          )}
          <button className="round" onClick={onSupport} aria-label="Learning support" aria-haspopup="dialog"><Icon name="person" /></button>
        </header>

        {status && note !== 'unavailable' && <p className="looking" role="status">{status}</p>}
        {camera && !lesson && note === 'searching' && <p className="tip">No printed copy? Open a page from the <a href="#/library">library</a> on another screen and point your camera at it.</p>}
        {onDesk && note !== 'unavailable' && (
          <p className="tip" role="status">
            {!camera ? <>Drag to turn it.{lesson && isLens(lesson.id) && ' Drag the candle to move it.'} {!embed && lesson && <a href={`#/play/${lesson.id}`}>Use your hands on camera</a>}</>
              : hands === 'loading' || hands === 'off' ? 'Getting hand tracking ready. You can drag with a finger or mouse now.'
              : hands === 'failed' ? 'Hand tracking could not start. Drag with a finger or mouse instead.'
              : hands === 'ready' ? 'Hold up your hand so the camera can see it.'
              : lesson && isLens(lesson.id) ? 'Pinch the candle to slide it. Pinch elsewhere to turn. Use two hands to resize.' : 'Pinch in the air to turn it. Use two hands to resize.'}
          </p>
        )}
        {camera && !onDesk && note === 'tracking' && !moved && lesson && isLens(lesson.id) && lesson.id !== 'lensrule' && <p className="tip">Drag the candle along the line.</p>}

        {lesson && found && now && !(camera && note === 'unavailable') && (
          <div className="dock">
            <div className="caption" ref={caption} hidden={sheet === 'try'}>
              {rest ? (
                <>
                  <p><strong>You are on a break.</strong> Look away from the screen, stretch, or drink some water. Your place is kept.</p>
                  <button className="btn" onClick={() => setRest(false)}>I am ready</button>
                </>
              ) : moved && lesson && isLens(lesson.id) ? (
                <>
                  <div className="say" aria-live="polite">
                    <h2>Object at {(what.value / 100).toFixed(1)} F</h2>
                    <p>{lensWords(what.value / 100).replace(/^./, (c) => c.toUpperCase())}.</p>
                  </div>
                  <button className="btn quiet small" onClick={settle}>Back to the lesson</button>
                </>
              ) : (
                <>
                  <div className="say" aria-live={s.sound ? 'off' : 'polite'}>
                    {ended ? (
                      <><h2>That is the whole {lesson.where ? 'diagram' : 'page'}</h2><p>Try changing something, ask a question, or check what you know.</p></>
                    ) : (
                      <>
                        {!film && <h2>{steps[step].title}</h2>}
                        <p lang={s.lang}>{line}</p>
                        {film && s.calm && <p className="feel"><strong>How they feel:</strong> {scene.feel}</p>}
                        {film && scene.ask && <p className="q">{scene.ask}</p>}
                      </>
                    )}
                  </div>
                  {!ended && choices.length > 0 && (
                    <div className="row">{choices.map((c) => <button key={c.to} className="btn" onClick={() => setPath([...path, c.to])}>{c.label}</button>)}</div>
                  )}
                  {ended && <div className="row"><button className="btn" onClick={() => open('quiz')}>Try three questions</button><button className="btn quiet" onClick={restart}>Watch again</button></div>}
                  {s.calm && !ended && <p className="fine">{index + 1 < total ? (film ? 'Next: the story waits until you press Next or choose.' : `Next: ${steps[step + 1]?.title}. It waits until you press Next.`) : 'This is the last part.'}</p>}
                  {!ended && (
                    <div className="transport">
                      <button className="round plain" onClick={() => jump(index - 1)} disabled={index === 0} aria-label="Previous"><Icon name="prev" /></button>
                      <button className="round solid" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'}><Icon name={playing ? 'pause' : 'play'} /></button>
                      <span className="dots" role="img" aria-label={`Part ${index + 1} of ${total}`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i === index ? 'on' : i < index ? 'past' : ''} />)}</span>
                      {s.focus && <button className="btn quiet small" onClick={() => setRest(true)}>Break</button>}
                      <button className="round plain" onClick={forward} disabled={choices.length > 0} aria-label="Next"><Icon name="next" /></button>
                    </div>
                  )}
                </>
              )}
            </div>
            {showActions && (
              <div className="acts">
                {action('ask', film ? 'Talk to Monkey' : 'Ask', sheet === 'ask', () => open('ask'))}
                {lesson.id !== 'lensrule' && action('slider', 'What if', sheet === 'try', () => open('try'))}
                {action('quiz', 'Quiz', sheet === 'quiz', () => open('quiz'))}
                {!use2d && action(onDesk ? 'page' : 'cube', onDesk ? 'On the page' : camera ? 'Play by hand' : 'On my desk', undefined, () => { setDesk(!desk); settle() })}
                {!embed && action('save', isSaved ? 'Saved' : 'Save', isSaved, () => toggleSaved(lesson.id))}
              </div>
            )}
          </div>
        )}
      </div>

      {sheet && lesson && (
        <section className="sheet" aria-labelledby="sheet-title">
          <header>
            <h2 id="sheet-title" ref={sheetHead} tabIndex={-1}>{sheet === 'ask' && film ? 'Talk to Monkey' : SHEETS[sheet]}</h2>
            <button className="round plain" onClick={close} aria-label="Close"><Icon name="close" /></button>
          </header>
          {sheet === 'ask' && <Tutor lesson={lesson} />}
          {sheet === 'try' && <WhatIf lesson={lesson} value={what} onChange={setWhat} onScene={(p) => { setPath(p); setEnded(false); setPlaying(true); setSheet(null) }} />}
          {sheet === 'quiz' && <Quiz lesson={lesson} onClose={close} />}
        </section>
      )}
      {lesson && <link rel="prefetch" href={pageFile(lesson)} />}
    </div>
  )
}

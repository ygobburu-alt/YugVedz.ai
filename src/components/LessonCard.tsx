import { getBook, pageFile, placeOf, type Lesson } from '../content/lessons'
import { useProgress } from '../lib/saved'

/** A lesson shown by its real printed figure. */
export default function LessonCard({ lesson }: { lesson: Lesson }) {
  const { seen, done } = useProgress()
  const [x, y, w, h] = lesson.fig
  const H = lesson.height
  // Show a 4:3 window of the page centred on the figure.
  const vw = Math.min(1000, Math.max(w, (h * 4) / 3) + 40)
  const vh = (vw * 3) / 4
  const vx = Math.min(1000 - vw, Math.max(0, x + w / 2 - vw / 2))
  const vy = Math.min(H - vh, Math.max(0, y + h / 2 - vh / 2))
  return (
    <a className="card" href={`#/lesson/${lesson.id}`}>
      <span className="crop"><img src={pageFile(lesson)} alt="" loading="lazy" style={{ width: `${100000 / vw}%`, left: `${(-vx / vw) * 100}%`, top: `${(-vy / vh) * 100}%` }} /></span>
      <span className="txt">
        <strong>{lesson.title}</strong>
        <span className="muted">{getBook(lesson.book).subject}, {placeOf(lesson).replace(/^Page/, 'page')}{done.includes(lesson.id) ? '. Finished' : seen.includes(lesson.id) ? '. Opened' : ''}</span>
      </span>
    </a>
  )
}

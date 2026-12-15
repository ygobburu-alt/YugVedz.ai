// Writes the read-only lesson data served at api/v1. Runs before every build.
import { mkdirSync, writeFileSync } from 'node:fs'
import { BOOKS, LESSONS, pageFile } from '../src/content/lessons.ts'

const dir = new URL('../public/api/v1/', import.meta.url)
mkdirSync(new URL('lessons/', dir), { recursive: true })
const brief = (l: (typeof LESSONS)[number]) => {
  const { colour: _, ...book } = BOOKS.find((b) => b.id === l.book)!
  const [x, y, width, height] = l.fig
  return { id: l.id, title: l.title, summary: l.summary, book, page: { number: l.pageNo[l.side], image: pageFile(l), width: 1000, height: l.height }, figure: { name: l.figName, x, y, width, height } }
}
writeFileSync(new URL('lessons.json', dir), JSON.stringify({ lessons: LESSONS.map(brief) }, null, 2))
for (const l of LESSONS)
  writeFileSync(new URL(`lessons/${l.id}.json`, dir), JSON.stringify({
    ...brief(l),
    steps: l.steps.map((s) => ({ title: s.title, en: s.say, hi: s.hi })),
    questions: l.qas.map((q) => ({ en: { question: q.q, answer: q.a }, hi: { question: q.hi.q, answer: q.hi.a }, source: q.cite })),
    quiz: l.quiz, recap: l.recap,
  }, null, 2))

import { useState, type FormEvent } from 'react'
import { go } from '../lib/go'
import { Icon } from './icons'

export default function SearchBox({ value = '' }: { value?: string }) {
  const [q, setQ] = useState(value)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    go(q.trim() ? `/library/${encodeURIComponent(q.trim())}` : '/library')
  }
  return (
    <form className="search" role="search" onSubmit={submit}>
      <label className="sr" htmlFor="q">Search lessons</label>
      <input id="q" type="search" placeholder="Try “roshni kyon mudti hai”" value={q} onChange={(e) => setQ(e.target.value)} />
      <button aria-label="Search"><Icon name="search" /></button>
    </form>
  )
}

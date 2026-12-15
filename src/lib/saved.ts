import { useSyncExternalStore } from 'react'
import type { LessonId } from '../content/lessons'
import { load, save } from './storage'

type Progress = { saved: LessonId[]; seen: LessonId[]; done: LessonId[] }
let state: Progress = { saved: [], seen: [], done: [], ...load<Partial<Progress>>('yv-progress', {}) }
const listeners = new Set<() => void>()

function update(next: Progress) {
  state = next
  save('yv-progress', next)
  listeners.forEach((f) => f())
}
export const mark = (key: 'seen' | 'done', id: LessonId) => {
  if (!state[key].includes(id)) update({ ...state, [key]: [...state[key], id] })
}
export const toggleSaved = (id: LessonId) =>
  update({ ...state, saved: state.saved.includes(id) ? state.saved.filter((x) => x !== id) : [...state.saved, id] })

export const useProgress = () =>
  useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f) }, () => state)

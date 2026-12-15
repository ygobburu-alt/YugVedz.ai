// Stands in for the shared page store (Firestore in the pitch).
import { load, save } from './storage'

const KEY = 'lt-pages'

export const savedPages = () => load<string[]>(KEY, [])
export const isSaved = (id: string) => savedPages().includes(id)
export const savePage = (id: string) => save(KEY, [...new Set([...savedPages(), id])])
export const clearPages = () => save(KEY, [])

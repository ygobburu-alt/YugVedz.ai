import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { load, save } from '../lib/storage'
import { hasWebGL } from '../lib/webgl'

export type Mode = 'reading' | 'focus' | 'calm' | 'numbers' | 'colour' | 'vision'

export type Settings = Record<Mode, boolean> & {
  textScale: number
  lang: 'en' | 'hi'
  sound: boolean
  lessMotion: boolean
  lite: boolean
}

const DEFAULTS: Settings = {
  reading: false,
  focus: false,
  calm: false,
  numbers: false,
  colour: false,
  vision: false,
  textScale: 1,
  lang: 'en',
  sound: true,
  lessMotion: false,
  lite: false,
}

export const MODES: { id: Mode; name: string; what: string }[] = [
  { id: 'reading', name: 'Easier reading', what: 'More space, shorter lines, tinted paper, and the sentence being read is marked.' },
  { id: 'focus', name: 'One thing at a time', what: 'One step on screen, clear progress, and breaks when you want them.' },
  { id: 'calm', name: 'Calm and predictable', what: 'Nothing moves or opens by itself. You are told what happens next.' },
  { id: 'numbers', name: 'Numbers made visual', what: 'Amounts are drawn as bars and explained in words.' },
  { id: 'colour', name: 'Colour-safe', what: 'Colours that stay distinct, with labels and patterns as well.' },
  { id: 'vision', name: 'Easier to see', what: 'Bigger text, strong contrast and bold captions.' },
]

type Ctx = {
  s: Settings
  set: (patch: Partial<Settings>) => void
  reset: () => void
  still: boolean
  flat: boolean
  systemStill: boolean
}

const SupportContext = createContext<Ctx | null>(null)

export function SupportProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Settings>(() => ({ ...DEFAULTS, ...load<Partial<Settings>>('yv-support', {}) }))
  const [systemStill, setSystemStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setSystemStill(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])

  const still = s.calm || s.lessMotion || systemStill
  const flat = s.lite || !hasWebGL()

  useEffect(() => {
    save('yv-support', s)
    const root = document.documentElement
    for (const m of MODES) root.toggleAttribute(`data-${m.id}`, s[m.id])
    root.toggleAttribute('data-still', still)
    root.style.fontSize = `${s.textScale * (s.vision ? 118 : 100)}%`
  }, [s, still])

  const value = useMemo(
    () => ({
      s,
      still,
      flat,
      systemStill,
      set: (patch: Partial<Settings>) => setS((old) => ({ ...old, ...patch })),
      reset: () => setS(DEFAULTS),
    }),
    [s, still, flat, systemStill],
  )
  return <SupportContext.Provider value={value}>{children}</SupportContext.Provider>
}

export function useSupport() {
  const ctx = useContext(SupportContext)
  if (!ctx) throw new Error('useSupport must be used inside SupportProvider')
  return ctx
}

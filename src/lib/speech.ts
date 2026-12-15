import { useCallback, useEffect, useRef, useState } from 'react'

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Reads text aloud. `onEnd` runs with true when finished, or false when the browser could not speak. */
export function useSpeech() {
  const [speaking, setSpeaking] = useState(false)
  const run = useRef(0)

  const stop = useCallback(() => {
    run.current++
    if (canSpeak) speechSynthesis.cancel()
    setSpeaking(false)
  }, [])

  const speak = useCallback((text: string, lang: 'en' | 'hi', onEnd?: (ok: boolean) => void) => {
    stop()
    if (!canSpeak) return onEnd?.(false)
    const id = run.current
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'
    u.rate = 0.95
    const voice = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-') === u.lang)
    if (voice) u.voice = voice
    const done = (ok: boolean) => {
      if (id !== run.current) return
      run.current++
      setSpeaking(false)
      onEnd?.(ok)
    }
    u.onend = () => done(true)
    u.onerror = () => done(false)
    setSpeaking(true)
    speechSynthesis.speak(u)
  }, [stop])

  useEffect(() => stop, [stop])
  return { speak, stop, speaking }
}

type Recogniser = {
  lang: string
  interimResults: boolean
  start: () => void
  abort: () => void
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onerror: () => void
  onend: () => void
}
const Recognition = typeof window !== 'undefined'
  ? ((window as unknown as Record<string, new () => Recogniser>).SpeechRecognition ?? (window as unknown as Record<string, new () => Recogniser>).webkitSpeechRecognition)
  : undefined
export const canListen = !!Recognition

/** Turns one spoken question into text with the browser's own speech service. */
export function useListen(onText: (text: string) => void) {
  const [state, setState] = useState<'idle' | 'listening' | 'failed'>('idle')
  const rec = useRef<Recogniser | null>(null)
  const listen = (lang: 'en' | 'hi') => {
    if (!Recognition) return
    rec.current?.abort()
    const r = new Recognition()
    r.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'
    r.interimResults = false
    r.onresult = (e) => { setState('idle'); onText(e.results[0][0].transcript) }
    r.onerror = () => setState('failed')
    r.onend = () => setState((s) => (s === 'listening' ? 'idle' : s))
    rec.current = r
    setState('listening')
    r.start()
  }
  useEffect(() => () => rec.current?.abort(), [])
  return { listen, state, cancel: () => { rec.current?.abort(); setState('idle') } }
}

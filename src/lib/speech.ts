import { useCallback, useEffect, useRef, useState } from 'react'

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Speaks sentences one by one so the current one can be highlighted. */
export function useSpeech() {
  const [current, setCurrent] = useState(-1)
  const run = useRef(0)

  const stop = useCallback(() => {
    run.current++
    if (canSpeak) speechSynthesis.cancel()
    setCurrent(-1)
  }, [])

  const speak = useCallback(
    (sentences: string[], lang = 'en-IN') => {
      if (!canSpeak) return
      stop()
      const id = run.current
      const next = (i: number) => {
        if (id !== run.current) return
        if (i >= sentences.length) return setCurrent(-1)
        setCurrent(i)
        const u = new SpeechSynthesisUtterance(sentences[i])
        u.lang = lang
        u.rate = 0.95
        u.onend = () => next(i + 1)
        u.onerror = () => id === run.current && setCurrent(-1)
        speechSynthesis.speak(u)
      }
      next(0)
    },
    [stop],
  )

  useEffect(() => stop, [stop])
  return { speak, stop, current, speaking: current >= 0 }
}

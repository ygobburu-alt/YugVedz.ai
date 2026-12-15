import { useEffect, useRef, useState } from 'react'

export type CameraState = 'off' | 'starting' | 'on' | 'unavailable'

export function useCamera(active: boolean) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<CameraState>('off')
  /** True for a camera that faces away from the user. Laptops do not say, so they count as facing the user. */
  const [rear, setRear] = useState(false)

  useEffect(() => {
    if (!active) {
      setState('off')
      return
    }
    let stream: MediaStream | undefined
    let cancelled = false
    setState('starting')
    ;(async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        })
        if (cancelled) return s.getTracks().forEach((t) => t.stop())
        stream = s
        setRear(s.getVideoTracks()[0]?.getSettings().facingMode === 'environment')
        if (videoRef.current) {
          videoRef.current.srcObject = s
          await videoRef.current.play()
        }
        if (!cancelled) setState('on')
      } catch {
        if (!cancelled) setState('unavailable')
      }
    })()
    return () => {
      cancelled = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [active])

  return { videoRef, state, rear }
}

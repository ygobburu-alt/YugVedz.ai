import type { ReactNode } from 'react'
import { useSupport } from '../support/SupportContext'

/** Says what is coming. Only shown in Calm and predictable. */
export default function NextNote({ children }: { children: ReactNode }) {
  const { s } = useSupport()
  if (!s.calm) return null
  return <p className="nextnote"><strong>What happens next:</strong> {children}</p>
}

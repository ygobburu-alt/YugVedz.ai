import { useSupport } from '../support/SupportContext'

type Props = {
  label: string
  value: number
  unit: string
  max: number
  /** A familiar amount to compare with, drawn under the value. */
  compare: { label: string; value: number }
  words: string
  digits?: number
}

/** A number on its own, or a bar with a comparison when Numbers made visual is on. */
export default function Measure({ label, value, unit, max, compare, words, digits = 0 }: Props) {
  const { s } = useSupport()
  const shown = value.toFixed(digits)
  if (!s.numbers)
    return (
      <p className="measure">
        <span>{label}</span> <strong>{shown}{unit}</strong>
      </p>
    )
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`
  return (
    <div className="measure bars">
      <p><span>{label}</span> <strong>{shown}{unit}</strong></p>
      <div className="bar" aria-hidden="true"><i style={{ width: pct(value) }} /></div>
      <p className="cmp">{compare.label}: {compare.value}{unit}</p>
      <div className="bar ref" aria-hidden="true"><i style={{ width: pct(compare.value) }} /></div>
      <p className="words">{words}</p>
    </div>
  )
}

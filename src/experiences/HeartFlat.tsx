import type { ReactNode } from 'react'
import { PARTS, type HeartViewProps } from './heartParts'

const tube = { fill: 'none', strokeWidth: 20, strokeLinecap: 'round' as const }

/** 2D heart for Lite mode and devices without WebGL. */
export default function HeartFlat({ selected, onSelect, colours }: HeartViewProps) {
  const shape = (id: string, draw: (colour: string) => ReactNode) => {
    const part = PARTS.find((p) => p.id === id)!
    return (
      <g key={id} onClick={() => onSelect(id)} className="part" opacity={selected && selected !== id ? 0.4 : 1}>
        <title>{part.name}</title>
        {draw(colours[part.side])}
      </g>
    )
  }
  return (
    <svg viewBox="0 0 320 300" className="flat-heart" role="img" aria-label="Drawing of the heart from the front, with four chambers and the large vessels">
      {shape('cava', (c) => <path d="M98 20 V120 M98 190 V280" stroke={c} {...tube} />)}
      {shape('pv', (c) => <path d="M215 112 L290 92 M215 128 L290 132" stroke={c} {...tube} strokeWidth={13} />)}
      {shape('aorta', (c) => <path d="M180 150 C140 60 150 24 186 24 C222 24 226 60 224 84" stroke={c} {...tube} />)}
      {shape('la', (c) => <ellipse cx="205" cy="120" rx="42" ry="34" fill={c} />)}
      {shape('ra', (c) => <ellipse cx="108" cy="128" rx="40" ry="40" fill={c} />)}
      {shape('lv', (c) => <ellipse cx="194" cy="204" rx="50" ry="74" fill={c} transform="rotate(18 194 204)" stroke="#fff" strokeWidth="3" />)}
      {shape('rv', (c) => <ellipse cx="142" cy="206" rx="44" ry="62" fill={c} transform="rotate(-12 142 206)" stroke="#fff" strokeWidth="3" />)}
      {shape('pa', (c) => <path d="M146 160 C150 110 172 84 246 60" stroke={c} {...tube} />)}
    </svg>
  )
}

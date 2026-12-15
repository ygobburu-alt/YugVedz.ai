import type { PageId } from '../content/pages'

/** The still, printed version of each figure. */
export default function Sketch({ id }: { id: PageId }) {
  return (
    <svg className="sketch" viewBox="0 0 200 120" aria-hidden="true">
      {id === 'prism' && (
        <>
          <path d="M100 18 L148 101 L52 101 Z" />
          <path d="M14 84 L76 60 L124 60 L186 84 M124 60 L188 74 M124 60 L182 94" />
        </>
      )}
      {id === 'heart' && (
        <>
          <path d="M98 108 C62 90 52 66 60 48 C66 34 84 34 94 46 C104 32 130 32 136 52 C142 76 122 98 98 108 Z" />
          <path d="M96 46 C94 72 98 90 98 108 M62 66 C80 72 116 72 138 62" />
          <path d="M92 44 C88 18 120 10 124 34 M100 40 C102 26 112 24 114 36 M70 38 L70 14 M80 36 L80 14" />
        </>
      )}
      {id === 'story' && (
        <>
          <path d="M44 88 C48 66 44 52 40 40 M54 88 C52 66 56 54 64 42" />
          <path d="M22 44 C10 28 28 14 42 18 C50 6 74 8 76 22 C92 26 88 46 72 46 C60 54 34 54 22 44 Z" />
          <path d="M6 90 C30 84 60 92 84 88 M84 96 C100 90 112 102 128 96 S156 102 194 94 M100 110 C116 104 130 114 146 108" />
          <path d="M118 88 C130 78 152 78 164 88 L186 90 L162 94 M150 80 A4 4 0 1 1 158 81" />
        </>
      )}
    </svg>
  )
}

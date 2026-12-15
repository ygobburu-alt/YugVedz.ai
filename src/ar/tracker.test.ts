import { expect, test } from 'vitest'
import { homography, project, type Quad } from './tracker'

test('a homography sends the unit square to the four corners', () => {
  const q: Quad = [[10, 12], [105, 30], [98, 170], [4, 150]]
  const m = homography(q)
  ;([[0, 0], [1, 0], [1, 1], [0, 1]] as const).forEach(([u, v], i) => {
    const p = project(m, u, v)
    expect(p[0]).toBeCloseTo(q[i][0], 4)
    expect(p[1]).toBeCloseTo(q[i][1], 4)
  })
})

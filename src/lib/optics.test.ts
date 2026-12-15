import { describe, expect, it } from 'vitest'
import { MATERIALS, indexFor, refract, trace } from './optics'

const [glass, water, diamond] = MATERIALS
const deg = Math.PI / 180

describe('optics', () => {
  it("follows Snell's law: 30 degrees into n=1.5 gives 19.47 degrees", () => {
    const d = { x: Math.sin(30 * deg), y: Math.cos(30 * deg) }
    const out = refract(d, { x: 0, y: -1 }, 1 / 1.5)!
    expect(Math.asin(out.x) / deg).toBeCloseTo(19.47, 2)
  })

  it('matches the textbook minimum deviation for a 60 degree prism of n=1.5', () => {
    // i = asin(1.5 * sin 30) = 48.59, deviation = 2i - 60 = 37.18
    expect(trace(48.59, 1.5).bend).toBeCloseTo(37.18, 1)
  })

  it('bends violet more than red', () => {
    for (const m of [glass, water]) {
      expect(trace(55, indexFor(m, 1)).bend).toBeGreaterThan(trace(55, indexFor(m, 0)).bend)
    }
  })

  it('bends light less in water than in glass', () => {
    expect(trace(50, indexFor(water, 0.5)).bend).toBeLessThan(trace(50, indexFor(glass, 0.5)).bend)
  })

  it('reflects inside at shallow angles in glass, and at every angle in diamond', () => {
    expect(trace(10, 1.52).reflections).toBeGreaterThan(0)
    expect(trace(50, 1.52).reflections).toBe(0)
    for (let a = 0; a <= 80; a += 5) {
      expect(trace(a, indexFor(diamond, 0.5)).reflections).toBeGreaterThan(0)
    }
  })
})

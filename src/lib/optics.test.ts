import { describe, expect, it } from 'vitest'
import { ENTRY, MATERIALS, PRINTED, indexFor, lampDirection, refract, swingPeriod, trace, type Tri } from './optics'

const [glass, water, diamond] = MATERIALS
const deg = Math.PI / 180
const at = (angle: number, n: number) => trace(PRINTED, ENTRY, lampDirection(angle), n)

describe('light', () => {
  it("follows Snell's law: 30 degrees into n=1.5 gives 19.47 degrees", () => {
    const out = refract({ x: Math.sin(30 * deg), y: Math.cos(30 * deg) }, { x: 0, y: -1 }, 1 / 1.5)!
    expect(Math.asin(out.x) / deg).toBeCloseTo(19.47, 2)
  })
  it('matches the textbook minimum deviation for a 60 degree prism of n=1.5', () => {
    const h = 100 * Math.sqrt(3)
    const tri: Tri = [{ x: 0, y: h }, { x: 100, y: 0 }, { x: 200, y: h }]
    const i = 48.59
    const dir = { x: Math.cos((30 - i) * deg), y: Math.sin((30 - i) * deg) }
    expect(trace(tri, { x: 50, y: h / 2 }, dir, 1.5).bend).toBeCloseTo(37.18, 1)
  })
  it('bends violet more than red, and bends less in water than in glass', () => {
    for (const m of [glass, water]) expect(at(55, indexFor(m, 1)).bend).toBeGreaterThan(at(55, indexFor(m, 0)).bend)
    expect(at(55, indexFor(water, 0.5)).bend).toBeLessThan(at(55, indexFor(glass, 0.5)).bend)
  })
  it('keeps light bouncing inside diamond at every lamp angle', () => {
    for (let a = 0; a <= 75; a += 5) expect(at(a, indexFor(diamond, 0.5)).reflections).toBeGreaterThan(0)
  })
})

describe('pendulum', () => {
  it('takes about two seconds at one metre on Earth, and longer on the Moon', () => {
    expect(swingPeriod(100, 9.81)).toBeCloseTo(2.006, 2)
    expect(swingPeriod(100, 1.62)).toBeCloseTo(4.94, 2)
  })
  it('doubles when the thread is four times longer', () => {
    expect(swingPeriod(200, 9.81)).toBeCloseTo(2 * swingPeriod(50, 9.81), 6)
  })
})

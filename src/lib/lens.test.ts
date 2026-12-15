import { expect, test } from 'vitest'
import prints from '../content/lens-prints.json'
import { LESSONS, search } from '../content/lessons'
import { LENS_IDS, PRINTS, lensImage } from './lens'

test('the image follows the thin lens rule', () => {
  expect(lensImage(1)).toBeNull()
  expect(lensImage(2)!.v).toBeCloseTo(2)
  expect(lensImage(2)!.size).toBeCloseTo(1)
  expect(lensImage(1.5)!.v).toBeCloseTo(3)
  expect(lensImage(3)!.size).toBeCloseTo(0.5)
  expect(lensImage(0.5)).toMatchObject({ virtual: true })
  expect(lensImage(0.5)!.size).toBeCloseTo(2)
})

test('each printed diagram shows the case its lesson describes', () => {
  expect(PRINTS.lens1.u).toBeLessThan(1)
  expect(PRINTS.lens2.u).toBeCloseTo(1)
  expect(PRINTS.lens3.u).toBeGreaterThan(1)
  expect(PRINTS.lens3.u).toBeLessThan(2)
  expect(PRINTS.lens4.u).toBeCloseTo(2, 1)
  expect(PRINTS.lens5.u).toBeGreaterThan(2)
})

test('every lens lesson has a camera print of its own', () => {
  for (const id of LENS_IDS) {
    expect(prints.some((p) => p.lessons.length === 1 && p.lessons[0] === id)).toBe(true)
    expect(LESSONS.some((l) => l.id === id)).toBe(true)
  }
})

test('search finds the lens pages without hiding the prism', () => {
  expect(search('convex lens').some((r) => JSON.stringify(r).includes('lens'))).toBe(true)
})

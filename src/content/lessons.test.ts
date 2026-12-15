import { expect, test } from 'vitest'
import { findAnswer, getLesson, search } from './lessons'

const first = (q: string) => search(q)[0]?.id

test('search understands English, Hindi and Hindi in English letters', () => {
  expect(first('why does light bend')).toBe('light')
  expect(first('roshni kyon mudti hai')).toBe('light')
  expect(first('इंद्रधनुष')).toBe('light')
  expect(first('dil kaise dhadakta hai')).toBe('heart')
  expect(first('pendulm')).toBe('swing')
  expect(search('income tax')).toEqual([])
})

test('the tutor only answers what the page covers', () => {
  const l = getLesson('light')!
  for (const qa of l.qas) expect(findAnswer(l, qa.q)).toBe(qa)
  expect(findAnswer(l, 'who won the cricket match')).toBeNull()
})

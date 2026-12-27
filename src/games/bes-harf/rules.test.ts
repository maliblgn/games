import { test, expect } from 'vitest'
import { answers, guesses } from './words'
import { draw, valid, lower, grade, keyboard, points } from './rules'
test('at least 900 unique answers, all typeable', () => {
  expect(new Set(answers).size).toBe(answers.length)
  expect(answers.length).toBeGreaterThanOrEqual(900)
  expect(guesses.size).toBeGreaterThan(answers.length)
  expect([...guesses].every((w) => /^[a-zçğıöşü]{5}$/.test(w))).toBe(true)
  expect(draw(() => 0, new Set([answers[0]]))).toBe(answers[1])
  expect(points(2, 2)).toBeGreaterThan(points(1, 3))
})
test('Turkish case, unknown guesses and repeats', () => {
  expect(lower('İNCİR IRMAK')).toBe('incir ırmak')
  expect(valid('ĞĞÜİÖ')).toBe(true)
  expect(valid('kal3m')).toBe(false)
  expect(grade('KİTAP', 'KAPAK')).toEqual([2, 0, 1, 2, 0])
  expect(keyboard('kalem', ['kalan', 'makas']).a).toBe('exact')
})

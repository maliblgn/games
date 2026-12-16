import { expect, test } from 'vitest'
import { chooseWord, difficulty, letter, multiplier, points, risk, typeKey } from './rules'
import { words } from './words'

test('Türkçe noktalı ve noktasız harfler', () => {
  expect([...'IıİiÇĞÖŞÜ'].map(k => letter(k, 'tr')).join('')).toBe('ııiiçğöşü')
  expect(letter('I', 'en')).toBe('i')
})

test('kilit yanlış harfte korunur, son harfle çözülür', () => {
  const press = (key: string, lock: ReturnType<typeof typeKey>['lock'] = null) =>
    typeKey(['iş', 'ışık'], lock, key, 'tr')
  const { lock } = press('İ')
  expect(lock).toEqual({ word: 'iş', typed: 1 })
  expect(press('I', lock)).toEqual({ lock, mistake: true })
  expect(press('Shift', lock)).toEqual({ lock })
  expect(press('Ş', lock)).toEqual({ lock: null, popped: 'iş' })
  for (const key of ['Escape', 'Backspace']) expect(press(key, lock).lock).toBeNull()
})

test('dolu baş harfler elenir, seçenek kalmazsa beklenir', () => {
  expect(chooseWord(['ay', 'at', 'kış'], ['ak'], 0)).toBe('kış')
  expect(chooseWord(['ay', 'at'], ['ak'], 0.9)).toBeNull()
})

test('risk ve kombo sınırları ile puan', () => {
  expect([-5, 0, 50, 100, 150].map(y => risk(y, 100))).toEqual([1, 1, 2, 3, 3])
  expect(points('ışık', 0, 1)).toBe(40)
  expect(points('ışık', 1, 2)).toBe(100)
  expect(multiplier(20)).toBe(3)
})

test('iki dilde de skor arttıkça daha uzun kelimeler sıklaşır', () => {
  const first = difficulty(0)
  const last = difficulty(3000)
  expect(last.interval).toBeLessThan(first.interval)
  for (const pool of Object.values(words)) {
    expect(pool[first.tier].every(w => w.length >= 3 && w.length <= 4)).toBe(true)
    expect(pool[last.tier].every(w => w.length >= 8)).toBe(true)
  }
})

test('accepts the dotless i key in English words', () => {
  expect(letter('ı', 'en')).toBe('i')
  expect(letter('ı', 'tr')).toBe('ı')
})

import { expect, test } from 'vitest'
import {
  createWorld,
  chooseWord,
  difficulty,
  letter,
  multiplier,
  placeCapsule,
  points,
  risk,
  typeKey,
  type Placement,
} from './rules'
import { keyboard } from '../../shared/ScreenKeyboard'
import { words } from './words'

test.each(['tr', 'en'] as const)('%s ekran klavyesi tüm kelimeleri yazabilir', lang => {
  const keys = keyboard[lang].join('')
  expect(new Set(keys).size).toBe(keys.length)
  for (const char of new Set(words[lang].flat().join(''))) {
    expect(keys).toContain(char)
    expect(letter(char.toLocaleUpperCase(lang), lang)).toBe(char)
  }
})

test.each([
  [360, 360],
  [640, 160],
])('%i × %i alanda aynı konumdaki kapsüller ayrılır', (width, height) => {
  const placed: Placement[] = []
  for (let i = 0; i < 5; i++) {
    const box = placeCapsule({ x: width / 2 - 65, y: height - 32, width: 130 }, placed, width, height, 32)
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(width)
    expect(box.y + 32).toBeLessThanOrEqual(height)
    for (const p of placed) {
      expect(Math.abs(p.y - box.y) >= 32 || Math.abs(p.x - box.x) >= 130).toBe(true)
    }
    placed.push(box)
  }
})

test('Türkçe noktalı ve noktasız harfler', () => {
  expect([...'IıİiÇĞÖŞÜ'].map(k => letter(k, 'tr')).join('')).toBe('ııiiçğöşü')
  expect(letter('I', 'en')).toBe('i')
})

test('kilit yanlış harfte korunur, son harfle çözülür', () => {
  const press = (key: string, lock: ReturnType<typeof typeKey>['lock'] = null) => typeKey(['iş', 'ışık'], lock, key, 'tr')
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

test('iki dilde de baskı arttıkça daha uzun kelimeler sıklaşır', () => {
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

test('Turkish pool and five seconds of slow fall', () => {
  const pool = words.tr.flat()
  expect(new Set(pool).size).toBeGreaterThanOrEqual(400)
  expect(new Set(pool).size).toBe(pool.length)
  const w = createWorld(() => 0, 'tr')
  w.step(0.01)
  for (const ch of w.items[0].word) w.press(ch)
  expect(w.slow).toBe(5)
  w.step(5)
  expect(w.slow).toBe(0)
})
test('a missed word lifts the others and breaks its lock', () => {
  const w = createWorld(() => 0.2, 'tr')
  w.step(0.01)
  w.press(w.items[0].word[0])
  w.items[0].age = 1
  w.items.push({ ...w.items[0], age: 0.95, y: 0.9, word: 'göl' })
  w.step(0.01)
  expect(w.items[0].y).toBeLessThan(0.9)
  expect(w.lock).toBe(null)
  expect(w.lives).toBe(2)
})

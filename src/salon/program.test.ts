import { expect, test } from 'vitest'
import sql from '../../supabase/migrations/0005_salon.sql?raw'
import later from '../../supabase/migrations/0009_keyif.sql?raw'
import { pool, programme, today } from './program'

test('the page and the database hold the same programme', () => {
  const rows = [...sql.matchAll(/\((\d), (\d), '([a-z-]+)', (\d+)\)/g)].map(m => [+m[1], +m[2], m[3], +m[4]])
  const added = [...later.matchAll(/\((\d), (\d), '([a-z-]+)', (\d+), '([\d-]+)'\)/g)].map(m => [+m[1], +m[2], m[3], +m[4], m[5]])
  const lines = pool.flatMap((slot, s) => slot.map(([game, goal, since], i) => [s + 1, i, game, goal, ...since ? [since] : []]))
  expect(rows).toEqual(lines.filter(line => line.length === 4))
  expect(added).toEqual(lines.filter(line => line.length === 5))
})
test('three different games a day, the same for everyone, new ones the next day', () => {
  const a = programme('2026-12-28'), b = programme('2026-12-29')
  expect(a.map(p => p.game)).toEqual([pool[0][7000 % 6][0], pool[1][0][0], pool[2][7000 % 6][0]])
  expect(programme('2026-12-28')).toEqual(a)
  a.forEach((p, i) => { expect(p.game).not.toBe(b[i].game); expect(p.seed).not.toBe(b[i].seed) })
})
test('a game added later leaves the days before it as they were', () => {
  const old = (day: string) => programme(day).map(p => p.game)
  expect(old('2027-01-03')).toEqual([pool[0][7006 % 6][0], pool[1][7006 % 5][0], pool[2][7006 % 6][0]])
  expect(old('2027-01-04')).toEqual([pool[0][7007 % 7][0], pool[1][7007 % 6][0], pool[2][7007 % 7][0]])
  const seen = new Set(Array.from({ length: 7 }, (_, i) => old(`2027-01-${String(i + 4).padStart(2, '0')}`)).flat())
  for (const game of ['gardirop', 'pastane', 'buket']) expect(seen).toContain(game)
})
test('the day turns at midnight in Istanbul', () => {
  expect(today(new Date('2026-12-28T20:59:00Z'))).toBe('2026-12-28')
  expect(today(new Date('2026-12-28T21:01:00Z'))).toBe('2026-12-29')
})

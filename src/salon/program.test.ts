import { expect, test } from 'vitest'
import sql from '../../supabase/migrations/0005_salon.sql?raw'
import { pool, programme, today } from './program'

test('the page and the database hold the same programme', () => {
  const rows = [...sql.matchAll(/\((\d), (\d), '([a-z-]+)', (\d+)\)/g)].map(m => [+m[1], +m[2], m[3], +m[4]])
  expect(rows).toEqual(pool.flatMap((slot, s) => slot.map(([game, goal], i) => [s + 1, i, game, goal])))
})
test('three different games a day, the same for everyone, new ones the next day', () => {
  const a = programme('2026-12-28'), b = programme('2026-12-29')
  expect(a.map(p => p.game)).toEqual([pool[0][7000 % 6][0], pool[1][0][0], pool[2][7000 % 6][0]])
  expect(programme('2026-12-28')).toEqual(a)
  a.forEach((p, i) => { expect(p.game).not.toBe(b[i].game); expect(p.seed).not.toBe(b[i].seed) })
})
test('the day turns at midnight in Istanbul', () => {
  expect(today(new Date('2026-12-28T20:59:00Z'))).toBe('2026-12-28')
  expect(today(new Date('2026-12-28T21:01:00Z'))).toBe('2026-12-29')
})

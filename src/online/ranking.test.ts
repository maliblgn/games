import { expect, test } from 'vitest'
import { fromOld, join, standing } from './ranking'

test('the line after a run names the place and who is next', () => {
  expect(standing('kule', 4, { username: 'ada', score: 370 }, 250)).toBe("Bu oyunda 4. sıradasın, ada'yı geçmene 120 puan kaldı.")
  expect(standing('glitch-matrix-classic', 2, { username: 'deniz', score: 1012 }, 12)).toBe("Bu oyunda 2. sıradasın, deniz'i geçmene 1.000 seviye kaldı.")
})
test('the first has nobody ahead', () => expect(standing('kule', 1, null, 250)).toBe('Bu oyunda birincisin.'))
test('a tie or a missing rival leaves only the place', () => {
  expect(standing('kule', 3, null, 250)).toBe('Bu oyunda 3. sıradasın.')
  expect(standing('kule', 3, { username: 'ada', score: 250 }, 250)).toBe('Bu oyunda 3. sıradasın.')
})
test('a server that does not send a place says nothing', () => expect(standing('kule', undefined, undefined, 250)).toBe(''))

test('pages join without repeating anyone', () => {
  const id = (row: { username: string }) => row.username
  expect(join([{ username: 'a' }, { username: 'b' }], [{ username: 'b' }, { username: 'c' }], id).map(id)).toEqual(['a', 'b', 'c'])
})
test('an old table keeps fifty rows and finds the caller beyond them', () => {
  const old = Array.from({ length: 51 }, (_, i) => ({ place: i < 50 ? i + 1 : 90, username: 'o' + i, avatar: 'cat-rose', score: 100 - i, is_me: i === 50 }))
  const { rows, me, total } = fromOld(old)
  expect([rows.length, total, me?.place, me?.value]).toEqual([50, 50, 90, 50])
})

import { expect, test } from 'vitest'
import type { Kind, Move } from './api'
import { ago, clock, dayOf, dayTitle, detailText, duration, tell } from './words'

const move = (kind: Kind, game: string | null = null, value: number | null = null, detail: Move['detail'] = null): Move =>
  ({ id: 1, at: '2026-12-28T11:32:00Z', username: 'ada', avatar: 'cat-rose', kind, game, value, detail, touch: true })

test.each([
  [move('kayit'), 'ada hesap açtı'],
  [move('giris'), 'ada siteye girdi'],
  [move('oyun', 'kule'), "ada, Kule'yi açtı"],
  [move('oyun', 'duvar-duellosu'), "ada, Duvar Düellosu'nu açtı"],
  [move('tur', 'kule', 250, { act: 3, seconds: 250 }), "ada, Kule'de 250 puan yaptı"],
  [move('tur', 'bes-harf', 1250), "ada, Beş Harf'te 1.250 puan yaptı"],
  [move('tur', 'glitch-matrix-ordered', 12, { act: 3, seconds: 90 }), "ada, Glitch Matrix'te sıralı kipte 12. seviyeye ulaştı"],
  [move('oda', 'dort-tas', null, { step: 'kurdu', quick: false }), "ada, Dört Taş'ta oda kurdu"],
  [move('oda', 'dort-tas', null, { step: 'kurdu', quick: true }), "ada, Dört Taş'ta hızlı eşleşme aradı"],
  [move('oda', 'cevir', null, { step: 'katildi', quick: false }), "ada, Çevir'de bir odaya katıldı"],
  [move('mac', 'neon-sumo', null, { won: true, rival: 'bora' }), "ada, Neon Sumo'da bora'yı yendi"],
  [move('mac', 'lazer-hokeyi', null, { won: false, rival: 'deniz' }), "ada, Lazer Hokeyi'nde deniz'e yenildi"],
  [move('mac', 'cevir', null, { won: true, rival: null }), "ada, Çevir'de silinmiş bir hesabı yendi"],
  [move('basarim', null, null, { id: 'on-tur' }), 'ada, “Müdavim” başarımını kazandı'],
])('a move reads as a sentence', (row, sentence) => expect(row.username + tell(row).text).toBe(sentence))

test('the small print of a run', () => {
  expect(tell(move('tur', 'kule', 250, { act: 3, seconds: 250 })).more).toBe('3. perde, 4 dk 10 sn')
  expect([duration(45), duration(120), duration(0)]).toEqual(['45 sn', '2 dk', '0 sn'])
})

test('days and hours are those of Istanbul', () => {
  expect(clock('2026-12-28T11:32:00Z')).toBe('14.32')
  expect(dayOf('2026-12-28T21:30:00Z')).toBe('2026-12-29')
  const now = new Date('2026-12-28T21:30:00Z')
  expect([dayTitle('2026-12-29', now), dayTitle('2026-12-28', now), dayTitle('2026-12-26', now)]).toEqual(['Bugün', 'Dün', '26 Aralık Cumartesi'])
})

test('how long ago', () => {
  const now = Date.parse('2026-12-28T12:00:00Z')
  expect(['2026-12-28T11:59:40Z', '2026-12-28T11:20:00Z', '2026-12-28T02:00:00Z', '2026-12-20T12:00:00Z', null].map(at => ago(at, now)))
    .toEqual(['az önce', '40 dk önce', '10 saat önce', '8 gün önce', 'hiç'])
})

test('a log detail of any shape can be read', () => {
  expect([detailText(null), detailText('kule'), detailText({ game: 'kule', score: 250, to: null })]).toEqual(['', 'kule', 'Kule, puan: 250'])
})

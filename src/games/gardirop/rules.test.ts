import { expect, test } from 'vitest'
import { seeded } from '../../shared/seed'
import { actOf, capped, ceiling, hang, judge, most, neutral, outfits, passMark, wear } from './rules'
import { invites, items, type Invite } from './wardrobe'

const get = (name: string) => items.find(i => i.name === name)!
const set = (...names: string[]) => names.map(get)
const call = (more: Partial<Invite>): Invite => ({ title: '', text: '', air: 1, wet: false, formal: 1, scene: 'sokak', ...more })

test('the wardrobe is as large as promised and has no twins', () => {
  expect(items.length).toBeGreaterThanOrEqual(60)
  expect(new Set(items.map(i => i.name)).size).toBe(items.length)
  expect(invites.length).toBeGreaterThanOrEqual(24)
  expect(new Set(invites.map(i => i.title)).size).toBe(invites.length)
})
test('one of each kind, two accessories, a second touch takes it off', () => {
  let on = wear([], get('Beyaz tişört'))
  on = wear(on, get('Beyaz gömlek'))
  expect(on).toEqual(set('Beyaz gömlek'))
  on = wear(wear(wear(on, get('Hardal bere')), get('Kırmızı atkı')), get('Şemsiye'))
  expect(on).toEqual(set('Beyaz gömlek', 'Kırmızı atkı', 'Şemsiye'))
  expect(wear(on, get('Beyaz gömlek'))).toEqual(set('Kırmızı atkı', 'Şemsiye'))
})
test('fit: weather, manners and place each count, and the sentence names the reason', () => {
  const defence = call({ formal: 3, scene: 'is' })
  const smart = judge(set('Beyaz gömlek', 'Lacivert kumaş pantolon', 'Kahve klasik ayakkabı', 'Bordo kravat'), defence)
  const sporty = judge(set('Kırmızı forma', 'Gri eşofman altı', 'Koşu ayakkabısı'), defence)
  expect(smart.fit.points).toBeGreaterThan(90)
  expect(sporty.fit.points).toBeLessThan(20)
  expect(sporty.fit.says).toMatch(/fazla rahat/)
  const summer = judge(set('Hardal kazak', 'Kadife pantolon', 'Süet bot', 'Şişme mont'), call({ air: 0 }))
  expect(summer.fit.says).toMatch(/sıcak/)
  const base = ['Mavi gömlek', 'Kot pantolon', 'Süet bot', 'Kot ceket'] as const, wet = call({ air: 2, wet: true })
  expect(judge(set(...base), wet).fit.says).toMatch(/Yağmur/)
  expect(judge(set(...base, 'Şemsiye'), wet).fit.points).toBeGreaterThan(judge(set(...base), wet).fit.points)
})
test('slippers are for home, whatever the invitation', () => {
  for (const invite of invites) expect(judge(set('Beyaz tişört', 'Kot pantolon', 'Ev terliği'), invite).fit.points).toBeLessThanOrEqual(60)
})
test('colour: a clash costs, opposites and one bright piece do not', () => {
  const look = (...names: string[]) => judge(set(...names), call({})).colour
  expect(neutral(get('Beyaz tişört'))).toBe(true)
  for (const calm of ['Kot pantolon', 'Lacivert takım', 'Deri sandalet', 'Trençkot']) expect(neutral(get(calm))).toBe(true)
  for (const loud of ['Şişme mont', 'Yeşil polo', 'Hardal kazak', 'Mor kapüşonlu']) expect(neutral(get(loud))).toBe(false)
  expect(look('Beyaz tişört', 'Siyah kot', 'Şişme mont').points).toBe(100)
  expect(look('Beyaz tişört', 'Siyah kot').points).toBeLessThan(100)
  expect(look('Mor kapüşonlu', 'Lastik çizme').points).toBeLessThan(look('Kırmızı forma', 'Şişme mont').points)
  expect(look('Mor kapüşonlu', 'Şişme mont', 'Yeşil polo').says).toMatch(/çekişiyor/)
})
test('whole: missing and doubled pieces are named', () => {
  const look = (...names: string[]) => judge(set(...names), call({})).whole
  expect(look('Beyaz tişört', 'Kot pantolon', 'Hardal bere').says).toMatch(/Ayakkabı/)
  expect(look('Çiçekli elbise', 'Kot pantolon', 'Deri sandalet').says).toMatch(/fazlalık/)
  expect(look('Çiçekli elbise', 'Deri sandalet', 'Hardal bere', 'Lacivert kep').says).toMatch(/aynı yere/)
  expect(look('Çiçekli elbise', 'Deri sandalet', 'Hardal bere').points).toBe(100)
  expect(judge([], call({})).total).toBeLessThan(20)
})
test('the bar rises every third invitation', () => {
  expect([1, 3, 4, 7].map(actOf)).toEqual([1, 1, 2, 3])
  for (let act = 1; act < 20; act++) expect(passMark(act + 1)).toBeGreaterThanOrEqual(passMark(act))
})
test('every rack holds a passing outfit, over thousands of seeds', () => {
  for (let seed = 0; seed < 2000; seed++) {
    const random = seeded(seed), invite = invites[seed % invites.length], act = 1 + seed % 9
    const { rack, mark } = hang(invite, act, random)
    expect(rack.length).toBeGreaterThanOrEqual(14)
    expect(rack.length).toBeLessThanOrEqual(18)
    expect(new Set(rack).size).toBe(rack.length)
    const best = ceiling(rack, invite, mark)
    // The bar itself may give way by a hair at most.
    expect(passMark(act) - mark).toBeLessThanOrEqual(3)
    if (best < mark) throw new Error(`seed ${seed}: ${invite.title} act ${act} reaches ${best} of ${mark}`)
  }
}, 60000)
test('the quick count behind the rack gives the jury\'s own totals', () => {
  for (let seed = 0; seed < 160; seed++) {
    const random = seeded(seed), invite = invites[seed % invites.length], pool = [...items]
    const rack = Array.from({ length: 16 }, () => pool.splice(Math.floor(random() * pool.length), 1)[0])
    expect(ceiling(rack, invite)).toBe([...outfits(rack)].reduce((top, o) => Math.max(top, judge(o, invite).total), 0))
  }
})
test('the score stops where the ranking stops', () => {
  expect(capped(most + 60)).toBe(500000)
  expect(capped(120)).toBe(120)
})

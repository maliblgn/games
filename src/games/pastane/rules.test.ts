import { expect, test } from 'vitest'
import { seeded } from '../../shared/seed'
import { lines } from './lines'
import { benchesOn, createShop, goods, guestsOn, most, order, patience, refusal, same, seatsOn, shelf, worth, type Good, type Shop } from './rules'

const wait = (shop: Shop, seconds: number) => { let opened = 0; for (let t = 0; t < seconds; t += .05) opened += Number(shop.step(.05)); return opened }
function arrive(shop: Shop) { while (!shop.seats.some(s => s?.state === 'waits')) shop.step(.05) }
function bake(shop: Shop) {
  arrive(shop)
  for (const id of shop.seats[shop.chosen]!.guest.order) expect(shop.put(id)).toBe('')
  return shop.serve()
}

test('a cake goes up in order: layers, cream, topping', () => {
  expect(refusal([], 'kaymak')).not.toBe('')
  expect(refusal(['vanilya'], 'kiraz')).not.toBe('')
  expect(refusal(['vanilya', 'kaymak'], 'kakao')).not.toBe('')
  expect(refusal(['vanilya', 'kaymak', 'kiraz'], 'mum')).not.toBe('')
  expect(refusal(['vanilya', 'kakao', 'kakao', 'kakao'], 'kakao')).not.toBe('')
  expect(refusal(['vanilya', 'kakao', 'kakao', 'kakao'], 'cikolata')).toBe('')
})
test('every order can be baked from that day\'s shelf', () => {
  for (let day = 1; day < 12; day++) for (let seed = 0; seed < 200; seed++) {
    const cake = order(day, seeded(seed * 31 + day)), made: Good[] = []
    for (const id of cake) {
      expect(shelf(day)).toContain(id)
      expect(refusal(made, id)).toBe('')
      made.push(id)
    }
    expect(cake.filter(id => goods[id].part === 'kat').length).toBeLessThanOrEqual(4)
  }
})
test('days grow: first calm, then more seats and a second bench', () => {
  expect([1, 2, 3, 5, 6, 9].map(seatsOn)).toEqual([1, 1, 2, 2, 3, 3])
  expect([1, 3, 4, 8].map(benchesOn)).toEqual([1, 1, 2, 2])
  expect([1, 2, 3, 9].map(guestsOn)).toEqual([6, 7, 8, 8])
  const cake = ['vanilya', 'kaymak', 'kiraz'] as const
  expect(patience(1, cake, false)).toBeGreaterThan(26)
  expect(patience(2, cake, false)).toBeLessThan(patience(1, cake, false))
  expect(patience(5, cake, true)).toBeLessThan(patience(5, cake, false))
})
test('the right cake pays, more when it is quick and in a row', () => {
  const shop = createShop(seeded(3))
  expect(bake(shop)).toBe('right')
  const first = shop.score
  expect(first).toBeGreaterThan(0)
  expect(shop.benches[0]).toEqual([])
  bake(shop)
  expect(shop.streak).toBe(2)
  expect(worth(['vanilya', 'kaymak'], 1, 2)).toBeGreaterThan(worth(['vanilya', 'kaymak'], .5, 2))
  expect(worth(['vanilya', 'kaymak'], 1, 3)).toBeGreaterThan(worth(['vanilya', 'kaymak'], 1, 2))
})
test('a wrong cake or an empty bar costs a heart, an empty plate nothing', () => {
  const shop = createShop(seeded(4))
  arrive(shop)
  expect(shop.serve()).toBeNull()
  shop.put('vanilya')
  expect(shop.serve()).toBe('wrong')
  expect(shop.lives).toBe(2)
  wait(shop, 60)
  expect(shop.lives).toBe(1)
  wait(shop, 60)
  expect(shop.lives).toBe(0)
  const { seen } = shop
  wait(shop, 20)
  expect(shop.seen).toBe(seen)
  shop.revive()
  expect(shop.lives).toBe(1)
  expect(bake(shop)).toBe('right')
})
test('undo takes the last piece, the bin takes all', () => {
  const shop = createShop(seeded(5))
  shop.put('vanilya'); shop.put('kakao'); shop.put('kaymak')
  shop.undo()
  expect(shop.benches[0]).toEqual(['vanilya', 'kakao'])
  shop.bin()
  expect(shop.benches[0]).toEqual([])
})
test('a served day opens the next with a heart back and the promised seats', () => {
  const shop = createShop(seeded(6))
  arrive(shop)
  shop.put('vanilya'); shop.serve()
  while (shop.day < 6) { if (shop.seats.some(s => s?.state === 'waits')) bake(shop); shop.step(.05) }
  expect(shop.lives).toBe(3)
  expect(shop.seats).toHaveLength(3)
  expect(shop.benches).toHaveLength(2)
})
test('the same seed brings the same guests at any speed', () => {
  const days = (slow: number) => {
    const shop = createShop(seeded(8)), all: string[] = []
    while (shop.day < 4) {
      if (shop.seats.some(s => s?.state === 'waits')) {
        wait(shop, slow)
        all.push(shop.seats[shop.chosen]!.guest.line + shop.seats[shop.chosen]!.guest.order.join())
        bake(shop)
      }
      shop.step(.05)
    }
    return all.sort()
  }
  expect(days(0)).toEqual(days(2))
})
test('at least forty different sentences, all short', () => {
  expect(new Set(lines).size).toBe(lines.length)
  expect(lines.length).toBeGreaterThanOrEqual(40)
  for (const line of lines) expect(line.length).toBeLessThanOrEqual(56)
  expect(same(['mum'], ['mum'])).toBe(true)
})
test('the score stops where the ranking stops, and the shop with it', () => {
  const shop = createShop(seeded(9))
  shop.score = most - 5
  arrive(shop)
  expect(bake(shop)).toBe('right')
  expect(shop.score).toBe(most)
  const { seen, lives } = shop
  wait(shop, 90)
  expect([shop.score, shop.seen, shop.lives]).toEqual([most, seen, lives])
})
test('a day opens even when luck keeps drawing the same cake', () => {
  expect(createShop(() => 0).queue).toHaveLength(6)
})

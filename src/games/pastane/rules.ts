import type { Random } from '../../shared/seed'
import { lines } from './lines'

// Bottom to top: layers, one cream, one topping. since is the day the shelf first holds it.
export const goods = {
  vanilya: { part: 'kat', name: 'Vanilya', since: 1 },
  kakao: { part: 'kat', name: 'Kakao', since: 1 },
  frambuaz: { part: 'kat', name: 'Frambuaz', since: 2 },
  fistik: { part: 'kat', name: 'Fıstık', since: 4 },
  kaymak: { part: 'krema', name: 'Krema', since: 1 },
  cikolata: { part: 'krema', name: 'Çikolata', since: 1 },
  karamel: { part: 'krema', name: 'Karamel', since: 3 },
  kiraz: { part: 'süs', name: 'Kiraz', since: 1 },
  mum: { part: 'süs', name: 'Mum', since: 1 },
  yildiz: { part: 'süs', name: 'Yıldız', since: 5 },
} as const satisfies Record<string, { part: 'kat' | 'krema' | 'süs', name: string, since: number }>
export type Good = keyof typeof goods
export type Cake = readonly Good[]
export const shelf = (day: number) => (Object.keys(goods) as Good[]).filter(id => goods[id].since <= day)
export const tallest = 4

const part = (cake: Cake, name: string) => cake.filter(id => goods[id].part === name)
// Why this cannot go on now, or nothing when it can.
export function refusal(cake: Cake, id: Good) {
  const { part: kind } = goods[id], cream = part(cake, 'krema').length, top = part(cake, 'süs').length
  if (kind === 'kat') return cream ? 'Kremanın üstüne kat konmaz' : cake.length >= tallest ? 'En çok dört kat olur' : ''
  if (!part(cake, 'kat').length) return 'Önce bir kat koy'
  if (kind === 'krema') return cream ? 'Kreması zaten var' : ''
  return !cream ? 'Süs kremanın üstüne konur' : top ? 'Süsü zaten var' : ''
}
export const same = (a: Cake, b: Cake) => a.length === b.length && a.every((id, i) => id === b[i])

export type Guest = { id: number, look: number, line: string, order: Cake, hurry: boolean, patience: number, left: number }
export type Seat = { guest: Guest, state: 'waits' | 'happy' | 'cross', leaves: number, points: number } | null

export const seatsOn = (day: number) => day < 3 ? 1 : day < 6 ? 2 : 3
export const benchesOn = (day: number) => day < 4 ? 1 : 2
export const guestsOn = (day: number) => Math.min(8, 5 + day)
export const layersOn = (day: number) => Math.min(tallest, 1 + day)
export const news = (day: number) => ({
  2: 'Frambuaz geldi, pastalar üç kat olabilir', 3: 'Artık iki müşteri birden bekliyor. Rafta karamel var',
  4: 'İkinci tezgâh açıldı. Rafta fıstık var', 5: 'Bazı müşterilerin acelesi var. Rafta yıldız var', 6: 'Aynı anda üç müşteri',
} as Record<number, string>)[day] ?? 'Kuyruk uzuyor, sabır kısalıyor'

const pick = <T>(list: readonly T[], random: Random) => list[Math.floor(random() * list.length)]
export function order(day: number, random: Random): Cake {
  const on = (kind: string) => shelf(day).filter(id => goods[id].part === kind)
  const tall = layersOn(day), least = day > 5 ? 2 : 1
  const cake: Good[] = Array.from({ length: least + Math.floor(random() * (tall - least + 1)) }, () => pick(on('kat'), random))
  cake.push(pick(on('krema'), random))
  // A plain cake now and then: the topping must be read, not assumed.
  const bare = random() < .16, top = pick(on('süs'), random)
  if (!bare || day === 1) cake.push(top)
  return cake
}
export function patience(day: number, cake: Cake, hurry: boolean) {
  const calm = 13 + cake.length * 3.3
  return calm * (.16 + 1.02 * .79 ** (day - 1)) * (1 + .24 * (seatsOn(day) - 1)) * (hurry ? .68 : 1)
}

let ids = 0
function guests(day: number, deck: string[], random: Random): Guest[] {
  let before: Cake = []
  return Array.from({ length: guestsOn(day) }, (_, i) => {
    let cake = order(day, random)
    // Two alike in a row look like a mistake; after a few tries they are let be.
    for (let again = 0; again < 20 && same(cake, before); again++) cake = order(day, random)
    before = cake
    if (!deck.length) {
      const all = [...lines]
      while (all.length) deck.push(all.splice(Math.floor(random() * all.length), 1)[0])
    }
    const look = Math.floor(random() * 1e6), hurry = day > 4 && random() < .3 && i > 0
    const time = patience(day, cake, hurry)
    return { id: ++ids, look, line: deck.pop()!, order: cake, hurry, patience: time, left: time }
  })
}

export const lives = 3
// The most the ranking accepts. The run ends there, so every table shows the same number.
export const most = 500_000
export const arrival = 1.1
export type Shop = ReturnType<typeof createShop>

// The whole day is drawn when it opens, so the same seed brings the same guests however fast one plays.
export function createShop(random: Random) {
  const deck: string[] = []
  const shop = {
    day: 1, queue: guests(1, deck, random), seats: [null] as Seat[], benches: [[]] as Good[][],
    bench: 0, chosen: 0, lives, score: 0, streak: 0, best: 0, served: 0, seen: 0, wait: .6,
    // Returns true when a new day opens.
    step(dt: number) {
      if (!shop.lives || shop.score >= most) return false
      for (const [i, seat] of shop.seats.entries()) {
        if (!seat) continue
        if (seat.state !== 'waits') {
          if ((seat.leaves -= dt) <= 0) shop.seats[i] = null
        } else if ((seat.guest.left -= dt) <= 0) {
          upset(seat)
          if (!shop.lives) return false
        }
      }
      if ((shop.wait -= dt) <= 0) {
        const free = shop.seats.indexOf(null)
        if (free >= 0 && shop.queue.length) {
          shop.seats[free] = { guest: shop.queue.shift()!, state: 'waits', leaves: 0, points: 0 }
          shop.seen++
          shop.wait = arrival
          settle()
        }
      }
      if (shop.queue.length || shop.seats.some(Boolean)) return false
      shop.day++
      shop.seen = 0
      shop.lives = Math.min(lives, shop.lives + 1)
      shop.queue = guests(shop.day, deck, random)
      shop.seats = Array(seatsOn(shop.day)).fill(null)
      while (shop.benches.length < benchesOn(shop.day)) shop.benches.push([])
      shop.wait = 2.4
      return true
    },
    choose(i: number) { if (shop.seats[i]?.state === 'waits') shop.chosen = i },
    turn(i: number) { if (i < shop.benches.length) shop.bench = i },
    put(id: Good) {
      const why = goods[id].since > shop.day ? 'Bu henüz rafta yok' : refusal(shop.benches[shop.bench], id)
      if (!why) shop.benches[shop.bench] = [...shop.benches[shop.bench], id]
      return why
    },
    undo() { shop.benches[shop.bench] = shop.benches[shop.bench].slice(0, -1) },
    bin() { shop.benches[shop.bench] = [] },
    // An empty plate is never handed over: that would be a slip of the finger.
    serve(): 'right' | 'wrong' | null {
      const seat = shop.seats[shop.chosen], cake = shop.benches[shop.bench]
      if (!seat || seat.state !== 'waits' || !cake.length || shop.score >= most) return null
      shop.bin()
      if (!same(cake, seat.guest.order)) {
        upset(seat)
        return 'wrong'
      }
      shop.streak++
      shop.best = Math.max(shop.best, shop.streak)
      shop.served++
      seat.points = worth(cake, seat.guest.left / seat.guest.patience, shop.streak)
      shop.score = Math.min(most, shop.score + seat.points)
      seat.state = 'happy'
      seat.leaves = .9
      settle()
      return 'right'
    },
    // One heart back, and everyone still here takes a breath.
    revive() {
      shop.lives = 1
      for (const seat of shop.seats) if (seat?.state === 'waits') seat.guest.left = seat.guest.patience
    },
  }
  function upset(seat: NonNullable<Seat>) {
    shop.lives--
    shop.streak = 0
    seat.state = 'cross'
    seat.leaves = 1.1
    settle()
  }
  // The hand moves on to whoever has waited closest to the end.
  function settle() {
    if (shop.seats[shop.chosen]?.state === 'waits') return
    const next = shop.seats.map((seat, i) => ({ seat, i })).filter(({ seat }) => seat?.state === 'waits')
      .sort((a, b) => a.seat!.guest.left - b.seat!.guest.left)[0]
    if (next) shop.chosen = next.i
  }
  return shop
}
export const worth = (cake: Cake, share: number, streak: number) => cake.length * 10 + Math.round(40 * Math.max(0, share)) + 5 * Math.min(10, streak - 1)

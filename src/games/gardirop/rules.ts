import type { Random } from '../../shared/seed'
import { toLch } from '../../stage/color'
import { invites, items, manners, type Invite, type Item, type Slot } from './wardrobe'

export type Outfit = readonly Item[]
export type Note = { points: number, readonly says: string }
export type Verdict = { fit: Note, colour: Note, whole: Note, total: number }

// One of each, two accessories. A dress over trousers is allowed: the jury has a word for it.
export function wear(outfit: Outfit, item: Item): Item[] {
  if (outfit.includes(item)) return outfit.filter(i => i !== item)
  const same = outfit.filter(i => i.slot === item.slot), out = same.length >= (item.slot === 'aks' ? 2 : 1) ? same[0] : null
  return [...outfit.filter(i => i !== out), item]
}

const has = (outfit: Outfit, slot: Slot) => outfit.some(i => i.slot === slot)
// The sentence is put together only when somebody reads it: a rack is judged hundreds of times before it is hung.
type Say = () => string
const note = (points: number, say: Say): Note => ({ points, get says() { return say() } })
type Fault = [cost: number, says: Say]
const left = (faults: Fault[]) => Math.max(0, Math.round(100 - faults.reduce((sum, [cost]) => sum + cost, 0)))
const worst = (faults: Fault[]) => faults.reduce<Fault | null>((a, b) => b[0] > (a?.[0] ?? 0) ? b : a, null)

// What each slip costs. The jury and the quick count behind the rack read the same prices.
const wanted = [.5, 2.5, 4.5, 7]
const chill = (off: number) => Math.max(0, Math.abs(off) - 1) * 12
const soaked = 26, slippers = 40, stiff = 30, lonely = [30, 18, 7], crowd = 12, bare = 12, dull = 78
const load = (i: Item) => i.slot === 'aks' ? .5 : 1
function fit(outfit: Outfit, invite: Invite): Note {
  if (!outfit.length) return note(0, () => 'Davete gelmişsin ama kıyafetin gelmemiş.')
  const faults: Fault[] = []
  const warm = outfit.reduce((sum, i) => sum + i.warm, 0), off = warm - wanted[invite.air]
  const extreme = (key: 'warm' | 'formal', sign: number) => outfit.reduce((a, b) => (b[key] - a[key]) * sign > 0 ? b : a)
  if (off > 1) faults.push([chill(off), () => invite.air ? `${extreme('warm', 1).name} bu havada fazla, terletir.` : `Hava sıcak, ${lower(extreme('warm', 1).name)} fazla kalın.`])
  if (off < -1) faults.push([chill(off), () => invite.air === 3 ? 'Bu soğukta üşürsün, kat kat giyinmek gerek.' : 'Hava serin, bir kat daha iyi olurdu.'])
  if (invite.wet && !outfit.some(i => i.dry)) faults.push([soaked, () => 'Yağmur var ama üstünde ıslanmayı önleyen bir şey yok.'])
  if (outfit.some(i => i.shape === 'terlik')) faults.push([slippers, () => 'Ev terliğiyle kapının önüne kadar gidilir.'])
  // Accessories speak half as loud as clothes.
  const gap = outfit.reduce((sum, i) => sum + Math.abs(i.formal - invite.formal) * load(i), 0) / outfit.reduce((sum, i) => sum + load(i), 0)
  const casual = extreme('formal', -1), dressy = extreme('formal', 1)
  const under = invite.formal - casual.formal >= dressy.formal - invite.formal
  faults.push([gap * stiff, () => under ? `${casual.name} burada fazla rahat kaldı, davet ${lower(manners[invite.formal])}.` : `${dressy.name} burada fazla resmî durdu, davet ${lower(manners[invite.formal])}.`])
  const suits = outfit.filter(i => i.fits.includes(invite.scene)).length
  if (suits < 3) faults.push([lonely[suits], () => stray[invite.scene]])
  const points = left(faults), main = worst(faults)
  return note(points, main && main[0] >= 6 && points < 92 ? main[1] : () => praise[invite.scene])
}
const stray = {
  spor: 'Ter dökülecek yere spor parçalar yakışır.', doga: 'Açık havada dolaşmaya uygun parça az.', is: 'Ciddi bir ortam için daha derli toplu parçalar gerek.',
  gece: 'Gece çıkmasına göre fazla gündüz duruyor.', sokak: 'Şehirde dolaşmaya uygun, sıradan parçalar daha iyi giderdi.',
}
const praise = {
  spor: 'Isınma hareketlerine başlayabilirsin, tam yerine göre.', doga: 'Havaya da yola da hazırsın.', is: 'İçeri girince herkes ciddiye alır.',
  gece: 'Gecenin fotoğraflarında iyi çıkacaksın.', sokak: 'Şehrin ortasında tam kararında.',
}
const lower = (s: string) => s.toLocaleLowerCase('tr')

const tones = new Map(items.map(i => {
  const [, chroma, hue] = toLch(i.color)
  // Cream, grey and black go with anything, and so do leather, sand, navy and denim, which are not grey at all.
  const turn = (hue + 360) % 360, quiet = turn > 40 && turn < 92 || turn > 250 && turn < 275 ? .09 : .066
  return [i, chroma < quiet ? null : turn] as const
}))
export const neutral = (item: Item) => tones.get(item) === null
export const apart = (a: Item, b: Item) => { const d = Math.abs(tones.get(a)! - tones.get(b)!); return d > 180 ? 360 - d : d }
function clash(a: Item, b: Item) {
  if (neutral(a) || neutral(b)) return 0
  const d = apart(a, b)
  return d > 58 && d <= 142 ? a.slot === 'aks' || b.slot === 'aks' ? 22 : 34 : 0
}
function colour(outfit: Outfit): Note {
  if (!outfit.length) return note(0, () => 'Ortada bakacak renk yok.')
  const loud = outfit.filter(i => !neutral(i))
  if (!loud.length) return note(dull, () => 'Hepsi sakin renk, tek bir canlı parça havayı değiştirirdi.')
  if (loud.length === 1) return note(100, () => `Sakin renklerin arasında ${lower(loud[0].name)} güzel parlıyor.`)
  const faults: Fault[] = []
  let far = false
  loud.forEach((a, i) => loud.slice(i + 1).forEach(b => {
    const cost = clash(a, b)
    if (apart(a, b) > 142) far = true
    else if (cost) faults.push([cost, () => `${a.name} ile ${lower(b.name)} çekişiyor, yakın ya da tam karşıt renk seç.`])
  }))
  if (loud.length > 3) faults.push([crowd * (loud.length - 3), () => 'Her parça ayrı renkte bağırıyor, birkaçı sakin kalsın.'])
  const main = worst(faults)
  return note(left(faults), main?.[1] ?? (() => far ? 'Karşıt renkler birbirini iyi taşıyor.' : 'Renkler aynı aileden, göz yormuyor.'))
}

function whole(outfit: Outfit): Note {
  const faults: Fault[] = [], dress = has(outfit, 'elbise'), extras = outfit.filter(i => i.slot === 'aks')
  const over = outfit.find(i => dress && (i.slot === 'ust' || i.slot === 'alt'))
  if (!dress && !has(outfit, 'ust')) faults.push([45, () => 'Üstüne bir şey giymeyi unutmuşsun.'])
  if (!dress && !has(outfit, 'alt')) faults.push([45, () => 'Altı eksik, kombin yarım kalmış.'])
  if (!has(outfit, 'ayak')) faults.push([35, () => 'Ayakkabı yok, çorapla gidilmez.'])
  if (over) faults.push([40, () => `${outfit.find(i => i.slot === 'elbise')!.name} tek başına yeter, ${lower(over.name)} fazlalık.`])
  if (extras.length === 2 && extras[0].place === extras[1].place) faults.push([28, () => `${extras[0].name} ile ${lower(extras[1].name)} aynı yere sığmıyor.`])
  if (!extras.length) faults.push([bare, () => 'Toparlanmış, bir aksesuar son noktayı koyardı.'])
  return note(left(faults), worst(faults)?.[1] ?? (() => 'Baştan ayağa tamam, eksik fazla yok.'))
}

const blend = (fit: number, colour: number, whole: number) => Math.round(fit * .5 + colour * .25 + whole * .25)
export function judge(outfit: Outfit, invite: Invite): Verdict {
  const v = { fit: fit(outfit, invite), colour: colour(outfit), whole: whole(outfit) }
  return { ...v, total: blend(v.fit.points, v.colour.points, v.whole.points) }
}

export const actOf = (n: number) => Math.ceil(n / 3)
export const lives = 3
// What the jury wants: up with every act, always a little under what the rack can give.
export const passMark = (act: number) => Math.min(94, 70 + 9 * (act - 1))
const slack = 2
export const earned = (total: number, act: number) => total + 10 * (act - 1)
// The most the ranking accepts. The run ends there, so every table shows the same number.
export const most = 500_000
export const capped = (score: number) => Math.min(most, score)

// Every sensible outfit the rack holds, one accessory at most.
export function* outfits(rack: readonly Item[]): Generator<Item[]> {
  const on = (slot: Slot) => rack.filter(i => i.slot === slot)
  const bodies = [...on('ust').flatMap(a => on('alt').map(b => [a, b])), ...on('elbise').map(a => [a])]
  const shoes = on('ayak'), coats = [[], ...on('dis').map(i => [i])], extras = [...on('aks').map(i => [i]), []]
  for (const body of bodies) for (const shoe of shoes) for (const coat of coats) for (const extra of extras) yield [...body, shoe, ...coat, ...extra]
}
const far = (i: Item, invite: Invite) => Math.abs(i.formal - invite.formal) + (i.fits.includes(invite.scene) ? 0 : 1)
// Every pair is priced once, when the wardrobe opens.
const place = new Map(items.map((item, i) => [item, i]))
const prices = items.map(a => items.map(b => clash(a, b)))
// The best total on the rack, or the first one that is good enough. Likely pieces go first to find it soon.
// A new rack asks this of thousands of outfits, so it adds up numbers and leaves the sentences to judge();
// a test holds the two to the same totals.
export function ceiling(rack: readonly Item[], invite: Invite, enough = 101) {
  const parts = rack.map(i => ({
    slot: i.slot, at: place.get(i)!, warm: i.warm, dry: i.dry, slip: i.shape === 'terlik', loud: neutral(i) ? 0 : 1,
    load: load(i), gap: Math.abs(i.formal - invite.formal) * load(i), suits: i.fits.includes(invite.scene) ? 1 : 0, far: far(i, invite),
  })).sort((a, b) => a.far - b.far)
  type Part = typeof parts[number]
  const on = (slot: Slot) => parts.filter(i => i.slot === slot)
  const bodies = [...on('ust').flatMap(a => on('alt').map(b => [a, b])), ...on('elbise').map(a => [a])]
  const shoes = on('ayak'), coats = [null, ...on('dis')], extras = [...on('aks'), null]
  const worn: Part[] = []
  let top = 0
  for (const body of bodies) for (const shoe of shoes) for (const coat of coats) for (const extra of extras) {
    let n = 0
    for (const part of body) worn[n++] = part
    worn[n++] = shoe
    if (coat) worn[n++] = coat
    if (extra) worn[n++] = extra
    let warm = 0, dry = !invite.wet, slip = false, loud = 0, weight = 0, gap = 0, suits = 0, fights = 0
    for (let i = 0; i < n; i++) {
      const part = worn[i], row = prices[part.at]
      warm += part.warm
      dry ||= part.dry
      slip ||= part.slip
      loud += part.loud
      weight += part.load
      gap += part.gap
      suits += part.suits
      for (let k = 0; k < i; k++) fights += row[worn[k].at]
    }
    const fit = chill(warm - wanted[invite.air]) + (dry ? 0 : soaked) + (slip ? slippers : 0) + gap / weight * stiff + (lonely[suits] ?? 0)
    const colour = loud ? fights + crowd * Math.max(0, loud - 3) : 100 - dull
    const total = blend(Math.max(0, Math.round(100 - fit)), Math.max(0, 100 - colour), extra ? 100 : 100 - bare)
    if (total > top) top = total
    if (top >= enough) return top
  }
  return top
}

const least: Record<Slot, number> = { ust: 3, alt: 3, elbise: 1, dis: 2, ayak: 2, aks: 3 }
const order = Object.keys(least)
export function hang(invite: Invite, act: number, random: Random): { rack: Item[], mark: number } {
  let kept: Item[] = [], top = -1
  for (let attempt = 0; attempt < 30; attempt++) {
    const pool = [...items], rack: Item[] = [], size = 14 + Math.floor(random() * 5)
    // Chance alone comes first; a rack that fell short is hung again with every third piece fit for the place.
    const take = (all: Item[]) => {
      const close = attempt && rack.length % 3 === 0 ? all.filter(i => far(i, invite) < 2) : [], from = close.length ? close : all
      const item = from[Math.floor(random() * from.length)]
      pool.splice(pool.indexOf(item), 1)
      rack.push(item)
    }
    for (const slot of order as Slot[]) for (let i = 0; i < least[slot]; i++) take(pool.filter(p => p.slot === slot))
    while (rack.length < size) take(pool)
    const best = ceiling(rack, invite, passMark(act) + slack)
    if (best > top) { top = best; kept = rack }
    if (top >= passMark(act) + slack) break
  }
  // Should no rack come up to the bar, the bar comes down to the rack.
  return { rack: kept.sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot)), mark: Math.min(passMark(act), top) }
}

export function shuffled(random: Random): Invite[] {
  const all = [...invites]
  return invites.map(() => all.splice(Math.floor(random() * all.length), 1)[0])
}

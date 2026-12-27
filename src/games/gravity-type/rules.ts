import { createActs } from '../../shared/acts'
import { words } from './words'
export type Language = 'tr' | 'en'
export type Lock = { word: string; typed: number } | null

export type Placement = { x: number; y: number; width: number }

// Keep the flight height when possible, then try the nearest free row.
export function placeCapsule(item: Placement, placed: Placement[], width: number, height: number, size: number) {
  const stride = size + 6
  const rows = [Math.round(item.y), 0, height - size, ...placed.flatMap(p => [p.y - stride, p.y + stride])]
  rows.sort((a, b) => Math.abs(a - item.y) - Math.abs(b - item.y))
  for (const y of rows) {
    if (y < 0 || y + size > height) continue
    const near = placed.filter(p => Math.abs(p.y - y) < stride)
    const columns = [Math.round(item.x), ...near.flatMap(p => [p.x - item.width - 8, p.x + p.width + 8])]
    columns.sort((a, b) => Math.abs(a - item.x) - Math.abs(b - item.x))
    for (const x of columns) {
      if (x >= 0 && x + item.width <= width && near.every(p => x + item.width + 8 <= p.x || p.x + p.width + 8 <= x)) {
        return { ...item, x, y }
      }
    }
  }
  return item
}

export function letter(key: string, language: Language) {
  let lower = key.toLocaleLowerCase(language)
  // A Turkish Q layout types dotless i where English words expect i.
  if (language === 'en' && lower === 'ı') lower = 'i'
  return /^[a-zçğıöşü]$/.test(lower) ? lower : ''
}

export function typeKey(words: string[], lock: Lock, key: string, language: Language) {
  if (key === 'Escape' || key === 'Backspace') return { lock: null }
  const char = letter(key, language)
  if (!char) return { lock }
  const word = lock?.word ?? words.find(w => w.startsWith(char))
  const typed = lock?.typed ?? 0
  if (!word || word[typed] !== char) return { lock, mistake: true }
  if (typed + 1 === word.length) return { lock: null, popped: word }
  return { lock: { word, typed: typed + 1 } }
}

export function chooseWord(pool: string[], active: string[], random: number) {
  const options = pool.filter(w => !active.some(a => a[0] === w[0]))
  return options[Math.floor(random * options.length)] ?? null
}

export function risk(y: number, height: number) {
  return 1 + Math.round(20 * Math.max(0, Math.min(1, y / height))) / 10
}

export function multiplier(combo: number) {
  return 1 + Math.min(combo, 8) / 4
}

export function points(word: string, previousCombo: number, factor: number) {
  return Math.round(word.length * 10 * multiplier(previousCombo) * factor)
}

export function difficulty(level: number) {
  return { tier: Math.min(3, Math.floor(level * 5)), interval: 3.2 - 2 * Math.min(1, level) }
}
type Capsule = { word: string; x: number; y: number; vx: number; age: number; rise: number; gold: boolean }
export function createWorld(random: () => number, lang: Language) {
  const acts = createActs()
  let next = 0
  const w = {
    acts,
    items: [] as Capsule[],
    lock: null as Lock,
    lives: 3,
    score: 0,
    best: 0,
    combo: 0,
    letters: 0,
    slow: 0,
    revive() {
      w.lives = 1
      acts.hurt()
      next = 2
    },
    press(key: string) {
      const result = typeKey(
        w.items.map(i => i.word),
        w.lock,
        key,
        lang,
      )
      w.lock = result.lock
      if (result.mistake) w.combo = 0
      if (result.popped) {
        const i = w.items.findIndex(c => c.word === result.popped)
        const [item] = w.items.splice(i, 1)
        w.score += points(item.word, w.combo, risk(item.y, 1))
        w.best = Math.max(w.best, ++w.combo)
        w.letters += item.word.length
        if (item.gold) w.slow = 5
        return item
      }
      return result.mistake ? false : null
    },
    step(dt: number) {
      if (acts.tick(dt)) w.lives = Math.min(3, w.lives + 1)
      w.slow = Math.max(0, w.slow - dt)
      if ((next -= dt) <= 0) {
        const d = difficulty(acts.level)
        const word = chooseWord(
          words[lang][d.tier],
          w.items.map(i => i.word),
          random(),
        )
        if (word)
          w.items.push({
            word,
            x: random(),
            y: 1,
            age: 0,
            rise: 0.7 + random() * 0.29,
            vx: (random() - 0.5) * 0.38,
            gold: random() < 0.095,
          })
        next = d.interval
      }
      for (const i of w.items) {
        i.age += (dt * (w.slow && i.age > 0.5 ? 0.5 : 1)) / (5.8 - acts.level * 2)
        i.x += i.vx * dt
        if (i.x < 0 || i.x > 1) {
          i.vx *= -1
          i.x = Math.max(0, Math.min(1, i.x))
        }
        i.y = 1 - 4 * i.age * (1 - i.age) * i.rise
        if (i.age >= 1) {
          w.items.splice(w.items.indexOf(i), 1)
          if (w.lock?.word === i.word) w.lock = null
          w.combo = 0
          w.lives--
          acts.hurt()
          for (const other of w.items) {
            other.age = other.age > 0.5 ? Math.max(0.5, other.age - 0.2) : Math.min(0.5, other.age + 0.08)
            other.y = 1 - 4 * other.age * (1 - other.age) * other.rise
          }
          next = Math.max(next, 1.6)
          return i
        }
      }
    },
  }
  return w
}

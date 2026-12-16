export type Language = 'tr' | 'en'
export const keyboard = {
  tr: ['qwertyuıopğü', 'asdfghjklşi', 'zxcvbnmöç'],
  en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
}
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
      if (x >= 0 && x + item.width <= width &&
          near.every(p => x + item.width + 8 <= p.x || p.x + p.width + 8 <= x)) {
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

export function difficulty(score: number) {
  return { tier: Math.min(3, Math.floor(score / 500)), interval: Math.max(950, 2200 - score / 2) }
}

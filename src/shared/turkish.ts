// Suffixes after a proper name: Kule'de, ada'yı, bora_07'ye. They follow the sound of the word,
// so names that are not read as they are written get their sound here.
const sounds: Record<string, string> = {
  'Gravity Type': 'tayp', 'Tug-of-Type': 'tayp', 'Orbit Pulse': 'pals', 'Quick-Draw': 'dro', 'Glitch Matrix': 'matriks',
  // Harf takes thin vowels: harfte, harfi.
  'Beş Harf': 'hef',
}
// "Duvar Düellosu" already carries a possessive, which puts an n before the next suffix.
const owned = /(?:Düellosu|Hokeyi)$/
const digits = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz']
const tens = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan']

function sound(name: string) {
  if (sounds[name]) return sounds[name]
  const word = name.toLocaleLowerCase('tr').replace(/[^\p{L}\d]+$/u, '')
  const [, digit, zeros] = word.match(/([1-9])(0*)$/) ?? []
  if (digit) return zeros.length === 0 ? digits[+digit] : zeros.length === 1 ? tens[+digit] : zeros.length === 2 ? 'yüz' : zeros.length < 6 ? 'bin' : 'milyon'
  if (word.endsWith('0')) return digits[0]
  // Without a vowel the letters are read one by one, and each ends in e.
  return /[aeıioöuü]/.test(word) ? word : 'e'
}

export type Case = 'in' | 'object' | 'to'
export function withSuffix(name: string, which: Case) {
  const word = sound(name)
  const vowel = word.match(/[aeıioöuü](?=[^aeıioöuü]*$)/)![0]
  const wide = 'aıou'.includes(vowel) ? 'a' : 'e'
  const buffer = owned.test(name) ? 'n' : /[aeıioöuü]$/.test(word) ? 'y' : ''
  if (which === 'in') return `${name}'${buffer === 'n' ? 'n' : ''}${/[fstkçşhpx]$/.test(word) ? 't' : 'd'}${wide}`
  if (which === 'to') return `${name}'${buffer}${wide}`
  return `${name}'${buffer}${{ a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[vowel]}`
}

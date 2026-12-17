export type Side = 0 | 1
export type Language = 'tr' | 'en'
export const keys = ['qwert asdfg zxcvb', 'yuıopğü hjklşi nmöç']

export const words = {
  tr: [
    'ara ata bar bat bez gaz dar dev der ses var ver saz zar' +
      ' arsa adet baba baca bade bere dede deve dere ders eser evet fare gece sera sert tava ters veda vefa' +
      ' zarar radar sefer cadde beste deste devasa defter servet sebze adres taraf gazete berber',
    'kum mum pul yol ilk iyi iki kil kim koy kol mil pil yok yük yön çim çöp kıl kuş' +
      ' oyun koyu okul uyku konu kilo kuyu ünlü mini kimi iplik limon lokum küçük önlük koyun köylü' +
      ' uyumlu oyunlu mümkün hüküm mumluk kimlik klinik',
  ],
  en: [
    'art axe bar bat bed bag car cat cab ear eat far fat red rat saw sea set tea web wet war' +
      ' bear beat best card cart cave crab data date deer draw east face fast fear free gate race read rest star tree wave wear' +
      ' bread brave craft grass great taste sweet trade water extra street secret desert',
    'hop hip him ink ill joy kin lip oil pin pop pun you yum' +
      ' hill holy hook join jump honk link look loom moon milk monk noon pink pony pool pump upon only' +
      ' union onion pinky puppy nylon hippo imply uphill unholy homily plummy',
  ],
}

export function owner(key: string, language: Language) {
  let letter = key.toLocaleLowerCase(language)
  if (language === 'en' && (key === 'ı' || key === 'İ')) letter = 'i'
  if (letter.length !== 1 || letter === ' ') return
  const side = keys.findIndex(group => group.includes(letter))
  if (side >= 0) return { side: side as Side, letter }
}

export const goal = 24
export const target = (bestOf: 3 | 5) => (bestOf + 1) / 2

// Both players see the same length sequence, even when one gets ahead.
const lengths = [3, 4, 4, 5, 3, 5, 4, 6]
export function pick(language: Language, side: Side, index: number, random: number, last = '') {
  const pool = words[language][side].split(' ').filter(word =>
    word.length === lengths[index % lengths.length] && word !== last)
  return pool[Math.floor(random * pool.length)]
}

function player(word: string) {
  return { word, typed: 0, combo: 0, clean: true, errors: 0, completed: 0 }
}

export function newRound(left: string, right: string) {
  return { players: [player(left), player(right)], position: 0, winner: null as Side | null }
}

export type Round = ReturnType<typeof newRound>

export function press(round: Round, side: Side, letter: string, nextWord: string): Round {
  if (round.winner !== null) return round
  const players = [...round.players]
  const p = players[side] = { ...players[side] }
  if (letter !== p.word[p.typed]) {
    p.combo = 0
    p.clean = false
    p.errors++
  } else if (++p.typed === p.word.length) {
    const boost = p.combo === 3
    const push = p.word.length * (boost ? 2 : 1)
    const position = round.position + (side === 0 ? push : -push)
    p.combo = boost || !p.clean ? 0 : p.combo + 1
    p.completed++
    p.clean = true
    p.typed = 0
    p.word = nextWord
    return { players, position: Math.max(-goal, Math.min(goal, position)),
      winner: Math.abs(position) >= goal ? side : null }
  }
  return { ...round, players }
}

export function wpm(count: number, milliseconds: number) {
  return milliseconds > 0 ? Math.round(count * 60000 / milliseconds) : 0
}

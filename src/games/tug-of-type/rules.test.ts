import { expect, it } from 'vitest'
import { goal, newRound, owner, pick, press, target, words, wpm, type Round, type Side } from './rules'

for (const language of ['tr', 'en'] as const) {
  it(language + ' pools stay on separate halves and offer equal lengths', () => {
    const seen = new Set<string>()
    for (const side of [0, 1] as const) {
      for (const word of words[language][side].split(' ')) {
        expect(word.length).toBeGreaterThanOrEqual(3)
        for (const letter of word) {
          expect(owner(letter, language), word).toEqual({ side, letter })
          if (side) expect(seen.has(letter)).toBe(false)
          else seen.add(letter)
        }
      }
    }
    for (let i = 0; i < 16; i++) {
      const left = pick(language, 0, i, 0)
      const right = pick(language, 1, i, .99)
      expect(left.length).toBe(right.length)
      for (const side of [0, 1] as const)
        expect(pick(language, side, i, 0, side ? right : left)).toBeTruthy()
    }
  })
}

it('routes P and distinguishes dotted and dotless I', () => {
  expect(owner('P', 'tr')).toEqual({ side: 1, letter: 'p' })
  expect(owner('I', 'tr')?.letter).toBe('ı')
  expect(owner('İ', 'tr')?.letter).toBe('i')
  expect(owner('ı', 'en')?.letter).toBe('i')
  expect(owner('Escape', 'tr')).toBeUndefined()
})

function finish(round: Round, side: Side) {
  const { word, typed } = round.players[side]
  for (const letter of word.slice(typed)) round = press(round, side, letter, word)
  return round
}

it('keeps interleaved letters and mistakes independent', () => {
  const start = newRound('ara', 'oyun')
  let r = press(press(start, 0, 'a', ''), 1, 'o', '')
  r = press(r, 0, 'b', '')
  expect(start.players[0].typed).toBe(0)
  expect(r.players.map(p => p.typed)).toEqual([1, 1])
  r = finish(finish(r, 0), 1)
  expect(r.position).toBe(-1)
  expect(r.players.map(p => p.combo)).toEqual([0, 1])
})

it('doubles only the fourth push and loses the boost on error', () => {
  let r = newRound('ara', 'kum')
  for (let i = 0; i < 3; i++) r = finish(r, 0)
  expect(finish(press(r, 0, 'b', ''), 0).position).toBe(12)
  r = finish(r, 0)
  expect(r.position).toBe(15)
  expect(finish(r, 0).position).toBe(18)
})

it('locks either goal and counts majority wins and words per minute', () => {
  for (const side of [0, 1] as const) {
    let r = newRound('radar', 'limon')
    for (let i = 0; i < 5; i++) r = finish(r, side)
    expect(r.winner).toBe(side)
    expect(Math.abs(r.position)).toBe(goal)
    expect(finish(r, 1)).toBe(r)
  }
  expect([target(3), target(5)]).toEqual([2, 3])
  expect(wpm(10, 30000)).toBe(20)
})

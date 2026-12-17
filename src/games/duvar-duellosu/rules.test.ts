import { describe, expect, it } from 'vitest'
import { bot, initial, legalWall, moves, play, type State, type Wall } from './rules'

const h = (at: number): Wall => ({ at, axis: 'h' })
const v = (at: number): Wall => ({ at, axis: 'v' })

describe('Duvar Düellosu', () => {
  it('ortadan başlar, sırayı değiştirir ve süre aşımında pas geçer', () => {
    const s = initial()
    expect(s.stock).toEqual([10, 10])
    expect(moves(s)).toEqual([67, 75, 77])
    expect(play(s, 66)).toBe(s)
    const next = play(s, 67)
    expect(next.pawns).toEqual([67, 4])
    expect(moves(next)).toEqual([13, 3, 5])
    expect(play(next, 'pass')).toEqual({ ...next, turn: 0, turns: 2 })
    expect(s.pawns).toEqual([76, 4])
  })

  it('komşu rakibin üstünden atlar, arkası kapalıysa yalnız açık yanlara geçer', () => {
    const s: State = { ...initial(), pawns: [40, 31] }
    expect(moves(s)).toEqual([22, 49, 39, 41])
    expect(moves({ ...s, walls: [h(22), v(30)] })).toEqual([32, 49, 41])
    expect(moves({ ...s, walls: [h(31)] })).toEqual([49, 39, 41])
    expect(new Set(moves({ ...s, pawns: [37, 36] }))).toEqual(new Set([28, 46, 27, 45, 38]))
    expect(moves({ ...s, pawns: [40, 41] })).toContain(42)
  })

  it('duvar iki kareyi keser, üst üste binemez ve kesişemez', () => {
    const s = play(initial(), h(66))
    expect(s.stock).toEqual([9, 10])
    for (const w of [h(65), h(66), h(67), v(66), h(8), v(72)]) expect(play(s, w)).toBe(s)
    expect(legalWall(s, h(68))).toBe(true)
    expect(legalWall({ ...s, stock: [10, 0] }, v(3))).toBe(false)
    expect(legalWall(play(s, v(3)), v(12))).toBe(false)
    for (const at of [75, 76]) expect(moves({ ...s, turn: 0, pawns: [at, 4] })).not.toContain(at - 9)
  })

  it('başlangıç kenarlarının ikisinde de son yolu açık tutar', () => {
    for (const base of [0, 63]) {
      const s = { ...initial(), walls: [h(base), h(base+2), h(base+4), h(base+6)] }
      expect(legalWall(s, v(base+7))).toBe(false)
      expect(legalWall(s, v(34))).toBe(true)
    }
  })

  it('hedefe varınca iki renk için de oyunu kilitler', () => {
    for (const turn of [0, 1] as const) {
      const s = play({ ...initial(), turn, pawns: [9, 71] }, turn ? 80 : 0)
      expect(s.winner).toBe(turn)
      expect(play(s, 'pass')).toBe(s)
      expect(moves(s)).toEqual([])
    }
  })

  it('bot yasal oynar, akıllı seviyeler bitişi ve gerideyken engellemeyi seçer', () => {
    const s: State = { ...initial(), turn: 1, pawns: [9, 4] }
    for (const level of ['Kolay', 'Orta', 'Zor'] as const) {
      for (const roll of [0, .24, .9]) expect(play(s, bot(s, level, roll))).not.toBe(s)
      if (level === 'Kolay') continue
      expect(bot(s, level, .2)).toEqual(h(0))
      expect(bot({ ...s, pawns: [9, 67] }, level, .2)).toBe(76)
      expect(bot({ ...s, stock: [10, 0] }, level, .2)).toBe(13)
    }
  })
})

import { expect, test } from 'vitest'
import { formation, revive, COOLDOWN, HZ, RETURN, WARNING, WINDOW, initial, press, step, type State } from './rules'

function advance(s: State, ticks: number) {
  for (let i = 0; i < ticks; i++) s = step(s).state
  return s
}

function approach(ticks: number) {
  const s = initial()
  return advance(s, s.turrets[0].ticks - ticks)
}

test('ilk dalgada uyarıdan sonra tek yavaş mermi gelir ve kalkan onu durdurur', () => {
  const s = initial()
  expect(s.turrets).toHaveLength(1)
  expect(s.turrets[0].flight).toBeGreaterThan(HZ)
  expect(s.turrets[0].ticks - s.turrets[0].flight).toBe(WARNING)
  const blocked = advance(s, s.turrets[0].ticks)
  expect(blocked.lives).toBe(3)
  expect(blocked.score).toBe(0)
  expect(blocked.turrets[0].ticks).toBe(s.period)
})

test('150 ms sınırında ve son adımda tam sektirme olur, taret dönüşte yok olur', () => {
  expect(WINDOW / HZ).toBe(0.15)
  for (const ticks of [WINDOW, 1]) {
    const s = approach(ticks)
    const reflected = advance(press(s), ticks)
    expect(s.score).toBe(0)
    expect(reflected.score).toBe(100)
    expect(reflected.cooldown).toBe(0)
    expect(advance(reflected, RETURN - 1).turrets).toHaveLength(1)
    expect(advance(reflected, RETURN).turrets).toHaveLength(0)
  }
})

test('dalgalar art arda tamamlanabilir ve her mermi kendi taretine döner', () => {
  let s = initial()
  for (let i = 0; i < 120 * HZ && s.wave < 9; i++) {
    const incoming = s.turrets.find(t => t.ticks === WINDOW)
    if (incoming) s = press({ ...s, angle: incoming.angle })
    s = step(s).state
  }
  expect(s.wave).toBe(9)
  expect(s.lives).toBe(3)
  expect(s.combo).toBe(
    Array.from({ length: 8 }, (_, i) => formation(i + 1).turrets.reduce((sum, t) => sum + t.hp, 0)).reduce((x, y) => x + y),
  )
})

test('erken ve boş basış bekleme başlatır, art arda basmak pencereyi açmaz', () => {
  expect(press(initial()).cooldown).toBe(COOLDOWN)
  let s = approach(WINDOW + 1)
  for (let i = 0; i <= WINDOW; i++) s = step(press(s)).state
  expect(s.score).toBe(0)
  expect(advance(s, COOLDOWN).cooldown).toBe(0)
})

test('açı sınırında kalkan sarılır, temastan önce dönünce mermi merkeze ulaşır', () => {
  const s = press({ ...approach(1), angle: 2 * Math.PI - 0.01 })
  expect(step(s).state.score).toBe(100)
  const missed = advance({ ...s, angle: Math.PI }, 60)
  expect(missed.lives).toBe(2)
  const end = advance(missed, missed.period * 2)
  expect(end.lives).toBe(0)
  expect(step(end).state).toEqual(end)
})

test('ardışık sektirmeler puanı katlar, normal blok komboyu sıfırlar', () => {
  const s = { ...approach(1), combo: 2 }
  expect(step(press(s)).state.score).toBe(300)
  expect(step(s).state.combo).toBe(0)
})

test('ileri dalgada hızlı mermi ve iki sektirme gerektiren zırh bulunur', () => {
  const wave = step({ ...initial(), wave: 9, pause: 1 }).state
  const armor = wave.turrets[0]
  expect(wave.turrets.some(t => t.flight < HZ)).toBe(true)
  const s = { ...wave, angle: armor.angle, turrets: [armor] }
  const first = advance(press(advance(s, armor.ticks - 1)), RETURN + 1)
  expect(first.turrets[0].hp).toBe(1)
  const second = advance(press(advance(first, first.turrets[0].ticks - 1)), RETURN + 1)
  expect(second.turrets).toHaveLength(0)
  expect(second.score).toBe(300)
})

test('every third wave restores one heart and six turrets wait for act five', () => {
  for (let i = 1; i <= 12; i++) expect(formation(i).turrets.length).toBeLessThan(6)
  expect(formation(14).turrets).toHaveLength(6)
  expect(step({ ...initial(), lives: 1, wave: 3, pause: 1 }).state.lives).toBe(2)
  expect(revive({ ...initial(), lives: 0 }).lives).toBe(1)
})

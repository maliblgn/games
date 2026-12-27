import { describe, expect, it } from 'vitest'
import {
  createWorld,
  arena,
  difficulty,
  drag,
  follow,
  heavyThreshold,
  initial,
  playerSpeed,
  reach,
  resolve,
  speed,
  step,
  swing,
  threshold,
} from './rules'

const bounds = { width: 800, height: 600 }
const player = { x: 400, y: 300 }
const enemy = { x: 512, y: 300, heavy: false, warning: 0 }
const ball = { x: 512, y: 300, vx: 0, vy: 0 }

describe('hareket', () => {
  it('çapraz hızı sınırlar ve hedefi geçmez', () => {
    const p = follow(player, { x: 700, y: 600 }, playerSpeed)
    expect(Math.hypot(p.x - player.x, p.y - player.y)).toBeCloseTo(playerSpeed * step)
    expect(follow(player, { x: 401, y: 300 }, playerSpeed).x).toBe(401)
  })

  it('gevşek zincirde top geride kalır', () => {
    expect(swing(ball, { x: 405, y: 300 }, bounds)).toEqual(ball)
  })

  it('dairesel harekette zincir uzamadan ağır düşman hızına ulaşır', () => {
    let p = player
    let b = ball
    let peak = 0
    for (let i = 0; i < 600; i++) {
      const angle = i * step * 4
      p = follow(p, { x: 400 + 85 * Math.cos(angle), y: 300 + 85 * Math.sin(angle) }, playerSpeed)
      b = swing(b, p, bounds)
      expect(Math.hypot(b.x - p.x, b.y - p.y)).toBeLessThanOrEqual(reach + 1e-6)
      peak = Math.max(peak, speed(b))
    }
    expect(peak).toBeGreaterThan(heavyThreshold)
  })
})

describe('çarpışma', () => {
  it('her tür için eşik aşılmalıdır', () => {
    for (const heavy of [false, true]) {
      const limit = heavy ? heavyThreshold : threshold
      const enemies = [{ ...enemy, heavy }]
      expect(resolve(initial, player, { ...ball, vx: limit }, enemies).killed).toHaveLength(0)
      expect(resolve(initial, player, { ...ball, vx: limit + 1 }, enemies).killed).toHaveLength(1)
    }
  })

  it('ardışık isabetleri çarpar, yavaşlayınca yalnız zinciri sıfırlar', () => {
    const fast = { ...ball, vx: threshold + 1 }
    const first = resolve(initial, player, fast, [enemy]).stats
    const second = resolve(first, player, fast, [enemy]).stats
    expect(second).toMatchObject({ score: 300, chain: 2, best: 2 })
    expect(resolve(second, player, ball, []).stats).toMatchObject({ score: 300, chain: 0, best: 2 })
  })

  it('uyarı sırasında iki taraf da hasar almaz', () => {
    const warning = { ...enemy, warning: 0.1 }
    const result = resolve(initial, enemy, { ...ball, vx: 800 }, [warning])
    expect(result.survivors).toEqual([warning])
    expect(result.stats).toEqual(initial)
  })

  it('tek can düşürür ve dokunulmazlık sona erer', () => {
    let stats = resolve(initial, enemy, ball, [enemy, enemy]).stats
    expect(stats.lives).toBe(2)
    expect(resolve(stats, enemy, ball, [enemy]).stats.lives).toBe(2)
    for (let i = 0; i < 200; i++) stats = resolve(stats, player, ball, []).stats
    expect(resolve(stats, enemy, ball, [enemy]).stats.lives).toBe(1)
  })

  it('unlocks enemy types by act and cracks a shield before a kill', () => {
    expect(difficulty(1, 1).heavyChance).toBe(0)
    expect(difficulty(1, 2).shell).toBe(0)
    expect(difficulty(0, 3).shell).toBeGreaterThan(0)
    expect(difficulty(1, 3).split).toBe(0)
    expect(difficulty(0, 4).split).toBeGreaterThan(0)
    const fast = { ...ball, vx: 500 }
    const r = resolve(initial, player, fast, [{ ...enemy, shell: true }])
    expect(r.cracked).toHaveLength(1)
    expect(r.survivors[0].shell).toBe(false)
    expect(r.stats.score).toBe(0)
  })
})

it('keeps the field between the HUD and hint in both orientations', () => {
  for (const [w, h] of [
    [360, 640],
    [640, 360],
  ]) {
    const { bounds, scale, top } = arena(w, h, true)
    expect(bounds.width * scale).toBeCloseTo(w)
    expect(bounds.height * scale + top).toBeCloseTo(h)
    expect(bounds.height).toBeGreaterThanOrEqual(400)
  }
  expect(arena(800, 600, false).bounds).toEqual(bounds)
})

it('maps finger deltas to world units and clamps the player', () => {
  expect(drag(player, { x: 20, y: -30 }, bounds, 0.5)).toEqual({ x: 440, y: 240 })
  expect(drag(player, { x: 500, y: -500 }, bounds, 1)).toEqual({ x: 788, y: 12 })
})

it('takes exactly one gift with the ball and splits a defeated enemy', () => {
  const w = createWorld(() => 0.5, bounds)
  w.acts.tick(60 - step / 2)
  w.step(player)
  expect(w.gifts.length).toBe(2)
  for (let i = 0; i < 245; i++) w.step(player)
  Object.assign(w.player, w.gifts[1])
  Object.assign(w.ball, w.gifts[1])
  w.step(player)
  expect(w.gifts).toHaveLength(0)
  expect(w.slow).toBe(60)
  w.player = player
  w.ball = { ...ball, vx: -500 }
  w.enemies = [{ ...enemy, split: true }]
  w.step(player)
  expect(w.enemies.map(e => e.small)).toEqual([true, true])
})

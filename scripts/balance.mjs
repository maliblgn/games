// node balance.mjs (Node 22.18+). Fixed seeds, no revives. Times in seconds.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes, registerHooks } from 'node:module'
import { seeded } from '../src/shared/seed.ts'
import { createActs } from '../src/shared/acts.ts'
registerHooks({
  resolve(id, ctx, next) {
    return next(id.startsWith('.') && !id.endsWith('.ts') ? id + '.ts' : id, ctx)
  },
})
const source = (name, old, file = 'rules') => {
  const path = 'src/games/' + name + '/' + file + '.ts'
  return old ? execFileSync('git', ['show', '00a280e:' + path], { encoding: 'utf8' }) : readFileSync(path, 'utf8')
}
const inline = code => import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(code)).toString('base64'))
const load = (name, old, file = 'rules') =>
  old ? inline(source(name, true, file)) : import('../src/games/' + name + '/' + file + '.ts')
const skills = [
  { react: 0.42, spread: 0.12, lapse: 0.09 },
  { react: 0.3, spread: 0.06, lapse: 0.03 },
]
let random, roll, s
const error = () => Math.sqrt(-2 * Math.log(1 - roll())) * Math.cos(2 * Math.PI * roll()) * s.spread
const lapse = () => roll() < s.lapse
const delay = () => Math.max(0.1, s.react + error())
const cap = 1200,
  field = { width: 900, height: 620 }
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

function kutup(K, old) {
  const w = old ? { run: K.initial, obstacles: [{ at: 700, side: -1 }] } : K.createWorld(random)
  let seen,
    flip = Infinity,
    t = 0
  while (!w.run.dead && t < cap) {
    const r = w.run
    if (old) {
      let last = w.obstacles.at(-1)
      while (last.at < r.distance + 900) {
        last = K.nextObstacle(last.at, random())
        w.obstacles.push(last)
      }
    }
    const o = w.obstacles.find(o => o.at > r.distance - 47 && o.at < r.distance + 470)
    if (o !== seen) {
      seen = o
      flip =
        o?.side === r.pole
          ? t +
            (lapse() ? (o.at - r.distance) / (old ? K.difficulty(r.distance).speed : w.speed) : s.react + Math.abs(error()))
          : Infinity
    }
    if (t >= flip) {
      w.run = { ...r, pole: -r.pole }
      flip = Infinity
    }
    if (old) {
      w.run = K.advance(w.run, w.obstacles, []).run
      if (w.obstacles[0].at < r.distance - 100) w.obstacles.shift()
    } else w.step()
    t += K.step
  }
  return t
}
function ayna(A) {
  let st = A.initial(),
    t = 0,
    aim = null,
    turn = 0,
    press = Infinity
  while (st.lives && t < cap) {
    let threat,
      n = 0
    for (const q of st.turrets)
      if (q.ticks > 0 && q.ticks <= q.flight) {
        n++
        if (!threat || q.ticks < threat.ticks) threat = q
      }
    if (!threat) aim = null
    else if (threat.angle !== aim) {
      aim = threat.angle
      const hit = t + threat.ticks / A.HZ
      turn = t + s.react * (1 + 0.65 * (n - 1)) + Math.abs(error()) + (lapse() ? 1 : 0)
      press = lapse() ? Infinity : Math.max(turn, hit - 0.07 + error())
    }
    if (aim !== null && t >= turn) {
      const d = Math.atan2(Math.sin(aim - st.angle), Math.cos(aim - st.angle))
      st.angle += Math.max(-0.12, Math.min(0.12, d))
    }
    if (t >= press) {
      st = A.press(st)
      press = Infinity
    }
    st = A.step(st).state
    t += 1 / A.HZ
  }
  return t
}
function orbit(O, old) {
  if (!old) {
    const w = O.createWorld(random)
    let launchAt = -1
    while (w.lives && w.acts.time < cap) {
      if (launchAt < 0) {
        const d = O.difficulty(w.acts.level, w.acts.act)
        let wait = ((((w.goal.facing - Math.PI - w.start) * w.direction) % O.TAU) + O.TAU) % O.TAU
        if (wait / d.speed < s.react) wait += O.TAU
        launchAt = Math.max(s.react * d.speed, wait + (lapse() ? 3 : 1) * error() * d.speed)
      }
      if (w.travel >= launchAt) {
        w.launch()
        launchAt = Infinity
      }
      if (w.step(1 / 60)) launchAt = -1
    }
    return w.acts.time
  }
  let stats = O.initial,
    t = 0,
    wait = 1.85
  while (t < cap) {
    const d = O.difficulty(stats.score)
    const goal = { x: O.spacing, y: 0, facing: Math.PI, halfArc: d.halfArc }
    if (wait / d.speed < s.react) wait += O.TAU
    const a = (lapse() ? 3 : 1) * error() * d.speed
    const shot = O.shoot({ x: 0, y: 0 }, a, goal)
    const dt = Math.max(s.react, (wait + a) / d.speed) + (shot.distance - O.radius) / 510
    t += dt
    if (shot.hit === 'miss' || (d.spikes && O.collides(wait + a))) return t
    else {
      stats = O.award(stats, shot.hit)
      wait = random() * O.TAU
    }
  }
  return t
}
function yanki(Y, old) {
  let player = { x: 0.5, y: 0.5 },
    path = [player],
    state = Y.initial,
    t = 0,
    aim = player,
    think = 0
  const spawn = () =>
    Y.spawn(
      player,
      state.ghosts,
      field,
      Array.from({ length: 16 }, () => ({ x: 0.04 + random() * 0.92, y: 0.04 + random() * 0.92 })),
    )
  const w = old ? { player, state, core: spawn(), lives: 1 } : Y.createWorld(random, field)
  while (w.lives && t < cap) {
    if (t >= think) {
      think = t + delay()
      aim = lapse() ? { x: roll(), y: roll() } : { x: w.core.x + error() * 0.14, y: w.core.y + error() * 0.19 }
      // Sidestep a ghost approaching the direct path.
      for (const g of w.state.ghosts) {
        const q = g.path[g.index],
          p = w.player
        if (Y.distance(p, q, field) < 95) {
          aim = { x: p.x + (p.y - q.y), y: p.y - (p.x - q.x) }
          break
        }
      }
    }
    if (old) {
      w.player = player = Y.move(player, aim, field)
      path.push(player)
      for (let i = 0; i < state.ghosts.length; i++) {
        const r = Y.replay(state.ghosts[i], player, field, path.length - 1)
        if (r.hit) return t
        state.ghosts[i] = r.ghost
      }
      if (Y.distance(player, w.core, field) <= Y.radius + Y.coreRadius) {
        w.state = state = Y.collect(state, path)
        if (!state.collected) path = [player]
        w.core = spawn()
      }
    } else w.step(aim)
    t += 1 / Y.hz
  }
  return t
}
function balyoz(B, old) {
  let t = 0,
    think = 0,
    phase = 0,
    aim = { x: 450, y: 310 },
    spawn = 1
  const w = old
    ? { player: aim, ball: { x: 562, y: 310, vx: 0, vy: 0 }, stats: B.initial, enemies: [] }
    : B.createWorld(random, field)
  while (w.stats.lives && t < cap) {
    if (t >= think) {
      think = t + delay()
      phase += 1 + error()
      const gift = w.gifts?.[0]
      const center = gift ?? { x: 450, y: 310 },
        r = gift ? 94 : 188
      aim = lapse()
        ? { x: roll() * 900, y: roll() * 620 }
        : { x: center.x + r * Math.cos(phase), y: center.y + r * Math.sin(phase) }
    }
    if (old) {
      w.player = B.inside(B.follow(w.player, aim, B.playerSpeed), B.playerRadius, field)
      w.ball = B.swing(w.ball, w.player, field)
      const d = B.difficulty(w.stats.score)
      if ((spawn -= B.step) <= 0) {
        const side = Math.floor(random() * 4)
        w.enemies.push({
          ...B.inside({ x: (side < 2 ? side : random()) * 900, y: (side >= 2 ? side - 2 : random()) * 620 }, 22, field),
          heavy: random() < d.heavyChance,
          warning: 0.85,
        })
        spawn += d.interval
      }
      for (const e of w.enemies)
        if (e.warning > 0) e.warning -= B.step
        else Object.assign(e, B.follow(e, w.player, d.pace * (e.heavy ? 0.72 : 1)))
      const result = B.resolve(w.stats, w.player, w.ball, w.enemies)
      w.stats = result.stats
      w.enemies = result.survivors
    } else w.step(aim)
    t += B.step
  }
  return t
}
function gravity(G, old, pool) {
  let t = 0,
    next = 0,
    items = [],
    lives = 3,
    score = 0,
    combo = 0
  const w = old ? null : G.createWorld(random, 'tr')
  let typing,
    finish = 0
  while ((old ? lives : w.lives) && t < cap) {
    if (old && t >= next) {
      const d = G.difficulty(score)
      const word = G.chooseWord(
        pool[d.tier],
        items.map(i => i.word),
        random(),
      )
      // Flight time from the original Matter launch and gravity, 620px field.
      if (word) items.push({ word, end: t + 4 * Math.sqrt((1 - 12 / 620) * (0.72 + random() * 0.27)) })
      next = t + d.interval / 1000
    }
    const first = old ? items[0] : w.items[0]
    if (first !== typing) {
      typing = first
      if (first) {
        finish = t + delay()
        for (const ch of first.word) finish += Math.max(0.07, s.react * 0.72 + error() * 0.6) + (lapse() ? s.react : 0)
      }
    }
    if (first && t >= finish) {
      if (old) {
        items.shift()
        score += G.points(first.word, combo++, G.risk(1 - ((first.end - t) * (t - first.end + 3.65)) / 4, 1))
      } else for (const key of first.word) w.press(key)
    } else if (old && first && first.end <= t) {
      items.shift()
      lives--
      combo = 0
    }
    if (!old) w.step(1 / 30)
    t += 1 / 30
  }
  return t
}
function matrix(M, old, ordered) {
  let st = M.initial,
    t = 0
  for (let level = 1; t < cap; level++) {
    const config = M.settings(level)
    const b = M.pattern(level, Array.from({ length: config.count + config.traps }, random))
    st = { ...st, found: [], mistakes: [] }
    if (!old && level % 5 === 1 && level > 1) {
      st.lives = Math.min(3, st.lives + 1)
      t += 2.1
    }
    t += (b.duration / 1000) * (ordered ? b.count : 1) + 0.28 + (b.rotate ? 0.65 : 0)
    let recalled = 0
    while (st.found.length < b.count) {
      t += delay()
      // Beyond the remembered span, each extra tile increases confusion.
      const span = (ordered ? 4 : 5) + (b.duration / 1000 / s.react) * 0.45
      const load = Math.max(0, b.count - recalled - span)
      const miss = roll() < s.lapse * (b.count / 10) + load * s.spread * 0.45 + (b.rotate ? s.spread * 0.25 : 0)
      const cell = miss ? Math.floor(roll() * b.size ** 2) : b.answers.find(i => !st.found.includes(i))
      const next = M.select(st, b.answers, ordered ? 'ordered' : 'classic', cell)
      if (!next.lives) return t
      if (!old && next.lives < st.lives) {
        t += M.reminder
        recalled = st.found.length
      }
      st = next
    }
    t += 1.35
  }
  return t
}
// Expose the simulation at the render boundary without changing either Atılım engine.
async function dashBot(old) {
  const code = source('atilim', old, 'game').replace(/^import .*$/gm, '')
  const start = code.indexOf('  function loop(')
  const game = code.slice(0, start).replaceAll('Math.random()', 'finish.random()')
  const { setup } = await inline(
    source('atilim', old) +
      '\n' +
      `
 let createActs
 const matchMedia=()=>({matches:false}),document={hidden:false},sound=()=>{},vibrate=sound,getSettings=()=>({reducedMotion:true}),moveScraps=a=>a,colors={}
 ${game}
 paused=false
 return {update,fire(p){aim=p;launch()},get scene(){return {player,enemies,stats,gems:${old ? '[]' : 'gems'}}}}
 }
 export function setup(host,acts){createActs=acts;return play({clientWidth:900,clientHeight:620,getContext(){return {}}},host)} `,
  )
  return () => {
    const w = setup({ random, act() {} }, createActs)
    let t = 0,
      think = 0
    while (t < cap) {
      if (t >= think) {
        const { player, enemies, gems, stats } = w.scene
        if (!stats.lives) break
        think = t + delay()
        const q = gems[0] ?? enemies.filter(e => e.warning <= 0).sort((a, b) => dist(a, player) - dist(b, player))[0]
        if (q && (gems.length || dist(q, player) < 285)) {
          const angle = Math.atan2(q.y - player.y, q.x - player.x) + (lapse() ? 1 : error() * 0.8)
          w.fire({ x: player.x + Math.cos(angle), y: player.y + Math.sin(angle) })
        }
      }
      w.update(1 / 60)
      t += 1 / 60
    }
    return t
  }
}
console.log('Game | Before (novice, intermediate) | After (novice, intermediate)')
console.time('Runtime')
for (const [name, bot] of Object.entries({
  kutup,
  ayna,
  'orbit-pulse': orbit,
  yanki,
  balyoz,
  'gravity-type': gravity,
  'glitch-matrix': matrix,
  ordered: matrix,
  atilim: dashBot,
})) {
  if (process.argv.length > 2 && !process.argv.includes(name)) continue
  const results = []
  for (const old of [true, false]) {
    const rules = bot === dashBot ? null : await load(name === 'ordered' ? 'glitch-matrix' : name, old)
    const extra = bot === gravity ? (await load(name, old, 'words')).words.tr : name === 'ordered'
    const run = bot === dashBot ? await dashBot(old) : () => bot(rules, old, extra)
    for (s of skills) {
      const times = Array.from({ length: 101 }, (_, i) => {
        random = seeded(101 + i)
        roll = seeded(923 + i)
        return run()
      }).sort((a, b) => a - b)
      results.push(Math.round(times[50]))
    }
    if (process.env.BEFORE) break
  }
  console.log(name, ...results)
}

console.timeEnd('Runtime')

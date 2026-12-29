// node scripts/balance-keyif.mjs [game] (Node 22.18+). Fixed seeds, no revives. Minutes and points.
import { registerHooks } from 'node:module'
import { seeded } from '../src/shared/seed.ts'
registerHooks({
  resolve(id, ctx, next) {
    return next(id.startsWith('.') && !/\.\w+$/.test(id) ? id + '.ts' : id, ctx)
  },
})
const load = name => import('../src/games/' + name + '/rules.ts')
const rounds = 201
let random, roll

// sees: the share of the open moves noticed before choosing. pace: seconds a move takes.
const eyes = { novice: { sees: .12, pace: 4.2 }, intermediate: { sees: .3, pace: 3.4 }, expert: { sees: .9, pace: 3 } }
function buket(B, skill) {
  const { sees, pace } = eyes[skill]
  let board = B.deal(random), run = B.open(1, 0, random), t = 0
  while (t < 3600) {
    const open = B.moves(board)
    if (!open.length) { board = B.shuffle(board, random); continue }
    const noticed = open.filter(() => roll() < sees)
    let best, top = -1
    for (const [a, b] of noticed.length ? noticed : [open[Math.floor(roll() * open.length)]]) {
      const [first] = B.play(board, a, b, seeded(1))
      const useful = run.order.goals.reduce((sum, { kind, need }) => sum + Math.min(first.picked[kind], Math.max(0, need - run.have[kind])), 0)
      const value = useful * 2 + Math.min(first.freed.length, run.order.ribbons - run.untied) * 4 + first.made.length * 4 + first.gone.length * .2
      if (value > top) { top = value; best = [a, b] }
    }
    const steps = B.play(board, ...best, random)
    run = { ...steps.reduce(B.collect, run), moves: run.moves - 1 }
    board = steps.at(-1).after
    t += pace + .2 + steps.length * .42
    if (B.filled(run)) {
      run = B.open(run.n + 1, run.score + B.bonus(run), random)
      board = B.tie(board, run.order.ribbons, random)
      t += 1.6
    } else if (!run.moves) break
  }
  return { t, score: run.score, reached: run.n }
}

const bots = { buket }
console.log('Game | skill | minutes p25 p50 p75 | points p25 p50 p75 p99 | reached p50')
for (const [name, bot] of Object.entries(bots)) {
  if (process.argv.length > 2 && !process.argv.includes(name)) continue
  const rules = await load(name)
  for (const skill of ['novice', 'intermediate', 'expert']) {
    const runs = Array.from({ length: rounds }, (_, i) => {
      random = seeded(101 + i)
      roll = seeded(923 + i)
      return bot(rules, skill)
    })
    const at = (key, share) => runs.map(r => r[key]).sort((a, b) => a - b)[Math.floor((rounds - 1) * share)]
    console.log(name, '|', skill, '|', ...[.25, .5, .75].map(p => (at('t', p) / 60).toFixed(1)), '|',
      ...[.25, .5, .75, .99].map(p => at('score', p)), '|', at('reached', .5))
  }
}

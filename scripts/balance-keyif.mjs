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
  let { board, run } = B.begin(random), t = 0
  while (t < 3600) {
    const open = B.moves(board)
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
      run.score = B.capped(run.score + B.bonus(run))
      if (run.score >= B.most) break
      ;({ board, run } = B.advance({ board, run }, random))
      t += 1.6
    } else if (!run.moves || run.score >= B.most) break
    else board = B.rest(board, random)
  }
  return { t, score: run.score, reached: run.n }
}

// read: seconds to take in a slip, hand: seconds a piece, slip: chance of a wrong piece going out unseen.
const hands = { novice: { read: 2.6, hand: 1.25, slip: .06 }, intermediate: { read: 1.7, hand: .85, slip: .025 }, expert: { read: 1, hand: .5, slip: .008 } }
function pastane(P, skill) {
  const { read, hand, slip } = hands[skill], shop = P.createShop(random)
  let t = 0
  const pass = seconds => { for (let left = seconds; left > 0 && shop.lives; left -= .05) { shop.step(.05); t += .05 } }
  while (shop.lives && t < 3600) {
    const next = shop.seats.map((seat, i) => ({ seat, i })).filter(({ seat }) => seat?.state === 'waits')
      .sort((a, b) => a.seat.guest.left - b.seat.guest.left)[0]
    if (!next) { pass(.1); continue }
    shop.choose(next.i)
    const { guest } = next.seat, wrong = roll() < slip
    pass(read * (.7 + roll() * .8))
    for (const id of guest.order) {
      pass(hand * (.6 + roll() * .9))
      // A slip that is noticed costs an undo and a second try.
      if (roll() < slip * 2) pass(hand * 2.4)
      shop.put(id)
    }
    if (wrong) shop.undo()
    pass(hand)
    if (shop.seats[next.i]?.guest !== guest || shop.seats[next.i].state !== 'waits') { pass(hand); shop.bin(); continue }
    shop.choose(next.i)
    shop.serve()
  }
  return { t, score: shop.score, reached: shop.day }
}

// tries: outfits held up to the mirror before settling. pace: seconds an invitation takes, the jury included.
const tastes = { novice: { tries: 7, pace: 44 }, intermediate: { tries: 30, pace: 40 }, expert: { tries: 200, pace: 36 } }
function gardirop(G, skill) {
  const { tries, pace } = tastes[skill], deck = []
  let lives = G.lives, n = 0, score = 0, t = 0
  while (lives && t < 1800) {
    n++
    if (!deck.length) deck.push(...G.shuffled(random))
    const invite = deck.pop(), act = G.actOf(n), { rack, mark } = G.hang(invite, act, random), all = [...G.outfits(rack)]
    let total = 0
    for (let i = 0; i < tries; i++) total = Math.max(total, G.judge(all[Math.floor(roll() * all.length)], invite).total)
    t += pace * (.8 + roll() * .4)
    if (total >= mark) score += G.earned(total, act)
    else lives--
  }
  return { t, score, reached: n }
}

const bots = { buket, pastane, gardirop }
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

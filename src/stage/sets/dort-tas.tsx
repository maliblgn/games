import { box, disc, hills, valance } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
  { z: .1, color: t.lit, d: disc(1060, 460, 400) },
  { z: .24, color: t.far, d: hills(740, 40, 5, 4) },
  { z: .4, art: <>{[[0, 3, 0], [1, 3, 1], [2, 3, 0], [3, 3, 1], [4, 3, 0], [1, 2, 0], [2, 2, 1], [3, 2, 0], [2, 1, 0], [3, 1, 1]].map(([x, y, p]) =>
    <circle key={x + '' + y} cx={790 + x * 135} cy={350 + y * 135} r="62" fill={p ? t.counter : t.main}/>)}</> },
  { z: .6, color: '#f4b92e', d: box(700, 260, 720, 590, 44) + Array.from({ length: 20 }, (_, i) => disc(790 + i % 5 * 135, 350 + Math.floor(i / 5) * 135, 52)).join('') },
  { z: .76, art: <><circle cx="1330" cy="150" r="66" fill={t.main}/><circle cx="1330" cy="150" r="40" fill="none" stroke={t.white} strokeWidth="9"/></>, move: 'bob' },
  { z: .88, color: t.near, d: hills(900, 24, 6, 10) },
  { z: 1, color: t.deep, d: valance(10, 10, 72) },
]

export default set

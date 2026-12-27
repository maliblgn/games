import { box, disc, drape, hills, valance } from '../cut'
import type { SceneSet } from '../scenes'

const pot = (x: number, y: number, r: number, fill: string, eyes: string) => <g key={x}>
  <circle cx={x} cy={y} r={r} fill={fill}/>
  <circle cx={x - r * .28} cy={y - r * .08} r={r * .11} fill={eyes}/><circle cx={x + r * .28} cy={y - r * .08} r={r * .11} fill={eyes}/>
  <path d={`M${x - r * .16} ${y + r * .2}Q${x} ${y + r * .36} ${x + r * .16} ${y + r * .2}`} stroke={eyes} strokeWidth={r * .09} fill="none" strokeLinecap="round"/>
</g>

const set: SceneSet = t => [
  { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
  { z: .1, color: t.lit, d: disc(1070, 500, 420) },
  { z: .2, color: t.far, d: hills(720, 50, 5, 12) },
  { z: .34, color: t.white, d: 'M800 210H1340V250Q1400 300 1400 400V800Q1400 880 1320 880H820Q740 880 740 800V400Q740 300 800 250Z' },
  { z: .48, art: <>{pot(1210, 720, 138, t.main, t.white)}{pot(880, 770, 92, t.counter, t.ink)}{pot(1010, 616, 72, '#3a78c9', t.white)}</> },
  { z: .62, art: <>{pot(1060, 800, 62, '#7a4fa0', t.white)}{pot(870, 610, 56, t.main, t.white)}{pot(1310, 540, 50, t.counter, t.ink)}{pot(1150, 520, 58, '#3a78c9', t.white)}</> },
  { z: .76, art: pot(1040, 330, 60, t.counter, t.ink), move: 'bob' },
  { z: .86, color: t.near, d: hills(910, 24, 6, 8) },
  { z: .94, color: t.deep, d: drape('left', 100, 9) + drape('right', 90, 2) },
  { z: 1, color: t.frame, d: valance(18, 11, 70) },
]

export default set

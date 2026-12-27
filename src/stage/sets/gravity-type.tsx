import { box, cloud, disc, hills, valance } from '../cut'
import { tag } from '../props'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
  { z: .08, color: t.counter, d: disc(1180, 330, 240) },
  { z: .16, color: t.far, d: cloud(170, 420, 2.1) + cloud(900, 640, 2.4), move: 'drift' },
  { z: .26, color: t.mid, d: hills(700, 70, 6, 4) },
  { z: .4, art: <path d="M120 1000Q640-140 1500 940" fill="none" stroke={t.white} strokeWidth="7" strokeDasharray="4 30" strokeLinecap="round"/> },
  { z: .5, art: tag(700, 300, 300, -12, 'uzay', t.white, t.ground), move: 'bob' },
  { z: .6, color: t.near, d: hills(820, 60, 5, 9) },
  { z: .72, art: tag(1130, 470, 350, 7, 'ritim', t.counter, t.ink), move: 'bob' },
  { z: .84, art: tag(860, 650, 290, -5, 'gece', t.white, t.ground) },
  { z: .92, color: t.deep, d: hills(930, 46, 7, 2) },
  { z: 1, color: t.frame, d: valance(40, 9, 74) },
]

export default set

import { box, disc, hills, valance } from '../cut'
import { shade } from '../color'
import { tile } from '../props'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
  { z: .1, color: t.lit, d: disc(1050, 420, 320) },
  { z: .22, color: shade(t.main, .28), d: 'M-160 1200V620Q300 470 700 640T1080 900V1200Z' },
  { z: .22, color: shade(t.counter, .26), d: 'M1760 1200V560Q1500 480 1300 640T1040 920V1200Z' },
  { z: .4, art: <><path d="M-160 520Q500 600 1050 470" stroke={t.main} strokeWidth="30" fill="none"/><path d="M1050 470Q1400 410 1760 500" stroke={t.counter} strokeWidth="30" fill="none"/></> },
  { z: .54, art: <>{tile(640, 440, 138, t.main, 'K', t.white, -7)}{tile(800, 420, 138, t.main, 'O', t.white, 3)}</>, move: 'bob' },
  { z: .62, art: <>{tile(1320, 400, 138, t.counter, 'Y', t.white, 6)}{tile(1480, 440, 138, t.counter, 'N', t.white, -5)}</>, move: 'bob' },
  { z: .78, art: <><circle cx="1050" cy="480" r="118" fill={t.ink}/><circle cx="1008" cy="438" r="26" fill={shade(t.ink, .3)}/></>, move: 'bob' },
  { z: .88, color: t.near, d: hills(880, 40, 6, 5) },
  { z: 1, color: t.deep, d: valance(14, 9, 82) },
]

export default set

import { box, disc, hills, valance } from '../cut'
import { hold, tile } from '../props'
import type { Sheet, SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
  { z: .1, color: t.lit, d: disc(1050, 460, 380) },
  { z: .22, color: t.far, d: hills(760, 50, 6, 11) },
  ...['K', 'A', 'Ğ', 'I', 'T'].map((k, i): Sheet => ({
    z: .36 + [0, .3, .12, .4, .2][i], move: 'swing', origin: hold(700 + i * 178, -200),
    art: <><path d={`M${700 + i * 178}-200V${300 + [30, -30, 60, 0, 90][i]}`} stroke={t.main} strokeWidth="6"/>
      {tile(700 + i * 178, 400 + [30, -30, 60, 0, 90][i], 164, [t.counter, t.white, t.main, t.counter, t.white][i], k, [t.white, t.ink, t.ground, t.white, t.ink][i])}</>,
  })),
  { z: .84, color: t.mid, d: hills(870, 34, 5, 4) },
  { z: .93, color: t.near, d: hills(950, 26, 7, 16) },
  { z: 1, color: t.deep, d: valance(16, 10, 80) },
]

export default set

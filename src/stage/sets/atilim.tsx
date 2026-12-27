import { box, disc, peaks, star } from '../cut'
import { shade } from '../color'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
  { z: .08, color: t.lit, d: disc(1080, 430, 330) },
  { z: .18, color: t.far, d: peaks(690, 90, 9, 3) },
  { z: .3, color: t.mid, d: peaks(800, 80, 12, 8) },
  { z: .42, color: t.counter, d: 'M' + star(1390, 270, 92, 40, 4) + 'ZM' + star(740, 210, 60, 26, 4) + 'Z', move: 'bob' },
  { z: .54, art: <path d="M-160 980 1130 396 1190 520Z" fill={t.near}/> },
  { z: .7, color: t.main, d: 'M1460 300 1010 372 1118 478 1090 640Z' },
  { z: .76, color: shade('#15191e', .16), d: 'M1460 300 1118 478 1090 640Z' },
  { z: .86, color: t.counter, d: 'M760 420 850 290 868 520ZM890 250 1002 344 906 452ZM700 600 760 560 772 650Z', move: 'bob' },
  { z: .93, color: t.deep, d: peaks(940, 50, 10, 14) },
  { z: 1, color: t.frame, d: 'M-160-200H1760V60L1500 10 1240 84 960 20 690 90 420 14 170 96-160 24Z' },
]

export default set

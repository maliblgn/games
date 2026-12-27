import { box, burst } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.deep, d: box(-200, -200, 2000, 1400) },
  { z: .1, color: t.near, d: burst(340, 8, 60, 1040, 480) },
  { z: .24, color: t.mid, d: burst(450, 8, 80, 1040, 480) },
  { z: .4, color: t.ground, d: burst(580, 8, 100, 1040, 480) },
  { z: .54, color: t.lit, d: 'M1040 270 1190 480 1040 690 890 480Z' },
  { z: .62, color: t.white, d: 'M1040 270 1190 480 1040 480ZM890 480H1040V690Z', move: 'bob' },
  { z: .74, art: <path d="M1206 236A300 300 0 0 1 1206 724" fill="none" stroke={t.white} strokeWidth="48" strokeLinecap="round"/> },
  { z: .84, color: t.counter, d: 'M1500 480 1370 424V464H1260V496H1370V536ZM560 250 676 272 640 296 720 350 700 380 620 324 604 362ZM600 790 640 680 662 716 740 662 758 690 680 744 716 768Z', move: 'bob' },
  { z: 1, color: t.lit, d: burst(860, 8, 130, 940, 500) },
]

export default set

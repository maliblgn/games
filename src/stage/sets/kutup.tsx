import { box, disc, hills } from '../cut'
import { shade } from '../color'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: shade(t.ground, -.05), d: box(-200, -200, 2000, 1400) },
  { z: .1, color: t.white, d: disc(1010, 470, 300) },
  { z: .2, color: t.far, d: hills(740, 60, 5, 7) },
  { z: .32, color: shade(t.main, .2), d: 'M-160-200H640L700 60 610 220 720 400 600 560 690 760 560 1200H-160Z' },
  { z: .32, color: shade(t.counter, .18), d: 'M1760-200H1410L1350 90 1450 260 1340 440 1430 620 1350 820 1440 1200H1760Z' },
  { z: .5, color: t.ink, d: 'M640 120 960 214 620 318ZM1420 560 1110 660 1430 760Z' },
  { z: .62, color: t.main, d: 'M-160-200H520L590 90 500 280 610 470 480 660 580 850 470 1200H-160Z' },
  { z: .62, color: t.counter, d: 'M1760-200H1510L1450 60 1540 240 1440 420 1530 640 1450 860 1530 1200H1760Z' },
  { z: .78, art: <g><circle cx="1030" cy="450" r="96" fill={t.counter}/><path d="M978 450H1082M1030 398V502" stroke={t.white} strokeWidth="26"/></g>, move: 'bob' },
  { z: .88, color: '#f0a800', d: disc(860, 610, 34) + disc(1180, 270, 26), move: 'bob' },
  { z: 1, color: t.ink, d: 'M-160-200H1760V20L1600 90 1440 10 1280 110 1120 16 960 96 800 8 640 104 480 12 320 98 160 14 0 88-160 10Z' },
]

export default set

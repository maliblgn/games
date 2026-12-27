import { box, peaks } from '../cut'
import { tile } from '../props'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.deep, d: box(-200, -200, 2000, 1400) },
  { z: .12, color: t.near, d: peaks(520, 130, 7, 4) },
  { z: .24, color: t.mid, d: peaks(700, 110, 9, 15) },
  { z: .38, art: tile(800, 640, 230, t.white, '2', t.ground, -8) },
  { z: .5, art: tile(960, 520, 270, '#ffe7a6', '16', t.deep, 5) },
  { z: .64, art: tile(1130, 400, 310, t.main, '128', t.deep, -4), move: 'bob' },
  { z: .76, art: <g>{tile(1300, 620, 260, t.counter, '64', t.deep, 9)}</g>, move: 'bob' },
  { z: .84, color: t.white, d: 'M1420 160 1530 190 1440 270ZM640 300 730 280 700 370ZM700 820 790 850 710 900Z', move: 'bob' },
  { z: .93, color: t.ground, d: peaks(930, 60, 8, 22) },
  { z: 1, color: t.lit, d: 'M-160-200H1760V-10L1520 80 1280-10 1040 90 800-6 560 84 320-14 80 78-160-6Z' },
]

export default set

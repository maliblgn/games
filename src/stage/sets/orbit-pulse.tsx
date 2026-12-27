import { box, disc, iris, star } from '../cut'
import { hold } from '../props'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.deep, d: box(-200, -200, 2000, 1400) },
  { z: .1, color: t.near, d: iris(300, 1060, 480) },
  { z: .24, color: t.mid, d: iris(400, 1040, 490) },
  { z: .38, color: t.far, d: iris(505, 1010, 500) },
  { z: .5, art: <><circle cx="1060" cy="480" r="176" fill="none" stroke={t.white} strokeWidth="16"/>
    <path d="M1224 414A176 176 0 0 1 1166 620" fill="none" stroke={t.counter} strokeWidth="46"/></>, move: 'spin', origin: hold(1060, 480) },
  { z: .62, art: <circle cx="1060" cy="480" r="64" fill={t.counter}/>, move: 'bob' },
  { z: .74, color: t.ground, d: iris(625, 970, 510) },
  { z: .84, color: t.white, d: disc(690, 250, 38) + disc(1420, 720, 24) + 'M' + star(560, 700, 36, 11, 4) + 'ZM' + star(1330, 180, 28, 9, 4) + 'Z', move: 'bob' },
  { z: 1, color: t.lit, d: iris(790, 900, 520) },
]

export default set

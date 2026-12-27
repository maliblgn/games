import { blocks, box, disc } from '../cut'
import { shade } from '../color'
import { hold } from '../props'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
  { z: .1, color: t.lit, d: disc(760, 380, 270) },
  { z: .2, color: t.far, d: blocks(600, 120, 14, 6) },
  { z: .34, color: t.mid, d: blocks(720, 110, 11, 21) },
  { z: .48, color: t.near, d: blocks(850, 90, 9, 12) },
  { z: .66, art: <g stroke={t.main} fill="none" strokeWidth="24">{Array.from({ length: 6 }, (_, i) =>
    <ellipse key={i} cx="1090" cy={-90 + i * 74} rx={i % 2 ? 9 : 26} ry="46"/>)}</g>, move: 'swing', origin: hold(1090, -200) },
  { z: .72, art: <><circle cx="1090" cy="520" r="206" fill={t.main}/><circle cx="1016" cy="446" r="44" fill={shade(t.main, .22)}/></>, move: 'swing', origin: hold(1090, -200) },
  { z: .84, color: t.counter, d: 'M1330 560 1440 530 1400 650ZM800 690 880 640 890 750ZM1290 760 1360 800 1270 850ZM760 440 820 470 750 520Z', move: 'bob' },
  { z: .93, color: t.deep, d: blocks(950, 40, 16, 5) },
  { z: 1, color: t.frame, d: 'M-160-200H1760V60H1500V20H1210V74H930V26H620V80H330V24H60V70H-160Z' },
]

export default set

import { box, leaf } from '../cut'
import { shade } from '../color'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.deep, d: box(-200, -200, 2000, 1400) },
  { z: .12, color: t.near, d: Array.from({ length: 12 }, (_, i) => leaf(400 + i * 110, 120, 420, 1 + i * .12)).join('') },
  { z: .26, color: t.mid, d: Array.from({ length: 11 }, (_, i) => leaf(360 + i * 130, 980, 460, -2.1 + i * .1)).join('') },
  { z: .4, art: <path d="M520 700C700 900 860 640 980 560S1330 420 1380 640" fill="none" stroke={shade(t.main, -.16)} strokeWidth="112" strokeLinecap="round"/> },
  { z: .54, color: t.ground, d: Array.from({ length: 8 }, (_, i) => leaf(620 + i * 130, 960, 340, -1.9 + i * .12)).join('') },
  { z: .68, art: <g><path d="M700 330C820 180 1010 210 1040 340S900 560 1120 640" fill="none" stroke={t.main} strokeWidth="120" strokeLinecap="round"/>
    <circle cx="700" cy="330" r="78" fill={t.main}/><circle cx="676" cy="302" r="17" fill={t.ink}/><circle cx="724" cy="290" r="17" fill={t.ink}/>
    <path d="M640 366 590 392M640 366 592 356" stroke={t.counter} strokeWidth="11" strokeLinecap="round"/></g>, move: 'bob' },
  { z: .8, art: <g><circle cx="1280" cy="300" r="62" fill={t.counter}/><path d="M1280 240q6-50 46-58" stroke={t.ink} strokeWidth="12" fill="none"/></g>, move: 'bob' },
  { z: .92, color: t.near, d: leaf(300, 1050, 520, -1.1) + leaf(1500, 1060, 540, -2) + leaf(1640, 940, 460, -2.5) + leaf(60, 980, 420, -.7) },
  { z: 1, color: t.frame, d: Array.from({ length: 13 }, (_, i) => leaf(-100 + i * 150, -130, 330, 1.2 + i * .06)).join('') },
]

export default set

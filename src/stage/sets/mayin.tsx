import { box, cloud, hills, star, valance } from '../cut'
import { shade } from '../color'
import { tile } from '../props'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const flag = (x: number, y: number, s: number) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0V-190" stroke={t.main} strokeWidth="14"/><path d="M6-190 120-150 6-108Z" fill={t.counter}/></g>
  return [
    { z: 0, color: shade(t.ground, .1, -40, .5), d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.white, d: cloud(300, 280, 1.8) + cloud(1200, 240, 2.2), move: 'drift' },
    { z: .22, color: t.lit, d: hills(480, 60, 5, 6) },
    { z: .34, color: t.ground, d: hills(590, 60, 6, 14) },
    { z: .42, art: <>{flag(760, 600, .9)}{flag(1350, 570, .8)}</> },
    { z: .54, color: t.mid, d: hills(700, 46, 5, 20) },
    { z: .66, art: <g><circle cx="1070" cy="560" r="150" fill={t.main}/><path d={'M' + star(1070, 560, 206, 140, 8) + 'Z'} fill={t.main}/><circle cx="1016" cy="506" r="34" fill={t.lit}/></g>, move: 'bob' },
    { z: .76, color: t.near, d: hills(800, 40, 4, 3) },
    { z: .86, art: <>{flag(860, 900, 1.35)}{tile(1290, 830, 120, t.white, '3', t.counter, 6)}{tile(640, 850, 110, t.white, '1', '#2a62c4', -7)}</> },
    { z: .94, color: t.deep, d: hills(950, 28, 7, 33) },
    { z: 1, color: t.frame, d: valance(10, 9, 74) },
  ]
}

export default set

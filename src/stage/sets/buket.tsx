import { Head } from '../../games/buket/flowers'
import { box, disc, drape, hills, valance } from '../cut'
import { shade } from '../color'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const head = (kind: number, x: number, y: number, s: number, turn = 0) => <g key={x + ':' + y} transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}><Head kind={kind}/></g>
  const stem = (x: number, y: number) => <path key={x} d={`M${x} ${y}Q${(x + 1050) / 2} 560 1050 700`} stroke="#3d8a5b" strokeWidth="16" fill="none"/>
  const leaf = shade('#3d8a5b', -.06)
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.lit, d: disc(1050, 450, 430) },
    { z: .2, color: t.far, d: hills(760, 40, 5, 21) },
    { z: .34, color: t.deep, d: box(560, 860, 1240, 400, 20) },
    { z: .46, art: <g><path d="M1050 640Q820 560 742 330 940 380 1050 640ZM1050 640Q1290 560 1368 330 1160 380 1050 640Z" fill={leaf}/>
      {[[812, 330], [940, 210], [1166, 200], [1290, 320]].map(([x, y]) => stem(x, y))}
      {head(4, 812, 318, 6, -24)}{head(5, 938, 196, 6.2, -8)}{head(2, 1066, 130, 6.4)}{head(0, 1184, 200, 6.2, 10)}{head(1, 1300, 316, 6, 24)}</g> },
    { z: .62, art: <g>{head(1, 900, 400, 6.2, -14)}{head(3, 1050, 330, 7.4, 6)}{head(4, 1206, 396, 6, 12)}{head(0, 976, 500, 6)}{head(5, 1126, 500, 6.2, 20)}</g>, move: 'bob' },
    { z: .76, art: <g><path d="M760 480Q900 610 1050 560 1200 610 1340 480L1130 910H970Z" fill={t.white}/>
      <path d="M760 480Q860 700 970 910H1016Q920 690 760 480ZM1340 480Q1240 700 1130 910H1084Q1180 690 1340 480Z" fill={shade(t.white, -.09)}/>
      <path d="M925 740H1175L1150 806H950Z" fill={t.counter}/>
      <path d="M1050 772Q970 690 906 716T914 836Q980 850 1050 772ZM1050 772Q1130 690 1194 716T1186 836Q1120 850 1050 772Z" fill={t.counter}/><circle cx="1050" cy="774" r="26" fill={shade(t.counter, -.12)}/></g> },
    { z: .88, color: t.near, d: hills(940, 18, 6, 4) },
    { z: .94, color: t.main, d: drape('left', 110, 5) + drape('right', 90, 8) },
    { z: 1, color: t.main, d: valance(20, 12, 64) },
  ]
}

export default set

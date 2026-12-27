import { blocks, box, cloud, disc, hills, valance } from '../cut'
import { hold } from '../props'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const floor = (x: number, y: number, w: number, fill: string, glass: string) => <g key={y}>
    <rect x={x - w / 2} y={y} width={w} height="104" rx="8" fill={fill}/>
    {[-1, 0, 1].map(i => <rect key={i} x={x + i * w * .29 - 24} y={y + 26} width="48" height="52" rx="6" fill={glass}/>)}</g>
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.counter, d: disc(820, 300, 190) },
    { z: .2, color: t.lit, d: cloud(1180, 420, 2.4) + cloud(420, 560, 1.8), move: 'drift' },
    { z: .3, color: t.far, d: blocks(700, 90, 16, 31) },
    { z: .42, color: t.mid, d: blocks(810, 80, 12, 17) },
    { z: .58, art: <>{[0, 1, 2, 3, 4].map(i => floor(1070 + [0, 10, -8, 6, -4][i], 900 - i * 106, 330 - i * 12, i % 2 ? t.main : t.white, i % 2 ? t.counter : t.near))}</> },
    { z: .74, art: <><path d="M1130-200V214M1010 236 1130 150 1250 236" stroke={t.main} strokeWidth="10" fill="none"/>{floor(1130, 232, 276, t.main, t.counter)}</>, move: 'swing', origin: hold(1130, -200) },
    { z: .86, color: t.white, d: cloud(600, 900, 2.6) + cloud(1330, 830, 1.9), move: 'drift' },
    { z: .94, color: t.deep, d: hills(950, 34, 6, 3) },
    { z: 1, color: t.frame, d: valance(16, 10, 78) },
  ]
}

export default set

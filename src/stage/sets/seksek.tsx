import { box, cloud, disc, valance, waves } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const step = (x: number, y: number, w: number, top: string, base: string) => <g key={x + y}>
    <path d={`M${x} ${y}h${w}l-26 62q${-w / 2 + 26} 56 ${-w + 52} 0Z`} fill={base}/><rect x={x - 10} y={y - 24} width={w + 20} height="46" rx="23" fill={top}/></g>
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .08, color: t.lit, d: disc(1160, 260, 260) },
    { z: .18, color: t.white, d: cloud(480, 300, 1.6) + cloud(1260, 560, 2), move: 'drift' },
    { z: .3, art: <>{step(1210, 250, 190, '#7cc46a', t.mid)}{step(700, 330, 170, '#7cc46a', t.mid)}</> },
    { z: .44, color: t.white, d: cloud(560, 760, 2.7), move: 'drift' },
    { z: .56, art: <>{step(960, 520, 230, '#5fae57', t.near)}{step(1290, 720, 190, '#5fae57', t.near)}</> },
    { z: .74, art: <g><path d="M1010 420q-14-150 78-150t78 150q-8 40-78 40t-78-40Z" fill={t.counter}/>
      <circle cx="1064" cy="338" r="14" fill={t.ink}/><circle cx="1118" cy="338" r="14" fill={t.ink}/><path d="M1076 374q15 16 30 0" stroke={t.ink} strokeWidth="9" fill="none" strokeLinecap="round"/></g>, move: 'bob' },
    { z: .82, art: step(720, 760, 300, '#4b9749', t.deep) },
    { z: .92, color: t.white, d: waves(920, 130, -30) },
    { z: 1, color: t.frame, d: valance(14, 9, 86) },
  ]
}

export default set

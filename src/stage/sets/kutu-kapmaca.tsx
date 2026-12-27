import { box, drape, valance } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const x = (i: number) => 740 + i * 170, y = (i: number) => 190 + i * 170
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .12, color: t.lit, d: box(640, 90, 880, 880, 80) },
    { z: .26, color: t.white, d: box(690, 140, 780, 780, 48) },
    { z: .42, art: <>{[[0, 0, 0], [1, 0, 0], [2, 1, 1], [3, 1, 1], [1, 2, 0], [3, 3, 1]].map(([a, b, p]) => <rect key={a + '' + b} x={x(a) + 12} y={y(b) + 12} width="146" height="146" rx="16" fill={p ? t.counter : t.main}/>)}</>, move: 'bob' },
    { z: .6, art: <path d={`M${x(0)} ${y(0)}H${x(2)}V${y(1)}H${x(4)}V${y(2)}H${x(2)}V${y(1)}M${x(0)} ${y(0)}V${y(1)}H${x(2)}M${x(1)} ${y(0)}V${y(3)}H${x(2)}V${y(2)}H${x(1)}M${x(3)} ${y(1)}V${y(4)}H${x(4)}V${y(3)}H${x(3)}`} fill="none" stroke={t.ink} strokeWidth="17" strokeLinecap="round" strokeLinejoin="round"/> },
    { z: .78, art: <>{Array.from({ length: 25 }, (_, i) => <circle key={i} cx={x(i % 5)} cy={y(Math.floor(i / 5))} r="25" fill={t.ink}/>)}</> },
    { z: .92, color: t.near, d: drape('left', 130, 3) + drape('right', 60, 4) },
    { z: 1, color: t.deep, d: valance(8, 12, 64) },
  ]
}

export default set

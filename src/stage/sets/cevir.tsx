import { box, disc, hills, valance } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const stone = (x: number, y: number, tilt: number, top: string, under: string) => <g key={x + ':' + y}><ellipse cx={x} cy={y + 24} rx="104" ry={104 * tilt} fill={under}/><ellipse cx={x} cy={y} rx="104" ry={104 * tilt} fill={top}/></g>
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .12, color: t.lit, d: disc(1080, 460, 390) },
    { z: .24, color: t.far, d: hills(700, 40, 4, 18) },
    { z: .36, color: t.near, d: 'M560 760 1060 560 1600 760 1080 1000Z' },
    { z: .48, art: <>{stone(820, 740, .42, t.main, t.white)}{stone(1330, 740, .42, t.counter, t.white)}</> },
    { z: .62, art: stone(1080, 640, .46, t.counter, t.main), move: 'bob' },
    { z: .74, art: stone(1080, 440, .8, t.main, t.counter), move: 'bob' },
    { z: .84, art: <g transform="rotate(-24 1080 220)">{stone(1080, 220, .56, t.counter, t.main)}</g>, move: 'bob' },
    { z: .93, color: t.mid, d: hills(930, 26, 6, 8) },
    { z: 1, color: t.deep, d: valance(8, 9, 78) },
  ]
}

export default set

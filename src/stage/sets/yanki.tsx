import { box, disc, valance, waves } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const walker = (x: number, y: number, r: number, fill: string, eye: string) => <g>
    <circle cx={x} cy={y} r={r} fill={fill}/><circle cx={x + r * .3} cy={y - r * .1} r={r * .3} fill={eye}/></g>
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.lit, d: disc(1240, 330, 250) },
    { z: .2, color: t.far, d: waves(560, 120, -60), move: 'drift' },
    { z: .3, art: walker(620, 470, 62, t.mid, t.ground) },
    { z: .38, color: t.mid, d: waves(650, 110) },
    { z: .48, art: walker(780, 520, 88, t.near, t.ground) },
    { z: .56, color: t.near, d: waves(740, 100, -90), move: 'drift' },
    { z: .66, art: walker(960, 520, 116, t.counter, t.white), move: 'bob' },
    { z: .8, art: walker(1220, 540, 152, t.main, t.white), move: 'bob' },
    { z: .88, color: t.deep, d: waves(880, 120, -40) },
    { z: .95, color: t.white, d: 'M1440 300 1484 350 1440 400 1396 350ZM700 270 732 306 700 342 668 306Z', move: 'bob' },
    { z: 1, color: t.frame, d: valance(18, 8, 92) },
  ]
}

export default set

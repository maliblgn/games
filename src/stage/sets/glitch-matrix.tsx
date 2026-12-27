import { box, burst, drape, hills, valance } from '../cut'
import { hold, tile } from '../props'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const at = (i: number) => [790 + i % 5 * 138, 218 + Math.floor(i / 5) * 138] as const
  const lit = [2, 6, 13, 16, 24], loose = [8, 17]
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.far, d: burst(620, 16, 90, 1060, 490), move: 'spin', origin: hold(1060, 490) },
    { z: .22, color: t.mid, d: hills(830, 40, 5, 3) },
    { z: .36, color: t.near, d: box(690, 120, 750, 750, 56) },
    { z: .5, art: <>{Array.from({ length: 25 }, (_, i) => !lit.includes(i) && !loose.includes(i) && tile(...at(i), 122, t.main))}</> },
    { z: .68, art: <>{lit.map(i => tile(...at(i), 122, t.white))}</> },
    { z: .86, art: <>{tile(1230, 390, 132, t.main, '', '', 15)}{tile(1050, 650, 132, t.white, '', '', -13)}</>, move: 'bob' },
    { z: .94, color: t.deep, d: drape('left', 120, 5) + drape('right', 110, 6) },
    { z: 1, color: t.frame, d: valance(20, 12, 66) },
  ]
}

export default set

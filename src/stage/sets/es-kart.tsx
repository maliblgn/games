import { arch, box } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.deep, d: box(-200, -200, 2000, 1400) },
  { z: .4, color: t.mid, d: arch(200, 0) },
  { z: 1, color: t.ground, d: arch(0, -150) },
]

export default set

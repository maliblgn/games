import { box, hills, star } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
  { z: .18, color: t.far, d: hills(530, 140, 6, 27) },
  { z: .28, color: t.mid, d: hills(780, 180, 7, 9) },
  { z: .34, color: t.near, d: hills(960, 100, 5, 4) },
  ...[-1, 1].map(s => ({ z: s === 1 ? .72 : .51, art:
    <g transform={`translate(${1060 + 165 * s} ${490 + s * 70}) rotate(${10 * s})`}>
      <path fill={s === 1 ? t.counter : t.main} transform={`scale(${s} 1)`}
        d="M-210 0Q-210 -175 0 -175T210 0Q210 108 130 150L156 258L0 175Q-210 175 -210 0Z"/>
      <path fill={t.white} d="M-87-68H-50V0H-87ZM50-68H87V0H50ZM-78 29Q0 79 78 29Q0 163 -78 29Z"/>
    </g> })),
  { z: .88, color: t.ink, d: 'M' + star(1140, 225, 81, 26, 4) + 'ZM' + star(1270, 240, 40, 15, 4) + 'Z' },
]

export default set

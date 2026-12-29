import { box, star, waves } from '../cut'
import type { SceneSet } from '../scenes'
import { faces } from '../../games/es-kart/faces'

const set: SceneSet = t => [
  { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
  { z: .2, color: t.mid, d: waves(660, 180) },
  { z: .3, color: t.near, d: waves(835, 150) },
  ...[-1, 1].map(s => ({ z: s < 0 ? .5 : .75, art:
    <g transform={`translate(${1050 + s * 148} 510) rotate(${s * 14})`}>
      <path fill={t.white} d={box(-175, -255, 350, 510, 28)}/>
      <g fill={s < 0 ? t.main : t.counter}>
        <path transform="translate(-144 -144) scale(4.5)" fillRule="evenodd" d={faces[0][1]}/>
        <path d={'M' + star(-122, -198, 30, 12, 4) + 'ZM' + star(122, 198, 30, 12, 4) + 'Z'}/>
      </g>
    </g> })),
  { z: .9, color: t.ink, d: 'M990 155L945 62L990 52L1010 155ZM1050 144L1079 36L1125 53L1070 151ZM1110 166L1190 85L1219 126L1128 178Z' },
]

export default set

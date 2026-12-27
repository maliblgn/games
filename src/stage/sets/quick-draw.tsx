import { box, disc, hills } from '../cut'
import { shade } from '../color'
import type { SceneSet } from '../scenes'

function gunman(fill: string, x: number, y: number, s: number, flip = 1) {
  return <g fill={fill} transform={`translate(${x} ${y}) scale(${s * flip} ${s})`}>
    <path d="M-72-135-41-154-32-188-7-183 18-193 29-159 56-152 23-143 19-114 1-94-29-107-34-139Z"/>
    <path d="M-68-4-45-93-15-112 16-100 34-59 26-32 49 0H-2L-20-38-28 0Z"/>
    <path d="M-26-96 27-93 36-107H86V-91H55L45-68-24-62-37-79Z"/>
  </g>
}

const set: SceneSet = t => [
  { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
  { z: .08, color: t.white, d: disc(1050, 400, 230) },
  { z: .2, color: shade(t.counter, .22), d: 'M-160 1200V620H120V420H330V500H430V640H1240V470H1330V380H1560V600H1760V1200Z' },
  { z: .34, color: t.far, d: hills(720, 30, 5, 9) },
  { z: .46, color: '#3f7a4a', d: box(300, 480, 62, 340, 31) + box(220, 560, 50, 130, 25) + box(236, 650, 90, 46, 23) + box(1540, 440, 58, 330, 29) + box(1610, 520, 46, 120, 23) + box(1570, 600, 80, 42, 21) },
  { z: .58, color: t.mid, d: hills(810, 24, 6, 2) },
  { z: .7, art: gunman(t.main, 720, 860, 1.95) },
  { z: .8, art: gunman(t.counter, 1390, 890, 2.1, -1) },
  { z: .92, color: t.near, d: hills(910, 20, 5, 7) },
  { z: 1, color: t.deep, d: 'M-160-200H1760V60Q1400-10 1050 50T300 30T-160 70Z' },
]

export default set

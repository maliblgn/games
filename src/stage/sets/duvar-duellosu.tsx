import { blocks, box, disc } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const cube = (x: number, y: number, h: number) => <g key={x + ':' + y}><path d={`M${x} ${y}l90-46 90 46-90 46Z`} fill={t.white}/><path d={`M${x} ${y}l90 46v${h}l-90-46Z`} fill={t.mid}/><path d={`M${x + 180} ${y}l-90 46v${h}l90-46Z`} fill={t.near}/></g>
  const pawn = (x: number, y: number, fill: string) => <g transform={`translate(${x} ${y})`} fill={fill}><path d="M-62 0q0-70 32-104h60q32 34 32 104Z"/><circle cy="-140" r="50"/></g>
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.lit, d: disc(1060, 360, 310) },
    { z: .22, color: t.far, d: blocks(620, 90, 13, 8) },
    { z: .38, art: <>{[[970, 350], [790, 442], [1150, 442], [970, 534]].map(([x, y]) => cube(x, y, 60))}</> },
    { z: .5, art: pawn(1240, 440, t.counter), move: 'bob' },
    { z: .6, art: <>{[[610, 534], [1330, 534], [790, 626], [1150, 626], [970, 718]].map(([x, y]) => cube(x, y, 90))}</> },
    { z: .72, art: <path d="M884 520 1064 612V702L884 610ZM1064 612 1090 598V690L1064 702Z" fill={t.ink}/> },
    { z: .82, art: pawn(880, 640, t.main), move: 'bob' },
    { z: .92, color: t.mid, d: blocks(930, 30, 15, 2) },
    { z: 1, color: t.deep, d: 'M-160-200H1760V60H1560V10H1330V64H1080V14H840V70H590V12H350V60H110V10H-160Z' },
  ]
}

export default set

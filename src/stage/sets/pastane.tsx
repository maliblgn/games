import { Pieces } from '../../games/pastane/cake'
import { blocks, box, disc, valance } from '../cut'
import { shade } from '../color'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const awning = Array.from({ length: 11 }, (_, i) => -160 + i * 175)
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.lit, d: disc(1050, 470, 420) },
    { z: .22, color: t.far, d: blocks(700, 60, 8, 14) },
    { z: .36, art: <g><rect x="560" y="430" width="1040" height="24" rx="6" fill={t.deep}/>
      <g transform="translate(560 196) scale(2.7)"><Pieces edge="none" cake={['frambuaz', 'kaymak', 'kiraz']}/></g><g transform="translate(1290 196) scale(2.7)"><Pieces edge="none" cake={['fistik', 'vanilya', 'cikolata']}/></g></g> },
    { z: .5, color: t.main, d: box(480, 850, 1400, 400, 16) },
    { z: .68, art: <g><path d="M830 800H1270L1220 846H880Z" fill={t.white}/><path d="M1010 840H1090L1130 900H970Z" fill={shade(t.white, -.08)}/>
      <g transform="translate(590 90) scale(9.2 7.9)"><Pieces edge="none" cake={['kakao', 'vanilya', 'frambuaz', 'cikolata', 'kiraz']}/></g></g> },
    { z: .9, color: t.counter, d: valance(90, 11, 80) },
    { z: .92, art: <g>{awning.filter((_, i) => i % 2).map(x => <path key={x} d={`M${x}-200H${x + 175}V90A87 80 0 0 1 ${x} 90Z`} fill={t.main}/>)}</g> },
    { z: 1, color: t.near, d: 'M-160 1200V950H1760V1200Z' },
  ]
}

export default set

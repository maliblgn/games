import { arch, box } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const flask = (x: number, y: number, s: number, fills: string[], turn = 0) => <g key={x} transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
    <path d="M-46-330H46V-296H34V-230Q86-200 86-140V-28Q86 0 58 0H-58Q-86 0-86-28V-140Q-86-200-34-230V-296H-46Z" fill={t.white}/>
    {fills.map((c, i) => <path key={i} d={`M-70 ${-16 - i * 46}V${-62 - i * 46}H70V${-16 - i * 46}Z`} fill={c}/>)}</g>
  const [a, b, c, d] = [t.main, t.counter, '#ffd35c', '#6ea8ff']
  return [
    { z: 0, color: t.deep, d: box(-200, -200, 2000, 1400) },
    { z: .12, color: t.near, d: arch(260, 60) },
    { z: .26, art: <><rect x="560" y="440" width="1000" height="26" fill={t.mid}/>{[680, 860, 1040, 1220, 1400].map((x, i) => flask(x, 440, .72, [[a, b, a], [c, d], [d, a, c], [b], [c, b, d]][i]))}</> },
    { z: .44, color: t.mid, d: arch(130, -40) },
    { z: .6, art: <><rect x="560" y="850" width="1040" height="34" rx="6" fill={t.lit}/>{flask(730, 850, 1.05, [b, b, b, a])}{flask(1330, 850, 1.05, [c, c, d])}</> },
    { z: .76, art: <g>{flask(1040, 780, 1.2, [a, a, a], 0)}</g> },
    { z: .86, art: <g>{flask(1130, 400, .9, [a, b, c], 58)}<circle cx="1046" cy="330" r="20" fill={a}/><circle cx="1036" cy="390" r="13" fill={a}/></g>, move: 'bob' },
    { z: 1, color: t.ground, d: arch(0, -150) },
  ]
}

export default set

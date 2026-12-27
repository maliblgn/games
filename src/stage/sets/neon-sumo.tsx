import { box, disc, valance, waves } from '../cut'
import { hold } from '../props'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const fighter = (x: number, y: number, fill: string, look: number) => <g transform={`translate(${x} ${y})`}>
    <path d="M-34-176q34-50 68 0l-12 46h-44Z" fill={t.ink}/><circle r="150" fill={fill}/><path d="M-148 26Q0 92 148 26V80Q0 176-148 80Z" fill={t.white}/>
    <circle cx={-30 + look * 34} cy="-46" r="15" fill={t.ink}/><circle cx={30 + look * 34} cy="-46" r="15" fill={t.ink}/><path d={`M${look * 34 - 22}-2h44`} stroke={t.ink} strokeWidth="11" strokeLinecap="round"/></g>
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.lit, d: disc(1060, 360, 330) },
    { z: .22, color: t.far, d: waves(600, 130, -30), move: 'drift' },
    { z: .34, art: <>{[560, 1560].map(x => <g key={x}><path d={`M${x}-200V160`} stroke={t.ink} strokeWidth="6"/><ellipse cx={x} cy="230" rx="66" ry="80" fill={t.counter}/></g>)}</>, move: 'swing', origin: hold(1060, -200) },
    { z: .46, art: <><ellipse cx="1060" cy="780" rx="520" ry="130" fill={t.deep}/><ellipse cx="1060" cy="748" rx="520" ry="130" fill={t.white}/><ellipse cx="1060" cy="748" rx="440" ry="100" fill="none" stroke={t.near} strokeWidth="14"/></> },
    { z: .64, art: fighter(870, 590, t.main, 1), move: 'bob' },
    { z: .78, art: fighter(1250, 600, t.counter, -1), move: 'bob' },
    { z: .9, color: t.mid, d: waves(930, 120, -70) },
    { z: 1, color: t.deep, d: valance(14, 8, 96) },
  ]
}

export default set

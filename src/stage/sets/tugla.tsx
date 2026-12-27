import { arch, box } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const row = (y: number, shift: number, fill: string, skip: number[] = []) => Array.from({ length: 7 }, (_, i) => !skip.includes(i) &&
    <rect key={i} x={640 + shift + i * 128} y={y} width="118" height="62" rx="8" fill={fill}/>)
  return [
    { z: 0, color: t.deep, d: box(-200, -200, 2000, 1400) },
    { z: .12, color: t.near, d: arch(220, 40) },
    { z: .28, color: t.mid, d: arch(120, -40) },
    { z: .42, art: <>{row(180, 0, t.main)}{row(252, -60, t.counter, [3])}</> },
    { z: .56, art: <>{row(324, 0, t.main, [2, 3])}{row(396, -60, t.white, [1, 3, 4])}</> },
    { z: .68, color: t.main, d: 'M960 420 1010 400 1016 440ZM1080 440 1130 470 1090 490ZM900 500 946 520 910 548Z', move: 'bob' },
    { z: .8, art: <><path d="M1000 480 1160 800" stroke={t.white} strokeWidth="9" strokeDasharray="4 26" strokeLinecap="round"/><circle cx="1010" cy="500" r="42" fill={t.white}/></>, move: 'bob' },
    { z: .9, art: <rect x="1010" y="820" width="320" height="54" rx="27" fill={t.main}/> },
    { z: 1, color: t.ground, d: arch(10, -150) },
  ]
}

export default set

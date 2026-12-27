import { blocks, box } from '../cut'
import { shade } from '../color'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => [
  { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
  { z: .12, art: <>{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={-60 + i * 118} cy={300 + i % 2 * 26} r="52" fill={[t.near, t.mid, t.deep][i % 3]}/>)}</> },
  { z: .24, color: t.mid, d: blocks(380, 0, 3, 1) },
  { z: .36, color: t.white, d: 'M-160 460H1760V1200H-160Z' },
  { z: .44, art: <><path d="M1050 460V1200" stroke={t.far} strokeWidth="18"/><ellipse cx="1050" cy="760" rx="200" ry="120" fill="none" stroke={t.far} strokeWidth="18"/></> },
  { z: .6, art: <path d="M700 820Q980 520 1350 690" fill="none" stroke={t.ink} strokeWidth="10" strokeDasharray="4 30" strokeLinecap="round"/> },
  { z: .7, art: <><rect x="600" y="560" width="64" height="300" rx="30" fill={t.main} transform="rotate(8 632 710)"/><rect x="1440" y="520" width="64" height="300" rx="30" fill={t.counter} transform="rotate(-6 1472 670)"/></>, move: 'bob' },
  { z: .82, art: <><ellipse cx="1300" cy="690" rx="76" ry="46" fill={t.ink}/><ellipse cx="1300" cy="670" rx="76" ry="46" fill={shade(t.ink, .16)}/></>, move: 'bob' },
  { z: 1, color: t.deep, d: 'M-160-200H1760V40H-160ZM-160 40' + Array.from({ length: 12 }, (_, i) => `M${-120 + i * 160} 30h110l-55 100Z`).join('') },
]

export default set

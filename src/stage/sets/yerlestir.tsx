import { blocks, box } from '../cut'
import type { SceneSet } from '../scenes'

const set: SceneSet = t => {
  const p = (cells: [number, number][], x: number, y: number, fill: string, s = 92) => <g key={x + fill}>{cells.map(([a, b]) =>
    <rect key={a + '-' + b} x={x + a * s} y={y + b * s} width={s - 6} height={s - 6} rx="14" fill={fill}/>)}</g>
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.far, d: blocks(520, 130, 12, 9) },
    { z: .24, color: t.mid, d: box(700, 130, 756, 756, 44) },
    { z: .34, art: <>{Array.from({ length: 64 }, (_, i) => <rect key={i} x={714 + i % 8 * 92} y={144 + Math.floor(i / 8) * 92} width="84" height="84" rx="13" fill={t.near}/>)}</> },
    { z: .5, art: <>{p([[0, 7], [1, 7], [2, 7], [2, 6], [3, 7], [4, 7]], 714, 144, '#2f7d9a')}{p([[7, 4], [7, 5], [7, 6], [7, 7], [6, 7], [5, 7]], 714, 144, t.main)}{p([[0, 5], [0, 6], [1, 6], [1, 5]], 714, 144, '#e0a21c')}</> },
    { z: .74, art: <g transform="rotate(-9 1060 380)">{p([[0, 0], [1, 0], [2, 0], [1, 1]], 900, 300, t.counter, 112)}</g>, move: 'bob' },
    { z: .86, art: <g transform="rotate(12 640 740)">{p([[0, 0], [0, 1], [1, 1]], 520, 640, '#2f7d9a', 100)}</g>, move: 'bob' },
    { z: 1, color: t.deep, d: 'M-160-200H1760V56H1530V14H1290V70H1050V10H800V64H560V18H320V72H90V12H-160Z' },
  ]
}

export default set

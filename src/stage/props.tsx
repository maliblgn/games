// Pieces that more than one set cuts.
export const hold = (x: number, y: number) => `${x}px ${y}px`
export const letters = (text: string, x: number, y: number, size: number, fill: string) =>
  <text x={x} y={y} fontSize={size} fontWeight="850" textAnchor="middle" fill={fill} style={{ fontStretch: '125%' }}>{text}</text>

export function tag(x: number, y: number, w: number, turn: number, text: string, paper: string, ink: string) {
  return <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <rect x={-w / 2} y="-48" width={w} height="96" rx="48" fill={paper}/>{letters(text, 0, 21, 60, ink)}
  </g>
}
export function tile(x: number, y: number, s: number, fill: string, text = '', ink = '#fff', turn = 0) {
  return <g transform={`translate(${x} ${y}) rotate(${turn})`} key={x + ':' + y}>
    <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * .13} fill={fill}/>{text && letters(text, 0, s * .25, s * .68, ink)}
  </g>
}

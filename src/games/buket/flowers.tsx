// Six heads with six outlines, drawn around 0,0 in a box 40 wide. The set cuts the same ones.
export const names = ['Papatya', 'Lale', 'Lavanta', 'Gelincik', 'Çan çiçeği', 'Yıldız çiçeği'] as const
export const inks = ['#fffdf6', '#ff9d5c', '#b79af5', '#f2604f', '#62b5f0', '#ffd23f'] as const
const dark = '#2d1f4a'

const turns = (n: number) => Array.from({ length: n }, (_, i) => i * 360 / n)
const spike = [[0, -15, 3.6], [-4, -9, 4], [4, -9, 4], [-5.4, -2, 4.6], [5.4, -2, 4.6], [-5, 5.5, 4.6], [5, 5.5, 4.6]]

export function Head({ kind }: { kind: number }) {
  const ink = inks[kind]
  if (kind === 0) return <g>
    {turns(9).map(a => <ellipse key={a} cy="-11" rx="4.3" ry="7" fill={ink} transform={`rotate(${a})`}/>)}
    <circle r="6.4" fill="#f0a800"/></g>
  if (kind === 1) return <g>
    <path d="M-14-13L-6.5-6 0-16 6.5-6 14-13V2Q14 16 0 16T-14 2Z" fill={ink}/>
    <path d="M0-16L6.5-6Q8 6 0 16-8 6-6.5-6Z" fill="#d9632b"/></g>
  if (kind === 2) return <g>
    <path d="M-1.6 0H1.6V18H-1.6Z" fill="#7fbf7a"/>
    {spike.map(([x, y, r]) => <circle key={x + ':' + y} cx={x} cy={y} r={r} fill={ink}/>)}
    <path d="M0-10V9M-4-5 0-1 4-5M-4 2 0 6 4 2" stroke="#6d4bc0" strokeWidth="2" fill="none"/></g>
  if (kind === 3) return <g>
    {turns(4).map(a => <circle key={a} cy="-8" r="9" fill={ink} transform={`rotate(${a + 45})`}/>)}
    <circle r="6" fill={dark}/><circle r="2.2" fill={ink}/></g>
  if (kind === 4) return <g>
    <path d="M-2-18H2V-12H-2Z" fill="#7fbf7a"/>
    <path d="M0-14Q10-13 10-2 10 5 16 10L8 11 4.5 15 0 11-4.5 15-8 11-16 10Q-10 5-10-2-10-13 0-14Z" fill={ink}/>
    <path d="M-3.5-6V6M3.5-6V6" stroke="#2469a8" strokeWidth="2.2" strokeLinecap="round"/></g>
  if (kind === 5) return <g>
    {turns(5).map(a => <path key={a} d="M0-18Q7-9 5.5 0H-5.5Q-7-9 0-18Z" fill={ink} transform={`rotate(${a})`}/>)}
    <circle r="4.4" fill="#c4362f"/></g>
  return <g>
    {turns(12).map((a, i) => <ellipse key={a} cy="-12" rx="3.6" ry="6.4" fill={inks[i % 6]} transform={`rotate(${a})`}/>)}
    <circle r="7.4" fill={dark}/><path d="M0-5L1.4-1.4 5 0 1.4 1.4 0 5-1.4 1.4-5 0-1.4-1.4Z" fill="#fffdf6"/></g>
}

// Drawn once on the page; every flower on the board only points at them.
export const Defs = () => <svg className="bk-defs" aria-hidden width="0" height="0"><defs>
  {[0, 1, 2, 3, 4, 5, 6].map(kind => <g id={'bk' + kind} key={kind}><Head kind={kind}/></g>)}
</defs></svg>

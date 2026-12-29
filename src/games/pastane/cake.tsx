import { goods, type Cake, type Good } from './rules'

const line = '#3a1a22'
const wave = (y: number) => `M20 ${y}q5-5 10 0t10 0 10 0 10 0 10 0 10 0`

// One piece standing on y. Layers differ by pattern, creams and toppings by outline, never by colour alone.
export function Part({ id, y }: { id: Good, y: number }) {
  const flat = (fill: string) => <rect x="18" y={y - 13} width="64" height="13" rx="3.5" fill={fill}/>
  switch (id) {
    case 'vanilya': return flat('#fbe0a0')
    case 'kakao': return <>{flat('#8a5233')}<path d={`M26 ${y - 9}h7M43 ${y - 9}h7M60 ${y - 9}h7M34 ${y - 4}h7M51 ${y - 4}h7M68 ${y - 4}h7`} stroke="#fbe0a0" strokeWidth="2.2"/></>
    case 'frambuaz': return <>{flat('#e8506d')}<path d={wave(y - 6.5)} stroke="#fffdf6" strokeWidth="2.6" fill="none"/></>
    case 'fistik': return <>{flat('#a5cb62')}<path d={[26, 35, 44, 53, 62, 71].map((x, i) => `M${x} ${y - (i % 2 ? 8 : 4)}h.1`).join('')} stroke="#3f6b2a" strokeWidth="4.4" strokeLinecap="round"/></>
    case 'kaymak': return <path d={`M16 ${y + 3}Q14 ${y - 6} 24 ${y - 7}L31 ${y - 13} 38 ${y - 7} 50 ${y - 15} 62 ${y - 7} 69 ${y - 13} 76 ${y - 7}Q86 ${y - 6} 84 ${y + 3}Z`} fill="#fffdf6"/>
    case 'cikolata': return <path d={`M16 ${y}V${y - 5}Q16 ${y - 10} 22 ${y - 10}H78Q84 ${y - 10} 84 ${y - 5}V${y + 6}Q80 ${y + 11} 76 ${y + 6}V${y + 1}H66V${y + 10}Q61 ${y + 15} 57 ${y + 10}V${y + 1}H45V${y + 5}Q41 ${y + 10} 36 ${y + 5}V${y + 1}H26V${y + 9}Q21 ${y + 14} 16 ${y + 9}Z`} fill="#4d2618"/>
    case 'karamel': return <path d={`M15 ${y + 2}Q18 ${y - 15} 50 ${y - 15}T85 ${y + 2}Q80 ${y + 8} 74 ${y + 2} 68 ${y + 8} 62 ${y + 2} 56 ${y + 8} 50 ${y + 2} 44 ${y + 8} 38 ${y + 2} 32 ${y + 8} 26 ${y + 2} 20 ${y + 8} 15 ${y + 2}Z`} fill="#e8962e"/>
    case 'kiraz': return <><path d={`M44 ${y - 8}Q46 ${y - 20} 56 ${y - 22}Q58 ${y - 14} 57 ${y - 8}`} stroke={line} strokeWidth="2.2" fill="none"/><circle cx="43" cy={y - 6} r="7" fill="#cf2434"/><circle cx="58" cy={y - 6} r="7" fill="#cf2434"/></>
    case 'mum': return <><rect x="46" y={y - 15} width="8" height="16" rx="1.5" fill="#62b5f0"/><path d={`M46 ${y - 5}L54 ${y - 9}`} stroke="#fffdf6" strokeWidth="2.4"/><path d={`M50 ${y - 25}Q56 ${y - 18} 50 ${y - 15.5}T50 ${y - 25}Z`} fill="#ffd23f"/></>
    case 'yildiz': return <path d={`M50 ${y - 23}L53.8 ${y - 14.6} 63 ${y - 13.6} 56.2 ${y - 7.4} 58 ${y + 1.6} 50 ${y - 3} 42 ${y + 1.6} 43.8 ${y - 7.4} 37 ${y - 13.6} 46.2 ${y - 14.6}Z`} fill="#ffd23f"/>
  }
}

// How high a piece lifts whatever comes next.
const rise = { kat: 13, krema: 10, süs: 0 }
// The set is cut from plain paper; only the small pictures need an edge to be read.
export function Pieces({ cake, edge = line }: { cake: Cake, edge?: string }) {
  let y = 90
  return <g stroke={edge} strokeWidth="1.5" strokeLinejoin="round">{cake.map((id, i) => {
    const at = y
    y -= rise[goods[id].part]
    return <g key={i} className="ps-piece"><Part id={id} y={at}/></g>
  })}</g>
}
export const Picture = ({ cake, className }: { cake: Cake, className?: string }) => <svg className={className} viewBox="6 2 88 98" aria-hidden>
  <path d="M8 91H92L84 97H16Z" fill="#fffdf6" stroke={line} strokeWidth="1.5" strokeLinejoin="round"/><Pieces cake={cake}/></svg>
export const Icon = ({ id }: { id: Good }) => <svg viewBox={goods[id].part === 'süs' ? '24 -27 52 32' : '12 -20 76 34'} aria-hidden>
  <g stroke={line} strokeWidth={goods[id].part === 'süs' ? 1 : 1.5} strokeLinejoin="round"><Part id={id} y={goods[id].part === 'kat' ? 4 : 0}/></g></svg>

const skins = ['#f6d3b3', '#e8b48a', '#c98d5e', '#9a6238', '#6e4326']
const hairs = ['#2b1c18', '#5b3420', '#a8622c', '#d9a441', '#7a4fa0', '#4d5863']
const tops = ['#1f6f8b', '#c4362f', '#3d8a5b', '#5b3a91', '#e8962e', '#22406e']
export function Face({ look, mood }: { look: number, mood: 0 | 1 | 2 }) {
  const skin = skins[look % 5], hair = hairs[Math.floor(look / 5) % 6], top = tops[Math.floor(look / 30) % 6], cut = Math.floor(look / 180) % 6
  return <svg className="ps-face" viewBox="0 0 80 80" aria-hidden>
    {cut === 1 && <path d="M16 36Q14 8 40 8T64 36V62H16Z" fill={hair}/>}
    {cut === 3 && <circle cx="40" cy="10" r="10" fill={hair}/>}
    {cut === 4 && <path d="M12 40Q6 20 20 14 28 2 42 6 58 2 62 16 74 22 68 42Z" fill={hair}/>}
    <path d="M8 80Q10 58 32 57H48Q70 58 72 80Z" fill={top}/><path d="M33 50H47V58Q40 65 33 58Z" fill={skin}/>
    <path d="M21 32Q21 14 40 14T59 32Q59 54 40 54T21 32Z" fill={skin}/>
    {cut === 0 && <path d="M20 32Q17 10 40 10 62 10 60 32 54 24 48 21 36 26 26 22 22 26 20 32Z" fill={hair}/>}
    {cut === 1 && <path d="M20 34Q20 12 40 12T60 34Q52 28 48 20 36 30 20 34Z" fill={hair}/>}
    {cut === 2 && <path d="M20 26Q22 9 40 9T60 26Q40 19 20 26ZM14 27H52V31H10Z" fill={top}/>}
    {(cut === 3 || cut === 4) && <path d="M20 32Q20 12 40 12T60 32Q40 14 20 32Z" fill={hair}/>}
    {cut === 5 && <path d="M17 60Q14 10 40 10T63 60Q66 74 40 70T17 60ZM24 34Q24 50 40 51T56 34Q54 20 40 20T24 34Z" fill={hair} fillRule="evenodd"/>}
    <g stroke={line} strokeWidth="2.6" strokeLinecap="round" fill="none">
      <path d={mood === 2 ? 'M27 28L35 31M53 28L45 31' : mood === 1 ? 'M27 28H34M46 28H53' : 'M27 28Q31 25 34 28M46 28Q49 25 53 28'}/>
      <path d="M31 35V36M49 35V36" strokeWidth="4.4"/>
      <path d={mood === 2 ? 'M33 47Q40 41 47 47' : mood === 1 ? 'M34 45H46' : 'M32 43Q40 51 48 43'}/>
      {look % 4 === 1 && <path d="M24 35a7 6 0 1 0 14 0a7 6 0 1 0-14 0ZM42 35a7 6 0 1 0 14 0a7 6 0 1 0-14 0ZM38 35H42" strokeWidth="1.8"/>}
    </g>
  </svg>
}

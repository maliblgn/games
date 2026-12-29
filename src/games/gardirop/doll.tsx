import type { ReactNode } from 'react'
import { read, write } from '../../shared/storage'
import { shade } from '../../stage/color'
import type { Item } from './wardrobe'

export const skins = ['#f6d3b3', '#e8b48a', '#c98d5e', '#9a6238', '#6e4326'] as const
export const hairs = ['#2b1c18', '#5b3420', '#a8622c', '#d9a441', '#6a4aa5', '#7d8791'] as const
export const cuts = ['Kısa', 'Uzun', 'Topuz', 'Kıvırcık', 'Örtülü', 'Kazınmış'] as const
export const builds = [.88, 1, 1.14] as const
export type Look = { skin: number, hair: number, cut: number, build: number }

const key = 'gardirop:doll'
export function readLook(): Look {
  const look = { skin: 1, hair: 0, cut: 0, build: 1 }
  try {
    const kept = JSON.parse(read(key) ?? '{}'), most = { skin: skins.length, hair: hairs.length, cut: cuts.length, build: builds.length }
    for (const name of ['skin', 'hair', 'cut', 'build'] as const)
      if (Number.isInteger(kept?.[name]) && kept[name] >= 0 && kept[name] < most[name]) look[name] = kept[name]
  } catch { /* An unreadable note just means the usual doll. */ }
  return look
}
export const keepLook = (look: Look) => write(key, JSON.stringify(look))

// A grown-up paper figure, 200 by 412. Every garment is cut to the same body.
const torso = 'M82 73L67 79 74 130 71 190H129L126 130 133 79 118 73Q100 90 82 73Z'
const mirror = (d: ReactNode) => <>{d}<g transform="matrix(-1 0 0 1 200 0)">{d}</g></>
const sleeve = { long: 'M69 78Q58 81 55 98L42 198H57L73 124Z', short: 'M69 78Q58 81 55 98L50 130 69 136 73 118Z', wide: 'M71 76Q54 79 51 98L37 201H58L76 126Z' }
const trouser = { slim: 'M71 180H129L128 260 116 384H103L101 214H99L97 384H84L72 260Z', straight: 'M70 180H130L133 384H105L101 222H99L95 384H67Z',
  wide: 'M70 180H130L143 384H105L101 226H99L95 384H57Z', cuffed: 'M70 180H130L131 300 124 374H106L101 224H99L94 374H76L69 300Z' }

export function Garment({ item: { shape, color } }: { item: Pick<Item, 'shape' | 'color'> }) {
  const dark = shade(color, -.15), pale = shade(color, .16), white = '#fffdf6'
  const line = (d: string, stroke = dark, width = 2) => <path d={d} stroke={stroke} strokeWidth={width} fill="none" strokeLinecap="round"/>
  const cut = (d: string, fill = color) => <path d={d} fill={fill}/>
  const arms = (kind: keyof typeof sleeve) => mirror(cut(sleeve[kind]))
  const body = <>{cut(torso)}</>
  const buttons = (from: number, to: number, x = 100) => <path d={`M${x} ${from}V${to}`} stroke={dark} strokeWidth="3.4" strokeDasharray=".1 15" strokeLinecap="round"/>
  const collar = mirror(cut('M84 72L100 86 90 98 78 78Z', pale))
  const jeans = <>{line('M72 192H128M100 192V218')}{mirror(line('M76 193Q80 206 91 204'))}</>
  // An open front: two panels and the sleeves over whatever is worn below.
  const coat = (hem: number, kind: 'long' | 'wide' = 'wide', gap = 9) => <>{arms(kind)}{mirror(cut(`M83 71L64 78 71 130 ${hem > 220 ? 62 : 68} ${hem}H${100 - gap}L${100 - gap - 2} 104Z`))}</>
  const lapel = (to: number, fill = dark) => mirror(cut(`M83 71L90 ${to} 78 ${to - 26} 74 82Z`, fill))

  switch (shape) {
    case 'tisort': return <>{arms('short')}{body}{line('M84 74Q100 92 116 74', dark, 3)}</>
    case 'cizgili': return <>{mirror(cut(sleeve.short, white))}{cut(torso, white)}{line('M73 104H127M74 120H126M74 136H126M73 152H127M72 168H128M71.5 183H128.5', color, 5)}{mirror(line('M56 106L70 110M53 121L69 126', color, 5))}{line('M84 74Q100 92 116 74', color, 3)}</>
    case 'baski': return <>{arms('short')}{body}<circle cx="100" cy="122" r="15" fill="#ffd23f"/>{cut('M103 109L93 124H100L97 136 108 120H101Z', '#c4362f')}</>
    case 'forma': return <>{arms('short')}{body}{line('M84 74L100 92 116 74', white, 4)}{mirror(line('M75 92L78 132 75 186', white, 4))}{line('M94 116L103 110V136', white, 5)}</>
    case 'gomlek': return <>{arms('long')}{body}{collar}{line('M100 88V189')}{buttons(100, 184)}{line('M108 116H120V130H108Z')}{mirror(line('M43 190H58'))}</>
    case 'kareli': return <>{arms('long')}{body}{line('M73 110H127M74 134H126M73 158H127M71 182H129M84 92V189M116 92V189', dark, 5)}{mirror(line('M52 114L72 118M48 142L66 146M45 170L60 173', dark, 5))}{collar}{line('M100 88V189', pale)}</>
    case 'bluz': return <>{arms('wide')}{body}{cut('M83 73Q100 90 117 73L121 88Q100 112 79 88Z', pale)}{line('M86 112Q92 150 84 188M114 112Q108 150 116 188')}</>
    case 'polo': return <>{arms('short')}{body}{collar}{line('M100 88V118', dark, 3)}{mirror(line('M51 126L69 132', pale, 4))}</>
    case 'bogazli': return <>{arms('long')}{body}{cut('M87 58H113L115 80Q100 88 85 80Z', shade(color, .07))}{line('M88 68H112', dark)}</>
    case 'kazak': return <>{arms('wide')}{body}{line('M83 75Q100 94 117 75', dark, 5)}{line('M71 184H129', dark, 7)}{mirror(line('M39 194H58', dark, 6))}{line('M86 108L93 116 100 108 107 116 114 108M86 128L93 136 100 128 107 136 114 128M86 148L93 156 100 148 107 156 114 148', pale, 3)}</>
    case 'kapson': return <>{cut('M76 80Q78 56 100 58 122 56 124 80 112 94 100 94 88 94 76 80Z', dark)}{arms('wide')}{body}{cut('M80 74Q100 104 120 74L122 88Q100 112 78 88Z', pale)}{line('M94 98V120M106 98V120', white, 2.6)}{cut('M82 148H118L124 176H76Z', dark)}</>
    case 'kot': return <>{cut(trouser.straight)}{jeans}{mirror(line('M70 374H94', pale, 3))}</>
    case 'kumas': return <>{cut(trouser.straight)}{line('M71 190H129')}{mirror(line('M83 200L81 380'))}</>
    case 'jogger': return <>{cut(trouser.cuffed)}{line('M71 187H129', dark, 6)}{line('M96 192V210M104 192V208', white)}{mirror(line('M77 370H94', dark, 6))}{mirror(line('M73 200L72 300 78 364', white, 3))}</>
    case 'tayt': return <>{cut(trouser.slim)}{mirror(line('M75 200L76 262 87 380', pale))}</>
    case 'kargo': return <>{cut(trouser.straight)}{jeans}{mirror(cut('M66 256H86V288H66Z', dark))}{mirror(line('M66 264H86', pale))}</>
    case 'genis': return <>{cut(trouser.wide)}{line('M71 188H129')}{mirror(line('M84 200L77 380'))}{line('M95 188L92 206M105 188L108 204')}</>
    case 'kadife': return <>{cut(trouser.straight)}{jeans}{mirror(line('M76 214L73 380M83 214L81 380M90 226L88 380', dark, 1.6))}</>
    case 'etek': return <>{cut('M73 178H127L150 318Q100 330 50 318Z')}{line('M73 184H127', dark, 5)}{line('M84 192L70 318M95 192L90 322M105 192L110 322M116 192L130 318')}</>
    case 'gomlekelbise': return <>{arms('long')}{cut('M82 73L67 79 74 130 75 170 58 314Q100 324 142 314L125 170 126 130 133 79 118 73Q100 90 82 73Z')}{collar}{line('M100 88V318')}{buttons(100, 310)}{line('M74 168H126', dark, 7)}</>
    case 'cicekli': return <>{arms('short')}{cut('M82 73L67 79 74 130 75 160 50 322Q100 334 150 322L125 160 126 130 133 79 118 73Q100 90 82 73Z')}{line('M75 162H125', dark, 4)}
      {[[88, 112], [112, 126], [92, 146], [84, 200], [112, 190], [74, 250], [102, 236], [128, 262], [66, 302], [94, 288], [122, 306]].map(([x, y]) => <g key={x + ':' + y}><circle cx={x} cy={y} r="5" fill="#fffdf6"/><circle cx={x} cy={y} r="2" fill="#f0a800"/></g>)}</>
    case 'uzun': return <>{arms('long')}{cut('M82 73L67 79 74 130 76 164 56 388Q100 398 144 388L124 164 126 130 133 79 118 73Q100 94 82 73Z')}{line('M76 164Q100 174 124 164', pale, 5)}{line('M88 180L78 386M112 180L122 386M100 184V392')}</>
    case 'orgu': return <>{arms('wide')}{cut('M82 73L67 79 74 130 70 200 66 300H134L130 200 126 130 133 79 118 73Q100 90 82 73Z')}{cut('M87 58H113L115 82Q100 90 85 82Z', pale)}{line('M82 104V290M91 104V290M100 104V290M109 104V290M118 104V290', dark, 2.4)}{line('M67 296H133', dark, 6)}</>
    case 'tulum': return <>{mirror(cut(sleeve.short, white))}{cut(torso, white)}{cut('M80 112H120L126 150 133 384H105L101 226H99L95 384H67L74 150Z')}{mirror(line('M83 116L79 76', color, 7))}{line('M88 126H112V146H88ZM76 180H124')}{mirror(<circle cx="84" cy="117" r="3.4" fill="#ffd23f"/>)}</>
    case 'takim': return <>{cut(trouser.straight)}{mirror(line('M83 200L81 380'))}{cut('M84 73L100 128 116 73Z', white)}{arms('long')}{mirror(cut('M83 71L65 78 73 130 67 204H95L100 134Z'))}{mirror(cut('M83 71L100 134 82 104 77 82Z', pale))}{buttons(150, 176)}{line('M108 118H120', white, 3)}</>
    case 'sportakim': return <>{cut(trouser.cuffed)}{arms('wide')}{body}{cut('M86 64H114L117 80Q100 90 83 80Z', dark)}{line('M100 84V188', white, 3)}{mirror(line('M59 86L45 190M73 200L72 300 78 366', white, 4))}</>
    case 'kotceket': return <>{coat(176)}{lapel(100, pale)}{mirror(line('M72 112H89M80 112V126H88M69 170H90M42 192H58', pale))}</>
    case 'deri': return <>{coat(178, 'wide', 6)}{lapel(120, pale)}{mirror(line('M92 122V176M72 150L84 158', '#b9c2cb', 2.4))}{line('M68 176H132', dark, 4)}</>
    case 'blazer': return <>{coat(206, 'long', 5)}{lapel(134, pale)}{mirror(line('M72 168H86'))}{line('M108 116H120', white, 3)}{buttons(150, 168, 92)}</>
    case 'trenc': return <>{coat(300, 'wide', 4)}{lapel(118, pale)}{line('M69 168H131', dark, 8)}{line('M94 163H106V173H94Z', pale, 2.6)}{buttons(130, 156, 88)}{buttons(130, 156, 112)}{buttons(192, 222, 88)}{buttons(192, 222, 112)}{mirror(line('M44 178L61 182', dark, 4))}</>
    case 'yagmurluk': return <>{cut('M76 80Q78 54 100 56 122 54 124 80 112 94 100 94 88 94 76 80Z', dark)}{coat(222, 'wide', 2)}{line('M100 96V220', white, 3)}{mirror(line('M70 176H88L86 196H69', dark, 2.6))}{mirror(line('M41 184L59 188', white, 4))}</>
    case 'mont': return <>{cut('M84 58H116L122 82Q100 92 78 82Z', dark)}{mirror(cut('M72 74Q48 78 45 98L34 200Q46 206 61 202L78 126Z'))}{mirror(cut('M83 72L62 78 66 130 62 204Q80 210 99 206V90Z'))}{line('M64 104Q82 110 98 106M65 130Q82 136 98 132M64 156Q82 162 98 158M63 182Q82 188 98 184M136 104Q118 110 102 106M135 130Q118 136 102 132M136 156Q118 162 102 158M137 182Q118 188 102 184', dark, 3)}{mirror(line('M47 120L70 128M43 148L66 154M39 176L62 180', dark, 3))}{line('M100 92V205', white, 3)}</>
    case 'kaban': return <>{coat(286, 'wide', 3)}{lapel(126, dark)}{buttons(138, 200, 90)}{buttons(138, 200, 110)}{mirror(line('M68 214H86', dark, 4))}</>
    case 'hirka': return <>{coat(214, 'wide', 10)}{mirror(line('M84 74Q92 100 91 212', pale, 6))}{mirror(line('M70 206H88M39 194H58', dark, 5))}{buttons(130, 200, 91)}</>
    case 'polar': return <>{cut('M85 60H115L119 82Q100 92 81 82Z', pale)}{arms('wide')}{body}{line('M100 72V188', '#fffdf6', 3)}{line('M108 112H122V126H108Z', pale, 3)}{line('M72 185H128', dark, 6)}</>
    case 'sneaker': return mirror(<>{cut('M69 378H94V392H60Q59 384 69 378Z')}{cut('M58 391H95V398H58Z', color === white ? '#b9c2cb' : white)}{line('M72 383L80 388M77 380L85 386')}</>)
    case 'kosu': return mirror(<>{cut('M70 374H94V391H57Q56 382 70 374Z')}{cut('M55 390H96L94 399H60Z', white)}{line('M70 390L82 378', '#ffd23f', 4)}</>)
    case 'klasik': return mirror(<>{cut('M71 378H94V395H58Q55 386 71 378Z')}{cut('M57 395H95V399H57Z', dark)}{line('M72 386H84', pale, 2.6)}</>)
    case 'bot': return mirror(<>{cut('M69 346H95V394H58Q55 382 69 378Z')}{cut('M56 392H96V399H56Z', dark)}{line('M73 356H84M73 365H84M73 374H84', pale, 2.6)}</>)
    case 'cizme': return mirror(<>{cut('M67 316H96V394H58Q55 382 67 378Z')}{cut('M56 392H97V399H56Z', dark)}{line('M67 322H96', pale, 5)}</>)
    case 'sandalet': return mirror(<>{cut('M58 393H95V399H58Z')}{line('M66 392L78 382 90 392M72 376H92', color, 5)}</>)
    case 'terlik': return mirror(<>{cut('M57 392H97V399H57Z', dark)}{cut('M60 392Q62 378 82 380L86 392Z')}<circle cx="70" cy="381" r="6" fill={pale}/></>)
    case 'bere': return <>{cut('M78 28Q76 2 100 2T122 28Z')}{cut('M76 22H124V33H76Z', dark)}<circle cx="100" cy="1" r="6.5" fill={pale}/></>
    case 'sapka': return <>{cut('M82 20Q82-2 100-2T118 20Z')}{cut('M62 24Q100 8 138 24 100 34 62 24Z')}{line('M82 17Q100 11 118 17', '#c4362f', 5)}</>
    case 'kep': return <>{cut('M79 25Q78 4 100 4T121 25Z')}{cut('M78 22H122Q142 24 144 31 118 27 78 29Z', dark)}<circle cx="100" cy="4" r="3" fill={pale}/></>
    case 'gozluk': return <>{line('M80 35H120', color, 2.6)}<rect x="82.5" y="33" width="15" height="11" rx="4.5" fill={color}/><rect x="102.5" y="33" width="15" height="11" rx="4.5" fill={color}/></>
    case 'atki': return <>{cut('M82 62H118Q124 74 116 84H84Q76 74 82 62Z')}{cut('M104 80H122L126 148H108Z', dark)}{line('M110 136L125 135M109 128L124 127', pale, 3)}{line('M83 73H117')}</>
    case 'fular': return <>{cut('M82 64H118L116 82Q100 92 84 82Z')}{cut('M96 82L112 80 120 104 102 100Z', pale)}{line('M86 74Q100 82 114 74')}</>
    case 'kravat': return <>{cut('M94 78H106L103 90H97Z', dark)}{cut('M97 90H103L109 152 100 164 91 152Z')}{line('M96 116L105 108M94 134L107 123M94 150L108 138', pale, 2.6)}</>
    case 'papyon': return <>{cut('M100 82L82 72V94ZM100 82L118 72V94Z')}<circle cx="100" cy="82" r="4.5" fill={pale}/></>
    case 'kolye': return <path d="M84 74Q100 116 116 74" stroke={color} strokeWidth="6" strokeDasharray=".1 7" strokeLinecap="round" fill="none"/>
    case 'havlu': return <>{mirror(cut('M80 68H92L95 154H78Z'))}{cut('M80 68Q100 82 120 68L112 62H88Z', dark)}{mirror(line('M79 142H94', white, 4))}</>
    case 'semsiye': return <>{cut('M42 214L50 210 57 340 51 352 44 340Z')}{line('M49 214L45 196Q44 186 52 186', '#8a5233', 4)}{line('M47 226L52 334')}{line('M42 300L58 298', pale, 3)}</>
    case 'canta': return <>{line('M38 250Q38 206 52 206T66 250', dark, 4)}{cut('M30 246H74L78 300H26Z')}{line('M30 262H74')}<circle cx="52" cy="262" r="3.4" fill={pale}/></>
    case 'sirt': return <>{mirror(line('M80 76Q72 104 76 136', dark, 7))}{mirror(line('M76 112H82', pale, 4))}</>
  }
  return null
}
// The pack itself hangs behind the body; only the straps come round.
const Pack = ({ color }: { color: string }) => <><rect x="58" y="70" width="84" height="104" rx="18" fill={color}/><path d="M90 70Q100 56 110 70" stroke={shade(color, -.15)} strokeWidth="5" fill="none"/></>

function Hair({ cut, hair, back }: { cut: number, hair: string, back?: boolean }) {
  if (back) return cut === 1 ? <path d="M80 34Q76 8 100 8T120 34L126 104Q100 114 74 104Z" fill={hair}/> :
    cut === 3 ? <path d="M78 46Q62 40 70 24 70 6 88 6 100-4 112 6 130 6 130 24 138 40 122 46Z" fill={hair}/> :
      cut === 2 ? <circle cx="100" cy="4" r="10" fill={hair}/> : null
  if (cut === 4) return <path d="M79 72Q70 8 100 8T121 72Q100 84 79 72ZM85 37Q85 60 100 61T115 37Q114 20 100 20T85 37Z" fill={hair} fillRule="evenodd"/>
  if (cut === 5) return <path d="M81 32Q81 12 100 12T119 32Q112 20 100 20T81 32Z" fill={hair} opacity=".55"/>
  return <path d={['M80 36Q76 8 102 9 124 8 120 36 117 27 110 22 98 27 88 23 83 28 80 36Z', 'M80 38Q78 10 100 10T120 38Q112 32 108 21 96 32 80 38Z', 'M80 36Q79 11 100 11T120 36Q100 14 80 36Z', 'M80 34Q82 12 100 12T120 34Q112 22 106 25 100 19 94 25 88 21 80 34Z'][cut]} fill={hair}/>
}

const under = '#e4dccd'
// Scarves go round the coat, ties and pearls stay under it.
const wraps = (i: Item) => i.shape === 'atki' || i.shape === 'fular' || i.shape === 'havlu'
const layers = ['alt', 'ust', 'elbise', 'ayak'] as const
export function Doll({ look, outfit, label, size }: { look: Look, outfit: readonly Item[], label?: string, size?: [number, number] }) {
  const skin = skins[look.skin], hair = hairs[look.hair], fold = shade(under, -.13)
  const on = (test: (i: Item) => boolean) => outfit.filter(test).map(item => <g key={item.id} className="gd-on"><Garment item={item}/></g>)
  const pack = outfit.find(i => i.place === 'sırt')
  // Broader or slighter, the whole wardrobe follows; only the head keeps its size.
  return <svg xmlns="http://www.w3.org/2000/svg" width={size?.[0]} height={size?.[1]} viewBox="20 -10 160 412" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    <Hair cut={look.cut} hair={hair} back/>
    <g transform={`matrix(${builds[look.build]} 0 0 1 ${100 - 100 * builds[look.build]} 0)`}>
      {pack && <Pack color={pack.color}/>}
      {mirror(<><path d="M69 79Q60 82 57 98L45 198H55L72 122Z" fill={skin}/><ellipse cx="49" cy="205" rx="7" ry="9.5" fill={skin}/></>)}
      <path d="M91 54H109V72Q118 74 116 78 100 92 84 78 82 74 91 72Z" fill={skin}/>
      <path d={trouser.slim} fill={under}/>{mirror(<path d="M84 378H97V397H64Q63 388 84 378Z" fill={under}/>)}
      <path d={torso} fill={under}/>{mirror(<path d={sleeve.short} fill={under}/>)}<path d="M84 74Q100 92 116 74M72 189H128M100 200V216" stroke={fold} strokeWidth="2" fill="none"/>
      {layers.map(slot => on(i => i.slot === slot))}
      {on(i => i.place === 'boyun' && !wraps(i))}
      {on(i => i.slot === 'dis')}
      {on(wraps)}
      {on(i => i.place === 'sırt' || i.place === 'el')}
    </g>
    <path d="M82 34Q82 13 100 13T118 34Q118 61 100 62T82 34Z" fill={skin}/>
    <g stroke="#2b1c18" strokeLinecap="round" fill="none"><path d="M88 33Q92 30.500 95.500 33M104.500 33Q108 30.500 112 33" strokeWidth="2"/><path d="M92 38.500V39M108 38.500V39" strokeWidth="3.4"/><path d="M100 41L98.500 46H101" strokeWidth="1.3"/><path d="M94.500 52Q100 55.500 105.500 52" strokeWidth="2" stroke="#8c3a34"/></g>
    <Hair cut={look.cut} hair={hair}/>
    {on(i => i.place === 'yüz')}{on(i => i.place === 'baş')}
  </svg>
}

const frames: Record<string, string> = {
  ust: '34 54 132 142', alt: '44 172 112 220', elbise: '32 54 136 342', dis: '30 50 140 256', ayak: '46 312 108 92',
  baş: '58 -10 88 48', yüz: '76 26 48 26', boyun: '70 56 62 112', el: '18 180 68 176', sırt: '50 50 100 130',
}
export function Hanger({ item }: { item: Item }) {
  const low = item.shape === 'sneaker' || item.shape === 'kosu' || item.shape === 'klasik' || item.shape === 'sandalet' || item.shape === 'terlik'
  return <svg viewBox={low ? '50 356 100 54' : item.shape === 'canta' ? '20 198 64 108' : frames[item.place ?? item.slot]} aria-hidden>{item.place === 'sırt' && <Pack color={item.color}/>}<Garment item={item}/></svg>
}

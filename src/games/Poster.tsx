import type { GameId } from './catalog'

const M = 'var(--main)', C = 'var(--counter)', F = 'var(--field)', W = '#ffffff', K = '#15191e'

function word(x: number, y: number, turn: number, text: string, locked = 0) {
  const letter = text === 'ritim' ? 14.5 : 19
  const w = text.length * letter + 40
  return <g transform={`translate(${x} ${y}) rotate(${turn})`} key={text}>
    <rect x={-w / 2} y="-27" width={w} height="54" rx="27" fill={locked ? C : W}/>
    <text textAnchor="middle" y="12" fontSize="34" fontWeight="750" fill={locked ? K : F} textLength={w - 40}>{text}</text>
    {locked > 0 && <rect x={-w / 2 + 20} y="17" width={locked * letter - 3} height="4" fill={K}/>}
  </g>
}

function gunman(color: string) {
  return <g fill={color}>
    <path d="M18 70 49 51 58 17 83 22 108 12 119 46 146 53 113 62 109 91 91 111 61 98 56 66Z"/>
    <path d="M22 201 45 112 75 93 106 105 124 146 116 173 139 205H88L70 167 62 205Z"/>
    <path d="M64 109 117 112 126 98H176V114H145L135 137 66 143 53 126Z"/>
    <path d="M57 45 117 38" stroke={F} strokeWidth="6"/>
  </g>
}

const art: Record<GameId, React.ReactNode> = {
  'gravity-type': <>
    <path d="M-320 420Q30 -60 200 60T760 500" fill="none" stroke={W} strokeOpacity=".35" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round"/>
    {word(104, 126, -14, 'uzay')}{word(272, 80, 6, 'ritim', 2)}{word(236, 182, -5, 'gece')}
  </>,
  'glitch-matrix': <g transform="translate(200 120)">
    {Array.from({ length: 16 }, (_, i) => {
      const lit = [1, 4, 6, 11, 13].includes(i), off = i === 6
      return <rect key={i} x={(i % 4 - 2) * 48 + 3 + (off ? 7 : 0)} y={(Math.floor(i / 4) - 2) * 48 + 3 - (off ? 7 : 0)}
        width="42" height="42" rx="7" fill={lit ? C : M} transform={off ? 'rotate(9 31 -21)' : undefined}/>
    })}
  </g>,
  'orbit-pulse': <g fill="none" strokeWidth="5">
    <circle cx="140" cy="142" r="74" stroke={M}/>
    <circle cx="288" cy="88" r="60" stroke={M} strokeOpacity=".4"/>
    <path d="M234 114A60 60 0 0 1 246 45" stroke={C} strokeWidth="15"/>
    <path d="M209 116 226 110" stroke={M} strokeDasharray="1 9" strokeLinecap="round"/>
    <circle cx="209" cy="116" r="14" fill={M} stroke="none"/>
  </g>,
  'atilim': <>
    <path d="M-90 252 236 112 250 140Z" fill={M} opacity=".22"/>
    <path d="M306 88 214 98 236 126 230 160Z" fill={M}/>
    <g fill={C}>
      <path d="M128 100 160 68 164 132 154 136Z"/><path d="M178 72 206 98 184 126Z"/>
      <path d="M330 150 362 182 330 214 298 182Z"/><path d="M84 40 104 60 84 80 64 60Z"/>
    </g>
    <circle cx="330" cy="182" r="7" fill={F}/><circle cx="84" cy="60" r="5" fill={F}/>
  </>,
  'yanki': <>
    <path d="M28 168C90 60 130 60 170 130S270 200 316 84" fill="none" stroke={C} strokeWidth="5" strokeDasharray="14 11"/>
    {[[72, 104], [160, 114], [238, 160]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}>
      <circle r="23" fill={C}/><path d="M-8-8 8 8M8-8-8 8" stroke={W} strokeWidth="6" strokeLinecap="round"/></g>)}
    <circle cx="320" cy="76" r="30" fill={M}/><circle cx="320" cy="76" r="11" fill={W}/>
    <rect x="336" y="160" width="28" height="28" fill={W} transform="rotate(45 350 174)"/>
  </>,
  'balyoz': <>
    <path d="M88 196A150 150 0 0 1 268 38L262 84A104 104 0 0 0 132 186Z" fill={M} opacity=".2"/>
    <path d="M150 176 276 84" stroke={M} strokeWidth="11" strokeDasharray="15 7"/>
    <circle cx="146" cy="179" r="19" fill={M}/><circle cx="146" cy="179" r="7" fill={F}/>
    <circle cx="288" cy="76" r="54" fill={M}/><circle cx="270" cy="58" r="12" fill={F}/>
    <g fill={C}><path d="M352 128 384 136 356 160Z"/><path d="M340 20 372 2 366 38Z"/><path d="M52 66 92 78 58 106Z"/></g>
  </>,
  'ayna': <>
    <circle cx="150" cy="120" r="72" fill="none" stroke={M} strokeOpacity=".3" strokeWidth="3"/>
    <path d="M202 70A72 72 0 0 1 202 170" fill="none" stroke={M} strokeWidth="17"/>
    <path d="M150 92 174 120 150 148 126 120Z" fill={M}/>
    <path d="M236 120H318" stroke={C} strokeWidth="7" strokeDasharray="20 9"/><circle cx="238" cy="120" r="14" fill={C}/>
    <path d="M324 86H372V154H324Z" fill={C}/><circle cx="348" cy="120" r="11" fill={F}/>
  </>,
  'kutup': <>
    <path d="M0-300H92V240H0Z" fill={M}/><path d="M308-300H400V240H308Z" fill={C}/>
    <path d="M92 22 200 62 92 102Z" fill={K}/><path d="M308 136 200 176 308 216Z" fill={K}/>
    <circle cx="246" cy="86" r="27" fill={C}/><path d="M233 86H259M246 73V99" stroke={W} strokeWidth="6"/>
    <circle cx="136" cy="186" r="13" fill="#f0a800"/>
  </>,
  'tug-of-type': <>
    <path d="M-600 120H176V104L212 120 176 136V120" fill={M} stroke={M} strokeWidth="13"/>
    <path d="M212 120H1000" stroke={C} strokeWidth="13"/>
    {['K', 'O', 'L'].map((k, i) => <g key={k}><rect x={34 + i * 50} y="42" width="43" height="43" rx="8" fill={M}/>
      <text x={55.5 + i * 50} y="73" textAnchor="middle" fontSize="27" fontWeight="800" fill={W}>{k}</text></g>)}
    {['Y', 'O', 'N'].map((k, i) => <g key={k}><rect x={226 + i * 50} y="156" width="43" height="43" rx="8" fill={i < 2 ? C : W}/>
      <text x={247.5 + i * 50} y="187" textAnchor="middle" fontSize="27" fontWeight="800" fill={i < 2 ? W : C}>{k}</text></g>)}
    <circle cx="224" cy="120" r="29" fill={K}/>
  </>,
  'neon-sumo': <>
    <circle cx="200" cy="120" r="102" fill={W}/><circle cx="200" cy="120" r="102" fill="none" stroke={K} strokeWidth="7"/>
    <path d="M78 164 140 140" stroke={M} strokeWidth="38" strokeOpacity=".25" strokeLinecap="round"/>
    <circle cx="160" cy="133" r="33" fill={M}/><path d="M176 126 154 118 158 134 152 149Z" fill={W}/>
    <circle cx="248" cy="100" r="33" fill={C}/><path d="M232 106 254 115 250 99 257 84Z" fill={W}/>
  </>,
  'lazer-hokeyi': <>
    <path d="M200-300V600" stroke={W} strokeWidth="6"/><circle cx="200" cy="120" r="52" fill="none" stroke={W} strokeWidth="6"/>
    <rect x="38" y="100" width="19" height="104" rx="6" fill={M}/><rect x="343" y="34" width="19" height="104" rx="6" fill={C}/>
    <path d="M66 156Q190 216 322 82" fill="none" stroke={K} strokeWidth="5" strokeDasharray="3 13" strokeLinecap="round"/>
    <circle cx="318" cy="86" r="18" fill={K}/>
  </>,
  'quick-draw': <>
    <path d="M-600 214H1000V700H-600Z" fill="#dda94f"/>
    <g transform="translate(14 24) scale(.95)">{gunman(M)}</g>
    <g transform="translate(386 24) scale(-.95 .95)">{gunman(C)}</g>
  </>,
  'duvar-duellosu': <g transform="translate(200 120)">
    {Array.from({ length: 35 }, (_, i) => <rect key={i} x={(i % 7 - 3.5) * 46 + 3} y={(Math.floor(i / 7) - 2.5) * 46 + 3} width="40" height="40" rx="6" fill={W} opacity=".75"/>)}
    <path d="M-69-23H23M69-69V23M-23 69H69" stroke={K} strokeWidth="9" strokeLinecap="round"/>
    <circle cx="-46" cy="46" r="16" fill={M}/><circle cx="46" cy="-46" r="16" fill={C}/>
  </g>,
}

// Flat geometry taken from each game's own pieces. Colours come from theme().
export function Poster({ game }: { game: GameId }) {
  return <svg className="poster-art" viewBox="0 0 400 240" aria-hidden="true">{art[game]}</svg>
}

import type { ReactNode } from 'react'
import { info, type GameId } from '../games/catalog'
import { arch, blocks, box, burst, cloud, disc, drape, hills, iris, leaf, peaks, star, valance, waves } from './cut'
import { shade } from './color'

// z: 0 is the backdrop, 1 the sheet closest to the audience.
export type Sheet = {
  z: number, color?: string, d?: string, art?: ReactNode,
  move?: 'swing' | 'bob' | 'spin' | 'drift', origin?: string,
}
type Tones = {
  ground: string, far: string, mid: string, near: string, deep: string, frame: string,
  lit: string, main: string, counter: string, white: string, ink: string,
}

// Each act turns the hue and keeps the lightness, so pieces stay as readable as before.
export const turns = [0, 26, -24, 52, -52]
export function tones(game: GameId, act = 1, playing = false): Tones {
  const { field, main, counter } = info(game)
  const turn = turns[(act - 1) % turns.length]
  const ground = shade(field, 0, turn)
  // Behind a running game the set keeps its shapes but steps back in contrast.
  const k = playing ? .4 : 1
  return {
    ground, far: shade(ground, -.045 * k, 4), mid: shade(ground, -.1 * k, 9), near: shade(ground, -.17 * k, 14),
    deep: shade(ground, -.27 * k, 20), frame: shade(ground, -.36 * k, 26, .9), lit: shade(ground, .07 * k, -8),
    main, counter, white: '#fffdf6', ink: '#15191e',
  }
}

const hold = (x: number, y: number) => `${x}px ${y}px`
const letters = (text: string, x: number, y: number, size: number, fill: string) =>
  <text x={x} y={y} fontSize={size} fontWeight="850" textAnchor="middle" fill={fill} style={{ fontStretch: '125%' }}>{text}</text>

function tag(x: number, y: number, w: number, turn: number, text: string, paper: string, ink: string) {
  return <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <rect x={-w / 2} y="-48" width={w} height="96" rx="48" fill={paper}/>{letters(text, 0, 21, 60, ink)}
  </g>
}
function tile(x: number, y: number, s: number, fill: string, text = '', ink = '#fff', turn = 0) {
  return <g transform={`translate(${x} ${y}) rotate(${turn})`} key={x + ':' + y}>
    <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * .13} fill={fill}/>{text && letters(text, 0, s * .25, s * .68, ink)}
  </g>
}
function gunman(fill: string, x: number, y: number, s: number, flip = 1) {
  return <g fill={fill} transform={`translate(${x} ${y}) scale(${s * flip} ${s})`}>
    <path d="M-72-135-41-154-32-188-7-183 18-193 29-159 56-152 23-143 19-114 1-94-29-107-34-139Z"/>
    <path d="M-68-4-45-93-15-112 16-100 34-59 26-32 49 0H-2L-20-38-28 0Z"/>
    <path d="M-26-96 27-93 36-107H86V-91H55L45-68-24-62-37-79Z"/>
  </g>
}
const pot = (x: number, y: number, r: number, fill: string, eyes: string) => <g key={x}>
  <circle cx={x} cy={y} r={r} fill={fill}/>
  <circle cx={x - r * .28} cy={y - r * .08} r={r * .11} fill={eyes}/><circle cx={x + r * .28} cy={y - r * .08} r={r * .11} fill={eyes}/>
  <path d={`M${x - r * .16} ${y + r * .2}Q${x} ${y + r * .36} ${x + r * .16} ${y + r * .2}`} stroke={eyes} strokeWidth={r * .09} fill="none" strokeLinecap="round"/>
</g>

const sets: Record<GameId, (t: Tones) => Sheet[]> = {
  'gravity-type': t => [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .08, color: t.counter, d: disc(1180, 330, 240) },
    { z: .16, color: t.far, d: cloud(170, 420, 2.1) + cloud(900, 640, 2.4), move: 'drift' },
    { z: .26, color: t.mid, d: hills(700, 70, 6, 4) },
    { z: .4, art: <path d="M120 1000Q640-140 1500 940" fill="none" stroke={t.white} strokeWidth="7" strokeDasharray="4 30" strokeLinecap="round"/> },
    { z: .5, art: tag(700, 300, 300, -12, 'uzay', t.white, t.ground), move: 'bob' },
    { z: .6, color: t.near, d: hills(820, 60, 5, 9) },
    { z: .72, art: tag(1130, 470, 350, 7, 'ritim', t.counter, t.ink), move: 'bob' },
    { z: .84, art: tag(860, 650, 290, -5, 'gece', t.white, t.ground) },
    { z: .92, color: t.deep, d: hills(930, 46, 7, 2) },
    { z: 1, color: t.frame, d: valance(40, 9, 74) },
  ],
  'glitch-matrix': t => {
    const at = (i: number) => [790 + i % 5 * 138, 218 + Math.floor(i / 5) * 138] as const
    const lit = [2, 6, 13, 16, 24], loose = [8, 17]
    return [
      { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
      { z: .1, color: t.far, d: burst(620, 16, 90, 1060, 490), move: 'spin', origin: hold(1060, 490) },
      { z: .22, color: t.mid, d: hills(830, 40, 5, 3) },
      { z: .36, color: t.near, d: box(690, 120, 750, 750, 56) },
      { z: .5, art: <>{Array.from({ length: 25 }, (_, i) => !lit.includes(i) && !loose.includes(i) && tile(...at(i), 122, t.main))}</> },
      { z: .68, art: <>{lit.map(i => tile(...at(i), 122, t.white))}</> },
      { z: .86, art: <>{tile(1230, 390, 132, t.main, '', '', 15)}{tile(1050, 650, 132, t.white, '', '', -13)}</>, move: 'bob' },
      { z: .94, color: t.deep, d: drape('left', 120, 5) + drape('right', 110, 6) },
      { z: 1, color: t.frame, d: valance(20, 12, 66) },
    ]
  },
  'orbit-pulse': t => [
    { z: 0, color: t.deep, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.near, d: iris(300, 1060, 480) },
    { z: .24, color: t.mid, d: iris(400, 1040, 490) },
    { z: .38, color: t.far, d: iris(505, 1010, 500) },
    { z: .5, art: <><circle cx="1060" cy="480" r="176" fill="none" stroke={t.white} strokeWidth="16"/>
      <path d="M1224 414A176 176 0 0 1 1166 620" fill="none" stroke={t.counter} strokeWidth="46"/></>, move: 'spin', origin: hold(1060, 480) },
    { z: .62, art: <circle cx="1060" cy="480" r="64" fill={t.counter}/>, move: 'bob' },
    { z: .74, color: t.ground, d: iris(625, 970, 510) },
    { z: .84, color: t.white, d: disc(690, 250, 38) + disc(1420, 720, 24) + 'M' + star(560, 700, 36, 11, 4) + 'ZM' + star(1330, 180, 28, 9, 4) + 'Z', move: 'bob' },
    { z: 1, color: t.lit, d: iris(790, 900, 520) },
  ],
  'atilim': t => [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .08, color: t.lit, d: disc(1080, 430, 330) },
    { z: .18, color: t.far, d: peaks(690, 90, 9, 3) },
    { z: .3, color: t.mid, d: peaks(800, 80, 12, 8) },
    { z: .42, color: t.counter, d: 'M' + star(1390, 270, 92, 40, 4) + 'ZM' + star(740, 210, 60, 26, 4) + 'Z', move: 'bob' },
    { z: .54, art: <path d="M-160 980 1130 396 1190 520Z" fill={t.near}/> },
    { z: .7, color: t.main, d: 'M1460 300 1010 372 1118 478 1090 640Z' },
    { z: .76, color: shade('#15191e', .16), d: 'M1460 300 1118 478 1090 640Z' },
    { z: .86, color: t.counter, d: 'M760 420 850 290 868 520ZM890 250 1002 344 906 452ZM700 600 760 560 772 650Z', move: 'bob' },
    { z: .93, color: t.deep, d: peaks(940, 50, 10, 14) },
    { z: 1, color: t.frame, d: 'M-160-200H1760V60L1500 10 1240 84 960 20 690 90 420 14 170 96-160 24Z' },
  ],
  'yanki': t => {
    const walker = (x: number, y: number, r: number, fill: string, eye: string) => <g>
      <circle cx={x} cy={y} r={r} fill={fill}/><circle cx={x + r * .3} cy={y - r * .1} r={r * .3} fill={eye}/></g>
    return [
      { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
      { z: .1, color: t.lit, d: disc(1240, 330, 250) },
      { z: .2, color: t.far, d: waves(560, 120, -60), move: 'drift' },
      { z: .3, art: walker(620, 470, 62, t.mid, t.ground) },
      { z: .38, color: t.mid, d: waves(650, 110) },
      { z: .48, art: walker(780, 520, 88, t.near, t.ground) },
      { z: .56, color: t.near, d: waves(740, 100, -90), move: 'drift' },
      { z: .66, art: walker(960, 520, 116, t.counter, t.white), move: 'bob' },
      { z: .8, art: walker(1220, 540, 152, t.main, t.white), move: 'bob' },
      { z: .88, color: t.deep, d: waves(880, 120, -40) },
      { z: .95, color: t.white, d: 'M1440 300 1484 350 1440 400 1396 350ZM700 270 732 306 700 342 668 306Z', move: 'bob' },
      { z: 1, color: t.frame, d: valance(18, 8, 92) },
    ]
  },
  'balyoz': t => [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.lit, d: disc(760, 380, 270) },
    { z: .2, color: t.far, d: blocks(600, 120, 14, 6) },
    { z: .34, color: t.mid, d: blocks(720, 110, 11, 21) },
    { z: .48, color: t.near, d: blocks(850, 90, 9, 12) },
    { z: .66, art: <g stroke={t.main} fill="none" strokeWidth="24">{Array.from({ length: 6 }, (_, i) =>
      <ellipse key={i} cx="1090" cy={-90 + i * 74} rx={i % 2 ? 9 : 26} ry="46"/>)}</g>, move: 'swing', origin: hold(1090, -200) },
    { z: .72, art: <><circle cx="1090" cy="520" r="206" fill={t.main}/><circle cx="1016" cy="446" r="44" fill={shade(t.main, .22)}/></>, move: 'swing', origin: hold(1090, -200) },
    { z: .84, color: t.counter, d: 'M1330 560 1440 530 1400 650ZM800 690 880 640 890 750ZM1290 760 1360 800 1270 850ZM760 440 820 470 750 520Z', move: 'bob' },
    { z: .93, color: t.deep, d: blocks(950, 40, 16, 5) },
    { z: 1, color: t.frame, d: 'M-160-200H1760V60H1500V20H1210V74H930V26H620V80H330V24H60V70H-160Z' },
  ],
  'ayna': t => [
    { z: 0, color: t.deep, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.near, d: burst(340, 8, 60, 1040, 480) },
    { z: .24, color: t.mid, d: burst(450, 8, 80, 1040, 480) },
    { z: .4, color: t.ground, d: burst(580, 8, 100, 1040, 480) },
    { z: .54, color: t.lit, d: 'M1040 270 1190 480 1040 690 890 480Z' },
    { z: .62, color: t.white, d: 'M1040 270 1190 480 1040 480ZM890 480H1040V690Z', move: 'bob' },
    { z: .74, art: <path d="M1206 236A300 300 0 0 1 1206 724" fill="none" stroke={t.white} strokeWidth="48" strokeLinecap="round"/> },
    { z: .84, color: t.counter, d: 'M1500 480 1370 424V464H1260V496H1370V536ZM560 250 676 272 640 296 720 350 700 380 620 324 604 362ZM600 790 640 680 662 716 740 662 758 690 680 744 716 768Z', move: 'bob' },
    { z: 1, color: t.lit, d: burst(860, 8, 130, 940, 500) },
  ],
  'kutup': t => [
    { z: 0, color: shade(t.ground, -.05), d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.white, d: disc(1010, 470, 300) },
    { z: .2, color: t.far, d: hills(740, 60, 5, 7) },
    { z: .32, color: shade(t.main, .2), d: 'M-160-200H640L700 60 610 220 720 400 600 560 690 760 560 1200H-160Z' },
    { z: .32, color: shade(t.counter, .18), d: 'M1760-200H1410L1350 90 1450 260 1340 440 1430 620 1350 820 1440 1200H1760Z' },
    { z: .5, color: t.ink, d: 'M640 120 960 214 620 318ZM1420 560 1110 660 1430 760Z' },
    { z: .62, color: t.main, d: 'M-160-200H520L590 90 500 280 610 470 480 660 580 850 470 1200H-160Z' },
    { z: .62, color: t.counter, d: 'M1760-200H1510L1450 60 1540 240 1440 420 1530 640 1450 860 1530 1200H1760Z' },
    { z: .78, art: <g><circle cx="1030" cy="450" r="96" fill={t.counter}/><path d="M978 450H1082M1030 398V502" stroke={t.white} strokeWidth="26"/></g>, move: 'bob' },
    { z: .88, color: '#f0a800', d: disc(860, 610, 34) + disc(1180, 270, 26), move: 'bob' },
    { z: 1, color: t.ink, d: 'M-160-200H1760V20L1600 90 1440 10 1280 110 1120 16 960 96 800 8 640 104 480 12 320 98 160 14 0 88-160 10Z' },
  ],
  'kule': t => {
    const floor = (x: number, y: number, w: number, fill: string, glass: string) => <g key={y}>
      <rect x={x - w / 2} y={y} width={w} height="104" rx="8" fill={fill}/>
      {[-1, 0, 1].map(i => <rect key={i} x={x + i * w * .29 - 24} y={y + 26} width="48" height="52" rx="6" fill={glass}/>)}</g>
    return [
      { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
      { z: .1, color: t.counter, d: disc(820, 300, 190) },
      { z: .2, color: t.lit, d: cloud(1180, 420, 2.4) + cloud(420, 560, 1.8), move: 'drift' },
      { z: .3, color: t.far, d: blocks(700, 90, 16, 31) },
      { z: .42, color: t.mid, d: blocks(810, 80, 12, 17) },
      { z: .58, art: <>{[0, 1, 2, 3, 4].map(i => floor(1070 + [0, 10, -8, 6, -4][i], 900 - i * 106, 330 - i * 12, i % 2 ? t.main : t.white, i % 2 ? t.counter : t.near))}</> },
      { z: .74, art: <><path d="M1130-200V214M1010 236 1130 150 1250 236" stroke={t.main} strokeWidth="10" fill="none"/>{floor(1130, 232, 276, t.main, t.counter)}</>, move: 'swing', origin: hold(1130, -200) },
      { z: .86, color: t.white, d: cloud(600, 900, 2.6) + cloud(1330, 830, 1.9), move: 'drift' },
      { z: .94, color: t.deep, d: hills(950, 34, 6, 3) },
      { z: 1, color: t.frame, d: valance(16, 10, 78) },
    ]
  },
  'topak': t => [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.lit, d: disc(1070, 500, 420) },
    { z: .2, color: t.far, d: hills(720, 50, 5, 12) },
    { z: .34, color: t.white, d: 'M800 210H1340V250Q1400 300 1400 400V800Q1400 880 1320 880H820Q740 880 740 800V400Q740 300 800 250Z' },
    { z: .48, art: <>{pot(1210, 720, 138, t.main, t.white)}{pot(880, 770, 92, t.counter, t.ink)}{pot(1010, 616, 72, '#3a78c9', t.white)}</> },
    { z: .62, art: <>{pot(1060, 800, 62, '#7a4fa0', t.white)}{pot(870, 610, 56, t.main, t.white)}{pot(1310, 540, 50, t.counter, t.ink)}{pot(1150, 520, 58, '#3a78c9', t.white)}</> },
    { z: .76, art: pot(1040, 330, 60, t.counter, t.ink), move: 'bob' },
    { z: .86, color: t.near, d: hills(910, 24, 6, 8) },
    { z: .94, color: t.deep, d: drape('left', 100, 9) + drape('right', 90, 2) },
    { z: 1, color: t.frame, d: valance(18, 11, 70) },
  ],
  'seksek': t => {
    const step = (x: number, y: number, w: number, top: string, base: string) => <g key={x + y}>
      <path d={`M${x} ${y}h${w}l-26 62q${-w / 2 + 26} 56 ${-w + 52} 0Z`} fill={base}/><rect x={x - 10} y={y - 24} width={w + 20} height="46" rx="23" fill={top}/></g>
    return [
      { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
      { z: .08, color: t.lit, d: disc(1160, 260, 260) },
      { z: .18, color: t.white, d: cloud(480, 300, 1.6) + cloud(1260, 560, 2), move: 'drift' },
      { z: .3, art: <>{step(1210, 250, 190, '#7cc46a', t.mid)}{step(700, 330, 170, '#7cc46a', t.mid)}</> },
      { z: .44, color: t.white, d: cloud(560, 760, 2.7), move: 'drift' },
      { z: .56, art: <>{step(960, 520, 230, '#5fae57', t.near)}{step(1290, 720, 190, '#5fae57', t.near)}</> },
      { z: .74, art: <g><path d="M1010 420q-14-150 78-150t78 150q-8 40-78 40t-78-40Z" fill={t.counter}/>
        <circle cx="1064" cy="338" r="14" fill={t.ink}/><circle cx="1118" cy="338" r="14" fill={t.ink}/><path d="M1076 374q15 16 30 0" stroke={t.ink} strokeWidth="9" fill="none" strokeLinecap="round"/></g>, move: 'bob' },
      { z: .82, art: step(720, 760, 300, '#4b9749', t.deep) },
      { z: .92, color: t.white, d: waves(920, 130, -30) },
      { z: 1, color: t.frame, d: valance(14, 9, 86) },
    ]
  },
  'tugla': t => {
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
  },
  'kivrim': t => [
    { z: 0, color: t.deep, d: box(-200, -200, 2000, 1400) },
    { z: .12, color: t.near, d: Array.from({ length: 12 }, (_, i) => leaf(400 + i * 110, 120, 420, 1 + i * .12)).join('') },
    { z: .26, color: t.mid, d: Array.from({ length: 11 }, (_, i) => leaf(360 + i * 130, 980, 460, -2.1 + i * .1)).join('') },
    { z: .4, art: <path d="M520 700C700 900 860 640 980 560S1330 420 1380 640" fill="none" stroke={shade(t.main, -.16)} strokeWidth="112" strokeLinecap="round"/> },
    { z: .54, color: t.ground, d: Array.from({ length: 8 }, (_, i) => leaf(620 + i * 130, 960, 340, -1.9 + i * .12)).join('') },
    { z: .68, art: <g><path d="M700 330C820 180 1010 210 1040 340S900 560 1120 640" fill="none" stroke={t.main} strokeWidth="120" strokeLinecap="round"/>
      <circle cx="700" cy="330" r="78" fill={t.main}/><circle cx="676" cy="302" r="17" fill={t.ink}/><circle cx="724" cy="290" r="17" fill={t.ink}/>
      <path d="M640 366 590 392M640 366 592 356" stroke={t.counter} strokeWidth="11" strokeLinecap="round"/></g>, move: 'bob' },
    { z: .8, art: <g><circle cx="1280" cy="300" r="62" fill={t.counter}/><path d="M1280 240q6-50 46-58" stroke={t.ink} strokeWidth="12" fill="none"/></g>, move: 'bob' },
    { z: .92, color: t.near, d: leaf(300, 1050, 520, -1.1) + leaf(1500, 1060, 540, -2) + leaf(1640, 940, 460, -2.5) + leaf(60, 980, 420, -.7) },
    { z: 1, color: t.frame, d: Array.from({ length: 13 }, (_, i) => leaf(-100 + i * 150, -130, 330, 1.2 + i * .06)).join('') },
  ],
  'yerlestir': t => {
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
  },
  'katla': t => [
    { z: 0, color: t.deep, d: box(-200, -200, 2000, 1400) },
    { z: .12, color: t.near, d: peaks(520, 130, 7, 4) },
    { z: .24, color: t.mid, d: peaks(700, 110, 9, 15) },
    { z: .38, art: tile(800, 640, 230, t.white, '2', t.ground, -8) },
    { z: .5, art: tile(960, 520, 270, '#ffe7a6', '16', t.deep, 5) },
    { z: .64, art: tile(1130, 400, 310, t.main, '128', t.deep, -4), move: 'bob' },
    { z: .76, art: <g>{tile(1300, 620, 260, t.counter, '64', t.deep, 9)}</g>, move: 'bob' },
    { z: .84, color: t.white, d: 'M1420 160 1530 190 1440 270ZM640 300 730 280 700 370ZM700 820 790 850 710 900Z', move: 'bob' },
    { z: .93, color: t.ground, d: peaks(930, 60, 8, 22) },
    { z: 1, color: t.lit, d: 'M-160-200H1760V-10L1520 80 1280-10 1040 90 800-6 560 84 320-14 80 78-160-6Z' },
  ],
  'mayin': t => {
    const flag = (x: number, y: number, s: number) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0V-190" stroke={t.main} strokeWidth="14"/><path d="M6-190 120-150 6-108Z" fill={t.counter}/></g>
    return [
      { z: 0, color: shade(t.ground, .1, -40, .5), d: box(-200, -200, 2000, 1400) },
      { z: .1, color: t.white, d: cloud(300, 280, 1.8) + cloud(1200, 240, 2.2), move: 'drift' },
      { z: .22, color: t.lit, d: hills(480, 60, 5, 6) },
      { z: .34, color: t.ground, d: hills(590, 60, 6, 14) },
      { z: .42, art: <>{flag(760, 600, .9)}{flag(1350, 570, .8)}</> },
      { z: .54, color: t.mid, d: hills(700, 46, 5, 20) },
      { z: .66, art: <g><circle cx="1070" cy="560" r="150" fill={t.main}/><path d={'M' + star(1070, 560, 206, 140, 8) + 'Z'} fill={t.main}/><circle cx="1016" cy="506" r="34" fill={t.lit}/></g>, move: 'bob' },
      { z: .76, color: t.near, d: hills(800, 40, 4, 3) },
      { z: .86, art: <>{flag(860, 900, 1.35)}{tile(1290, 830, 120, t.white, '3', t.counter, 6)}{tile(640, 850, 110, t.white, '1', '#2a62c4', -7)}</> },
      { z: .94, color: t.deep, d: hills(950, 28, 7, 33) },
      { z: 1, color: t.frame, d: valance(10, 9, 74) },
    ]
  },
  'sise': t => {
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
  },
  'bes-harf': t => [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.lit, d: disc(1050, 460, 380) },
    { z: .22, color: t.far, d: hills(760, 50, 6, 11) },
    ...['K', 'A', 'Ğ', 'I', 'T'].map((k, i): Sheet => ({
      z: .36 + [0, .3, .12, .4, .2][i], move: 'swing', origin: hold(700 + i * 178, -200),
      art: <><path d={`M${700 + i * 178}-200V${300 + [30, -30, 60, 0, 90][i]}`} stroke={t.main} strokeWidth="6"/>
        {tile(700 + i * 178, 400 + [30, -30, 60, 0, 90][i], 164, [t.counter, t.white, t.main, t.counter, t.white][i], k, [t.white, t.ink, t.ground, t.white, t.ink][i])}</>,
    })),
    { z: .84, color: t.mid, d: hills(870, 34, 5, 4) },
    { z: .93, color: t.near, d: hills(950, 26, 7, 16) },
    { z: 1, color: t.deep, d: valance(16, 10, 80) },
  ],
  'tug-of-type': t => [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.lit, d: disc(1050, 420, 320) },
    { z: .22, color: shade(t.main, .28), d: 'M-160 1200V620Q300 470 700 640T1080 900V1200Z' },
    { z: .22, color: shade(t.counter, .26), d: 'M1760 1200V560Q1500 480 1300 640T1040 920V1200Z' },
    { z: .4, art: <><path d="M-160 520Q500 600 1050 470" stroke={t.main} strokeWidth="30" fill="none"/><path d="M1050 470Q1400 410 1760 500" stroke={t.counter} strokeWidth="30" fill="none"/></> },
    { z: .54, art: <>{tile(640, 440, 138, t.main, 'K', t.white, -7)}{tile(800, 420, 138, t.main, 'O', t.white, 3)}</>, move: 'bob' },
    { z: .62, art: <>{tile(1320, 400, 138, t.counter, 'Y', t.white, 6)}{tile(1480, 440, 138, t.counter, 'N', t.white, -5)}</>, move: 'bob' },
    { z: .78, art: <><circle cx="1050" cy="480" r="118" fill={t.ink}/><circle cx="1008" cy="438" r="26" fill={shade(t.ink, .3)}/></>, move: 'bob' },
    { z: .88, color: t.near, d: hills(880, 40, 6, 5) },
    { z: 1, color: t.deep, d: valance(14, 9, 82) },
  ],
  'neon-sumo': t => {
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
  },
  'lazer-hokeyi': t => [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .12, art: <>{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={-60 + i * 118} cy={300 + i % 2 * 26} r="52" fill={[t.near, t.mid, t.deep][i % 3]}/>)}</> },
    { z: .24, color: t.mid, d: blocks(380, 0, 3, 1) },
    { z: .36, color: t.white, d: 'M-160 460H1760V1200H-160Z' },
    { z: .44, art: <><path d="M1050 460V1200" stroke={t.far} strokeWidth="18"/><ellipse cx="1050" cy="760" rx="200" ry="120" fill="none" stroke={t.far} strokeWidth="18"/></> },
    { z: .6, art: <path d="M700 820Q980 520 1350 690" fill="none" stroke={t.ink} strokeWidth="10" strokeDasharray="4 30" strokeLinecap="round"/> },
    { z: .7, art: <><rect x="600" y="560" width="64" height="300" rx="30" fill={t.main} transform="rotate(8 632 710)"/><rect x="1440" y="520" width="64" height="300" rx="30" fill={t.counter} transform="rotate(-6 1472 670)"/></>, move: 'bob' },
    { z: .82, art: <><ellipse cx="1300" cy="690" rx="76" ry="46" fill={t.ink}/><ellipse cx="1300" cy="670" rx="76" ry="46" fill={shade(t.ink, .16)}/></>, move: 'bob' },
    { z: 1, color: t.deep, d: 'M-160-200H1760V40H-160ZM-160 40' + Array.from({ length: 12 }, (_, i) => `M${-120 + i * 160} 30h110l-55 100Z`).join('') },
  ],
  'quick-draw': t => [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .08, color: t.white, d: disc(1050, 400, 230) },
    { z: .2, color: shade(t.counter, .22), d: 'M-160 1200V620H120V420H330V500H430V640H1240V470H1330V380H1560V600H1760V1200Z' },
    { z: .34, color: t.far, d: hills(720, 30, 5, 9) },
    { z: .46, color: '#3f7a4a', d: box(300, 480, 62, 340, 31) + box(220, 560, 50, 130, 25) + box(236, 650, 90, 46, 23) + box(1540, 440, 58, 330, 29) + box(1610, 520, 46, 120, 23) + box(1570, 600, 80, 42, 21) },
    { z: .58, color: t.mid, d: hills(810, 24, 6, 2) },
    { z: .7, art: gunman(t.main, 720, 860, 1.95) },
    { z: .8, art: gunman(t.counter, 1390, 890, 2.1, -1) },
    { z: .92, color: t.near, d: hills(910, 20, 5, 7) },
    { z: 1, color: t.deep, d: 'M-160-200H1760V60Q1400-10 1050 50T300 30T-160 70Z' },
  ],
  'duvar-duellosu': t => {
    const cube = (x: number, y: number, h: number) => <g key={x + ':' + y}><path d={`M${x} ${y}l90-46 90 46-90 46Z`} fill={t.white}/><path d={`M${x} ${y}l90 46v${h}l-90-46Z`} fill={t.mid}/><path d={`M${x + 180} ${y}l-90 46v${h}l90-46Z`} fill={t.near}/></g>
    const pawn = (x: number, y: number, fill: string) => <g transform={`translate(${x} ${y})`} fill={fill}><path d="M-62 0q0-70 32-104h60q32 34 32 104Z"/><circle cy="-140" r="50"/></g>
    return [
      { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
      { z: .1, color: t.lit, d: disc(1060, 360, 310) },
      { z: .22, color: t.far, d: blocks(620, 90, 13, 8) },
      { z: .38, art: <>{[[970, 350], [790, 442], [1150, 442], [970, 534]].map(([x, y]) => cube(x, y, 60))}</> },
      { z: .5, art: pawn(1240, 440, t.counter), move: 'bob' },
      { z: .6, art: <>{[[610, 534], [1330, 534], [790, 626], [1150, 626], [970, 718]].map(([x, y]) => cube(x, y, 90))}</> },
      { z: .72, art: <path d="M884 520 1064 612V702L884 610ZM1064 612 1090 598V690L1064 702Z" fill={t.ink}/> },
      { z: .82, art: pawn(880, 640, t.main), move: 'bob' },
      { z: .92, color: t.mid, d: blocks(930, 30, 15, 2) },
      { z: 1, color: t.deep, d: 'M-160-200H1760V60H1560V10H1330V64H1080V14H840V70H590V12H350V60H110V10H-160Z' },
    ]
  },
  'dort-tas': t => [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .1, color: t.lit, d: disc(1060, 460, 400) },
    { z: .24, color: t.far, d: hills(740, 40, 5, 4) },
    { z: .4, art: <>{[[0, 3, 0], [1, 3, 1], [2, 3, 0], [3, 3, 1], [4, 3, 0], [1, 2, 0], [2, 2, 1], [3, 2, 0], [2, 1, 0], [3, 1, 1]].map(([x, y, p]) =>
      <circle key={x + '' + y} cx={790 + x * 135} cy={350 + y * 135} r="62" fill={p ? t.counter : t.main}/>)}</> },
    { z: .6, color: '#f4b92e', d: box(700, 260, 720, 590, 44) + Array.from({ length: 20 }, (_, i) => disc(790 + i % 5 * 135, 350 + Math.floor(i / 5) * 135, 52)).join('') },
    { z: .76, art: <><circle cx="1330" cy="150" r="66" fill={t.main}/><circle cx="1330" cy="150" r="40" fill="none" stroke={t.white} strokeWidth="9"/></>, move: 'bob' },
    { z: .88, color: t.near, d: hills(900, 24, 6, 10) },
    { z: 1, color: t.deep, d: valance(10, 10, 72) },
  ],
  'kutu-kapmaca': t => {
    const x = (i: number) => 740 + i * 170, y = (i: number) => 190 + i * 170
    return [
      { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
      { z: .12, color: t.lit, d: box(640, 90, 880, 880, 80) },
      { z: .26, color: t.white, d: box(690, 140, 780, 780, 48) },
      { z: .42, art: <>{[[0, 0, 0], [1, 0, 0], [2, 1, 1], [3, 1, 1], [1, 2, 0], [3, 3, 1]].map(([a, b, p]) => <rect key={a + '' + b} x={x(a) + 12} y={y(b) + 12} width="146" height="146" rx="16" fill={p ? t.counter : t.main}/>)}</>, move: 'bob' },
      { z: .6, art: <path d={`M${x(0)} ${y(0)}H${x(2)}V${y(1)}H${x(4)}V${y(2)}H${x(2)}V${y(1)}M${x(0)} ${y(0)}V${y(1)}H${x(2)}M${x(1)} ${y(0)}V${y(3)}H${x(2)}V${y(2)}H${x(1)}M${x(3)} ${y(1)}V${y(4)}H${x(4)}V${y(3)}H${x(3)}`} fill="none" stroke={t.ink} strokeWidth="17" strokeLinecap="round" strokeLinejoin="round"/> },
      { z: .78, art: <>{Array.from({ length: 25 }, (_, i) => <circle key={i} cx={x(i % 5)} cy={y(Math.floor(i / 5))} r="25" fill={t.ink}/>)}</> },
      { z: .92, color: t.near, d: drape('left', 130, 3) + drape('right', 60, 4) },
      { z: 1, color: t.deep, d: valance(8, 12, 64) },
    ]
  },
  'cevir': t => {
    const stone = (x: number, y: number, tilt: number, top: string, under: string) => <g key={x + ':' + y}><ellipse cx={x} cy={y + 24} rx="104" ry={104 * tilt} fill={under}/><ellipse cx={x} cy={y} rx="104" ry={104 * tilt} fill={top}/></g>
    return [
      { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
      { z: .12, color: t.lit, d: disc(1080, 460, 390) },
      { z: .24, color: t.far, d: hills(700, 40, 4, 18) },
      { z: .36, color: t.near, d: 'M560 760 1060 560 1600 760 1080 1000Z' },
      { z: .48, art: <>{stone(820, 740, .42, t.main, t.white)}{stone(1330, 740, .42, t.counter, t.white)}</> },
      { z: .62, art: stone(1080, 640, .46, t.counter, t.main), move: 'bob' },
      { z: .74, art: stone(1080, 440, .8, t.main, t.counter), move: 'bob' },
      { z: .84, art: <g transform="rotate(-24 1080 220)">{stone(1080, 220, .56, t.counter, t.main)}</g>, move: 'bob' },
      { z: .93, color: t.mid, d: hills(930, 26, 6, 8) },
      { z: 1, color: t.deep, d: valance(8, 9, 78) },
    ]
  },
}

const cache = new Map<string, { sheets: Sheet[], ground: string }>()
export function scene(game: GameId, act = 1) {
  const key = game + (act - 1) % turns.length
  let found = cache.get(key)
  if (!found) {
    const t = tones(game, act)
    cache.set(key, found = { sheets: sets[game](t), ground: t.ground })
  }
  return found
}

// During play only the plain scenery stays: no props that could be mistaken for pieces.
const plays = new Map<string, { sheets: Sheet[], ground: string }>()
export function wings(game: GameId, act = 1) {
  const key = game + (act - 1) % turns.length
  let found = plays.get(key)
  if (!found) {
    const t = tones(game, act, true)
    const own = new Set([t.ground, t.far, t.mid, t.near, t.deep, t.frame, t.lit])
    plays.set(key, found = { ground: t.ground, sheets: sets[game](t).filter(s => s.d && s.color && own.has(s.color)) })
  }
  return found
}

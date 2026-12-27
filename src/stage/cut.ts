import { seeded } from '../shared/seed'

// Path builders for paper sheets on a 1600 by 1000 board. Sheets overhang the board so
// they can slide under the light without showing an edge.
const L = -160, R = 1760, B = 1200, T = -200
const f = (n: number) => Math.round(n * 10) / 10

function points(y: number, amp: number, n: number, seed: number) {
  const random = seeded(seed)
  return Array.from({ length: n + 1 }, (_, i) => [L + (R - L) * i / n, y + (random() * 2 - 1) * amp] as const)
}

export function hills(y: number, amp: number, n: number, seed: number) {
  const p = points(y, amp, n, seed)
  let d = `M${L} ${B}L${f(p[0][0])} ${f(p[0][1])}`
  for (let i = 1; i < p.length; i++) {
    const mid = (p[i - 1][0] + p[i][0]) / 2
    d += `C${f(mid)} ${f(p[i - 1][1])} ${f(mid)} ${f(p[i][1])} ${f(p[i][0])} ${f(p[i][1])}`
  }
  return d + `L${R} ${B}Z`
}

export function peaks(y: number, amp: number, n: number, seed: number) {
  return `M${L} ${B}L` + points(y, amp, n, seed).map(([x, v], i) => `${f(x)} ${f(v + (i % 2 ? -amp : amp))}`).join('L') + `L${R} ${B}Z`
}

export function blocks(y: number, amp: number, n: number, seed: number) {
  const p = points(y, amp, n, seed)
  return `M${L} ${B}` + p.slice(1).map(([x, v], i) => `L${f(p[i][0])} ${f(v)}L${f(x)} ${f(v)}`).join('') + `L${R} ${B}Z`
}

export function waves(y: number, r: number, shift = 0) {
  let d = `M${L} ${B}L${L} ${y}`
  for (let x = L + shift; x < R; x += r * 2) d += `L${x} ${y}A${r} ${r * .72} 0 0 1 ${x + r * 2} ${y}`
  return d + `L${R} ${B}Z`
}

export function valance(y: number, n: number, drop: number) {
  const w = (R - L) / n
  let d = `M${L} ${T}L${L} ${y}`
  for (let i = 0; i < n; i++) d += `A${f(w / 2)} ${drop} 0 0 0 ${f(L + w * (i + 1))} ${y}`
  return d + `L${R} ${T}Z`
}

export function drape(side: 'left' | 'right', width: number, seed: number) {
  const random = seeded(seed), at = (x: number) => f(side === 'left' ? x : 1600 - x)
  let d = `M${at(L)} ${T}L${at(width)} ${T}`
  for (let y = T; y < B; y += 200) {
    const x = width * (.72 + random() * .4)
    d += `Q${at(x + 46)} ${y + 100} ${at(x)} ${y + 200}`
  }
  return d + `L${at(L)} ${B}Z`
}

// A sheet with an opening cut out of it: the proscenium.
const sheet = `M${L} ${T}H${R}V${B}H${L}Z`
export const arch = (m: number, top: number) =>
  sheet + `M${m} ${B}V${top + 260}Q${m} ${top} 800 ${top}T${1600 - m} ${top + 260}V${B}Z`
export const iris = (r: number, x = 800, y = 500) =>
  sheet + `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z`
export function burst(r: number, n: number, bite: number, x = 800, y = 500) {
  return sheet + 'M' + star(x, y, r, r - bite, n) + 'Z'
}

export function star(x: number, y: number, outer: number, inner: number, n: number, turn = 0) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = turn + Math.PI * i / n, r = i % 2 ? inner : outer
    return `${f(x + Math.sin(a) * r)} ${f(y - Math.cos(a) * r)}`
  }).join('L')
}

export const ring = (x: number, y: number, r: number, width: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z` +
  `M${x - r + width} ${y}a${r - width} ${r - width} 0 1 0 ${2 * (r - width)} 0a${r - width} ${r - width} 0 1 0 ${-2 * (r - width)} 0Z`

export const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
export const box = (x: number, y: number, w: number, h: number, r = 14) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`

export const cloud = (x: number, y: number, s: number) =>
  `M${x} ${y}a${f(44 * s)} ${f(44 * s)} 0 0 1 ${f(38 * s)} ${f(-66 * s)}a${f(70 * s)} ${f(70 * s)} 0 0 1 ${f(130 * s)} ${f(-18 * s)}a${f(52 * s)} ${f(52 * s)} 0 0 1 ${f(82 * s)} ${f(84 * s)}Z`

export const leaf = (x: number, y: number, size: number, turn: number) => {
  const p = (a: number, r: number) => `${f(x + Math.cos(turn + a) * r)} ${f(y + Math.sin(turn + a) * r)}`
  return `M${x} ${y}Q${p(-.55, size * .62)} ${p(0, size)}Q${p(.55, size * .62)} ${x} ${y}Z`
}

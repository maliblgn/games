// OKLCH keeps lightness honest while hue turns, so contrast survives a change of scenery.
type Lch = [l: number, c: number, h: number]
const linear = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
const gamma = (v: number) => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055

export function toLch(hex: string): Lch {
  const [r, g, b] = [1, 3, 5].map(i => linear(parseInt(hex.slice(i, i + 2), 16) / 255))
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b)
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b)
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b)
  const a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s
  const c = .0259040371 * l + .7827717662 * m - .808675766 * s
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(a, c), Math.atan2(c, a) * 180 / Math.PI]
}

export function fromLch([l, c, h]: Lch): string {
  for (; ; c *= .92) {
    const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180)
    const L = (l + .3963377774 * a + .2158037573 * b) ** 3
    const M = (l - .1055613458 * a - .0638541728 * b) ** 3
    const S = (l - .0894841775 * a - 1.291485548 * b) ** 3
    const rgb = [4.0767416621 * L - 3.3077115913 * M + .2309699292 * S,
      -1.2684380046 * L + 2.6097574011 * M - .3413193965 * S,
      -.0041960863 * L - .7034186147 * M + 1.707614701 * S]
    // Too vivid for the screen: give up chroma, never lightness.
    if (c > .001 && rgb.some(v => v < -.0005 || v > 1.0005)) continue
    return '#' + rgb.map(v => Math.round(255 * gamma(Math.max(0, Math.min(1, v)))).toString(16).padStart(2, '0')).join('')
  }
}

export function shade(hex: string, light: number, turn = 0, chroma = 1) {
  const [l, c, h] = toLch(hex)
  return fromLch([Math.max(0, Math.min(1, l + light)), c * chroma, h + turn])
}

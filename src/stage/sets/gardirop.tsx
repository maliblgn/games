import { Doll, Garment } from '../../games/gardirop/doll'
import { items } from '../../games/gardirop/wardrobe'
import { box, disc, hills, valance } from '../cut'
import { shade } from '../color'
import type { SceneSet } from '../scenes'

const pick = (...names: string[]) => items.filter(i => names.includes(i.name))
const set: SceneSet = t => {
  const hung = (name: string, x: number, s = 1.5) => <g key={x} transform={`translate(${x - 100 * s} 176) scale(${s})`}>
    <path d="M100 62V40Q100 28 110 30" stroke={t.white} strokeWidth="5" fill="none"/><path d="M100 56L136 82H64Z" fill={t.white}/><Garment item={pick(name)[0]}/></g>
  return [
    { z: 0, color: t.ground, d: box(-200, -200, 2000, 1400) },
    { z: .12, color: t.far, d: hills(780, 30, 4, 3) },
    { z: .26, art: <g><rect x="560" y="212" width="1040" height="18" rx="9" fill={t.main}/>{hung('Hardal kazak', 720)}{hung('Trençkot', 1380)}{hung('Mor kapüşonlu', 1560)}</g> },
    { z: .4, color: shade(t.ground, .3), d: disc(1050, 470, 380) },
    { z: .5, color: t.deep, d: box(420, 880, 1400, 400, 18) },
    { z: .72, art: <g transform="translate(790 60) scale(2.16)"><g transform="translate(20 10)"><Doll look={{ skin: 2, hair: 0, cut: 3, build: 1 }}
      outfit={pick('Beyaz tişört', 'Kot pantolon', 'Şişme mont', 'Süet bot', 'Kırmızı atkı')} size={[160, 412]}/></g></g> },
    { z: .9, color: t.counter, d: valance(24, 9, 76) },
    { z: 1, color: t.near, d: hills(970, 14, 5, 6) },
  ]
}

export default set

import { useState } from 'react'
import { builds, cuts, Doll, hairs, keepLook, readLook, skins, type Look } from './doll'

const rows = [
  { name: 'skin', label: 'Ten', count: skins.length, says: (i: number) => `${i + 1}/${skins.length}`, ink: (i: number) => skins[i] },
  { name: 'cut', label: 'Saç', count: cuts.length, says: (i: number) => cuts[i] },
  { name: 'hair', label: 'Saç rengi', count: hairs.length, says: (i: number) => `${i + 1}/${hairs.length}`, ink: (i: number) => hairs[i] },
  { name: 'build', label: 'Beden', count: builds.length, says: (i: number) => ['İnce', 'Orta', 'Geniş'][i] },
] as const satisfies { name: keyof Look, label: string, count: number, says: (i: number) => string, ink?: (i: number) => string }[]

// Each button steps to the next choice, so the whole figure fits beside its own preview.
export function LookPicker() {
  const [look, setLook] = useState(readLook)
  return <div className="gd-look" role="group" aria-label="Bebeğin görünüşü">
    <Doll look={look} outfit={[]}/>
    {rows.map(row => <button key={row.name} type="button" onClick={() => {
      const next = { ...look, [row.name]: (look[row.name] + 1) % row.count }
      setLook(next)
      keepLook(next)
    }}>{'ink' in row && <i style={{ background: row.ink(look[row.name]) }}/>}<span>{row.label}<b>{row.says(look[row.name])}</b></span></button>)}
  </div>
}

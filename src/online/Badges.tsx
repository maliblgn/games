import { Drama, Star } from 'lucide-react'
import './badges.css'

const kinds = { kurucu: ['Kurucu', Drama], yildiz: ['Haftanın Yıldızı', Star] } as const

// Next to a name the badge is a small stamp; `named` writes it out where there is room.
export function Badges({ list, named = false }: { list?: string[], named?: boolean }) {
  return list?.map(id => {
    if (!Object.hasOwn(kinds, id)) return null
    const [label, Icon] = kinds[id as keyof typeof kinds]
    return <span key={id} className="badge" data-badge={id} data-named={named} title={label}>
      <Icon size={named ? 16 : 13} fill={id === 'yildiz' ? 'currentColor' : 'none'} aria-hidden="true"/>
      <span className={named ? '' : 'sr-only'}>{label}</span></span>
  })
}

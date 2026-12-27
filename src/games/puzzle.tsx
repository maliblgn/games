import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useSettings } from '../shared/settings'
import { paper, slab } from '../stage/paper'
import './puzzle.css'

export function Table({ paused, children }: { paused: boolean; children: ReactNode }) {
  const { reducedMotion } = useSettings()
  return (
    <div className="puzzle-table" data-still={reducedMotion} inert={paused}>
      {children}
    </div>
  )
}

export function useKeys(paused: boolean, handle: (key: string, e: KeyboardEvent) => void) {
  useLayoutEffect(() => {
    if (paused) return
    function listen(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || document.hidden || e.defaultPrevented) return
      if (e.key === 'Enter' && e.target instanceof HTMLButtonElement) return
      if (e.key.startsWith('Arrow') || e.key === 'Backspace') e.preventDefault()
      handle(e.key, e)
    }
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  })
}

export function useRevive(revived: number, recover: () => void) {
  const previous = useRef(0)
  useLayoutEffect(() => {
    if (previous.current !== revived) {
      previous.current = revived
      recover()
    }
  })
}

// Rasterize each paper stock once. The game pieces themselves stay in the DOM.
const stocks = new Map<string, string>()
export function stock(fill: string) {
  if (!stocks.has(fill)) {
    const sheet = document.createElement('canvas')
    sheet.width = sheet.height = 160
    paper(sheet.getContext('2d')!, slab(154, 150, 20), 80, 77, { fill })
    stocks.set(fill, 'url(' + sheet.toDataURL() + ')')
  }
  return stocks.get(fill)
}

export function Scraps() {
  return (
    <span className="puzzle-scraps" aria-hidden>
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <i key={angle} style={{ transform: 'rotate(' + angle + 'deg)' }} />
      ))}
    </span>
  )
}

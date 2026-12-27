import { memo, useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { useSettings } from '../shared/settings'
import type { GameId } from '../games/catalog'
import { scene, type Sheet, wings } from './scenes'
import { grain } from './grain'
import { lamp } from './lamp'
import './stage.css'

const board = { viewBox: '0 0 1600 1000', preserveAspectRatio: 'xMidYMid slice' } as const

function Cut({ sheet }: { sheet: Sheet }) {
  return <g className={sheet.move && 'move-' + sheet.move} style={sheet.origin ? { transformOrigin: sheet.origin } : undefined}>
    {sheet.d && <path d={sheet.d} fill={sheet.color} fillRule="evenodd"/>}
    {sheet.art}
  </g>
}

// The house curtain in the game's own colour. Text sits on it, so it is always readable.
function Curtain({ fill }: { fill: string }) {
  const folds = [70, 190, 330, 480, 610]
  return <div className="curtain">
    <svg className="curtain-side" viewBox="0 0 1000 1000" preserveAspectRatio="none">
      <path className="curtain-shade" d="M0 0H948Q900 180 936 340T900 640T960 1000H0Z"/>
      <path d="M0 0H930Q880 180 918 340T880 640T940 1000H0Z" fill={fill}/>
      {folds.map(x => <path key={x} d={`M${x} 0Q${x + 26} 480 ${x - 8} 1000H${x + 26}Q${x + 46} 500 ${x + 34} 0Z`} fill="#000" opacity=".035"/>)}
    </svg>
    <svg className="curtain-foot" viewBox="0 0 1000 1000" preserveAspectRatio="none">
      <path className="curtain-shade" d="M0 30Q120-14 250 26T500 20T760 26T1000 12V1000H0Z"/>
      <path d="M0 46Q120 2 250 42T500 36T760 42T1000 28V1000H0Z" fill={fill}/>
    </svg>
  </div>
}

// The full stage: every sheet is its own layer with a separate, pre-blurred shadow.
// Light and depth only move transforms, so nothing is repainted while it plays.
export const Stage = memo(function Stage({ game, act = 1, playing = false, curtain = false, className = '' }: {
  game: GameId, act?: number, playing?: boolean, curtain?: boolean, className?: string
}) {
  const host = useRef<HTMLDivElement>(null)
  const { reducedMotion } = useSettings()
  const { sheets, ground } = playing ? wings(game, act) : scene(game, act)

  useEffect(() => {
    const el = host.current!
    if (reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let x = lamp.x, y = lamp.y, tx = 0, ty = 0, touched = -Infinity, frame = 0
    function move(event: PointerEvent) {
      tx = event.clientX / innerWidth * 2 - 1
      ty = event.clientY / innerHeight * 2 - 1
      touched = performance.now()
    }
    function loop(now: number) {
      // With nobody at the lamp it wanders on its own.
      if (now - touched > 2600) {
        tx = Math.sin(now / 3900) * .75
        ty = Math.cos(now / 5300) * .55
      }
      x += (tx - x) * .055
      y += (ty - y) * .055
      lamp.x = x
      lamp.y = y
      el.style.setProperty('--lx', x.toFixed(4))
      el.style.setProperty('--ly', y.toFixed(4))
      frame = requestAnimationFrame(loop)
    }
    window.addEventListener('pointermove', move, { passive: true })
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
    }
  }, [reducedMotion])

  // Upright phones: the curtain rises from below, just far enough to carry the text.
  useLayoutEffect(() => {
    const el = host.current!, text = el.parentElement!.querySelector('[data-curtain]')
    if (!curtain || !text) return
    const measure = () => el.style.setProperty('--foot', Math.round(el.getBoundingClientRect().bottom - text.getBoundingClientRect().top + 30) + 'px')
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(text)
    watch.observe(el)
    return () => watch.disconnect()
  }, [curtain, game])

  return <div ref={host} className={'stage ' + className} style={{ background: ground }} aria-hidden="true" data-still={reducedMotion} data-playing={playing}>
    <div className="stage-set" key={game}>
      {sheets.map((sheet, i) => <div className="sheet" key={i} data-from={i % 3} style={{ '--z': sheet.z, '--i': i } as CSSProperties}>
        {i > 0 && <svg className="sheet-shadow" {...board}><Cut sheet={sheet}/></svg>}
        <svg className="sheet-paper" {...board}><Cut sheet={sheet}/></svg>
      </div>)}
    </div>
    {curtain && <Curtain key={'c' + game} fill={ground}/>}
    <div className="stage-lamp"/>
    <div className="stage-grain" style={{ backgroundImage: grain() }}/>
  </div>
})

// The same set as one flat picture, for the row of boxes and small placements.
export const Miniature = memo(function Miniature({ game }: { game: GameId }) {
  const { sheets, ground } = scene(game, 1)
  return <svg className="miniature" {...board} style={{ background: ground }} aria-hidden="true">
    {sheets.map((sheet, i) => <g key={i} transform={`translate(${-sheet.z * 14} ${sheet.z * 10})`}>
      {i > 0 && <g className="mini-shadow" transform={`translate(${10 + sheet.z * 16} ${14 + sheet.z * 20})`}><Cut sheet={sheet}/></g>}
      <Cut sheet={sheet}/>
    </g>)}
  </svg>
})

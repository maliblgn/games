import { memo, useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { useQuality, watchFrames } from '../shared/quality'
import { useSettings } from '../shared/settings'
import type { GameId } from '../games/catalog'
import { scene, type Sheet, wings } from './scenes'
import { grain } from './grain'
import { lamp } from './lamp'
import { castShadow } from './shadow'
import './stage.css'

const board = { viewBox: '0 0 1600 1000', preserveAspectRatio: 'xMidYMid slice' } as const

function Cut({ sheet, className }: { sheet: Sheet, className?: string }) {
  return <g className={className}>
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

// The full stage: every sheet is its own layer with a separate shadow, blurred once into a
// picture. Light and depth write transforms straight onto those layers. No CSS filter may
// sit on them: the browser would run it again on every frame.
export const Stage = memo(function Stage({ game, act = 1, playing = false, curtain = false, className = '' }: {
  game: GameId, act?: number, playing?: boolean, curtain?: boolean, className?: string
}) {
  const host = useRef<HTMLDivElement>(null)
  const { reducedMotion } = useSettings()
  const quality = useQuality()
  const { sheets, ground } = playing ? wings(game, act) : scene(game, act)

  useEffect(() => {
    const el = host.current!
    const layers = [...el.querySelectorAll<HTMLElement>('.sheet')].map(sheet => ({
      z: Number(sheet.dataset.z), sheet, shadow: sheet.querySelector<HTMLElement>('.sheet-shadow'),
    }))
    const light = el.querySelector<HTMLElement>('.stage-lamp')!, side = el.querySelector<SVGElement>('.curtain-side')
    const by = (dx: number, dy: number) => `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`
    let placed = false
    function place(lx: number, ly: number) {
      for (const { z, sheet, shadow } of layers) {
        sheet.style.transform = by(lx * z * -34, ly * z * -20)
        if (shadow && (quality < 2 || !placed)) shadow.style.transform = by(-lx * (6 + z * 30), 8 + z * 16 - ly * (4 + z * 16))
      }
      light.style.transform = by(lx * innerWidth * .2, ly * innerHeight * .12)
      if (side) side.style.transform = by(lx * -12, 0)
      placed = true
    }
    place(lamp.x, lamp.y)
    let px = 9, py = 9
    let x = lamp.x, y = lamp.y, tx = 0, ty = 0, touched = -Infinity, frame = 0, last = 0
    function move(event: PointerEvent) {
      tx = event.clientX / innerWidth * 2 - 1
      ty = event.clientY / innerHeight * 2 - 1
      touched = performance.now()
      if (!frame) frame = requestAnimationFrame(loop)
    }
    function loop(now: number) {
      // With nobody at the lamp it wanders on its own, slowly enough for half the frames.
      const idle = now - touched > 2600
      if (idle && quality) return void (frame = 0)
      frame = requestAnimationFrame(loop)
      if (idle && now - last < 30) return
      const ease = 1 - .945 ** Math.min(6, (now - last) * .06)
      last = now
      if (idle) {
        tx = Math.sin(now / 3900) * .75
        ty = Math.cos(now / 5300) * .55
      }
      x += (tx - x) * ease
      y += (ty - y) * ease
      lamp.x = x
      lamp.y = y
      if (Math.abs(x - px) + Math.abs(y - py) < .002) return
      place(px = x, py = y)
    }
    if (reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    window.addEventListener('pointermove', move, { passive: true })
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
    }
  }, [reducedMotion, game, playing, curtain, quality])

  // A new act draws a new set, so it is judged again.
  useEffect(watchFrames, [game, act, playing])

  // The board fills its box by cropping; swings need the same scale to find their pivot.
  useLayoutEffect(() => {
    const set = host.current!.querySelector<HTMLElement>('.stage-set')!
    let timer = 0, unit = 0, cast = 0
    function shadows() {
      if (cast === unit) return
      cast = unit
      for (const sheet of set.querySelectorAll<HTMLElement>('.sheet')) {
        const canvas = sheet.querySelector<HTMLCanvasElement>('.sheet-shadow')
        if (canvas) castShadow(sheet.querySelector<SVGGElement>('.sheet-face')!, canvas, 3 + Number(sheet.dataset.z) * 9, unit).catch(() => { /* The set stands without it. */ })
      }
    }
    const watch = new ResizeObserver(([{ contentRect: r }]) => {
      unit = Math.max(r.width / 1600, r.height / 1000)
      set.style.setProperty('--unit', unit + 'px')
      set.style.setProperty('--edge', String(-1.4 / unit))
      clearTimeout(timer)
      if (unit) timer = window.setTimeout(shadows, cast ? 200 : 30)
    })
    watch.observe(set)
    return () => {
      watch.disconnect()
      clearTimeout(timer)
    }
  }, [game, playing, sheets.length])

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

  return <div ref={host} className={'stage ' + className} style={{ background: ground }} aria-hidden="true" data-still={reducedMotion} data-playing={playing} data-light={quality === 2}>
    <div className="stage-set" key={game}>
      {sheets.map((sheet, i) => <div className="sheet" key={i} data-from={i % 3} data-z={sheet.z} style={{ '--z': sheet.z, '--i': i } as CSSProperties}>
        <div className={sheet.move ? 'mover move-' + sheet.move : 'mover'} style={sheet.origin ? pivot(sheet.origin) : undefined}>
          {i > 0 && <canvas className="sheet-shadow" width="0" height="0"/>}
          <svg {...board}>{i > 0 && <Cut sheet={sheet} className="sheet-edge"/>}<Cut sheet={sheet} className="sheet-face"/></svg>
        </div>
      </div>)}
    </div>
    {curtain && <Curtain key={'c' + game} fill={ground}/>}
    <div className="stage-lamp"/>
    <div className="stage-grain" style={{ backgroundImage: grain() }}/>
  </div>
})

// A point on the 1600 by 1000 board, for a layer that is cropped like the board (see --unit).
function pivot(origin: string) {
  const [x, y] = origin.split(' ').map(parseFloat)
  return { transformOrigin: `calc(50% + ${x - 800} * var(--unit)) calc(50% + ${y - 500} * var(--unit))` }
}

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

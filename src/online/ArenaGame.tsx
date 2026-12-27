import { theme } from '../games/catalog'
import { useLayoutEffect, useRef, useState } from 'react'
import { VersusResult } from '../shared/screens'
import type { Link } from './rooms'
import { runArena, type Arena, type Side, type Status } from './arena'
import './arena.css'

export type Props = { link: Link, onExit: () => void }
export type Factory = (canvas: HTMLCanvasElement, side: Side) => Arena

export function ArenaGame({ link, onExit, create, hockey = false }: Props & { create: Factory, hockey?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [connection] = useState(link)
  const session = useRef<ReturnType<typeof runArena>>(null)
  const [state, setState] = useState<Status>({ points: [0, 0], winner: null, waiting: true, cancelled: false })
  useLayoutEffect(() => {
    const run = runArena(connection, () => create(canvas.current!, connection.side), setState)
    session.current = run
    return () => run.stop()
  }, [connection, create])

  const { winner, points, waiting, cancelled } = state
  return <div className={(hockey ? 'lh-root' : 'ns-root') + ' arena-online'} style={theme(hockey ? 'lazer-hokeyi' : 'neon-sumo')} lang="tr">
    <canvas className={hockey ? 'lh-field' : 'ns-canvas'} ref={canvas}
      aria-label={hockey ? 'Lazer Hokeyi sahası' : 'Neon Sumo arenası'}/>
    <div className={hockey ? 'lh-bar' : 'ns-hud'}>
      {link.names.map((name, i) => <b key={i}>{!hockey && points[i] + ' · '}{i === link.side ? 'Sen · ' : ''}{name}</b>)}
    </div>
    {winner !== null || cancelled ? <VersusResult
      winner={cancelled ? 'Bağlantı koptu, maç iptal edildi' : link.names[winner!] + ' kazandı'}
      stats={{ Sonuç: points.join(' – ') }} onRestart={() => session.current?.rematch()} onExit={onExit}/> : <>
      <button className="btn arena-exit" onClick={onExit}>Çık</button>
      {waiting && <p role="status">Rakip bekleniyor…</p>}
    </>}
  </div>
}

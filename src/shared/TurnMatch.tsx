import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, Circle, X } from 'lucide-react'
import { info, theme, type GameId } from '../games/catalog'
import type { Link } from '../online/rooms'
import { merge, isStale, type Turns } from '../online/turns'
import { lamp } from '../stage/lamp'
import { Stage } from '../stage/Stage'
import { circle, drawScraps, moveScraps, paper, tear, type Scrap } from '../stage/paper'
import { Choice, GameMenu } from './GameMenu'
import { sound, vibrate } from './feedback'
import { createLoop } from './loop'
import { PauseControl, VersusResult } from './screens'
import { seeded } from './seed'
import { getSettings } from './settings'
import './TurnMatch.css'

export type Player = 0 | 1
type Level = 'Kolay' | 'Orta' | 'Zor'
export type Position = {
  cells: number[], turn: Player, result: Player | 'draw' | null,
  owners?: number[], changed?: number[], win?: number[], passed?: boolean
}
export type Rules = {
  initial: (turn: Player) => Position
  play: (s: Position, move: number) => Position
  moves: (s: Position) => number[]
  bot: (s: Position, level: Level, roll: number) => number
}

type History = Turns<number> & { score: number[], previous?: number[] }
const starter = (round: number) => round % 2 ? 0 : 1
function replay(rules: Rules, round: number, moves: number[]) {
  let state = rules.initial(starter(round))
  for (const m of moves) {
    const next = rules.play(state, m)
    if (next === state) return null
    state = next
  }
  return state
}

export function createMatch(rules: Rules, update: () => void, link?: Link) {
  let history: History = { round: 1, actions: [], score: [0, 0] }
  let state = rules.initial(0)
  let syncing = !!link
  // Whether the rival is known to hold the same moves.
  let settled = false
  const score = () => history.score.map((n, p) => n + Number(state.result === p))
  const send = () => link?.send(history)
  function commit(next: History, position: Position) {
    syncing = settled = false
    history = next
    state = position
    if (typeof state.result === 'number') link?.report(history.round, state.result)
    update()
  }
  function receive(message: unknown) {
    const packet = message as History & { sync?: boolean }
    if (!link || !Number.isSafeInteger(packet?.round) || packet.round < 1 ||
      !Array.isArray(packet.actions) || packet.actions.length > 60) return
    if (isStale(history, packet)) return send()
    if (packet.round === history.round && packet.actions.length === history.actions.length) {
      if (packet.sync === false) syncing = false
      settled = true
      return
    }
    const peer = link.side ? 0 : 1
    const restoring = syncing && packet.sync === false
    const { round, actions } = packet
    if (restoring) {
      if (!Array.isArray(packet.score) || packet.score.length !== 2 ||
        !packet.score.every(n => Number.isSafeInteger(n) && n >= 0) || packet.score[0] + packet.score[1] >= round) return
      const restored = replay(rules, round, actions)
      const previous = packet.previous
      if (round > 1 && (!Array.isArray(previous) || previous.length > 60 ||
        replay(rules, round - 1, previous)?.result == null)) return
      if (restored) commit({ round, actions, score: packet.score, previous }, restored)
      return
    }
    // A rematch may overtake the final move, or its first move may overtake the empty board.
    if (round === history.round + 1 && Array.isArray(packet.previous) && packet.previous.length <= 60) {
      if (state.result === null) receive({ ...history, actions: packet.previous })
      const empty = { round, actions: [], score: score(), previous: history.actions }
      if (state.result === null || merge(history, empty, peer, { legal: () => true, turn: () => null }) !== empty) return
      commit(empty, rules.initial(starter(round)))
    }
    if (round !== history.round || actions.length <= history.actions.length) return
    // Captures and forced passes can give the sender several consecutive moves.
    let position = state, cursor = history
    for (let i = cursor.actions.length; i < actions.length; i++) {
      if (position.turn !== peer) return
      const next = rules.play(position, actions[i])
      const candidate = { ...cursor, actions: actions.slice(0, i + 1) }
      if (merge(cursor, candidate, peer, {
        legal: () => next !== position, turn: () => position.result === null ? position.turn : null,
      }) !== candidate) return
      cursor = candidate
      position = next
    }
    commit(cursor, position)
  }
  return {
    get state() { return state },
    get history() { return history },
    score,
    connect() {
      if (!link) return
      const stop = link.listen(message => {
        if ((message as { sync?: boolean })?.sync) link.send({ ...history, sync: false })
        else {
          const before = history
          receive(message)
          // Moves that came from the rival are answered once, so the rival can stop repeating them.
          if (history !== before) { settled = true; send() }
        }
      })
      const heartbeat = () => syncing ? link.send({ ...history, sync: true }) : send()
      heartbeat()
      let quiet = 0
      const timer = setInterval(() => { if (syncing || !settled || ++quiet % 8 === 0) heartbeat() }, 1100)
      return () => { clearInterval(timer); stop() }
    },
    move(m: number) {
      if (link && state.turn !== link.side) return
      const next = rules.play(state, m)
      if (next === state) return
      commit({ ...history, actions: [...history.actions, m] }, next)
      send()
    },
    rematch() {
      if (state.result === null) return
      const round = history.round + 1
      commit({ round, actions: [], previous: history.actions, score: score() }, rules.initial(starter(round)))
      send()
    },
  }
}

type Canvas = CanvasRenderingContext2D
type Point = [number, number]
export type Board = {
  point: (move: number) => Point
  hit: (x: number, y: number) => number
  draw: (c: Canvas, s: Position, legal: number[], focus: number, progress: number) => void
}
export function pieces(game: GameId) {
  const { main, counter, on } = info(game)
  const disc = circle(37)
  const fill = (p: number) => p ? counter : main
  function token(c: Canvas, x: number, y: number, p: number, scale = 1, tilt = 1, shape = disc) {
    paper(c, shape, x, y, { fill: fill(p), sx: scale, sy: scale * tilt, depth: .65 })
    c.save()
    c.translate(x, y)
    c.scale(scale, scale * tilt)
    c.strokeStyle = '#fffdf6'
    c.lineWidth = 7
    c.lineCap = 'round'
    c.beginPath()
    if (p) {
      c.moveTo(-12, -12); c.lineTo(12, 12)
      c.moveTo(-12, 12); c.lineTo(12, -12)
    } else c.arc(0, 0, 16, 0, Math.PI * 2)
    c.stroke()
    c.restore()
  }
  return { fill, token, ink: on }
}

type Props = { onExit: () => void, link?: Link }
type Config = { game: GameId, rules: Rules, board: () => Board, worker: () => Worker, hint: string }
const levels: Level[] = ['Kolay', 'Orta', 'Zor']

export function turnGame(config: Config) {
  function Game({ link, onExit }: Props) {
    const [level, setLevel] = useState<Level | null>(null)
    const [run, start] = useState(0)
    function restart() { sound('start'); start(n => n + 1) }
    if (!link && !run) return <GameMenu game={config.game} onStart={restart} onExit={onExit}>
      <Choice label="Rakip" value={level ? 'bot' : 'local'} options={[['local', 'Aynı cihaz'], ['bot', 'Bot']]}
        onChange={v => setLevel(v === 'bot' ? 'Orta' : null)}/>
      {level && <Choice label="Zorluk" value={level} options={levels.map(v => [v, v] as const)} onChange={setLevel}/>}
    </GameMenu>
    return <Match key={run} config={config} level={level} link={link} onExit={onExit} restart={restart}/>
  }
  return Game
}

function Match({ config, level, link, onExit, restart }: Props & { config: Config, level: Level | null, restart: () => void }) {
  const { game, rules, hint } = config
  const canvas = useRef<HTMLCanvasElement>(null)
  const [, refresh] = useState(0)
  const [match] = useState(() => createMatch(rules, () => refresh(n => n + 1), link))
  const [host] = useState(() => ({ random: seeded(Date.now()) }))
  const [paused, pause] = useState(false)
  const [result, show] = useState<Position | null>(null)
  const { state, history } = match
  const { turn, passed } = state
  const waiting = link ? turn !== link.side : !!level && turn === 1
  const names = link?.names ?? ['Mavi', level ? 'Bot · ' + level : 'Kırmızı']
  const counts = names.map((_, i) => (state.owners ?? state.cells).filter(p => p === i).length)
  const loop = useRef<ReturnType<typeof createLoop> | null>(null)
  const bot = useRef<Worker | null>(null)
  useEffect(() => match.connect(), [match])
  useEffect(() => {
    if (!level) return
    const worker = bot.current = config.worker()
    return () => worker.terminate()
  }, [level, config])
  useEffect(() => {
    if (paused) return
    if (state.result !== null) {
      const id = setTimeout(() => show(state), 1250)
      return () => clearTimeout(id)
    }
    if (!level || !waiting) return
    const worker = bot.current!
    const id = setTimeout(() => {
      worker.onmessage = e => { if (match.state === state) match.move(e.data) }
      worker.postMessage({ state, level, roll: host.random() })
    }, passed ? 1550 : 560)
    return () => { clearTimeout(id); worker.onmessage = null }
  }, [state, level, paused, waiting, match, host, passed])

  useLayoutEffect(() => {
    const el = canvas.current!, board = config.board()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let size = 600, focus = -1, progress = 1
    let last: Position | undefined, legal: number[] = [], scraps: Scrap[] = [], drawn = ''
    const active = () => !engine.paused && match.state.result === null &&
      (link ? match.state.turn === link.side : !level || match.state.turn === 0)
    // What the picture depends on between moves. The lamp counts in steps too small to see in a shadow.
    const view = (): string => [active(), focus, Math.round(lamp.x * 50), Math.round(lamp.y * 50)].join()
    const engine = loop.current = createLoop(el, {
      idle: (): boolean => last === match.state && progress === 1 && !scraps.length && drawn === view(),
      resize(w) { size = w },
      frame(c, dt) {
        const s = match.state
        const still = reduced.matches || getSettings().reducedMotion
        if (last !== s) {
          legal = rules.moves(s)
          progress = s.changed ? 0 : 1
          if (!s.changed) { focus = -1; scraps = [] }
          if (s.changed) {
            sound(s.result !== null ? 'end' : s.turn === last?.turn ? 'score' : 'hit')
            vibrate('hit')
            if (!still && (s.result !== null || s.turn === last?.turn || s.changed.length > 2)) {
              const [x, y] = board.point(match.history.actions.at(-1)!)
              scraps.push(...tear(x, y, s.cells[s.changed[0]] ? info(game).counter : info(game).main))
            }
          }
          last = s
        }
        progress = still ? 1 : Math.min(1, progress + dt * 3)
        c.scale(size / 600, size / 600)
        board.draw(c, s, legal, active() ? focus : -1, progress)
        scraps = still ? [] : moveScraps(scraps, dt)
        drawScraps(c, scraps)
        drawn = view()
      },
    })
    const hit = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      return board.hit((e.clientX - rect.left) * 600 / size, (e.clientY - rect.top) * 600 / size)
    }
    engine.on(el, 'pointermove', e => { if (e.pointerType === 'mouse') focus = hit(e) })
    engine.on(el, 'pointerleave', () => { focus = -1 })
    engine.on(el, 'pointerdown', e => {
      if (!active() || e.button !== 0) return
      focus = -1
      match.move(hit(e))
    })
    engine.on(window, 'keydown', e => {
      if (!active() || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLButtonElement) return
      const moves = rules.moves(match.state)
      if (game === 'dort-tas' && /^[1-7]$/.test(e.key)) match.move(Number(e.key) - 1)
      else if (e.key === 'Enter' || e.key === ' ' || (game === 'dort-tas' && e.key === 'ArrowDown')) {
        match.move(moves.includes(focus) ? focus : moves[0])
      } else if (e.key.startsWith('Arrow')) {
        const horizontal = e.key === 'ArrowLeft' || e.key === 'ArrowRight'
        const sign = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1
        const [x, y] = board.point(focus < 0 ? moves[0] : focus)
        let best = Infinity
        for (const m of moves) {
          const [a, b] = board.point(m)
          const along = sign * (horizontal ? a - x : b - y)
          const cost = (along <= 0 ? 650 : 0) + along + Math.abs(horizontal ? b - y : a - x) * 1.1
          if (cost < best) { best = cost; focus = m }
        }
      } else return
      e.preventDefault()
    })
    const visibility = () => {
      if (link) engine.setPaused(document.hidden)
    }
    document.addEventListener('visibilitychange', visibility)
    return () => { document.removeEventListener('visibilitychange', visibility); engine.stop() }
  }, [config, game, level, match, rules, link?.side])
  useLayoutEffect(() => loop.current?.setPaused(paused || result === state), [paused, result, state, link?.side])

  const status = state.result !== null ? state.result === 'draw' ? 'Berabere' : names[state.result] + ' kazandı'
    : waiting ? names[turn] + ' oynuyor' : link || level ? 'Sıra sende' : turn ? 'Sıra kırmızıda' : 'Sıra mavide'

  return <div className="turn-match" style={theme(game)} lang="tr">
    <Stage game={game} playing/>
    <header>
      {names.map((name, p) => <div key={p} data-active={p === turn}>
        {p ? <X/> : <Circle/>}<strong>{name}</strong>{game !== 'dort-tas' && <b>{counts[p]}</b>}
      </div>)}
      <p>Maç <b>{match.score().join(' – ')}</b></p>
    </header>
    <main>
      <p role="status">{passed && names[turn ? 0 : 1] + ' pas geçti. '}{status}</p>
      <canvas ref={canvas} aria-label={info(game).name + '. ' + hint}/>
      <small>{hint}</small>
    </main>
    {result === state && state.result !== null ?
      <VersusResult winner={state.result === 'draw' ? 'Berabere' : names[state.result] + ' kazandı'}
        stats={{ 'Maç skoru': match.score().join(' – '), ...(game === 'dort-tas' ? { Hamle: history.actions.length } : { [state.owners ? 'Kutu' : 'Taş']: counts.join(' – ') }) }}
        onRestart={match.rematch} onExit={onExit}/> :
      link ? <button className="salon-pause" aria-label="Odadan çık" onClick={onExit}><ArrowLeft/></button> :
        state.result === null && <PauseControl onPause={pause} onRestart={restart} onExit={onExit}/>}
  </div>
}

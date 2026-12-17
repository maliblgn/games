import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Bot, CopyPlus, Flame, Maximize, Users, Wind, WindArrowDown } from 'lucide-react'
import { vibrate } from '../../shared/feedback'
import { PauseControl, VersusResult } from '../../shared/screens'
import { useSettings } from '../../shared/settings'
import { breezeSound, chime, melody, stopBreeze, thud, whistle } from './audio'
import * as art from './draw'
import {
  arm, botChoice, botPower, fly, GOAL, HEIGHT, HOMES, initial, points, powers, shoot, WIDTH, windOf,
  type Flight, type Level, type Power, type Side, type State,
} from './rules'
import './style.css'

const names = ['Mevlânâ', 'Sultan Alâeddin']
const skills: Record<Power, { name: string, Icon: typeof Flame }> = {
  double: { name: 'Çifte İkram', Icon: CopyPlus },
  big: { name: 'Büyük İkram', Icon: Maximize },
  calm: { name: 'Sükûnet', Icon: WindArrowDown },
  glow: { name: 'Fener Işığı', Icon: Flame },
}
const levels: Level[] = ['Kolay', 'Orta', 'Zor']
type Setup = { bot: Side | null, level: Level }

export default function Game({ onExit }: { onExit: () => void }) {
  const [solo, setSolo] = useState(true)
  const [hero, setHero] = useState<Side>(0)
  const [level, setLevel] = useState<Level>('Orta')
  const [round, setRound] = useState(0)

  if (round) return <Match key={round} setup={{ bot: solo ? (hero ? 0 : 1) : null, level }}
    onExit={onExit} restart={() => setRound(n => n + 1)}/>

  return <main className="sv sv-menu" lang="tr">
    <button className="sv-back" onClick={onExit}><ArrowLeft size={18}/> Ana ekran</button>
    <div className="sv-lanterns" aria-hidden="true">{Array.from({ length: 14 }, (_, i) =>
      <i key={i} style={{ left: (i * 37 + 5) % 100 + '%', animationDelay: -i * 1.3 + 's', animationDuration: 11 + i % 5 * 2 + 's' }}/>)}</div>
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <h1>Şivlilik <em>Gökyüzü</em></h1>
      <p>Şivlilik gecesinde ikramını kemerin üzerinden karşıya ulaştır. Neşe barını ilk dolduran gecenin galibi olur.
        Basılı tut, güç dolsun; bırakınca ikram uçsun.</p>
      <div className="sv-row">
        <button aria-pressed={solo} onClick={() => setSolo(true)}><Bot size={18}/> 1 Kişilik</button>
        <button aria-pressed={!solo} onClick={() => setSolo(false)}><Users size={18}/> 2 Kişilik</button>
      </div>
      {solo && <>
        <div className="sv-row">{names.map((name, i) => <button key={name} className={'sv-p' + i}
          aria-pressed={hero === i} onClick={() => setHero(i as Side)}>{name}</button>)}</div>
        <div className="sv-row">{levels.map(l =>
          <button key={l} aria-pressed={level === l} onClick={() => setLevel(l)}>{l}</button>)}</div>
      </>}
      <button className="sv-start" onClick={() => setRound(1)}>Şivlilik Başlasın</button>
    </motion.section>
  </main>
}

function Match({ setup, onExit, restart }: { setup: Setup, onExit: () => void, restart: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<State>(() => initial(Math.random() * 2 ** 32 >>> 0))
  const [flying, setFlying] = useState(false)
  const [message, setMessage] = useState('')
  const [paused, setPaused] = useState(false)
  const reduced = useSettings().reducedMotion
  const human = state.winner === null && !flying && !paused && state.turn !== setup.bot

  // The animation loop reads and writes this without re-rendering React every frame.
  const world = useRef({
    state, paused, reduced, time: 0, charge: -1, cheer: [0, 0], shake: 0, wait: 0,
    shot: null as null | { flight: Flight, power: number },
    sparks: [] as art.Spark[], threw: [-9, -9],
    poses: [{ action: 'idle', since: 0 }, { action: 'idle', since: 0 }] as { action: art.Action, since: number }[],
  })
  world.current.reduced = reduced

  const commit = useCallback((next: State) => {
    world.current.state = next
    setState(next)
  }, [])

  const throwTreat = useCallback((power: number) => {
    const w = world.current
    if (w.shot || w.state.winner !== null) return
    w.shot = { flight: fly(w.state.turn, power, windOf(w.state), w.state.armed === 'big'), power }
    w.threw[w.state.turn] = w.time
    w.charge = -1
    setFlying(true)
    setMessage('')
    whistle()
  }, [])

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    let frame = 0, last = performance.now(), held = 0, progress = 0, thinking = 0

    function land(shot: NonNullable<typeof world.current.shot>) {
      const w = world.current, { turn, armed } = w.state
      const { end, path } = shot.flight
      const gained = points(end, armed === 'big')
      const at = path[path.length - 1]
      if (gained) {
        art.burst(w.sparks, at, end === 'hit' ? 70 : 24)
        w.cheer[turn ? 0 : 1] = 1.5
        w.shake = end === 'hit' ? .35 : .15
        chime(end === 'hit')
        vibrate('hit')
      } else {
        art.burst(w.sparks, at, 10)
        thud()
      }
      setMessage(end === 'hit' ? `Tam isabet! +${gained}` : end === 'near' ? `Yakın düştü +${gained}`
        : end === 'arch' ? 'Kemere takıldı' : 'Iskaladı')
      const next = shoot(w.state, shot.power)
      w.shot = null
      w.wait = .7
      progress = 0
      commit(next)
      setFlying(false)
      if (next.winner !== null) {
        stopBreeze()
        melody()
      }
    }

    function loop(now: number) {
      const w = world.current
      const dt = w.paused ? 0 : Math.min(.05, (now - last) / 1000)
      last = now
      w.time += dt
      w.wait -= dt
      w.shake = Math.max(0, w.shake - dt)
      w.cheer = w.cheer.map(c => Math.max(0, c - dt))
      const { state } = w
      const over = state.winner !== null
      if (over) {
        w.cheer[state.winner!] = 1
        if (Math.random() < dt * 3) art.burst(w.sparks, { x: 150 + Math.random() * 700, y: 80 + Math.random() * 180 }, 36)
      }
      // The bot waits a moment, picks a power, then throws.
      if (!over && state.turn === setup.bot && !w.shot && w.wait <= 0) {
        thinking += dt
        if (thinking > .9) {
          thinking = 0
          const choice = botChoice(state, setup.level)
          if (choice) {
            commit(arm(state, choice))
            setMessage(names[state.turn] + ': ' + skills[choice].name)
            w.wait = .6
          } else throwTreat(botPower(state, setup.level, Math.random()))
        }
      } else if (state.turn !== setup.bot) thinking = 0

      // Power swings up and down while the button is held.
      if (w.charge >= 0) {
        held += dt
        w.charge = 1 - Math.abs(1 - (held / 1.15) % 2)
      } else held = 0

      const wind = windOf(state)
      ctx.save()
      if (w.shake && !w.reduced) ctx.translate((Math.random() - .5) * w.shake * 24, (Math.random() - .5) * w.shake * 24)
      art.sky(ctx, w.reduced ? 0 : w.time, wind, over)
      art.skyline(ctx)
      art.ground(ctx)
      art.arch(ctx)
      for (const side of [0, 1] as Side[]) {
        const active = !over && state.turn === side
        const action: art.Action = over ? (state.winner === side ? 'win' : 'lose')
          : w.cheer[side] > 0 ? 'happy' : w.time - w.threw[side] < .6 ? 'throw'
            : !active ? 'idle' : w.charge >= 0 ? 'charge' : 'aim'
        const pose = w.poses[side]
        if (pose.action !== action) w.poses[side] = { action, since: w.time }
        art.character(ctx, side, w.time, { action, age: w.time - w.poses[side].since,
          charge: active ? Math.max(0, w.charge) : 0 })
      }
      if (!over && !w.shot) {
        const y = 288 + Math.sin(w.time * 5) * 4, x = HOMES[state.turn]
        ctx.fillStyle = '#fde047'
        ctx.beginPath()
        ctx.moveTo(x - 11, y)
        ctx.lineTo(x + 11, y)
        ctx.lineTo(x, y + 16)
        ctx.fill()
      }
      if (w.charge >= 0) art.gauge(ctx, state.turn, w.charge)
      if (w.shot) {
        progress += dt * 66
        const { path } = w.shot.flight
        const i = Math.min(path.length - 1, Math.floor(progress))
        art.trail(ctx, state.turn, path.slice(Math.max(0, i - 26), i + 1))
        art.treat(ctx, state.turn, path[i].x, path[i].y, state.armed === 'big' ? 1.5 : 1, progress * .12)
        if (i === path.length - 1) land(w.shot)
      }
      art.sparkle(ctx, w.sparks, dt)
      art.petals(ctx, w.reduced ? 0 : w.time, wind)
      ctx.restore()
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      stopBreeze()
    }
  }, [setup.bot, setup.level, commit, throwTreat])

  useEffect(() => {
    if (state.winner === null && !paused) breezeSound(windOf(state))
    else stopBreeze()
  }, [state, paused])

  const press = useCallback(() => {
    const w = world.current
    if (w.paused || w.shot || w.state.winner !== null || w.state.turn === setup.bot || w.charge >= 0) return
    w.charge = 0
  }, [setup.bot])
  const release = useCallback(() => {
    const w = world.current
    if (w.charge >= 0 && !w.paused) throwTreat(w.charge)
    w.charge = -1
  }, [throwTreat])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.target instanceof HTMLButtonElement) return
      e.preventDefault()
      if (!e.repeat) press()
    }
    const up = (e: KeyboardEvent) => { if (e.code === 'Space') release() }
    const cancel = () => { world.current.charge = -1 }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('blur', cancel)
    }
  }, [press, release])

  const onPause = useCallback((value: boolean) => {
    world.current.paused = value
    world.current.charge = -1
    setPaused(value)
  }, [])

  const wind = windOf(state)
  return <main className="sv sv-match" lang="tr">
    <header>
      {([0, 1] as Side[]).map(side => <section key={side} className={'sv-player sv-p' + side} data-active={state.turn === side}>
        <div className="sv-name">
          <b>{names[side]}</b>
          <small>{setup.bot === side ? 'Bot · ' + setup.level : setup.bot === null ? side + 1 + '. oyuncu' : 'Sen'}</small>
        </div>
        <div className="sv-bar" role="progressbar" aria-label={names[side] + ' neşe barı'} aria-valuenow={state.bars[side]}>
          <motion.i animate={{ width: state.bars[side] / GOAL * 100 + '%' }} initial={false}/>
          <span>{state.bars[side]}</span>
        </div>
        <div className="sv-skills">{powers.map(p => {
          const { name, Icon } = skills[p]
          return <button key={p} title={name} aria-label={name} data-armed={state.turn === side && state.armed === p}
            disabled={!human || state.turn !== side || !!state.armed || state.used[side].includes(p)}
            onClick={e => { e.currentTarget.blur(); commit(arm(world.current.state, p)); setMessage(name); chime(false) }}>
            <Icon size={17}/></button>
        })}</div>
      </section>)}
      <div className="sv-wind">
        <Wind size={18}/>
        <b>{wind === 0 ? 'Sakin' : (wind < 0 ? '← ' : '') + Math.round(Math.abs(wind) * 10) + (wind > 0 ? ' →' : '')}</b>
      </div>
    </header>
    <div className="sv-stage" onPointerDown={e => { if (e.button === 0) press() }} onContextMenu={e => e.preventDefault()}>
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-label="Şivlilik gecesi oyun sahası"/>
      <p role="status">{message || (human ? 'Basılı tut, gücü ayarla, bırak' : state.turn === setup.bot ? 'Sıra botta…' : '')}</p>
    </div>
    <p className="sv-rotate">Telefonu yan çevirirsen saha büyür.</p>
    {state.winner === null ? <PauseControl onPause={onPause} onRestart={restart} onExit={onExit}/> :
      <VersusResult winner={names[state.winner] + ' gecenin galibi'}
        stats={{ [names[0]]: state.bars[0], [names[1]]: state.bars[1] }} onRestart={restart} onExit={onExit}/>}
  </main>
}

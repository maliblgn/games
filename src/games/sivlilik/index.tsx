import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Bot, Check, ChevronRight, Crown, CopyPlus, Flame, Maximize, Users, Wind, WindArrowDown } from 'lucide-react'
import { vibrate } from '../../shared/feedback'
import { PauseControl } from '../../shared/screens'
import { useSettings } from '../../shared/settings'
import { breezeSound, chime, melody, silence, turnSound, thud, whistle } from './audio'
import type { Link } from '../../online/rooms'
import * as art from './draw'
import { useSivlilikOnline } from './online'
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
type Online = { net: ReturnType<typeof useSivlilikOnline>, side: Side, names: [string, string] }

export default function Game({ onExit }: { onExit: () => void }) {
  const [solo, setSolo] = useState(true)
  const [hero, setHero] = useState<Side>(0)
  const [level, setLevel] = useState<Level>('Orta')
  const [round, setRound] = useState(0)

  const reduced = useSettings().reducedMotion

  if (round) return <Match key={round} setup={{ bot: solo ? (hero ? 0 : 1) : null, level }}
    onExit={onExit} restart={() => setRound(n => n + 1)}/>

  return <main className="sv sv-menu" lang="tr" data-still={reduced}>
    <Backdrop/>
    <Lanterns/>
    <button className="sv-back" onClick={onExit}><ArrowLeft size={17}/> Ana ekran</button>
    <section>
      <motion.div className="sv-title" initial={reduced ? false : { opacity: 0, scale: .88 }}
        animate={{ opacity: 1, scale: 1 }} transition={{ duration: .85 }}>
        <small>KONYA · FENER GECESİ</small>
        <h1>Şivlilik <span>GÖKYÜZÜ</span></h1>
        <p>İkramını kemerin üzerinden ulaştır.<br/>100 neşeye ilk ulaşan kazanır.</p>
      </motion.div>
      <motion.div className="sv-options" initial={reduced ? false : { opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration: .55, delay: .14 }}>
        <div className="sv-row">
          <button aria-pressed={solo} onClick={() => setSolo(true)}><Bot size={18}/> Tek kişilik</button>
          <button aria-pressed={!solo} onClick={() => setSolo(false)}><Users size={18}/> İki kişilik</button>
        </div>
        <div className="sv-cards">{sides.map(side =>
          <button key={side} className={'sv-p' + side} disabled={!solo}
            aria-pressed={solo ? hero === side : undefined} onClick={() => setHero(side)}>
            <Portrait side={side}/>
            <strong>{names[side]}</strong>
            <small>{solo ? hero === side ? <><Check size={14}/> Sen</> : 'Bot' : side + 1 + '. oyuncu'}</small>
          </button>)}</div>
        {solo ? <div className="sv-row" role="group" aria-label="Bot zorluğu">{levels.map(l =>
          <button key={l} aria-pressed={level === l} onClick={() => setLevel(l)}>{l}</button>)}</div>
          : <p>Aynı cihazda sırayla oynayın.</p>}
        <button className="sv-start" onClick={() => { turnSound(0); setRound(1) }}>
          Şivlilik Başlasın <ChevronRight size={22}/>
        </button>
        <a className="sv-room" href="#/oda/sivlilik"><Users size={18}/> İki ayrı cihazdan oda kur</a>
      </motion.div>
    </section>
  </main>
}

const sides = [0, 1] as const

export function Online({ link, onExit }: { link: Link, onExit: () => void }) {
  const net = useSivlilikOnline(link)
  return <Match key={net.round} setup={{ bot: null, level: 'Orta' }} online={{ net, side: link.side, names: link.names }}
    onExit={onExit} restart={net.rematch}/>
}

function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    art.sky(ctx, 2, 0, false)
    art.skyline(ctx)
    art.ground(ctx)
  }, [])
  return <canvas aria-hidden="true" className="sv-night" width={WIDTH} height={HEIGHT} ref={ref}/>
}

function Lanterns({ finale = false }) {
  return <div className="sv-lanterns" aria-hidden="true">
    {Array.from({ length: finale ? 64 : 22 }, (_, i) =>
      <i key={i} style={{ left: (i * 37 + 3) % 100 + '%', width: 9 + i * 7 % 22,
        animationDelay: (finale ? (i % 15) * .11 : -i * 1.73) + 's',
        animationDuration: ((finale ? 4 : 12) + i % 7) + 's' }}/>)}
  </div>
}

function Portrait({ side }: { side: Side }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.setTransform(2, 0, 0, 2, 140 - HOMES[side] * 2, -630)
    art.character(ctx, side, 0, { action: 'idle', age: 0, charge: 0 })
  }, [side])
  return <span className="sv-face" aria-hidden="true"><canvas width="280" height="280" ref={ref}/></span>
}

function Match({ setup, online, onExit, restart }: {
  setup: Setup, online?: Online, onExit: () => void, restart: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<State>(() => online?.net.state ?? initial(Math.random() * 2 ** 32 >>> 0))
  const [flying, setFlying] = useState(false)
  const [message, setMessage] = useState('')
  const [paused, setPaused] = useState(false)
  const { reducedMotion: reduced, sound } = useSettings()
  const [popup, setPopup] = useState<{ label: string, score: number, x: number } | null>(null)
  const [finished, setFinished] = useState(false)
  const meter = useRef<HTMLDivElement>(null)
  const human = state.winner === null && !flying && !paused &&
    (online ? online.net.canAct && state.turn === online.side : state.turn !== setup.bot)
  const net = useRef(online?.net)
  net.current = online?.net
  const isOnline = !!online

  // The animation loop reads and writes this without re-rendering React every frame.
  const world = useRef({
    state, paused, reduced, time: 0, charge: -1, cheer: [0, 0], shake: 0, wait: 0,
    shot: null as null | { flight: Flight, power: number },
    sparks: [] as art.Spark[], threw: [-9, -9], played: 0,
    poses: [{ action: 'idle', since: 0 }, { action: 'idle', since: 0 }] as { action: art.Action, since: number }[],
  })
  world.current.reduced = reduced

  const commit = useCallback((next: State) => {
    world.current.state = next
    setState(next)
  }, [])

  const animate = useCallback((side: Side, power: number, wind: number, big: boolean) => {
    const w = world.current
    w.shot = { flight: fly(side, power, wind, big), power }
    w.threw[side] = w.time
    w.charge = -1
    setFlying(true)
    setMessage('')
    whistle()
  }, [])

  const throwTreat = useCallback((power: number) => {
    const w = world.current
    if (w.shot || w.state.winner !== null) return
    if (net.current) {
      w.charge = -1
      net.current.shoot(power)
    } else animate(w.state.turn, power, windOf(w.state), w.state.armed === 'big')
  }, [animate])

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    let zoom = 1, focusX = WIDTH / 2, focusY = HEIGHT / 2
    let frame = 0, last = performance.now(), held = 0, progress = 0, thinking = 0

    function land(shot: NonNullable<typeof world.current.shot>) {
      const w = world.current, { turn, armed } = w.state
      const { end, path } = shot.flight
      const gained = points(end, armed === 'big')
      const at = path[path.length - 1]
      if (gained) {
        if (!w.reduced) art.burst(w.sparks, at, end === 'hit' ? 70 : 24)
        w.cheer[turn ? 0 : 1] = 1.5
        w.shake = end === 'hit' ? .35 : .15
        chime(end === 'hit')
        vibrate('hit')
      } else {
        if (!w.reduced) art.burst(w.sparks, at, 10)
        thud()
      }
      const next = shoot(w.state, shot.power)
      setPopup({
        label: end === 'hit' ? 'Tam isabet!' : end === 'near' ? 'Çok yakın!' : end === 'arch' ? 'Kemere takıldı' : 'Iskaladı',
        score: next.bars[turn] - w.state.bars[turn],
        x: Math.min(82, Math.max(18, at.x / WIDTH * 100)),
      })
      w.shot = null
      net.current?.land(w.played)
      w.wait = end === 'hit' ? 1.05 : .8
      progress = 0
      commit(next)
    }

    function loop(now: number) {
      const w = world.current
      const dt = Math.min(.05, (now - last) / 1000)
      last = now
      if (w.paused) {
        held = 0
        if (meter.current) meter.current.style.transform = 'scaleX(0)'
        frame = requestAnimationFrame(loop)
        return
      }
      const path = w.shot?.flight.path
      const closeHit = path && w.shot?.flight.end === 'hit' && progress >= path.length - 9
      const sceneDt = !w.reduced && (closeHit || w.shake > .21) ? dt * .36 : dt
      w.time += sceneDt
      const room = net.current
      if (room && !w.shot && w.wait <= 0) {
        const next = room.shot
        // A landed shot stays listed until React re-renders, so it is skipped by id.
        if (!next) {
          if (w.state !== room.state) commit(room.state)
        } else if (next.id > w.played) {
          w.played = next.id
          commit(next.before)
          animate(next.side, next.power, next.wind, next.big)
        }
      }
      if (w.wait > 0) {
        w.wait -= dt
        if (w.wait <= 0) {
          setPopup(null)
          if (w.state.winner !== null) {
            setFinished(true)
            melody()
          } else {
            setFlying(false)
            turnSound(w.state.turn)
          }
        }
      }
      w.shake = Math.max(0, w.shake - dt)
      w.cheer = w.cheer.map(c => Math.max(0, c - dt))
      const { state } = w
      const over = state.winner !== null
      if (over) {
        w.cheer[state.winner!] = 1
        if (!w.reduced && Math.random() < dt * 3) art.burst(w.sparks, { x: 150 + Math.random() * 700, y: 80 + Math.random() * 180 }, 36)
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
            thinking = -.25
          } else throwTreat(botPower(state, setup.level, Math.random()))
        }
      } else if (state.turn !== setup.bot) thinking = 0

      // Power swings up and down while the button is held.
      if (w.charge >= 0) {
        held += dt
        w.charge = 1 - Math.abs(1 - (held / 1.15) % 2)
      } else held = 0

      const wind = windOf(state)
      if (path) {
        progress += sceneDt * 66
        const point = path[Math.min(path.length - 1, Math.floor(progress))]
        focusX = point.x
        focusY = point.y
      }
      // Anchor the zoom inside the scene so neither edge of the canvas is exposed.
      const target = w.shake ? 1.24 : path ? 1.095 : 1
      zoom = w.reduced ? 1 : zoom + (target - zoom) * (1 - Math.exp(-dt * (w.shake ? 14 : 7)))
      ctx.save()
      ctx.translate((1 - zoom) * Math.min(WIDTH, Math.max(0, focusX)),
        (1 - zoom) * Math.min(HEIGHT, Math.max(0, focusY)))
      ctx.scale(zoom, zoom)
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
        art.character(ctx, side, w.reduced ? 0 : w.time, { action, age: w.reduced ? 0 : w.time - w.poses[side].since,
          charge: active ? Math.max(0, w.charge) : 0 })
      }
      if (!over && !w.shot && w.wait <= 0) {
        const y = 288 + (w.reduced ? 0 : Math.sin(w.time * 5) * 4), x = HOMES[state.turn]
        ctx.fillStyle = '#fde047'
        ctx.beginPath()
        ctx.moveTo(x - 11, y)
        ctx.lineTo(x + 11, y)
        ctx.lineTo(x, y + 16)
        ctx.fill()
      }
      if (meter.current) meter.current.style.transform = 'scaleX(' + Math.max(0, w.charge) + ')'
      if (w.charge >= 0) art.gauge(ctx, state.turn, w.charge)
      if (w.shot) {
        const { path } = w.shot.flight
        const i = Math.min(path.length - 1, Math.floor(progress))
        art.trail(ctx, state.turn, path.slice(Math.max(0, i - 26), i + 1))
        art.treat(ctx, state.turn, path[i].x, path[i].y, state.armed === 'big' ? 1.5 : 1, w.reduced ? 0 : progress * .12)
        if (i === path.length - 1) land(w.shot)
      }
      art.sparkle(ctx, w.sparks, sceneDt)
      art.petals(ctx, w.reduced ? 0 : w.time, wind)
      ctx.restore()
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      silence()
    }
  }, [setup.bot, setup.level, commit, throwTreat, animate])

  useEffect(() => {
    if (!sound || paused) silence()
    else if (state.winner === null) breezeSound(windOf(state))
  }, [state, paused, sound])

  const press = useCallback(() => {
    const w = world.current
    if (w.paused || w.wait > 0 || w.shot || w.state.winner !== null || w.state.turn === setup.bot || w.charge >= 0) return
    if (net.current && !net.current.canAct) return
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
  const winner = state.winner
  const banner = state.armed === 'double' && state.shots === 1 ? 'İkinci ikram'
    : state.turn ? "Sıra Sultan Alâeddin'de" : "Sıra Mevlânâ'da"
  const controls = { onPointerDown: (e: React.PointerEvent) => { if (e.button === 0) press() },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault() }

  return <main className="sv sv-match" lang="tr" data-still={reduced} data-paused={paused}>
    <header>
      {sides.map(side => <section key={side} className={'sv-player sv-p' + side} data-active={state.turn === side}>
        <Portrait side={side}/>
        <div className="sv-name">
          <b>{names[side]}</b>
          <small><em>Neşe · </em>{online ? (online.side === side ? 'Sen · ' : '') + online.names[side]
            : setup.bot === side ? 'Bot · ' + setup.level : setup.bot === null ? side + 1 + '. oyuncu' : 'Sen'}</small>
        </div>
        <div className="sv-bar" role="progressbar" aria-label={names[side] + ' neşe'} aria-valuenow={state.bars[side]}>
          <motion.i animate={{ width: state.bars[side] / GOAL * 100 + '%' }} initial={false}
            transition={{ duration: reduced ? 0 : .55 }}/>
          {[1, 2, 3, 4, 5].map(n => <i key={n} data-lit={state.bars[side] >= n * GOAL / 5}/>)}
          <span>{state.bars[side]}</span>
        </div>
        <div className="sv-skills">{powers.map(p => {
          const { name, Icon } = skills[p]
          const armed = state.turn === side && state.armed === p
          const used = state.used[side].includes(p) && !armed
          const label = name + (used ? ' · Kullanıldı' : armed ? ' · Etkin' : '')
          return <button key={p} title={label} aria-label={label} data-armed={armed} data-used={used}
            disabled={!human || state.turn !== side || !!state.armed || used}
            onClick={e => {
              e.currentTarget.blur()
              if (online) online.net.arm(p)
              else commit(arm(world.current.state, p))
              setMessage(name)
              chime(false)
            }}>
            <Icon size={16}/><span>{name}</span></button>
        })}</div>
      </section>)}
      <div className="sv-wind">
        <div><Wind size={16}/><motion.i initial={false} animate={{ rotate: wind * 86 }}
          transition={{ duration: reduced ? 0 : .5 }}/></div>
        <b>{wind === 0 ? 'Sakin' : (wind < 0 ? '← ' : '') + Math.round(Math.abs(wind) * 10) + (wind > 0 ? ' →' : '')}</b>
        <small>Rüzgâr</small>
      </div>
    </header>
    <div className="sv-stage" {...controls}>
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-label="Şivlilik gecesi oyun sahası"/>
      {!flying && winner === null && <div className="sv-banner" role="status">{banner}</div>}
      {popup && <div className="sv-popup" role="status" style={{ left: popup.x + '%' }}>
        {popup.score > 0 && <b>+{popup.score}</b>}{popup.label}
      </div>}
    </div>
    <div className="sv-hold" {...controls}>
      <div ref={meter}/>
      <span>{state.winner !== null ? 'Gece tamamlandı' : flying ? popup ? popup.label : 'İkram havada…' : <>
        {message ? message + ' · ' : human && <kbd>Boşluk</kbd>}
        {human ? 'Basılı tut, gücü ayarla, bırak' : isOnline ? 'Rakibin sırası…' : 'Bot hazırlanıyor…'}
      </>}</span>
    </div>
    {winner === null && (online ? <button className="salon-pause" aria-label="Odadan çık" onClick={() => {
      if (window.confirm('Odadan çıkılsın mı?')) onExit()
    }}><ArrowLeft size={21}/></button> : <PauseControl onPause={onPause} onRestart={restart} onExit={onExit}/>)}
    {finished && winner !== null && <div className="sv-finale">
      <Lanterns finale/>
      <motion.section className={'sv-p' + winner} initial={reduced ? false : { opacity: 0, y: 40, scale: .9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}>
        <Crown size={32}/><small>GECENİN GALİBİ</small>
        <Portrait side={winner}/><h2>{names[winner]}</h2>
        <p>Mevlânâ <b>{state.bars[0]} – {state.bars[1]}</b> Sultan Alâeddin</p>
        <button className="sv-start" onClick={restart}>Tekrar oyna</button>
        <button onClick={onExit}>Ana ekran</button>
      </motion.section>
    </div>}
  </main>
}

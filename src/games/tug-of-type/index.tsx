import { seeded } from '../../shared/seed'
import { Stage } from '../../stage/Stage'
import { Choice, GameMenu } from '../../shared/GameMenu'
import { theme } from '../catalog'
import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Flame, Keyboard, TriangleAlert } from 'lucide-react'
import { sound, vibrate } from '../../shared/feedback'
import { PauseControl, VersusResult } from '../../shared/screens'
import { ScreenKeyboard } from '../../shared/ScreenKeyboard'
import { useSettings } from '../../shared/settings'
import { goal, keys, newRound, owner, pick, press, target, wpm, type Language, type Round } from './rules'
import './style.css'
import type { Link } from '../../online/rooms'
import { useDuel } from '../../online/duel'
import { lobby, playTug, preview } from './online'

function Options({ language, best, setLanguage, setBest }: {
  language: Language, best: 3 | 5, setLanguage: (lang: Language) => void, setBest: (n: 3 | 5) => void
}) {
  return <>
    <Choice label="Kelime dili" value={language} options={[['tr', 'Türkçe'], ['en', 'İngilizce']]} onChange={setLanguage}/>
    <Choice label="Tur sayısı" value={best} options={[[3, '3’te 2'], [5, '5’te 3']]} onChange={setBest}/>
  </>
}

function Arena({ round, still, link }: { round: Round, still: boolean, link?: Link }) {
  const { players, position } = round
  const danger = Math.abs(position) >= goal * .7 ? (position < 0 ? 0 : 1) : null
  return <div className="tug-field">
    <div className="tug-track">
      <motion.div className="tug-core" initial={false}
        animate={{ left: (50 + position * 50 / goal) + '%' }}
        transition={still ? { duration: 0 } : { type: 'spring', stiffness: 210, damping: 21 }}>
        {players.map((p, i) => <span key={i} className={'tug-beam tug-p' + i}
          style={{ height: 11 + p.typed * 3 }}/>)}
        <div className="tug-orb"/>
      </motion.div>
    </div>
    <div className="tug-pair">
      {players.map((p, i) => <section key={i} className={'tug-card tug-p' + i}>
        <b>{link ? link.side === i ? 'SEN' : link.names[i] : (i + 1) + '. OYUNCU'}</b>
        <div className="tug-word" key={p.completed}>
          <div key={p.errors} className={p.clean ? undefined : 'tug-miss'}>
            <span>{p.word.slice(0, p.typed)}</span><u>{p.word[p.typed]}</u>{p.word.slice(p.typed + 1)}
          </div>
        </div>
        <div className="tug-combo">{p.combo === 3 ? <><Flame size={18}/> Çift itiş</> :
          <>Seri {p.combo}/3</>}</div>
        {danger === i && <strong className="tug-danger"><TriangleAlert size={16}/> Tehlike</strong>}
      </section>)}
    </div>
  </div>
}

export function Online({ link, onExit }: { link: Link, onExit: () => void }) {
  const [game, act] = useDuel(link, lobby, playTug, preview)
  const [language, setLanguage] = useState<Language>('tr')
  const [best, setBest] = useState<3 | 5>(3)
  const { reducedMotion } = useSettings()
  const { field, scores, winner } = game
  const playing = field?.winner === null
  useEffect(() => {
    if (!playing) return
    function key(e: KeyboardEvent) {
      if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || !owner(e.key, game.language)) return
      e.preventDefault()
      if (!e.repeat) act({ key: e.key })
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [playing, act, game.language])

  return <div lang="tr" style={theme('tug-of-type')} className={field ? 'tug-root tug-online' : 'lobby'}>
    {field && <Stage game="tug-of-type" playing/>}
    {!field ? <main className="page">
      <h1 className="title">Tug-of-Type</h1>
      <p className="hint">{link.names.join(' · ')}<br/>Kendi kelimeni yaz, küreyi rakibe it. Üç hatasız kelimeden sonra itişin ikiye katlanır.</p>
      {link.side ? game.ready ? <p>Oda sahibi bekleniyor…</p> :
        <button className="btn btn-main" onClick={() => act('ready')}>Hazırım</button> : <>
        <Options language={language} best={best} setLanguage={setLanguage} setBest={setBest}/>
        <button className="btn btn-main" disabled={!game.ready} onClick={() => act({ language, best })}>
          {game.ready ? 'Başla' : 'Rakip bekleniyor…'}</button>
      </>}
      <button className="btn" onClick={onExit}>Odadan çık</button>
    </main> : <>
      {playing && <button className="btn tug-leave" onClick={onExit}>Çık</button>}
      <div className="tug-hud">{scores.join(' – ')} · İlk {target(game.best)} tur</div>
      <Arena key={game.step} round={field} still={reducedMotion} link={link}/>
      {playing ? <ScreenKeyboard lang={game.language} press={key => act({ key })}/> : <div className="salon-overlay"><section className="salon-panel">
        <h2>{link.names[field.winner!]} {winner === null ? 'turu aldı' : 'maçı kazandı'}</h2>
        <p>{scores.join(' – ')}</p>
        <button className="btn btn-main" onClick={() => act('next')}>{winner === null ? 'Sonraki tur' : 'Rövanş'}</button>
        <button className="btn" onClick={onExit}>Odadan çık</button>
      </section></div>}
    </>}
  </div>
}

export default function Game({ onExit }: { onExit: () => void }) {
  const [language, setLanguage] = useState<Language>('tr')
  const [best, setBest] = useState<3 | 5>(3)
  const [serial, setSerial] = useState(0)
  const [round, setRound] = useState<Round | null>(null)
  const [host] = useState(() => ({ random: seeded(Date.now()) }))
  const current = useRef<Round | null>(null)
  const [scores, setScores] = useState([0, 0])
  const [totals, setTotals] = useState({ words: [0, 0], time: 0 })
  const clock = useRef({ since: 0, elapsed: 0, paused: false })
  const { reducedMotion } = useSettings()
  const playing = round?.winner === null
  const winner = round?.winner
  const over = scores.includes(target(best))

  function start(reset: boolean) {
    sound('start')
    if (reset) {
      setScores([0, 0])
      setTotals({ words: [0, 0], time: 0 })
    }
    current.current = newRound(pick(language, 0, 0, host.random()), pick(language, 1, 0, host.random()))
    clock.current = { since: performance.now(), elapsed: 0, paused: false }
    setRound(current.current)
    setSerial(n => n + 1)
  }

  const typeLetter = useCallback((value: string) => {
    const previous = current.current
    if (!previous || previous.winner !== null) return
    const input = owner(value, language)
    if (!input) return
    const c = clock.current
    if (c.paused) return
    const { side, letter } = input
    const p = previous.players[side]
    const next = press(previous, side, letter, pick(language, side, p.completed + 1, host.random(), p.word))
    current.current = next
    setRound(next)
    const after = next.players[side]
    const error = after.errors !== p.errors
    vibrate(error ? 'error' : 'hit')
    if (next.winner === null) {
      sound(error ? 'error' : after.completed > p.completed ? 'score' : 'hit')
      return
    }
    sound('record')
    const elapsed = c.elapsed + performance.now() - c.since
    setScores(old => old.map((n, i) => n + Number(side === i)))
    setTotals(old => ({ time: old.time + elapsed,
      words: old.words.map((n, i) => n + next.players[i].completed) }))
  }, [host, language])

  const pause = useCallback((paused: boolean) => {
    const c = clock.current
    if (paused === c.paused) return
    if (paused) c.elapsed += performance.now() - c.since
    else c.since = performance.now()
    c.paused = paused
  }, [])

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
      if (current.current?.winner === null && owner(e.key, language)) { e.preventDefault(); typeLetter(e.key) }
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [language, typeLetter])

  const stats = {
    '1. oyuncu': scores[0], '2. oyuncu': scores[1],
    '1. oyuncu kelime/dk': wpm(totals.words[0], totals.time),
    '2. oyuncu kelime/dk': wpm(totals.words[1], totals.time),
  }
  if (!round) return <GameMenu game="tug-of-type" onStart={() => start(true)} onExit={onExit}>
    <Options language={language} best={best} setLanguage={setLanguage} setBest={setBest}/>
    <p className="tug-notice"><Keyboard size={20}/> Kendi tarafındaki tuşlarla kelimeyi yaz.</p>
    <div className="tug-pair">{keys.map((rows, i) =>
      <section className={'tug-p' + i} key={i}>
        <b>{i + 1}. oyuncu</b>
        {rows.split(' ').map(row => <div key={row} className="tug-row">
          {[...row].map(k => <kbd key={k}>{k.toLocaleUpperCase('tr')}</kbd>)}
        </div>)}
      </section>)}</div>
  </GameMenu>

  return <div lang="tr" className="tug-root" style={theme('tug-of-type')}>
    <Stage game="tug-of-type" playing/>
    <div className="tug-hud">
      <span className="tug-p0">1. OYUNCU <b>{scores[0]}</b></span>
      <small>{scores[0] + scores[1] + Number(playing)}. TUR</small>
      <span className="tug-p1"><b>{scores[1]}</b> 2. OYUNCU</span>
    </div>
    <Arena key={"arena-" + serial} round={round} still={reducedMotion}/>
    {playing && <div className="tug-keys">
      {keys.map((group, side) => <div key={side} className={'tug-p' + side}>
        {[...group.replaceAll(' ', '')].filter(k => language === 'tr' || /[a-z]/.test(k)).map(k =>
          <button key={k} onPointerDown={e => { if (!e.button) typeLetter(k) }}
            onClick={e => { if (!e.detail) typeLetter(k) }}>{k.toLocaleUpperCase(language)}</button>)}
      </div>)}
    </div>}
    {playing && <PauseControl letterKey={false} key={"pause-" + serial} onPause={pause} onRestart={() => start(true)} onExit={onExit}/>}
    {winner != null && (over ?
      <VersusResult winner={winner + 1 + '. oyuncu kazandı'} stats={stats} onRestart={() => start(true)} onExit={onExit}/> :
      <div className="salon-overlay"><section className="salon-panel">
        <h2>{winner + 1}. oyuncu turu aldı</h2>
        <dl>{Object.entries(stats).map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <button className="btn btn-main" onClick={() => start(false)}>Sonraki tur</button>
        <button className="btn" onClick={onExit}>Ana ekran</button>
      </section></div>)}
  </div>
}

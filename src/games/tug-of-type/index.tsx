import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import confetti from 'canvas-confetti'
import { ArrowLeft, Flame, Keyboard, Swords } from 'lucide-react'
import { sound, vibrate } from '../../shared/feedback'
import { PauseControl, VersusResult } from '../../shared/screens'
import { useSettings } from '../../shared/settings'
import { goal, keys, newRound, owner, pick, press, target, wpm, type Language, type Round } from './rules'
import './style.css'
import type { Link } from '../../online/rooms'
import { useDuel } from '../../online/duel'
import { lobby, playTug, preview } from './online'

function Arena({ round, still, link }: { round: Round, still: boolean, link?: Link }) {
  const { players, position, winner } = round
  const pushes = players[0].completed + players[1].completed
  return <div className={"tug-field" + (pushes ? pushes % 2 ? " tug-odd" : " tug-even" : "") + (winner !== null ? " tug-win" : "")}>
    <div className="tug-track">
      <motion.div className="tug-core" initial={false}
        animate={{ left: (50 + position * 50 / goal) + '%' }}
        transition={still ? { duration: 0 } : { type: 'spring', stiffness: 210, damping: 21 }}>
        {players.map((p, i) => <span key={i} className={'tug-beam tug-p' + i}
          style={{ height: 3 + p.typed * 2, opacity: .55 + p.typed * .12 }}/>)}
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
          {!!p.completed && <i className="tug-burst" aria-hidden="true">✦</i>}
        </div>
        <div className="tug-combo">{p.combo === 3 ? <><Flame size={18}/> Alev ×2</> :
          <>Seri {p.combo}/3</>}</div>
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

  return <div lang="tr" className={'tug-root tug-online' + (reducedMotion ? ' tug-still' : '')}>
    <button className="tug-back" onClick={onExit}>Odadan çık</button>
    {!field ? <main className="tug-menu">
      <h1><span className="tug-p0">TUG</span><small>OF</small><span className="tug-p1">TYPE</span></h1>
      <p>{link.names.join(' · ')}<br/>Kendi kelimeni yaz, küreyi rakibe it. Üç hatasız kelimeden sonra itişin ikiye katlanır.</p>
      {link.side ? game.ready ? <p>Oda sahibi bekleniyor…</p> :
        <button className="tug-start" onClick={() => act('ready')}>Hazırım</button> : <>
        <div className="tug-options">
          <fieldset><legend>Kelime dili</legend>{(['tr','en'] as const).map(lang =>
            <button key={lang} aria-pressed={language === lang} onClick={() => setLanguage(lang)}>
              {lang === 'tr' ? 'Türkçe' : 'İngilizce'}</button>)}</fieldset>
          <fieldset><legend>Tur sayısı</legend>{([3,5] as const).map(n =>
            <button key={n} aria-pressed={best === n} onClick={() => setBest(n)}>{n === 3 ? '3’te 2' : '5’te 3'}</button>)}</fieldset>
        </div>
        <button className="tug-start" disabled={!game.ready} onClick={() => act({ language, best })}>
          {game.ready ? 'Düelloyu Başlat' : 'Rakip bekleniyor…'}</button>
      </>}
    </main> : <>
      <div className="tug-hud">{scores.join(' – ')} · İlk {target(game.best)} tur</div>
      <Arena key={game.step} round={field} still={reducedMotion} link={link}/>
      {playing ? <input autoFocus autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false}
        lang={game.language} aria-label="Kelimeyi yaz" placeholder="Klavyeyi açmak için dokun"
        onPaste={e => e.preventDefault()} onChange={e => {
          if ((e.nativeEvent as InputEvent).isComposing) return
          for (const key of e.target.value) if (owner(key, game.language)) act({ key })
          e.target.value = ''
        }}/> : <div className="salon-overlay"><section className="salon-panel">
        <h2>{link.names[field.winner!]} {winner === null ? 'turu aldı' : 'maçı kazandı'}</h2>
        <p>{scores.join(' – ')}</p>
        <button onClick={() => act('next')}>{winner === null ? 'Sonraki tur' : 'Rövanş'}</button>
        <button onClick={onExit}>Odadan çık</button>
      </section></div>}
    </>}
  </div>
}

export default function Game({ onExit }: { onExit: () => void }) {
  const [language, setLanguage] = useState<Language>('tr')
  const [best, setBest] = useState<3 | 5>(3)
  const [serial, setSerial] = useState(0)
  const [round, setRound] = useState<Round | null>(null)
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
    current.current = newRound(pick(language, 0, 0, Math.random()), pick(language, 1, 0, Math.random()))
    clock.current = { since: performance.now(), elapsed: 0, paused: false }
    setRound(current.current)
    setSerial(n => n + 1)
  }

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
      const previous = current.current
      if (!previous || previous.winner !== null) {
        if (e.key === 'Escape') onExit()
        return
      }
      const input = owner(e.key, language)
      if (!input) return
      // PauseControl listens on window in the bubble phase. P belongs to player two.
      if (input.letter === 'p') e.stopImmediatePropagation()
      e.preventDefault()
      const c = clock.current
      if (c.paused) return
      const { side, letter } = input
      const p = previous.players[side]
      const next = press(previous, side, letter, pick(language, side, p.completed + 1, Math.random(), p.word))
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
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [language, onExit])

  useEffect(() => {
    if (!over || reducedMotion) return
    void confetti({ particleCount: 110, spread: 90, colors: ['#38bdf8', '#fff', '#f43f5e'] })
    return () => { confetti.reset() }
  }, [over, reducedMotion])

  const danger = round && Math.abs(round.position) >= goal * .7
  const stats = {
    '1. oyuncu': scores[0], '2. oyuncu': scores[1],
    '1. oyuncu kelime/dk': wpm(totals.words[0], totals.time),
    '2. oyuncu kelime/dk': wpm(totals.words[1], totals.time),
  }
  return <div lang="tr" className={'tug-root' + (reducedMotion ? ' tug-still' : '') +
    (danger ? round.position < 0 ? ' tug-left' : ' tug-right' : '')}>
    {!round ? <main className="tug-menu">
      <button className="tug-back" onClick={onExit}><ArrowLeft size={18}/> Ana ekran</button>
      <h1><span className="tug-p0">TUG</span><small>OF</small><span className="tug-p1">TYPE</span></h1>
      <p>Kelimeleri yaz, küreyi rakibin kalesine it. Uzun kelimeler daha güçlü iter.<br/>
        Üç kusursuz kelimeden sonra sıradaki itiş ikiye katlanır. Hata seriyi sıfırlar.</p>
      <div className="tug-notice"><Keyboard/> Bu oyun klavye ister</div>
      <div className="tug-pair">{keys.map((rows, i) =>
        <section className={'tug-card tug-p' + i} key={i}>
          <b>{i + 1}. OYUNCU · {i ? 'SAĞ' : 'SOL'}</b>
          {rows.split(' ').map(row => <div key={row} className="tug-row">
            {[...row].map(k => <kbd key={k}>{k.toLocaleUpperCase('tr')}</kbd>)}
          </div>)}
        </section>)}</div>
      <div className="tug-options">
        <fieldset><legend>Kelime dili</legend>{(['tr','en'] as const).map(lang =>
          <button key={lang} aria-pressed={language === lang} onClick={() => setLanguage(lang)}>
            {lang === 'tr' ? 'Türkçe' : 'İngilizce'}</button>)}</fieldset>
        <fieldset><legend>Tur sayısı</legend>{([3,5] as const).map(n =>
          <button key={n} aria-pressed={best === n} onClick={() => setBest(n)}>{n === 3 ? '3’te 2' : '5’te 3'}</button>)}</fieldset>
      </div>
      <button className="tug-start" onClick={() => start(true)}><Swords/> Düelloyu Başlat</button>
    </main> : <>
      <div className="tug-hud">
        <span className="tug-p0">1. OYUNCU <b>{scores[0]}</b></span>
        <small>{scores[0] + scores[1] + Number(playing)}. TUR</small>
        <span className="tug-p1"><b>{scores[1]}</b> 2. OYUNCU</span>
      </div>
      <Arena key={"arena-" + serial} round={round} still={reducedMotion}/>
      {playing && <PauseControl key={"pause-" + serial} onPause={pause} onRestart={() => start(true)} onExit={onExit}/>}
      {winner != null && (over ?
        <VersusResult winner={winner + 1 + '. oyuncu kazandı'} stats={stats} onRestart={() => start(true)} onExit={onExit}/> :
        <div className="salon-overlay"><section className="salon-panel">
          <h2>{winner + 1}. oyuncu turu aldı</h2>
          <dl>{Object.entries(stats).map(([label, value]) =>
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <button onClick={() => start(false)}>Sonraki tur</button>
          <button onClick={onExit}>Ana ekran</button>
        </section></div>)}
    </>}
  </div>
}

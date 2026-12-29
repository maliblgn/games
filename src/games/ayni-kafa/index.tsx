import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Download, Share2 } from 'lucide-react'
import type { Link } from '../../online/rooms'
import { GameMenu } from '../../shared/GameMenu'
import { PauseControl } from '../../shared/screens'
import { sound, vibrate } from '../../shared/feedback'
import { HowWasIt } from '../../shared/HowWasIt'
import { isTouch } from '../../shared/device'
import { bubble, smile } from './bubbles'
import { useSettings } from '../../shared/settings'
import { Stage } from '../../stage/Stage'
import { theme } from '../catalog'
import { share } from './card'
import { start, useHistory, useQuiz } from './online'
import { questions } from './questions'
import { lobby, play, result, revealed, subject, visible, type Quiz } from './rules'
import './style.css'

type Exit = { onExit: () => void }
type Players = [string, string]
type Props = Exit & {
  game: Quiz, names: Players, side: 0 | 1, sent: boolean,
  answer: (n: number) => void, act: (a: 'next' | 'again') => void
}

export function Online({ link, onExit }: Exit & { link: Link }) {
  const quiz = useQuiz(link)
  return <Table {...quiz} names={link.names} side={link.side} onExit={onExit}/>
}

const local: Players = ['1. oyuncu', '2. oyuncu']
export default function Game({ onExit }: Exit) {
  const [game, set] = useState(lobby)
  const [round, reset] = useState(0)
  const [cover, hide] = useState(false)
  function begin() {
    hide(false)
    reset(r => r + 1)
    set({ ...lobby, ids: start() })
  }
  if (!game.ids.length) return <GameMenu game="ayni-kafa" onStart={begin} onExit={onExit}/>
  function answer(n: number) {
    if (!game.ready[0]) {
      set(play(game, 0, n))
      hide(true)
    } else set(play(play(game, 1, 'ready'), 1, n))
  }
  return <Table key={round} game={visible(game)} names={local} side={game.ready[0] ? 1 : 0}
    answer={answer} onExit={onExit} sent={false} uncover={cover ? () => hide(false) : undefined}
    act={a => a === 'again' ? begin() : set(play(game, 0, a))}/>
}

function Bubbles() {
  return <svg viewBox="-420 -245 840 555" className="ak-bubbles" aria-hidden="true">
    {[-1, 1].map(s => <g key={s} transform={`translate(${s * 170} ${s * 36}) rotate(${s * 10})`}>
      <g>
        <path fill={s < 0 ? 'var(--p1)' : 'var(--p2)'} transform={`scale(${s} 1)`} d={bubble}/>
        <path fill="#fffdf6" d={smile}/>
      </g>
    </g>)}
  </svg>
}

// Count committed answers, including a ready state skipped by a lost packet.
function useFeedback(game: Quiz, still: boolean) {
  const previous = useRef(game)
  const cue = useRef(0)
  useEffect(() => () => clearTimeout(cue.current), [])
  useEffect(() => {
    const before = previous.current
    previous.current = game
    if (!before.ids.length || before.round !== game.round || !game.ids.length) return
    const count = (q: Quiz) => q.index * 2 + q.ready.filter(Boolean).length
    const added = count(game) - count(before)
    for (let i = 0; i < Math.min(2, added); i++) {
      sound('hit')
      vibrate('hit')
    }
    if (game.answers.length > before.answers.length) {
      const [a, b] = game.answers.at(-1)!
      const ring = () => {
        sound(a === b ? 'score' : 'error')
        vibrate(a === b ? 'hit' : 'error')
      }
      if (still) ring()
      else cue.current = window.setTimeout(ring, 405)
    }
    if (game.index === 10 && before.index < 10) {
      sound('end')
      vibrate('hit')
    }
  }, [game, still])
}

function Table(props: Props & { uncover?: () => void }) {
  const { game, onExit, uncover, names, act, side, sent, answer } = props
  const { index, ids, ready } = game
  const [paused, pause] = useState(false)
  const still = useSettings().reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches
  useHistory(ids)
  useFeedback(game, still)
  const open = revealed(game)
  const done = index === 10
  const question = questions[ids[index]]
  const target = subject(index)
  const instruction = target === null ? 'İkiniz de aynı şeyi seçin' :
    target === side ? 'Kendi cevabını seç' : names[target] + ' ne seçerdi?'
  const canPick = question && !paused && !open && !sent && !uncover
  useEffect(() => {
    if (!canPick) return
    function key(e: KeyboardEvent) {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('[role="dialog"]')) return
      if (/^[1-4]$/.test(e.key)) answer(Number(e.key) - 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [canPick, answer])
  return <main className="ak" style={theme('ayni-kafa')} data-still={still} lang="tr">
    <Stage game="ayni-kafa" playing/>
    <section className="ak-table" data-done={done} onKeyDownCapture={e => {
      if (e.repeat && e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
    }}>
      <header><b>{done ? 'Aynı Kafa' : 'Soru ' + (index + 1) + ' / 10'}</b>
        {names !== local ? <button className="btn" onClick={onExit}>Odadan çık</button> :
          done ? <button className="btn" onClick={onExit}>Ana ekran</button> :
          <PauseControl onPause={pause} onRestart={() => act('again')} onExit={onExit}/>}
      </header>
      <div inert={paused}>
        {!ids.length ? <p role="status">Sorular hazırlanıyor…</p> : done ?
          <Summary {...props}/> : uncover ?
          <div className="ak-cover">
            <Bubbles/>
            <h2 className="title">Telefonu ver</h2>
            <p>Cevabın gizli. Sıra 2. oyuncuda.</p>
            <button className="btn btn-main" autoFocus onClick={e => { if (e.detail < 2) uncover() }}>Hazırım</button>
          </div> : open ?
          <Reveal {...props} key={index} still={still} paused={paused}/> :
          <div key={index} className="ak-play">
            <Bubbles/>
            <div>
              <p role="status">{names[side]} · {instruction}</p>
              <h2 className="title">{question.text}</h2>
              {sent ? <p role="status">{ready[1 - side] ? 'Cevaplar açılıyor…' : 'Cevabın gizli. Diğer oyuncu bekleniyor…'}</p> : <>
                <div className="ak-answers">{question.options.map((o, i) =>
                  <button key={i} onClick={e => { if (e.detail < 2) answer(i) }}>
                    <b>{i + 1}</b>{o}
                  </button>)}</div>
                <p aria-live="polite">{ready[1 - side] && names !== local ? names[1 - side] + ' cevapladı' : ''}</p>
              </>}
            </div>
          </div>}
      </div>
    </section>
  </main>
}

function Reveal({ game, names, act, still, paused }: Props & { still: boolean, paused: boolean }) {
  const [settled, settle] = useState(still)
  useEffect(() => {
    if (settled || paused) return
    if (still) return settle(true)
    const timer = setTimeout(() => settle(true), 950)
    return () => clearTimeout(timer)
  }, [paused, still, settled])
  return <div className="ak-play">
    <Bubbles/>
    <div>
      <Review game={game} names={names} index={game.index} settled={settled}/>
      <div className="ak-next">
        {settled && <button className="btn btn-main" autoFocus onClick={e => {
          if (e.detail < 2) act('next')
        }}>{game.index === 9 ? 'Uyumu gör' : 'Sonraki soru'} <ArrowRight size={20}/></button>}
      </div>
    </div>
  </div>
}

function Review({ game, names, index, settled = true }: Pick<Props, 'game' | 'names'> & { index: number, settled?: boolean }) {
  const question = questions[game.ids[index]]
  const pair = game.answers[index]
  const target = subject(index)
  return <article className="ak-review" data-same={pair[0] === pair[1]}>
    <p>{target === null ? 'Ortak seçim' : names[target] + ' ne seçerdi?'}</p>
    <h2 className="title">{question.text}</h2>
    <div className="ak-pair" aria-hidden={!settled}>{pair.map((n, i) =>
      <div key={i}><div className="ak-paper">
        <span><b>{names[i]}</b>{question.options[n]}</span>
        <span aria-hidden="true">?</span>
      </div></div>)}</div>
    <strong role="status">{settled && (pair[0] === pair[1] ? 'Aynı kafa!' : 'Farklı seçimler')}</strong>
  </article>
}

function Summary({ game, names, act }: Props) {
  const [index, show] = useState(0)
  const [reviewing, review] = useState(false)
  const [label, update] = useState('')
  const { percent, title } = result(game.answers)
  const touch = isTouch()
  return <div className="ak-summary" data-reviewing={reviewing}>
    <div className="ak-hero">
      <Bubbles/>
      <h2 className="title">%{percent}<small> uyum</small></h2>
      <b>{title}</b>
    </div>
    <div className="ak-details">
      <nav aria-label="Soru özeti">
        {game.answers.map(([a, b], i) =>
          <button key={i} aria-pressed={index === i} onClick={() => { show(i); review(true) }}
            aria-label={`${i + 1}. soru, ${a === b ? 'aynı' : 'farklı'}`}>
            <small>{i + 1}</small>{a === b ? '=' : '≠'}
          </button>)}
      </nav>
      <Review game={game} names={names} index={index}/>
    </div>
    <div className="ak-actions">
      <footer>
        <button className="btn btn-main" onClick={async () => {
          const status = await share(game.answers, names === local ? undefined : names)
          update(status === 'failed' ? 'Tekrar dene' : status === 'saved' ? 'Kaydedildi' : '')
        }}>{touch ? <Share2 size={18}/> : <Download size={18}/>}{label || (touch ? 'Kartı paylaş' : 'Kartı kaydet')}</button>
        <button className="btn" onClick={() => act('again')}>Yeniden</button>
      </footer>
      <div onClick={() => review(false)}><HowWasIt/></div>
    </div>
  </div>
}

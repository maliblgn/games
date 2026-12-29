import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Link } from '../../online/rooms'
import { GameMenu } from '../../shared/GameMenu'
import { useBack } from '../../shared/back'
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
  const [cover, hide] = useState(false)
  function begin() {
    set({ ...lobby, ids: start() })
  }
  if (!game.ids.length) return <GameMenu game="ayni-kafa" onStart={begin} onExit={onExit}/>
  function answer(n: number) {
    if (!game.ready[0]) {
      set(play(game, 0, n))
      hide(true)
    } else set(play(play(game, 1, 'ready'), 1, n))
  }
  return <Table game={visible(game)} names={local} side={game.ready[0] ? 1 : 0}
    answer={answer} onExit={onExit} sent={false} uncover={cover ? () => hide(false) : undefined}
    act={a => a === 'again' ? begin() : set(play(game, 0, a))}/>
}

function Table(props: Props & { uncover?: () => void }) {
  const { game, onExit, uncover, names, act, side, sent, answer } = props
  const { index, ids, ready } = game
  const { reducedMotion } = useSettings()
  useHistory(ids)
  useBack(onExit)
  const open = revealed(game)
  const done = index === 10
  const question = questions[ids[index]]
  const target = subject(index)
  const instruction = target === null ? 'İkiniz de aynı şeyi seçin' :
    target === side ? 'Kendi cevabını seç' : names[target] + ' ne seçerdi?'
  const canPick = question && !open && !sent && !uncover
  useEffect(() => {
    if (!canPick) return
    function key(e: KeyboardEvent) {
      if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && /^[1-4]$/.test(e.key)) answer(Number(e.key) - 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [canPick, answer])
  return <main className="ak" style={theme('ayni-kafa')} data-still={reducedMotion} lang="tr">
    <Stage game="ayni-kafa" playing/>
    <section>
      <header><b>{done ? 'Aynı Kafa' : 'Soru ' + (index + 1) + ' / 10'}</b>
        <button className="btn" onClick={onExit}>Çık</button></header>
      {!ids.length ? <p role="status">Sorular hazırlanıyor…</p> : done ?
        <Summary {...props}/> : uncover ?
        <div className="ak-cover">
          <h2 className="title">Telefonu ver</h2>
          <p>Cevabın gizli. Sıra 2. oyuncuda.</p>
          <button className="btn btn-main" autoFocus onClick={e => { if (e.detail < 2) uncover() }}>Hazırım</button>
        </div> : open ? <>
          <Review {...props} index={index}/>
          <button className="btn btn-main ak-next" autoFocus onClick={() => act('next')}>
            {index === 9 ? 'Uyumu gör' : 'Sonraki soru'} <ArrowRight size={20}/>
          </button>
        </> : <div key={index} className="ak-page">
          <p role="status">{names[side]} · {instruction}</p>
          <h2 className="title">{question.text}</h2>
          {sent ? <p role="status">{ready[1 - side] ? 'Cevaplar açılıyor…' : 'Cevabın gizli. Diğer oyuncu bekleniyor…'}</p> : <>
            <div className="ak-answers">{question.options.map((o, i) =>
              <button key={i} onClick={e => { if (e.detail < 2) answer(i) }}>
                <b>{i + 1}</b>{o}
              </button>)}</div>
            <p aria-live="polite">{ready[1 - side] && names !== local ? names[1 - side] + ' cevapladı' : ''}</p>
          </>}
        </div>}
    </section>
  </main>
}

function Review({ game, names, index }: Pick<Props, 'game' | 'names'> & { index: number }) {
  const question = questions[game.ids[index]]
  const pair = game.answers[index]
  const target = subject(index)
  return <article key={index} className="ak-page">
    <p>{target === null ? 'Ortak seçim' : names[target] + ' ne seçerdi?'}</p>
    <h2 className="title">{question.text}</h2>
    <div className="ak-pair">{pair.map((n, i) =>
      <div key={i}><b>{names[i]}</b>{question.options[n]}</div>)}</div>
    <strong role="status">{pair[0] === pair[1] ? 'Aynı kafa!' : 'Farklı seçimler'}</strong>
  </article>
}

function Summary(props: Props) {
  const [index, show] = useState(0)
  const [label, update] = useState('PNG kart')
  const { percent, title } = result(props.game.answers)
  return <div className="ak-summary">
    <div>
      <h2 className="title">%{percent} uyum</h2>
      <b>{title}</b>
      <nav aria-label="Soru özeti">
        <button aria-label="Önceki soru" onClick={() => show((index + 9) % 10)}><ArrowLeft/></button>
        {index + 1} / 10
        <button aria-label="Sonraki soru" onClick={() => show((index + 1) % 10)}><ArrowRight/></button>
      </nav>
    </div>
    <Review {...props} index={index}/>
    <footer>
      <button className="btn" onClick={async () => {
        const status = await share(props.game.answers)
        update(status === 'failed' ? 'Tekrar dene' : status === 'saved' ? 'Kaydedildi' : 'PNG kart')
      }}>{label}</button>
      <button className="btn btn-main" onClick={() => props.act('again')}>Yeniden</button>
    </footer>
  </div>
}

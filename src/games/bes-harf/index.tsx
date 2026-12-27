import { Solo, type ViewProps } from '../../shared/Solo'
import { sound } from '../../shared/feedback'
import './style.css'
import { useRef, useState } from 'react'
import { ScreenKeyboard } from '../../shared/ScreenKeyboard'
import { Table, Scraps, stock, useKeys, useRevive } from '../puzzle'
import { draw, grade, keyboard, letter, lower, points, states, valid } from './rules'
import { answers } from './words'
import { catalog } from '../catalog'

const upper = (text: string) => text.toLocaleUpperCase('tr')
const { field, main, counter } = catalog['bes-harf']
const stocks = [main, field, counter]
function Board({ host, paused, revived }: ViewProps) {
  const used = useRef(new Set<string>())
  const [answer, setAnswer] = useState(() => draw(host.random, used.current))
  const [rows, setRows] = useState<string[]>([]),
    [draft, write] = useState('')
  const [limit, setLimit] = useState(6),
    [score, setScore] = useState(0),
    [count, setCount] = useState(0)
  const [message, say] = useState('')
  useRevive(revived, () => {
    setLimit(8)
    say('İki ek deneme')
  })
  function press(key: string) {
    if (paused || rows.length >= limit) return
    if (key === 'Backspace') {
      write(draft.slice(0, -1))
      say('')
      return
    }
    if (letter(key)) {
      if (draft.length < 5) {
        write(draft + lower(key))
        say('')
      }
      return
    }
    if (key !== 'Enter') return
    if (!valid(draft)) {
      say('Beş harf yaz')
      sound('error')
      return
    }
    write('')
    say('')
    if (draft === answer) {
      const total = score + points(count, rows.length + 1)
      setScore(total)
      setCount(count + 1)
      host.hud({ score: total, note: count + 1 + ' doğru' })
      if ((count + 1) % 3 === 0) host.act(1 + (count + 1) / 3, upper(answer) + ' doğru!')
      sound('score')
      used.current.add(answer)
      setAnswer(draw(host.random, used.current))
      if (used.current.size === answers.length) used.current.clear()
      setRows([])
      setLimit(6)
      say(upper(answer) + ' doğru! Yeni kelime')
      return
    }
    sound('hit')
    setRows([...rows, draft])
    if (rows.length + 1 >= limit) host.over({ Cevap: upper(answer), 'Bilinen kelime': count })
  }
  useKeys(paused, (key, e) => {
    if (!e.repeat || key === 'Backspace') press(key)
  })
  return (
    <Table paused={paused}>
      <section className="word-sheet">
        <div
          className="word-grid"
          style={{ aspectRatio: '5 / ' + limit, gridTemplateRows: 'repeat(' + limit + ',1fr)' }}
          key={count}
        >
          {Array.from({ length: limit }, (_, i) => {
            const word = rows[i] ?? (i === rows.length ? draft : '')
            const marks = rows[i] ? grade(answer, word) : []
            return (
              <div key={i} data-active={i === rows.length}>
                {Array.from({ length: 5 }, (_, j) => (
                  <b key={j} data-mark={states[marks[j]]} style={{ backgroundImage: stock(stocks[marks[j]] ?? '#fffdf6') }}>
                    {upper(word[j] ?? '')}
                    {count > 0 && !rows.length && !i && j === 2 && <Scraps />}
                  </b>
                ))}
              </div>
            )
          })}
        </div>
        <p role="status">
          {message || (
            <>
              <span data-mark="exact">Yerinde</span>
              <span data-mark="present">Yeri farklı</span>
              <span data-mark="absent">Yok</span>
            </>
          )}
        </p>
      </section>
      <div
        className="word-input"
        onClick={(e) => {
          if (e.target instanceof HTMLButtonElement) e.target.blur()
        }}
      >
        <ScreenKeyboard lang="tr" press={press} marks={keyboard(answer, rows)} />
        <button className="btn" onClick={() => press('Backspace')}>
          Sil
        </button>
        <button className="btn" onClick={() => press('Enter')}>
          Dene
        </button>
      </div>
    </Table>
  )
}
export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="bes-harf" typing className="puzzle bes-harf" view={Board} onExit={onExit} />
}

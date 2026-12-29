import { useEffect, useState } from 'react'
import { useDuel } from '../../online/duel'
import type { Link } from '../../online/rooms'
import { read, write } from '../../shared/storage'
import { choice, draw, lobby, play, recentLimit, revealed, valid, visible, type Action, type Quiz } from './rules'

const key = 'ayni-kafa:recent'
function history(): number[] {
  try {
    const ids = JSON.parse(read(key) ?? '[]')
    if (Array.isArray(ids)) return ids.filter(Number.isInteger).slice(-recentLimit)
  } catch { /* A damaged list starts a fresh cycle. */ }
  return []
}

export function useHistory(ids: number[]) {
  useEffect(() => {
    if (ids.length) write(key, JSON.stringify([...history().filter(id => !ids.includes(id)), ...ids].slice(-recentLimit)))
  }, [ids])
}

export const start = (other: number[] = []) => draw([...history(), ...other], Math.random)

function move(q: Quiz, side: 0 | 1, action: Action) {
  return play(q, side, action, start)
}

function privateLink(link: Link): Link {
  return { ...link, report() {}, send(message) {
    if (link.side) return link.send(message)
    const packet = message as { state: { game: Quiz } }
    link.send({ ...packet, state: { ...packet.state, game: visible(packet.state.game) } })
  } }
}

// Persist the guest's choice locally. The duel input queue travels over the wire, even on reload.
export function useQuiz(link: Link) {
  const [game, act] = useDuel(privateLink(link), lobby, move, undefined, valid)
  const slot = 'ayni-kafa:pick:' + JSON.stringify([link.roomId, link.names])
  const [saved, save] = useState(() => {
    try { return sessionStorage.getItem(slot) } catch { return null }
  })
  const token = JSON.stringify([game.round, game.index, game.ids]) + ':'
  const pick = saved?.startsWith(token) ? Number(saved.slice(token.length)) : null
  const chosen = choice(pick)
  const [host, guest] = game.ready
  const waiting = !game.ids.length
  const open = revealed(game)
  useEffect(() => {
    if (!link.side) return
    if (waiting) act({ recent: history() })
    else if (!open && choice(pick)) {
      if (!guest) act('ready')
      else if (host) act(pick)
    }
  }, [link.side, game.step, waiting, open, guest, host, pick, act])
  function answer(n: number) {
    if (!link.side) return act(n)
    if (chosen) return
    save(token + n)
    try { sessionStorage.setItem(slot, token + n) } catch { /* Continue in memory. */ }
  }
  return { game: visible(game), act, answer, sent: link.side ? chosen : host }
}

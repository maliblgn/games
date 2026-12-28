import { useCallback, useEffect, useRef, useState } from 'react'
import { type Reason, reason } from './client'
import { join } from './ranking'

type Page<T> = { rows: T[], total?: number, more?: boolean }
type Answer = PromiseLike<{ data: unknown, error: { message: string, code?: string } | null }>

// A list that grows fifty rows at a time. A new key starts it over; an answer to an old key is dropped.
export function useList<T, P extends Page<T>>(key: string, id: (row: T) => string | number, ask: (offset: number, last?: T) => Answer) {
  type State = { key: string, first: P, rows: T[], offset: number, more: boolean }
  const [state, setState] = useState<State | null>(null)
  const [error, setError] = useState<Reason | null>(null)
  const [busy, setBusy] = useState(false)
  const latest = useRef({ key, ask, id })
  latest.current = { key, ask, id }
  const turn = useRef(0)

  const load = useCallback(async (from: State | null) => {
    const mine = ++turn.current
    setBusy(true)
    setError(null)
    const { data, error } = await latest.current.ask(from?.offset ?? 0, from?.rows.at(-1))
    if (mine !== turn.current) return
    setBusy(false)
    if (error || !data) return setError(reason(error) ?? 'failed')
    const page = data as P
    const offset = (from?.offset ?? 0) + page.rows.length
    setState({
      key: latest.current.key, first: from?.first ?? page, offset, rows: from ? join(from.rows, page.rows, latest.current.id) : page.rows,
      more: page.rows.length > 0 && (page.more ?? offset < (page.total ?? 0)),
    })
  }, [])
  useEffect(() => {
    void load(null)
    return () => { turn.current++ }
  }, [key, load])

  const now = state?.key === key ? state : null
  return {
    rows: now?.rows ?? null, first: now?.first ?? null, more: now?.more ?? false, error, busy,
    next: () => { if (now && !busy) void load(now) },
    // Tries the page that failed once more, or with `fresh` starts the whole list over.
    again: (fresh = false) => void load(!fresh && now?.rows.length && error ? now : null),
    edit: (change: (rows: T[]) => T[]) => setState(s => s && { ...s, rows: change(s.rows) }),
  }
}

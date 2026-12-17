import type { Link } from './rooms'

export type Side = Link['side']
export type View = { points: number[], winner: Side | null }
export type Arena = {
  input: () => number
  advance: (dt: number, remote: number) => void
  snapshot: () => number[]
  restore: (data: number[], previousInput: number) => void
  valid: (data: number[]) => boolean
  interpolate: (a: number[], b: number[], t: number) => number[]
  draw: (data: number[], dt: number) => View
  stop: () => void
}
export type Status = View & { waiting: boolean, cancelled: boolean }
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const compact = (data: number[]) => data.map(n => Math.round(n * 1000) / 1000)

type Packet = { r: number, n: number, s: number[], c: boolean, w: boolean }
const positive = (n: number) => Number.isSafeInteger(n) && n > 0
// 20 Hz snapshots + at most 20 Hz input. One sender and one recipient
// per broadcast count as 80 events/s at peak (Free: 100/s per project).
const period = 50

// Broadcast has no history. Every frame stands alone, and inputs echo the
// last frame seen so a one-way outage also stops the host.
export function runArena(link: Link, create: () => Arena, publish: (status: Status) => void) {
  const host = link.side === 0
  const key = 'arena:' + link.roomId
  let game = create()
  let round = 1, seq = 0, ack = 0, remote = 0
  let lastPeer = -Infinity, received = 0, hostWaiting = false
  let last = performance.now(), due = last, sent = -Infinity, previousInput = NaN
  let from: number[] = [], target: number[] = []
  let finalSeq = 0, reported = 0, replay = false, cancelled = false
  let frame = 0, status: Status | undefined

  function valid(p: Packet) {
    return positive(p?.r) && positive(p.n) && typeof p.c === 'boolean' && typeof p.w === 'boolean' &&
      Array.isArray(p.s) && p.s.length <= 40 && p.s.every(n => Number.isFinite(n) && Math.abs(n) < 1e7) && game.valid(p.s)
  }

  if (host && link.roomId) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
      if (valid(saved)) {
        round = saved.r
        seq = saved.n
        cancelled = saved.c
        game.restore(saved.s, saved.i)
      }
    } catch { /* Storage may be disabled. */ }
  }

  function reset(r: number) {
    game.stop()
    game = create()
    round = r
    seq = ack = remote = finalSeq = 0
    due = performance.now()
    lastPeer = -Infinity
    cancelled = replay = false
    from = target = []
    previousInput = NaN
  }

  const sample = (now: number) => game.interpolate(from, target, Math.max(0, Math.min(1, (now - received) / period)))
  const unlisten = link.listen(message => {
    const now = performance.now()
    if (host) {
      const p = message as { r: number, a: number, i: number, again: boolean }
      if (p?.r !== round || !positive(p.a) || p.a <= ack || p.a > seq || !Number.isSafeInteger(p.i)) return
      if (now - lastPeer > 750) due = now
      ack = p.a
      remote = p.i
      if (finalSeq && ack >= finalSeq && p.again === true) replay = true
    } else {
      const p = message as Packet
      if (!valid(p) || p.r < round || (p.r === round && p.n <= seq)) return
      if (p.r !== round) reset(p.r)
      from = target.length && now - received < 300 ? sample(now) : p.s
      target = p.s
      received = now
      seq = p.n
      cancelled = p.c
      hostWaiting = p.w
    }
    lastPeer = now
  })

  function loop(now: number) {
    const dt = Math.min(.05, Math.max(0, now - last) / 1000)
    last = now
    if (host && replay && finalSeq && ack >= finalSeq) reset(round + 1)
    const waiting = hostWaiting || now - lastPeer > 750
    if (!finalSeq && lastPeer !== -Infinity && now - lastPeer >= 10000) cancelled = true
    if (host && !waiting && !cancelled && !finalSeq) game.advance(dt, remote)
    const data = host ? game.snapshot() : target.length ? sample(now) : null
    if (data) {
      const view = game.draw(data, waiting ? 0 : dt)
      if (cancelled || view.winner !== null) {
        if (!finalSeq) {
          finalSeq = host ? seq + 1 : seq
          due = now
        }
        if (!cancelled && view.winner !== null && reported !== round) {
          reported = round
          link.report(round, view.winner)
        }
      }
      if (!status || status.waiting !== waiting || status.cancelled !== cancelled ||
          status.winner !== view.winner || status.points.some((p, i) => p !== view.points[i])) {
        status = { ...view, waiting, cancelled }
        publish(status)
      }
      if (host && now >= due) {
        const packet = { r: round, n: ++seq, s: compact(data), c: cancelled, w: waiting }
        if (link.roomId) {
          try { sessionStorage.setItem(key, JSON.stringify({ ...packet, i: remote })) } catch { /* Optional reload recovery. */ }
        }
        link.send(packet)
        due = waiting || finalSeq ? now + 200 : Math.max(now + 1, due + period)
      }
    }
    if (!host && seq) {
      const input = game.input()
      if (now - sent >= (input !== previousInput || replay ? period : 200)) {
        link.send({ r: round, a: seq, i: input, again: replay })
        previousInput = input
        sent = now
      }
    }
    frame = requestAnimationFrame(loop)
  }
  frame = requestAnimationFrame(loop)
  return {
    rematch() { if (finalSeq) replay = true },
    stop() {
      cancelAnimationFrame(frame)
      unlisten()
      game.stop()
    },
  }
}

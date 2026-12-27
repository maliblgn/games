import type { RealtimeChannel } from '@supabase/supabase-js'
import { getSupabase } from './client'
import { createDirect } from './direct'

type Events = {
  onMessage: (message: unknown) => void
  onPeer: (id: string | null) => void
  onWeak?: (weak: boolean) => void
}
// "direct" is given only for a room opened with a code; without it no address is ever exchanged.
type Options = { fast?: boolean, direct?: { host: boolean } }

// The free plan allows 100 messages a second for the whole project, counting each one twice.
export const relayPace = 85
export const directPace = 1000 / 30
const slowest = 3

// A private channel per room: row level security admits only the two members.
export function connect(roomId: string, userId: string, { onMessage, onPeer, onWeak }: Events, { fast = false, direct }: Options = {}) {
  let channel: RealtimeChannel | null = null
  let leaveChannel: (own: RealtimeChannel) => Promise<unknown> = async () => 'ok'
  let joined = false, wasJoined = false, closed = false
  let present: string | null = null, known: string | null = null, peer: string | null = null
  let last: unknown, level = 0, tries = 0, since = 0, eased = 0
  let heard = 0, badAt = -Infinity, weak = false
  let retry: ReturnType<typeof setTimeout> | undefined

  const line = direct && createDirect({
    host: direct.host, fast,
    signal: payload => { if (joined) void channel!.send({ type: 'broadcast', event: 'rtc', payload }) },
    onMessage: receive,
    onChange(open) {
      // Whatever the closed line still held is lost. Messages carry the whole state, so the last one is enough.
      if (!open) repeat()
      meet()
    },
  })

  function receive(message: unknown) {
    heard = performance.now()
    onMessage(message)
  }
  // While the channel is down supabase-js would post every message over HTTP, so nothing goes out then.
  function relay(message: unknown) {
    if (joined) void channel!.send({ type: 'broadcast', event: 'game', payload: message })
  }
  function repeat() {
    if (!fast && last !== undefined && !closed) relay(last)
  }
  // Losing our own connection says nothing about the rival, who stays until the server tells otherwise.
  function meet() {
    if (present) known = present
    const id = joined && !line?.open ? present : known
    if (id !== peer && !closed) onPeer(peer = id)
  }

  async function open() {
    let supabase
    try {
      supabase = await getSupabase()
      await supabase.realtime.setAuth()
    } catch { return again() }
    const client = supabase
    leaveChannel = own => client.removeChannel(own)
    if (closed) return
    const own = channel = client.channel('room:' + roomId, {
      config: { private: true, presence: { key: userId } },
    })
    own
      .on('broadcast', { event: 'game' }, ({ payload }) => receive(payload))
      .on('presence', { event: 'sync' }, () => {
        if (own !== channel) return
        present = Object.keys(own.presenceState()).find(id => id !== userId) ?? null
        meet()
      })
    if (line) own.on('broadcast', { event: 'rtc' }, ({ payload }) => line.hear(payload))
    own.subscribe(status => {
      if (own !== channel) return
      if (status !== 'SUBSCRIBED') return lost(own)
      joined = wasJoined = true
      since = eased = performance.now()
      void own.track({})
      if (direct && !direct.host && !line!.open) void own.send({ type: 'broadcast', event: 'rtc', payload: { kind: 'hi' } })
      if (!line?.open) repeat()
    })
  }
  // Every match in the project is cut off together when the limit is passed, so each one waits
  // its own random time and then talks less.
  function lost(own: RealtimeChannel) {
    channel = null
    if (joined) level = Math.min(slowest, level + 1)
    joined = false
    leaveChannel(own).then(again, again)
  }
  function again() {
    if (closed) return
    retry = setTimeout(open, Math.min(8000, 1000 * 2 ** tries++) * (.5 + Math.random() / 2))
  }

  const timer = setInterval(() => {
    const now = performance.now()
    if (joined && now - since > 10000) tries = 0
    if (joined && level && now - eased > 15000) { level--; eased = now }
    line?.tick(now, joined && !!present)
    if (!line?.open && (level || (wasJoined && !joined)) || fast && heard && peer && now - heard > 700) badAt = now
    if (weak !== now - badAt < 1000) onWeak?.(weak = !weak)
  }, 250)
  void open()

  return {
    send(message: unknown) {
      last = message
      if (!line?.send(message)) relay(message)
    },
    // Milliseconds an action game should leave between two messages right now.
    pace: () => line?.open ? directPace : relayPace * 2 ** level,
    close() {
      closed = true
      clearInterval(timer)
      clearTimeout(retry)
      line?.close()
      if (channel) void leaveChannel(channel)
    },
  }
}

import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js'
import { getSupabase } from './client'

type Events = { onMessage: (message: unknown) => void, onPeer: (id: string | null) => void }

// A private channel per room: row level security admits only the two members.
export function connect(roomId: string, userId: string, { onMessage, onPeer }: Events) {
  let open: { supabase: SupabaseClient, channel: RealtimeChannel } | null = null
  let closed = false
  getSupabase().then(async supabase => {
    if (closed) return
    const channel = supabase.channel('room:' + roomId, {
      config: { private: true, presence: { key: userId } },
    })
    channel
      .on('broadcast', { event: 'game' }, ({ payload }) => onMessage(payload))
      .on('presence', { event: 'sync' }, () =>
        onPeer(Object.keys(channel.presenceState()).find(id => id !== userId) ?? null))
    open = { supabase, channel }
    await supabase.realtime.setAuth()
    if (closed) return
    channel.subscribe(status => {
      if (status === 'SUBSCRIBED') channel.track({})
      else onPeer(null)
    })
  }).catch(() => onPeer(null))
  return {
    send(message: unknown) {
      open?.channel.send({ type: 'broadcast', event: 'game', payload: message })
    },
    close() {
      closed = true
      if (open) open.supabase.removeChannel(open.channel)
    },
  }
}

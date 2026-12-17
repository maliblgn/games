import { supabase } from './client'

type Events = { onMessage: (message: unknown) => void, onPeer: (id: string | null) => void }

// A private channel per room: row level security admits only the two members.
export function connect(roomId: string, userId: string, { onMessage, onPeer }: Events) {
  const channel = supabase.channel('room:' + roomId, {
    config: { private: true, presence: { key: userId } },
  })
  channel
    .on('broadcast', { event: 'game' }, ({ payload }) => onMessage(payload))
    .on('presence', { event: 'sync' }, () =>
      onPeer(Object.keys(channel.presenceState()).find(id => id !== userId) ?? null))
  let closed = false
  supabase.realtime.setAuth().then(() => {
    if (closed) return
    channel.subscribe(status => {
      if (status === 'SUBSCRIBED') channel.track({})
      else onPeer(null)
    })
  })
  return {
    send(message: unknown) {
      channel.send({ type: 'broadcast', event: 'game', payload: message })
    },
    close() {
      closed = true
      supabase.removeChannel(channel)
    },
  }
}

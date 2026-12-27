// A WebRTC data channel between the two members of a room that was opened with a code.
// The address of each device reaches the other one and the server below, so callers create
// this only where the players were told about it; never for a quick match.
export const stun = 'stun:stun.cloudflare.com:3478'
export const largest = 32768
const flood = 200

type Signal = { kind?: string, id?: string, sdp?: string }
type Options = {
  host: boolean
  // Action games send whole frames, so a late one is worthless. Turn games need every message.
  fast: boolean
  signal: (message: Signal) => void
  onMessage: (message: unknown) => void
  onChange: (open: boolean) => void
}

export function parse(data: unknown) {
  if (typeof data !== 'string' || data.length > largest) return null
  try {
    const message: unknown = JSON.parse(data)
    return message && typeof message === 'object' ? message : null
  } catch { return null }
}

export function createDirect({ host, fast, signal, onMessage, onChange }: Options) {
  const silence = fast ? 1000 : 4000
  const beat = fast ? 250 : 1000
  let pc: RTCPeerConnection | null = null
  let channel: RTCDataChannel | null = null
  let id = '', open = false, blocked = typeof RTCPeerConnection === 'undefined'
  let began = -Infinity, opened = 0, heard = 0, said = 0, next = 0, failures = 0
  let second = 0, count = 0

  function drop() {
    if (!pc) return
    const old = pc, now = performance.now()
    pc = channel = null
    if (open && now - opened > 30000) failures = 0
    next = now + Math.min(120000, 10000 * 2 ** failures++) * (.5 + Math.random() / 2)
    old.close()
    if (open) {
      open = false
      onChange(false)
    }
  }

  function build(key: string) {
    drop()
    began = performance.now()
    id = key
    const peer = pc = new RTCPeerConnection({ iceServers: [{ urls: stun }] })
    // Both sides declare the same channel, so a peer cannot open others.
    const line = channel = peer.createDataChannel('game', { negotiated: true, id: 0, ordered: !fast, ...fast && { maxRetransmits: 0 } })
    line.onopen = () => {
      if (peer !== pc) return
      open = true
      opened = heard = performance.now()
      onChange(true)
    }
    line.onclose = () => { if (peer === pc) drop() }
    line.onmessage = ({ data }) => {
      if (peer !== pc) return
      const now = heard = performance.now()
      if (now - second > 1000) { second = now; count = 0 }
      // The server used to limit how much a rival can send; here nobody else does.
      if (++count > flood) {
        blocked = true
        return drop()
      }
      const message = data === '.' ? null : parse(data)
      if (message) onMessage(message)
    }
    peer.onconnectionstatechange = () => {
      if (peer === pc && (peer.connectionState === 'failed' || peer.connectionState === 'closed')) drop()
    }
    return peer
  }

  // One message carries every address found, instead of one message for each.
  async function describe(peer: RTCPeerConnection, kind: string) {
    const key = id
    await peer.setLocalDescription()
    if (peer.iceGatheringState !== 'complete') await new Promise<void>(resolve => {
      const timer = setTimeout(resolve, 2000)
      peer.onicegatheringstatechange = () => {
        if (peer.iceGatheringState !== 'complete') return
        clearTimeout(timer)
        resolve()
      }
    })
    if (peer === pc) signal({ kind, id: key, sdp: peer.localDescription!.sdp })
  }
  const attempt = (peer: RTCPeerConnection, work: Promise<unknown>) => { work.catch(() => { if (peer === pc) drop() }) }

  return {
    get open() { return open },
    // Only the host offers, so two offers can never cross.
    hear(message: Signal) {
      if (blocked || !message || typeof message !== 'object') return
      const { kind, id: key, sdp } = message
      const now = performance.now()
      if (host && kind === 'hi') {
        // The guest has just arrived or reloaded: whatever was open belongs to its old page.
        if (now - began < 1500) return
        drop()
        next = failures = 0
        return
      }
      if (typeof key !== 'string' || key.length > 40 || typeof sdp !== 'string' || sdp.length > largest) return
      if (host && kind === 'answer' && key === id && pc?.signalingState === 'have-local-offer') {
        attempt(pc, pc.setRemoteDescription({ type: 'answer', sdp }))
      } else if (!host && kind === 'offer' && now - began >= 1000) {
        const peer = build(key)
        attempt(peer, peer.setRemoteDescription({ type: 'offer', sdp }).then(() => describe(peer, 'answer')))
      }
    },
    send(message: unknown) {
      if (!open || !channel) return false
      const text = JSON.stringify(message)
      if (text.length > largest) return false
      // A jammed line would only deliver old frames.
      if (fast && channel.bufferedAmount > 65536) return true
      try {
        channel.send(text)
        said = performance.now()
        return true
      } catch {
        drop()
        return false
      }
    },
    tick(now: number, ready: boolean) {
      if (open) {
        if (now - heard > silence) drop()
        else if (now - said >= beat) {
          said = now
          try { channel!.send('.') } catch { drop() }
        }
      } else if (pc && now - began > 12000) drop()
      if (host && !pc && !blocked && ready && now >= next) {
        const peer = build(Math.random().toString(36).slice(2))
        attempt(peer, describe(peer, 'offer'))
      }
    },
    close() {
      blocked = true
      drop()
    },
  }
}

import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { directPace, connect, relayPace } from './transport'
import { stun } from './direct'

type Packet = { type: string, event: string, payload: { kind?: string } }
type Handler = (message: { payload: unknown }) => void

// Stands for the realtime server: one topic, two members, and a switch to cut a member off.
const server = vi.hoisted(() => {
  const members = new Map<string, { on: [string, string, Handler][], status: (s: string) => void }>()
  const state = { log: [] as [string, Packet][], down: new Set<string>(), opened: [] as number[], members }
  const sync = () => { for (const m of [...members.values()]) for (const [kind, , fn] of m.on) if (kind === 'presence') fn({ payload: null }) }
  const supabase = {
    realtime: { setAuth: async () => {} },
    channel(_: string, { config }: { config: { presence: { key: string } } }) {
      const id = config.presence.key
      const own = { on: [] as [string, string, Handler][], status: (_: string) => {} }
      const channel = {
        id, own,
        on(kind: string, { event }: { event: string }, fn: Handler) { own.on.push([kind, event, fn]); return channel },
        subscribe(fn: (s: string) => void) {
          state.opened.push(performance.now())
          own.status = fn
          if (state.down.has(id)) setTimeout(() => fn('CHANNEL_ERROR'), 10)
          else { members.set(id, own); setTimeout(() => { fn('SUBSCRIBED'); sync() }, 10) }
        },
        track: async () => {},
        presenceState: () => Object.fromEntries([...members.keys()].map(k => [k, []])),
        async send(packet: Packet) {
          if (members.get(id) !== own) throw Error('would fall back to HTTP')
          state.log.push([id, packet])
          for (const [k, m] of members) if (k !== id) for (const [kind, event, fn] of m.on)
            if (kind === 'broadcast' && event === packet.event) fn({ payload: structuredClone(packet.payload) })
        },
      }
      return channel
    },
    async removeChannel({ id, own }: { id: string, own: unknown }) { if (members.get(id) === own) { members.delete(id); sync() } },
  }
  return { ...state, supabase }
})
vi.mock('./client', () => ({ getSupabase: async () => server.supabase }))

const cut = (id: string) => { const m = server.members.get(id)!; server.down.add(id); server.members.delete(id); m.status('CHANNEL_ERROR') }

let peers: Peer[] = []
let reachable = true, silent = false
class Line {
  onopen = () => {}; onclose = () => {}; onmessage = (_: { data: unknown }) => {}
  bufferedAmount = 0; other: Line | null = null
  constructor(public options: RTCDataChannelInit) {}
  send(data: string) { if (!silent) this.other?.onmessage({ data }) }
}
class Peer {
  signalingState = 'stable'; iceGatheringState = 'complete'; connectionState = 'new'
  localDescription: { sdp: string } | null = null
  onconnectionstatechange = () => {}; onicegatheringstatechange = () => {}
  line!: Line; n = peers.push(this) - 1; closed = false
  constructor(public config: RTCConfiguration) {}
  createDataChannel(_: string, options: RTCDataChannelInit) { return this.line = new Line(options) }
  async setLocalDescription() { this.localDescription = { sdp: String(this.n) }; if (this.signalingState === 'stable') this.signalingState = 'have-local-offer' }
  async setRemoteDescription({ type, sdp }: { type: string, sdp: string }) {
    if (!/^\d+$/.test(sdp)) throw Error('bad sdp')
    this.signalingState = type === 'offer' ? 'have-remote-offer' : 'stable'
    const other = peers[+sdp]
    if (type !== 'answer' || !reachable) return
    this.line.other = other.line
    other.line.other = this.line
    setTimeout(() => { this.line.onopen(); other.line.onopen() }, 20)
  }
  close() { this.closed = true; const o = this.line.other; this.line.other = null; if (o) { o.other = null; if (!silent) setTimeout(() => o.onclose(), 5) } }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('RTCPeerConnection', Peer)
  peers = []
  reachable = true
  silent = false
  server.log.length = server.opened.length = 0
  server.down.clear()
  server.members.clear()
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

function join(id: 'host' | 'guest', direct = true, fast = false) {
  const got: unknown[] = [], seen: (string | null)[] = [], weak: boolean[] = []
  const line = connect('r', id, { onMessage: m => got.push(m), onPeer: p => seen.push(p), onWeak: w => weak.push(w) },
    { fast, direct: direct ? { host: id === 'host' } : undefined })
  return { ...line, got, seen, weak }
}
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms)
const count = (event: string) => server.log.filter(([, p]) => p.event === event).length

it('arkadaş odasında oyun mesajı doğrudan yoldan gider, tek STUN sunucusu kullanılır', async () => {
  const host = join('host', true, true), guest = join('guest', true, true)
  await wait(1000)
  expect(host.pace()).toBe(directPace)
  const relayed = count('game')
  host.send({ n: 1 })
  guest.send({ n: 2 })
  expect(guest.got).toEqual([{ n: 1 }])
  expect(host.got).toEqual([{ n: 2 }])
  expect(count('game')).toBe(relayed)
  // The whole introduction: the guest's greeting, one offer, one answer.
  expect(server.log.map(([id, p]) => id + ':' + p.payload.kind)).toEqual(['guest:hi', 'host:offer', 'guest:answer'])
  expect(peers).toHaveLength(2)
  for (const p of peers) {
    expect(p.config.iceServers).toEqual([{ urls: stun }])
    expect(p.line.options).toMatchObject({ negotiated: true, ordered: false, maxRetransmits: 0 })
  }
  host.close()
  guest.close()
})

it('sıra tabanlı oyunda kanal güvenilirdir', async () => {
  const host = join('host'), guest = join('guest')
  await wait(1000)
  expect(peers[0].line.options).toEqual({ negotiated: true, id: 0, ordered: true })
  host.close()
  guest.close()
})

it('hızlı eşleşmede hiçbir tanışma mesajı gitmez, gelen teklif yanıtlanmaz', async () => {
  const host = join('host', false, true), guest = join('guest', false, true)
  await wait(500)
  // A rival that breaks the rule sends an offer anyway.
  const rogue = server.supabase.channel('', { config: { presence: { key: 'rogue' } } })
  rogue.subscribe(() => {})
  await rogue.send({ type: 'broadcast', event: 'rtc', payload: { kind: 'offer', ...{ id: 'x', sdp: '0' } } })
  server.log.length = 0
  await server.supabase.removeChannel(rogue)
  await wait(60000)
  host.send({ n: 1 })
  expect(guest.got).toEqual([{ n: 1 }])
  expect(count('rtc')).toBe(0)
  expect(peers).toHaveLength(0)
  host.close()
  guest.close()
})

it('hiç kurulamazsa oyun sunucudan sürer, denemeler seyrekleşir', async () => {
  reachable = false
  const host = join('host'), guest = join('guest')
  await wait(1000)
  host.send({ n: 1 })
  expect(guest.got).toEqual([{ n: 1 }])
  expect(host.pace()).toBe(relayPace)
  await wait(600000)
  const offers = server.log.filter(([, p]) => p.payload.kind === 'offer').length
  expect(offers).toBeGreaterThan(3)
  expect(offers).toBeLessThan(14)
  host.close()
  guest.close()
  const total = peers.length
  await wait(300000)
  expect(peers).toHaveLength(total)
  expect(peers.every(p => p.closed)).toBe(true)
})

it('susan yoldan sunucuya döner, son mesajı yineler ve sonra yeniden dener', async () => {
  const host = join('host'), guest = join('guest')
  await wait(1000)
  silent = true
  host.send({ n: 7 })
  expect(guest.got).toEqual([])
  await wait(4600)
  expect(guest.got).toContainEqual({ n: 7 })
  host.send({ n: 8 })
  expect(guest.got.at(-1)).toEqual({ n: 8 })
  expect(guest.seen).toEqual(['host'])
  silent = false
  await wait(40000)
  const relayed = count('game')
  host.send({ n: 9 })
  expect(guest.got.at(-1)).toEqual({ n: 9 })
  expect(count('game')).toBe(relayed)
  host.close()
  guest.close()
})

it('aksiyon oyununda sessizlik en geç 1,25 saniyede yakalanır', async () => {
  const host = join('host', true, true), guest = join('guest', true, true)
  await wait(1000)
  silent = true
  await wait(1300)
  expect([host.pace(), guest.pace()]).toEqual([relayPace, relayPace])
  host.send({ n: 1 })
  expect(guest.got).toEqual([{ n: 1 }])
  host.close()
  guest.close()
})

it('doğrudan yol açıkken sunucu bağlantısı kopsa da rakip gitmiş sayılmaz', async () => {
  const host = join('host'), guest = join('guest')
  await wait(1000)
  cut('host')
  await wait(3000)
  host.send({ n: 1 })
  expect(guest.got).toEqual([{ n: 1 }])
  expect(host.seen).toEqual(['guest'])
  expect(host.weak).toEqual([])
  host.close()
  guest.close()
})

it('sunucu kesince yavaşlar, uyarır, artan aralıkla döner ve HTTP yoluna düşmez', async () => {
  const host = join('host', false, true), guest = join('guest', false, true)
  await wait(500)
  server.opened.length = 0
  cut('host')
  await wait(300)
  expect(host.weak).toEqual([true])
  expect(host.pace()).toBe(relayPace * 2)
  // A frame that cannot be sent is dropped; the fake channel throws if one is tried.
  host.send({ n: 1 })
  await wait(30000)
  const gaps = server.opened.slice(1).map((t, i) => t - server.opened[i])
  expect(gaps.length).toBeGreaterThan(3)
  expect(gaps.length).toBeLessThan(10)
  expect(gaps.at(-1)!).toBeGreaterThan(gaps[0])
  expect(Math.max(...gaps)).toBeLessThanOrEqual(8300)
  server.down.clear()
  await wait(9000)
  host.send({ n: 2 })
  expect(guest.got).toEqual([{ n: 2 }])
  await wait(20000)
  expect(host.pace()).toBe(relayPace)
  host.close()
  guest.close()
})

it('sıra tabanlı oyunda kopukken yapılan hamle dönüşte ulaşır', async () => {
  const host = join('host', false), guest = join('guest', false)
  await wait(500)
  cut('host')
  host.send({ n: 1 })
  host.send({ n: 2 })
  server.down.clear()
  await wait(1500)
  expect(guest.got).toEqual([{ n: 2 }])
  host.close()
  guest.close()
})

it('yeniden yüklenen konuk eski yolu bırakıp yenisini kurar', async () => {
  const host = join('host'), guest = join('guest')
  await wait(3000)
  guest.close()
  await wait(300)
  const back = join('guest')
  await wait(1500)
  host.send({ n: 1 })
  expect(back.got).toEqual([{ n: 1 }])
  expect(host.pace()).toBe(directPace)
  host.close()
  back.close()
})

it('doğrudan gelen bozuk, dev ya da aşırı sık mesaj oyuna ulaşmaz', async () => {
  const host = join('host', true, true), guest = join('guest', true, true)
  await wait(1000)
  const raw = (data: unknown) => peers[0].line.onmessage({ data })
  for (const data of ['{', '5', 'null', '"x"', new ArrayBuffer(4), JSON.stringify({ x: 'a'.repeat(40000) })]) raw(data)
  expect(host.got).toEqual([])
  for (let i = 0; i < 400; i++) raw('{"n":1}')
  expect(host.got.length).toBeLessThanOrEqual(200)
  const made = peers.length
  await wait(300000)
  expect(host.pace()).toBe(relayPace)
  // The host never opens a direct path again.
  expect(peers).toHaveLength(made)
  host.close()
  guest.close()
})

it('bozuk tanışma mesajı yoksayılır', async () => {
  const guest = join('guest')
  await wait(100)
  const hear = server.members.get('guest')!.on.find(([, event]) => event === 'rtc')![2]
  for (const payload of [null, 5, {}, { kind: 'offer' }, { kind: 'offer', id: 5, sdp: '0' }, { kind: 'offer', id: 'a', sdp: 'x'.repeat(40000) }, { kind: 'answer', id: 'a', sdp: '0' }])
    hear({ payload })
  expect(peers).toHaveLength(0)
  hear({ payload: { kind: 'offer', id: 'a', sdp: 'nonsense' } })
  await wait(50)
  expect(peers[0].closed).toBe(true)
  expect(count('rtc')).toBe(1)
  guest.close()
})

import { getSettings } from '../../shared/settings'

let context: AudioContext | undefined
let wind: GainNode | undefined

function audio() {
  if (!getSettings().sound || typeof AudioContext === 'undefined') return
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume().catch(() => {})
  return context
}

function tone(ctx: AudioContext, from: number, to: number, at: number, length: number,
  type: OscillatorType = 'sine', volume = .08) {
  const osc = ctx.createOscillator(), gain = ctx.createGain(), start = ctx.currentTime + at
  osc.type = type
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(to, start + length)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + .02)
  gain.gain.exponentialRampToValueAtTime(.001, start + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(start + length + .02)
}

export function whistle() {
  const ctx = audio()
  if (ctx) tone(ctx, 520, 1250, 0, .5, 'triangle', .05)
}

export function chime(strong: boolean) {
  const ctx = audio()
  if (ctx) (strong ? [784, 988, 1319] : [659, 784]).forEach((f, i) => tone(ctx, f, f, i * .08, .5))
}

export function thud() {
  const ctx = audio()
  if (ctx) tone(ctx, 150, 60, 0, .22, 'triangle', .1)
}

// Breathy slides for the ney, plucked notes above them for the kanun.
export function melody() {
  const ctx = audio()
  if (!ctx) return
  const notes = [440, 466, 554, 587, 659, 587, 554, 587, 880]
  notes.forEach((f, i) => tone(ctx, f * .985, f, i * .28, i === 8 ? 1.4 : .4, 'sine', .07))
  notes.forEach((f, i) => tone(ctx, f * 2, f * 2, i * .28 + .14, .18, 'triangle', .025))
}

export function breezeSound(strength: number) {
  const ctx = audio()
  if (!ctx) return stopBreeze()
  if (!wind) {
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
    source.buffer = noise
    source.loop = true
    filter.type = 'lowpass'
    filter.frequency.value = 420
    wind = ctx.createGain()
    wind.gain.value = 0
    source.connect(filter).connect(wind).connect(ctx.destination)
    source.start()
  }
  wind.gain.setTargetAtTime(.004 + Math.abs(strength) * .025, ctx.currentTime, .6)
}

export function stopBreeze() {
  if (context && wind) wind.gain.setTargetAtTime(0, context.currentTime, .1)
}

import { getSettings } from '../../shared/settings'
import type { Side } from './rules'

let context: AudioContext | undefined
let wind: GainNode | undefined
let crickets: number | undefined
let noise: AudioBuffer | undefined

function audio() {
  if (!getSettings().sound || typeof AudioContext === 'undefined') return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => {})
    return context
  } catch { return }
}

function tone(ctx: AudioContext, from: number, to: number, at: number, length: number,
  volume: number, attack = .008, type: OscillatorType = 'sine') {
  const osc = ctx.createOscillator(), gain = ctx.createGain(), start = ctx.currentTime + at
  osc.type = type
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(to, start + Math.min(length, attack * 2))
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + attack)
  gain.gain.exponentialRampToValueAtTime(.0001, start + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(start + length + .02)
}

function air(ctx: AudioContext, from: number, to: number, at: number, length: number, volume: number) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
  const gain = ctx.createGain(), start = ctx.currentTime + at
  source.buffer = noise
  source.loop = true
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(from, start)
  filter.frequency.exponentialRampToValueAtTime(to, start + length)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + length * .27)
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start(start)
  if (length) {
    gain.gain.exponentialRampToValueAtTime(.0001, start + length)
    source.stop(start + length)
  }
  return gain
}

function pluck(ctx: AudioContext, f: number, at: number, volume: number) {
  tone(ctx, f * 1.015, f, at, .78, volume, .004, 'triangle')
  tone(ctx, f * 2.006, f * 2.006, at + .01, .42, volume * .32)
  tone(ctx, f, f, at + .16, .45, volume * .17)
}

export function turnSound(side: Side) {
  const ctx = audio()
  if (!ctx) return
  pluck(ctx, side ? 330 : 294, 0, .055)
  pluck(ctx, side ? 494 : 440, .12, .045)
}

export function whistle() {
  const ctx = audio()
  if (!ctx) return
  air(ctx, 270, 2400, 0, .54, .15)
  tone(ctx, 380, 990, .04, .66, .033, .15)
}

export function chime(strong: boolean) {
  const ctx = audio()
  if (!ctx) return
  if (strong) {
    tone(ctx, 170, 58, 0, .43, .14, .04)
    air(ctx, 3200, 600, 0, .3, .14)
  }
  ;(strong ? [587, 740, 880, 1175, 1760] : [659, 880]).forEach((f, i) => pluck(ctx, f, i * .065, .066))
}

export function thud() {
  const ctx = audio()
  if (!ctx) return
  air(ctx, 920, 160, 0, .25, .13)
  tone(ctx, 170, 58, 0, .32, .11, .04, 'triangle')
}

export function melody() {
  const ctx = audio()
  if (!ctx) return
  if (wind) wind.gain.setTargetAtTime(0, ctx.currentTime, .15)
  window.clearInterval(crickets)
  const notes = [440, 466, 554, 587, 659, 698, 659, 587, 554, 466, 440]
  notes.forEach((f, i) => {
    const at = i * .25, len = i === notes.length - 1 ? 1.6 : .53
    tone(ctx, f * .964, f, at, len, .09, .072)
    tone(ctx, f * 1.95, f * 2, at, len, .015, .072)
    air(ctx, f * 3, f * 2, at, len, .024)
    pluck(ctx, f * 2, at + .125, .034)
    if (i % 2 === 0) pluck(ctx, i % 4 ? 220 : 147, at, .064)
  })
}

export function breezeSound(strength: number) {
  const ctx = audio()
  if (!ctx) return
  if (!wind) {
    wind = air(ctx, 360, 360, 0, 0, 0)
    crickets = window.setInterval(() => {
      if (!getSettings().sound || document.hidden) return
      const pitch = 3400 + Math.random() * 420
      for (let i = 0; i < 3; i++) tone(ctx, pitch, pitch + 130, i * .105, .086, .004, .025)
    }, 3900)
  }
  wind.gain.setTargetAtTime(.013 + Math.abs(strength) * .038, ctx.currentTime, .6)
}

export function silence() {
  window.clearInterval(crickets)
  wind = undefined
  void context?.close().catch(() => {})
  context = undefined
}

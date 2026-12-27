import { audio } from '../shared/audio'
import { getSettings } from '../shared/settings'
import { hash, seeded, type Random } from '../shared/seed'

// A small pit orchestra: plucked notes over a slow bass. Each game seeds its own tune and
// each act adds a little. Notes are scheduled just ahead of time and never loop audibly.
const scale = [0, 3, 5, 7, 10, 12, 15, 17]
const steps = [0, 5, -4, 3]
let out: GainNode | undefined
let timer = 0
let tune: { random: Random, root: number, beat: number, at: number, step: number, act: number, motif: number[] } | null = null

function pluck(ctx: AudioContext, midi: number, at: number, loud: number, long: number, type: OscillatorType) {
  const osc = ctx.createOscillator(), gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = 440 * 2 ** ((midi - 69) / 12)
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(loud, at + .012)
  gain.gain.exponentialRampToValueAtTime(.0004, at + long)
  osc.connect(gain).connect(out!)
  osc.start(at)
  osc.stop(at + long + .02)
}

function open(context: AudioContext) {
  out = context.createGain()
  out.gain.value = .8
  out.connect(context.destination)
}

function schedule() {
  if (!tune || document.hidden || !getSettings().music) return
  const context = audio()
  if (context?.state !== 'running') return
  // The context is replaced when a call has left the old one stuck; its clock starts over.
  if (out?.context !== context) {
    open(context)
    tune.at = 0
  }
  // After a pause or a hidden tab, start again from now instead of catching up.
  if (tune.at < context.currentTime) tune.at = context.currentTime + .08
  while (tune.at < context.currentTime + .5) {
    const { step, random, root, beat, motif, act } = tune
    const bar = Math.floor(step / 8), chord = steps[bar % 4], pulse = step % 8
    if (pulse === 0) pluck(context, root - 24 + chord, tune.at, .11, 2.4, 'triangle')
    if (pulse === 4 && act > 1) pluck(context, root - 17 + chord, tune.at, .06, 1.2, 'triangle')
    if (motif[pulse] >= 0 && random() < .62 + Math.min(act, 5) * .06)
      pluck(context, root + chord + scale[motif[pulse]], tune.at, .035, .7, 'sine')
    if (act > 2 && pulse % 2) pluck(context, root + 12 + chord + scale[Math.floor(random() * 5)], tune.at, .012, .3, 'sine')
    if (step % 32 === 31) motif[Math.floor(random() * 8)] = Math.floor(random() * 9) - 1
    tune.at += beat
    tune.step++
  }
}

export function playMusic(name: string) {
  stopMusic()
  const context = audio()
  if (!context) return
  try {
    void context.resume().catch(() => {})
    out?.disconnect()
    open(context)
    const random = seeded(hash(name))
    tune = {
      random, root: 57 + Math.floor(random() * 7), beat: .25 + random() * .09, at: context.currentTime + .15, step: 0, act: 1,
      motif: Array.from({ length: 8 }, (_, i) => i % 3 && random() < .45 ? -1 : Math.floor(random() * 7)),
    }
    timer = window.setInterval(schedule, 180)
  } catch { /* Audio may be unavailable in restricted contexts. */ }
}
export function musicAct(act: number) { if (tune) tune.act = act }
export function stopMusic() {
  clearInterval(timer)
  tune = null
  if (out) out.gain.setTargetAtTime(0, out.context.currentTime, .15)
}

import { getSettings } from './settings'

const notes = {
  start: [392, 523, 784],
  hit: [880],
  error: [165, 98],
  score: [659, 988],
  end: [392, 330, 262],
  record: [523, 659, 784, 1047, 1319],
}
let context: AudioContext | undefined

export function sound(effect: keyof typeof notes) {
  if (!getSettings().sound || typeof AudioContext === 'undefined') return
  try {
    const ctx = context ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    notes[effect].forEach((frequency, i) => {
      const start = ctx.currentTime + i * 0.09
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = frequency
      osc.type = effect === 'error' ? 'triangle' : 'sine'
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.09, start + 0.005)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.17)
    })
  } catch { /* Audio may be unavailable in restricted contexts. */ }
}

export function vibrate(event: 'hit' | 'error') {
  if (!getSettings().vibration || typeof navigator === 'undefined') return
  try { navigator.vibrate?.(event === 'hit' ? 15 : 55) }
  catch { /* Device policy may block vibration. */ }
}

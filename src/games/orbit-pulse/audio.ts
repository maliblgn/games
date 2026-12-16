export function createSound() {
  let audio: AudioContext | undefined
  const notes = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]

  function tone(frequency: number, end: number, duration: number, volume: number) {
    if (!audio || audio.state === 'closed') return
    const now = audio.currentTime
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    oscillator.frequency.setValueAtTime(frequency, now)
    oscillator.frequency.exponentialRampToValueAtTime(end, now + duration)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(volume, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start()
    oscillator.stop(now + duration)
  }

  return {
    enable() {
      if (!window.AudioContext) return
      audio ??= new AudioContext()
      void audio.resume().catch(() => {})
    },
    jump(index: number) {
      const hz = 261.63 * 2 ** (notes[index % notes.length] / 12)
      tone(hz, hz, 0.38, 0.16)
    },
    chime() {
      tone(1046, 1046, 0.6, 0.09)
      tone(1568, 1568, 0.85, 0.06)
    },
    crash() { tone(145, 32, 0.48, 0.32) },
    close() {
      void audio?.close()
      audio = undefined
    },
  }
}

// One audio context for effects and music. iOS starts it only inside a touch, parks it as
// "interrupted" after a call or a lock, and sometimes never brings that one back.
let context: AudioContext | undefined
let asked = 0

export function audio() {
  if (typeof AudioContext === 'undefined') return
  try { return context ??= new AudioContext() }
  catch { /* Audio may be unavailable in restricted contexts. */ }
}

const resume = () => context!.resume().then(() => { asked = 0 }, () => {})

export function touchAudio() {
  if (!context || context.state === 'running' || document.hidden) return
  if (asked && performance.now() - asked > 1500) {
    void context.close().catch(() => {})
    context = undefined
    asked = 0
    if (!audio()) return
  }
  asked ||= performance.now()
  void resume()
}

export function watchAudio() {
  for (const type of ['touchend', 'click', 'keydown'] as const) window.addEventListener(type, touchAudio, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => {
    if (!context) return
    if (document.hidden) void context.suspend().catch(() => {})
    else void resume()
  })
}

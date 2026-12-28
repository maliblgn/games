// Something repeated while the page is in front of a person: silent in a hidden tab and without
// a connection, and made up for as soon as either ends.
export function createPulse(run: () => void, every: number) {
  let last = -Infinity
  let timer: ReturnType<typeof setTimeout> | undefined
  const awake = () => !document.hidden && navigator.onLine !== false

  function beat() {
    clearTimeout(timer)
    if (!awake()) { last = -Infinity; return }
    last = Date.now()
    timer = setTimeout(beat, every)
    run()
  }
  function check() {
    clearTimeout(timer)
    if (!awake()) return
    const wait = last + every - Date.now()
    if (wait <= 0) beat()
    else timer = setTimeout(beat, wait)
  }
  document.addEventListener('visibilitychange', check)
  window.addEventListener('online', check)
  return {
    beat,
    stop() {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', check)
    },
  }
}

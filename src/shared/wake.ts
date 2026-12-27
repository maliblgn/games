import { useEffect } from 'react'

type Screen = { navigator: Pick<Navigator, 'wakeLock'>, document: Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'> }

// Keeps the screen lit until released. The system drops the lock when the page is hidden.
export function keepAwake({ navigator, document }: Screen = window) {
  let lock: WakeLockSentinel | undefined
  let over = false
  async function ask() {
    if (over || document.hidden || lock && !lock.released) return
    try {
      const fresh = await navigator.wakeLock?.request('screen')
      if (over) await fresh?.release()
      else lock = fresh
    } catch { /* Low battery or an old browser: the game runs all the same. */ }
  }
  void ask()
  document.addEventListener('visibilitychange', ask)
  return () => {
    over = true
    document.removeEventListener('visibilitychange', ask)
    lock?.release().catch(() => {})
  }
}

export function useAwake(active: boolean) {
  useEffect(() => active ? keepAwake() : undefined, [active])
}

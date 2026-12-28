import { useEffect, useRef } from 'react'

// The phone's back button and edge swipe can only be heard by losing a history entry.
// While something wants to be asked first (a running game, an open sheet) one extra entry
// stands guard on top of the page. Going back drops the guard and the top layer answers.
// `trail` is what lies behind an entry, so going home goes back instead of piling up.
type Spot = { trail: string[], guard?: boolean }
type Layer = { back: () => void, armed: boolean }
type Host = Pick<Window, 'history' | 'location' | 'navigator' | 'addEventListener' | 'performance'>

export function createBack(w: Host) {
  const layers: Layer[] = []
  const stamp = (spot: Spot) => { w.history.replaceState(spot, ''); return spot }
  const read = (): Spot | null => Array.isArray(w.history.state?.trail) ? w.history.state : null
  let here = read() ?? stamp({ trail: [] })
  let hash = w.location.hash
  let moving = -Infinity
  let replacing = false
  let next: string | null = null

  // Browsers skip an entry that was covered without a touch, so the guard waits for one.
  function arm() {
    if (here.guard || !layers.some(layer => layer.armed)) return
    const touch = w.navigator.userActivation
    if (touch && !touch.isActive) return
    here = { trail: [...here.trail, hash], guard: true }
    w.history.pushState(here, '')
  }

  function replace(to: string) {
    if (to === hash) return
    replacing = true
    w.location.replace(to)
  }

  function moved() {
    const before = here, from = hash
    const spot = read()
    hash = w.location.hash
    here = spot ?? stamp({ trail: replacing ? before.trail : [...before.trail, from] })
    replacing = false
    const own = w.performance.now() - moving < 600
    moving = -Infinity
    if (next) {
      const to = next
      next = null
      return replace(to)
    }
    const dropped = before.guard && !here.guard && hash === from && here.trail.length === before.trail.length - 1
    if (own || !dropped) return
    const top = layers.at(-1)
    // Nobody is asking any more: the press was meant for the page itself.
    if (top) top.back()
    else w.history.back()
  }

  // Leaves for a page, going back to it when it is already behind this one.
  function leave(to: string) {
    // A second tap while the first is still travelling would leave the site.
    if (w.performance.now() - moving < 600) return
    const at = here.trail.lastIndexOf(to)
    if (at < 0 && !here.guard) return replace(to)
    moving = w.performance.now()
    if (at < 0) next = to
    w.history.go(at < 0 ? -1 : at - here.trail.length)
  }

  function intercept(back: () => void, armed = true) {
    const layer = { back, armed }
    layers.push(layer)
    arm()
    return () => { layers.splice(layers.indexOf(layer), 1) }
  }

  w.addEventListener('popstate', moved)
  // Some browsers change the hash without a popstate.
  w.addEventListener('hashchange', () => { if (!read() || w.location.hash !== hash) moved() })
  for (const type of ['pointerup', 'touchend', 'keydown'] as const) w.addEventListener(type, arm, { capture: true, passive: true })
  w.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (!(event.target instanceof Element) || !event.target.closest('a[href="#/"]')) return
    event.preventDefault()
    leave('#/')
  })
  return { intercept, leave }
}

if (typeof window !== 'undefined' && !location.hash) history.replaceState(null, '', '#/')
const back = typeof window === 'undefined' ? null! : createBack(window)
export const leave = (to: string) => back.leave(to)

// `armed` false keeps listening without adding a guard: a paused game lets go of the next press.
export function useBack(onBack: () => void, armed = true, active = true) {
  const latest = useRef(onBack)
  latest.current = onBack
  useEffect(() => active ? back.intercept(() => latest.current(), armed) : undefined, [armed, active])
}

// Escape leaves the page, unless it is closing a sheet on top of it.
export function useEscape(to: string) {
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !document.querySelector('dialog[open]')) leave(to) }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [to])
}

export function openDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return
  dialog.showModal()
  // Chrome closes a dialog on back by itself.
  if ('CloseWatcher' in window) return
  const release = back.intercept(() => dialog.close())
  const removed = new MutationObserver(() => { if (!dialog.isConnected) done() })
  const done = () => { release(); removed.disconnect() }
  dialog.addEventListener('close', done, { once: true })
  removed.observe(document.getElementById('root')!, { childList: true, subtree: true })
}

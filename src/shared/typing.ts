// Safari never resizes the page for its keyboard and ignores `interactive-widget`, so the page
// is told instead: while a field is being typed in, `data-typing` is on the root and
// --seen / --seen-top describe the part of the screen the keyboard leaves free.
export const isCovered = (full: number, seen: number, scale = 1) => Math.abs(scale - 1) < .05 && full - seen > 120

export function watchKeyboard() {
  const view = window.visualViewport
  if (!view || !matchMedia('(any-pointer:coarse)').matches) return
  const root = document.documentElement
  let full = 0, width = 0, shown = false
  const field = () => document.activeElement?.matches('input:not([type=checkbox]),textarea') ? document.activeElement : null

  function fit() {
    // Some in-app browsers shrink the whole page, so the height before typing is remembered.
    if (width !== root.clientWidth) { width = root.clientWidth; full = 0 }
    full = Math.max(full, root.clientHeight)
    const target = field()
    const open = !!target && isCovered(full, view!.height, view!.scale)
    root.toggleAttribute('data-typing', open)
    if (open) {
      root.style.setProperty('--seen', view!.height + 'px')
      root.style.setProperty('--seen-top', view!.offsetTop + 'px')
      if (!shown) requestAnimationFrame(() => (target.closest('.feedback') ?? target).scrollIntoView({ block: 'nearest' }))
    }
    shown = open
  }
  view.addEventListener('resize', fit)
  view.addEventListener('scroll', () => { if (shown) fit() })
  document.addEventListener('focusin', fit)
  // Moving from one field to the next blurs first; look again once the new one has focus.
  document.addEventListener('focusout', () => setTimeout(fit, 80))
  fit()
}

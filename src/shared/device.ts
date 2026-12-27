export const isTouch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches

// Desktop browsers have the function but nothing to shake; iOS has neither.
export const canVibrate = () => typeof navigator.vibrate === 'function' && matchMedia('(any-pointer:coarse)').matches

// In-app browsers often have no clipboard object at all.
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch { /* Fall through to the old way. */ }
  const area = document.createElement('textarea')
  area.value = text
  area.readOnly = true
  area.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'
  document.body.append(area)
  area.select()
  area.setSelectionRange(0, text.length)
  try { return document.execCommand('copy') }
  catch { return false }
  finally { area.remove() }
}

type Ask = Event & { prompt: () => Promise<unknown> }
let ask: Ask | null = null
export function watchInstall() {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    ask = event as Ask
  })
  window.addEventListener('appinstalled', () => { ask = null })
}
export const installPrompt = () => ask

// 'ask': the browser can install by itself. 'share': iOS, by hand from the share sheet.
export function installWay({ ua, touches, standalone, prompt }: { ua: string, touches: number, standalone: boolean, prompt: boolean }) {
  if (standalone || /FBA[NV]|FB_IAB|Instagram|WhatsApp|Line\/|Twitter|TikTok|musical_ly|Snapchat|GSA\/|; wv\)/i.test(ua)) return null
  if (prompt) return 'ask'
  const ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && touches > 1
  // An in-app view on iOS leaves Safari out of its name; it has no way to the home screen.
  return ios && /Safari\//.test(ua) ? 'share' : null
}
export const currentWay = () => installWay({
  ua: navigator.userAgent, touches: navigator.maxTouchPoints, prompt: !!ask && isTouch(),
  standalone: matchMedia('(display-mode:standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
})

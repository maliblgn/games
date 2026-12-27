import { db } from '../online/client'

const told = new Set<string>()

// Ten seconds of frames, once per place and visit. Only rounded totals leave the device; see the
// privacy note. A gap means the page was hidden or a dialog stopped it, and says nothing about speed.
export function tellSpeed(place: string, quality: () => number) {
  if (told.has(place)) return () => {}
  let frames = 0, spent = 0, last = 0, wait = 2000
  let frame = requestAnimationFrame(function tick(now) {
    const gap = last ? now - last : 0
    last = now
    if (gap > 500) wait = 1000
    else if (wait > 0) wait -= gap
    else { frames++; spent += gap }
    if (spent < 10_000) { frame = requestAnimationFrame(tick); return }
    told.add(place)
    const paint = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0
    void db(supabase => supabase.rpc('log_perf', { p_place: place, p_fps: Math.round(frames * 1000 / spent), p_load: Math.round(paint), p_quality: quality() })).then(() => {}, () => {})
  })
  return () => cancelAnimationFrame(frame)
}

// Runs in a headed Playwright window against `vite preview` and returns plain numbers. Open the preview
// first to measure another port than 5201, and add #load-only to the address to skip frame rates.
// Compare runs only on the same machine: frame rates depend on the screen and the graphics card.
async (page) => {
  const base = page.url().startsWith('http://localhost:') ? new URL('/', page.url()).href : 'http://localhost:5201/'
  const loadOnly = page.url().endsWith('#load-only')
  const browser = page.context().browser()
  const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }
  const middle = list => [...list].sort((a, b) => a - b)[list.length >> 1]
  const result = { load: {}, fps: {} }
  // The server is faked, so a run needs no account and never touches the real one.
  const user = { id: 'measure', aud: 'authenticated', role: 'authenticated', email: 'ada@example.test', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
  async function visitor(signedIn) {
    const context = await browser.newContext({ ...phone, serviceWorkers: 'block' })
    await context.route('https://*.supabase.co/**', route => {
      const url = route.request().url()
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      const body = url.includes('/rest/v1/profiles') ? [{ id: user.id, username: 'ada', avatar: 'cat-rose' }] : {}
      return route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify(body) })
    })
    if (signedIn) await context.addInitScript(user => localStorage.setItem('sb-wisjoyribpyzzbbvjjxg-auth-token', JSON.stringify(
      { access_token: 'aaa.bbb.ccc', token_type: 'bearer', expires_in: 36000, expires_at: Math.floor(Date.now() / 1000) + 36000, refresh_token: 'r', user })), user)
    return context
  }
  // Pages left open by an earlier run keep drawing and share the graphics card with this one.
  const open = browser.contexts().filter(c => c !== page.context())
  if (open.length) throw new Error('close these first: ' + open.flatMap(c => c.pages().map(p => p.url())).join(', '))
  await page.goto('about:blank')

  // The hub of a signed-in player, and the account form a first visitor lands on.
  for (const [screen, signedIn, shown] of [['hub', true, '.hub .bill h2'], ['signin', false, '.gate form']]) {
    const loads = []
    for (let i = 0; i < 5; i++) {
      const context = await visitor(signedIn)
      const p = await context.newPage()
      const cdp = await context.newCDPSession(p)
      await cdp.send('Network.enable')
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200e3, uploadThroughput: 90e3 })
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      await p.addInitScript(() => {
        window.seen = { lcp: 0, long: [] }
        new PerformanceObserver(l => l.getEntries().forEach(e => { seen.lcp = e.startTime })).observe({ type: 'largest-contentful-paint', buffered: true })
        new PerformanceObserver(l => l.getEntries().forEach(e => seen.long.push(e.duration))).observe({ type: 'longtask', buffered: true })
      })
      await p.goto(base)
      await p.locator(shown).waitFor()
      const ready = await p.evaluate(() => performance.now())
      await p.waitForTimeout(3000)
      loads.push(await p.evaluate(ready => ({ ready, fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime,
        lcp: seen.lcp, longest: Math.max(0, ...seen.long), blocked: seen.long.reduce((a, b) => a + b, 0), nodes: document.querySelectorAll('*').length }), ready))
      await context.close()
    }
    result.load[screen] = Object.fromEntries(Object.keys(loads[0]).map(key => [key, Math.round(middle(loads.map(l => l[key])))]))
  }
  if (loadOnly) return result

  const context = await visitor(true)
  const p = await context.newPage()
  const cdp = await context.newCDPSession(p)
  await p.goto(base)
  await p.locator('.hub .bill h2').waitFor()
  await p.bringToFront()
  const games = await p.evaluate(() => [...document.querySelectorAll('[data-game]')].map(a => a.dataset.game))
  const measure = () => p.evaluate(() => new Promise(done => {
    const gaps = []
    let start = performance.now(), last = start
    const tick = now => {
      gaps.push(now - last)
      last = now
      if (now - start < 1100) return requestAnimationFrame(tick)
      gaps.sort((a, b) => a - b)
      done([Math.round(gaps.length * 1000 / (now - start)), Math.round(gaps[Math.floor(gaps.length * .95)])])
    }
    requestAnimationFrame(tick)
  }))
  await p.waitForTimeout(1200)
  result.fps.hub = await measure()
  for (const game of games) {
    await p.evaluate(game => { location.hash = '/' + game }, game)
    try {
      await p.locator('.menu').waitFor({ timeout: 8000 })
      await p.waitForTimeout(500)
      await p.keyboard.press('Enter')
      await p.waitForTimeout(1300)
      const fast = await measure()
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      const slow = await measure()
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
      result.fps[game] = [...fast, ...slow]
    } catch (error) { result.fps[game] = error.message.split('\n')[0] }
    await p.evaluate(() => { location.hash = '/' })
    await p.locator('.hub .bill h2').waitFor()
  }
  // The ceiling for this window: one small box that moves every frame.
  await p.evaluate(() => {
    document.body.innerHTML = '<div style="width:40px;height:40px;background:red"></div>'
    let n = 0
    const box = document.body.firstChild
    const move = () => { box.style.transform = `translateX(${n++ % 200}px)`; requestAnimationFrame(move) }
    move()
  })
  result.fps.ceiling = await measure()
  await context.close()
  return result
}

// Stands in for a weak phone graphics card: Chrome draws everything in software, and the time its
// graphics process spends is divided by the frames shown. Run it like measure.js, against the same preview.
// The numbers are not phone numbers. Use them to compare games, or one game before and after a change.
async (page) => {
  const base = 'http://localhost:5201/'
  const only = []
  const lanes = 2
  // A ninth of the phone's pixels. At full size software falls so far behind that waiting frames
  // pile up and are charged to the wrong moment.
  const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' }
  const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-gpu-rasterization']
  const type = page.context().browser().browserType()
  const result = {}

  async function lane(queue) {
    const browser = await type.launch({ channel: 'chrome', headless: true, args })
    const root = await browser.newBrowserCDPSession()
    const { gpu } = await root.send('SystemInfo.getInfo')
    if (!gpu.auxAttributes.glRenderer.includes('SwiftShader')) throw new Error('not drawing in software: ' + gpu.auxAttributes.glRenderer)
    const spent = async () => (await root.send('SystemInfo.getProcessInfo')).processInfo.find(p => p.type === 'GPU').cpuTime * 1000

    async function measure(p) {
      const before = await spent()
      const [frames, time] = await p.evaluate(() => new Promise(done => {
        const start = performance.now()
        let frames = 0
        const tick = now => { frames++; now - start < 1000 ? requestAnimationFrame(tick) : done([frames, now - start]) }
        requestAnimationFrame(tick)
      }))
      return [+((await spent() - before) / frames).toFixed(1), Math.round(frames * 1000 / time)]
    }

    for (let name; (name = queue.shift());) {
      const context = await browser.newContext(phone)
      // The same dice in every run, so two builds draw the same pieces.
      await context.addInitScript(() => {
        let seed = 7
        // Full quality throughout: a build that lowers it by itself would not be compared fairly.
        localStorage.setItem('salon:settings', '{"picture":"full"}')
        Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647
      })
      const p = await context.newPage()
      try {
        if (name.startsWith('hub')) {
          await p.goto(base)
          await p.locator('.hub .bill h2').waitFor()
          await p.waitForTimeout(1500)
          if (name === 'hub-touched') await p.evaluate(() => {
            // Follows a finger that never rests, at full speed.
            const push = now => {
              dispatchEvent(new PointerEvent('pointermove', { clientX: innerWidth * (.5 + .4 * Math.sin(now / 500)), clientY: innerHeight * (.5 + .4 * Math.cos(now / 700)) }))
              requestAnimationFrame(push)
            }
            requestAnimationFrame(push)
          })
        } else {
          await p.goto(base + '#/' + name)
          await p.locator('.menu').waitFor()
          await p.waitForTimeout(300)
          await p.keyboard.press('Enter')
          await p.waitForTimeout(1000)
        }
        result[name] = await measure(p)
      } catch (error) { result[name] = error.message.split('\n')[0] }
      await context.close()
    }
    await browser.close()
  }

  let queue = [...only]
  if (!queue.length) {
    await page.goto(base)
    await page.locator('.hub .bill h2').waitFor()
    queue = ['hub', 'hub-touched', ...await page.evaluate(() => [...document.querySelectorAll('[data-game]')].map(a => a.dataset.game))]
    await page.goto('about:blank')
  }
  await Promise.all(Array.from({ length: Math.min(lanes, queue.length) }, () => lane(queue)))
  // [milliseconds of drawing per frame, frames per second], heaviest first.
  return Object.fromEntries(Object.entries(result).sort((a, b) => (b[1][0] || 0) - (a[1][0] || 0)))
}

// The last drawing asked for on each canvas; a set change reuses the canvas for another sheet.
const wanted = new WeakMap<HTMLCanvasElement, HTMLImageElement>()

// A CSS blur is worked out again on every frame in which its layer moves, which is most of the
// cost of the stage on a phone. So each shadow is blurred once into a small picture.
export async function castShadow(art: SVGGElement, canvas: HTMLCanvasElement, blur: number, unit: number) {
  await document.fonts?.ready
  const box = art.getBBox()
  if (!box.width || !canvas.isConnected) return
  // The box leaves out strokes; the widest one on the sets is 44.
  const pad = 40 + 3 * blur / unit
  const x = box.x - pad, y = box.y - pad, w = box.width + pad * 2, h = box.height + pad * 2
  // A soft picture survives being stretched, so it needs few pixels.
  const scale = unit * Math.min(devicePixelRatio, 2.5 / blur)
  const width = Math.ceil(w * scale), height = Math.ceil(h * scale)

  const copy = art.cloneNode(true) as SVGGElement
  // Page fonts do not reach a picture. The stand-in font is held to the real width.
  const words = art.querySelectorAll('text')
  copy.querySelectorAll('text').forEach((text, i) => {
    text.setAttribute('textLength', String(words[i].getComputedTextLength()))
    text.setAttribute('lengthAdjust', 'spacingAndGlyphs')
  })
  const area = `x="${x}" y="${y}" width="${w}" height="${h}"`
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${width}" height="${height}" preserveAspectRatio="none" font-family="sans-serif">
    <filter id="s" filterUnits="userSpaceOnUse" ${area}><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/><feGaussianBlur stdDeviation="${blur / unit}"/></filter>
    <g filter="url(#s)">${new XMLSerializer().serializeToString(copy)}</g></svg>`
  const picture = new Image()
  wanted.set(canvas, picture)
  await new Promise<void>((done, fail) => {
    picture.onload = () => done()
    picture.onerror = () => fail(new Error('shadow'))
    picture.src = 'data:image/svg+xml,' + encodeURIComponent(source)
  })
  if (wanted.get(canvas) !== picture) return
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')?.drawImage(picture, 0, 0, width, height)
  Object.assign(canvas.style, {
    left: `calc(50% + ${x - 800} * var(--unit))`, top: `calc(50% + ${y - 500} * var(--unit))`,
    width: `calc(${w} * var(--unit))`, height: `calc(${h} * var(--unit))`,
  })
}

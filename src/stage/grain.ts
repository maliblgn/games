let image: string | undefined

// Paper fibre: drawn once, tiled everywhere.
export function grain() {
  if (image !== undefined) return image
  const size = 220
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')
  if (!c) return image = 'none'
  const pixels = c.createImageData(size, size)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = Math.random() < .5 ? 0 : 255
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v
    pixels.data[i + 3] = Math.random() * 15
  }
  c.putImageData(pixels, 0, 0)
  c.lineWidth = .7
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * size, y = Math.random() * size, a = Math.random() * 7
    c.strokeStyle = i % 2 ? '#ffffff16' : '#00000012'
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a + .6) * 19, y + Math.sin(a + .6) * 19)
    c.stroke()
  }
  return image = `url(${canvas.toDataURL()})`
}

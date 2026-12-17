export type Ctx = CanvasRenderingContext2D
type Paint = string | CanvasGradient

export const unit = (i: number, k: number) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1)

// Only literal paths are memoized. Moving parts use local transforms.
const paths = new Map<string, Path2D>()
export function path(c: Ctx, d: string, fill: Paint | null, edge?: Paint, width = 2) {
  let p = paths.get(d)
  if (!p) {
    p = new Path2D(d)
    paths.set(d, p)
  }
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = width
    c.stroke(p)
  }
}

export function oval(c: Ctx, color: Paint, x: number, y: number, rx: number, ry = rx) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fill()
}

export function box(c: Ctx, color: Paint, x: number, y: number, w: number, h: number) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}

export function fade(c: Ctx, x: number, y: number, dx: number, dy: number, ...colors: string[]) {
  const g = c.createLinearGradient(x, y, x + dx, y + dy)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

export function glow(c: Ctx, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  box(c, g, x - r, y - r, r * 2, r * 2)
}

export function layer(x: number, y: number, w: number, h: number, paint: (c: Ctx) => void) {
  let image: HTMLCanvasElement | undefined
  return (c: Ctx, offset = 0) => {
    if (!image) {
      image = document.createElement('canvas')
      image.width = w
      image.height = h
      const brush = image.getContext('2d')!
      brush.translate(-x, -y)
      brush.lineJoin = brush.lineCap = 'round'
      paint(brush)
    }
    c.drawImage(image, x + offset, y)
  }
}

export function glint(c: Ctx, x: number, y: number, size: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  path(c, 'M0 -1 Q.08 -.08 .8 0 Q.08 .08 0 1 Q-.08 .08 -.8 0 Q-.08 -.08 0 -1', color)
  c.restore()
}

const lamp = layer(-48, -48, 96, 96, (c) => {
  glow(c, 0, 0, 48, '#ff84169a')
  glow(c, 0, 0, 25, '#ffbf38bf')
  path(
    c,
    'M-8 -12 Q-15 -3 -7 11 H7 Q15 -3 8 -12Z',
    fade(c, 0, -12, 0, 23, '#ff6636', '#ffda52', '#ff7126'),
    '#ffbd53',
    1,
  )
  path(c, 'M-4 -11 Q-7 0 -3 10 H3 Q7 0 4 -11Z', '#fff595')
  path(c, 'M-10 -11 L0 -17 L10 -11Z M-8 11 H8 L0 16Z', '#8c3839', '#ffca62', 1)
  path(c, 'M0 16 V21 M-2 21 L0 18 L2 21', null, '#ff8451', 2)
  glint(c, 0, 1, 8, '#ffffff')
})

export function lantern(c: Ctx, x: number, y: number, size: number, alpha = 1) {
  c.save()
  c.globalAlpha *= alpha
  c.translate(x, y)
  c.scale(size / 14, size / 14)
  lamp(c)
  c.restore()
}

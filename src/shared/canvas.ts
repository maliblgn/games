export const face = (size: number, weight = 700) => `${weight} ${size}px Archivo, system-ui, sans-serif`

// Built on first use: tests load the drawing modules where Path2D does not exist.
let heart: Path2D | undefined
const outline = 'M8 14 1.6 7.7A4 4 0 0 1 7.3 2.1L8 2.8 8.7 2.1A4 4 0 0 1 14.4 7.7Z'

// Lives as filled hearts, lost ones as outlines, so the count never depends on colour.
export function hearts(c: CanvasRenderingContext2D, x: number, y: number, left: number, color: string, scale = 1.5, total = 3) {
  heart ??= new Path2D(outline)
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.fillStyle = c.strokeStyle = color
  c.lineWidth = 1.4
  for (let i = 0; i < total; i++) {
    if (i < left) c.fill(heart)
    else c.stroke(heart)
    c.translate(20, 0)
  }
  c.restore()
}

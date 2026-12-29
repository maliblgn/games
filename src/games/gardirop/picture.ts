import { giveCard } from '../../shared/card'
import { face } from '../../shared/canvas'
import { brand } from '../../shared/Brand'
import { shade } from '../../stage/color'
import { catalog } from '../catalog'

const { field, main } = catalog.gardirop
// The doll is plain SVG with its colours written in, so the drawing on the page is also the drawing on the card.
export async function giveOutfit(doll: SVGSVGElement, title: string, total: number) {
  const copy = doll.cloneNode(true) as SVGSVGElement
  copy.setAttribute('width', '640')
  copy.setAttribute('height', '1648')
  const picture = new Image()
  picture.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(copy))
  await Promise.all([picture.decode(), document.fonts.load(face(64, 850), 'Ağış')])
  const canvas = document.createElement('canvas'), w = canvas.width = 1080, h = canvas.height = 1350, c = canvas.getContext('2d')!
  const disc = (x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill() }
  c.fillStyle = field
  c.fillRect(0, 0, w, h)
  disc(w / 2, 566, 500, shade(field, -.1))
  disc(w / 2, 556, 490, shade(field, .3))
  c.drawImage(picture, w / 2 - 204, 46, 408, 1050)
  c.fillStyle = shade(field, -.2)
  c.fillRect(0, 1122, w, h)
  c.fillStyle = '#fffdf6'
  c.fillRect(0, 1112, w, h)
  c.fillStyle = '#15191e'
  c.font = face(62, 850)
  c.fillText(title, 64, 1210, 720)
  c.font = face(36, 600)
  c.fillText(`${catalog.gardirop.name}, ${brand}`, 64, 1272)
  c.fillStyle = main
  c.beginPath()
  c.roundRect(800, 1150, 216, 150, 22)
  c.fill()
  c.fillStyle = '#15191e'
  c.textAlign = 'center'
  c.font = face(88, 850)
  c.fillText(String(total), 908, 1236)
  c.font = face(30, 650)
  c.fillText('jüri puanı', 908, 1280)
  return giveCard(canvas, 'oynamali-kombin', `Jüriden ${total} aldım: ${title}`)
}

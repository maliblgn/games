// Draw the skyline once at a low resolution to keep its pixel edges crisp.
function skyline() {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 180
  const ctx = canvas.getContext('2d')!
  let seed = 876
  function rand() {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
  function rect(color: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h)
  }
  const layers = ['#632277', '#361866', '#1a1044', '#090920']
  layers.forEach((color, layer) => {
    for (let x = -6; x < 640;) {
      const w = Math.floor(8 + rand() * (12 + layer * 6))
      const edge = Math.abs(x - 320) / 320
      const h = Math.floor((36 + 80 * edge ** 2) * (0.52 + rand() * 0.67) - 7 * layer)
      const y = 180 - h
      const neon = rand() < 0.5 ? '#ef47bc' : '#41daff'
      rect(color, x, y, w, h)
      rect(color, x + 3, y - 4, Math.floor(w / 2), 5)
      if (rand() < 0.38) {
        rect(color, x + 5, y - 18, 1, 18)
        rect('#ff6497', x + 5, y - 19, 1, 2)
      }
      if (layer > 0) {
        rect(['', '#943593','#55228b','#241650'][layer], x, y, 3, h)
        if (rand() < 0.33) rect(neon, x + 1, y + 1, 1, Math.floor(h * 0.59))
        for (let i = x + 5; i < x + w - 2; i += 4) {
          for (let j = y + 3; j < 180; j += 4) {
            if (rand() > 0.42) continue
            rect(rand() < 0.15 ? neon : '#663ec0', i, j, 2, 1)
          }
        }
      }
      x += w + Math.floor(rand() * 3)
    }
  })
  return canvas.toDataURL()
}

const city = skyline()
const stars = Array.from({ length: 170 }, (_, i) => (
  <i key={i} style={{ left: (i * 71.319 % 100) + '%', top: (i ** 2 * 2.133 % 73) + '%',
    opacity: 0.35 + (i % 7) / 11 }} />
))

export function Scenery() {
  return <div className="scene absolute inset-0 pointer-events-none" aria-hidden="true">
    {stars}
    <div className="sun"/>
    <img src={city} alt="" />
    <svg className="grid-floor" viewBox="0 0 1000 200" preserveAspectRatio="none">
      {Array.from({length: 41}, (_, i) => <path key={i} d={`M${i*25} 0 L${500+(i-20)*125} 200`}/>)}
      {[1, 6, 13, 23, 37, 57, 85, 125, 182].map(y => <path key={y} d={`M0 ${y}H1000`}/>)}
    </svg>
  </div>
}

const glyphs: Record<string, number[]> = {
  G: [30,33,32,39,33,33,30], R: [62,33,33,62,36,34,33],
  A: [30,33,33,63,33,33,33], V: [33,33,33,33,33,18,12],
  I: [63,12,12,12,12,12,63], T: [63,63,12,12,12,12,12],
  Y: [33,33,18,12,12,12,12], P: [62,33,33,62,32,32,32],
  E: [63,32,32,62,32,32,63],
}

function lettering(word: string) {
  return [...word].map((char, i) => glyphs[char].map((row, y) =>
    [...row.toString(2).padStart(6, '0')].map((bit, x) =>
      bit === '1' ? `M${i * 8 + x} ${y}h1.78v1.18h-1.78Z` : ''
    ).join('')
  ).join('')).join('')
}

export function Logo() {
  return <h1 aria-label="Gravity Type">
    {['GRAVITY', 'TYPE'].map((word, i) =>
      <svg key={word} viewBox={i ? '-1 0 34 8.5' : '-1 0 58 8.5'}>
        <path fillRule="nonzero" d={lettering(word)} />
      </svg>)}
  </h1>
}

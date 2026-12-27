// Runs at build time only (see vite.config.ts): every set drawn flat into a standalone SVG file.
import { renderToStaticMarkup } from 'react-dom/server'
import { ids, type GameId } from '../games/catalog'
import { addSet, scene, type SceneSet } from './scenes'
import latin from './mini-latin.woff2?inline'
import latinExt from './mini-latin-ext.woff2?inline'

// All at once: the runner that evaluates this file is closed before any later import could run.
const sets = import.meta.glob<{ default: SceneSet }>('./sets/*.tsx', { eager: true })
ids.forEach(game => addSet(game, sets[`./sets/${game}.tsx`].default))

// A picture cannot use the page's fonts. These hold only the letters the sets spell, cut from
// Archivo at weight 850 and width 125%; miniatures.test.ts lists them.
const face = (src: string, range: string) =>
  `@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(${src}) format("woff2");unicode-range:${range}}`
const lettering = face(latinExt, 'U+0100-02BA') + face(latin, 'U+0000-00FF') +
  'text{font-family:Archivo,system-ui,sans-serif;font-variant-numeric:tabular-nums}'

export function draw(game: GameId) {
  const { sheets, ground } = scene(game, 1)
  const body = renderToStaticMarkup(<>{sheets.map((sheet, i) => {
    const cut = <g>{sheet.d && <path d={sheet.d} fill={sheet.color} fillRule="evenodd"/>}{sheet.art}</g>
    return <g key={i} transform={`translate(${-sheet.z * 14} ${sheet.z * 10})`}>
      {i > 0 && <g className="mini-shadow" transform={`translate(${10 + sheet.z * 16} ${14 + sheet.z * 20})`}>{cut}</g>}
      {cut}
    </g>
  })}</>)
  const style = '.mini-shadow{filter:brightness(0);opacity:.2}' + (body.includes('<text') ? lettering : '')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" style="background:${ground}"><style>${style}</style>${body}</svg>`
}

export function miniatures() {
  return Object.fromEntries(ids.map(game => [game, draw(game)])) as Record<GameId, string>
}

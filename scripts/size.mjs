// Fails when the first download or the largest game download outgrows its budget. Run after a build.
import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const entryLimit = 100 * 1024
// The largest game today is Neon Sumo with its physics library, 36.8 KB.
const gameLimit = 42 * 1024

const html = readFileSync('dist/index.html', 'utf8')
const { files, needs } = JSON.parse(readFileSync('dist/offline.json', 'utf8'))
const size = file => gzipSync(readFileSync('dist' + file), { level: 9 }).length
function closure(start, skip = new Set()) {
  const found = new Set(start)
  for (const file of found) for (const next of needs[file] ?? []) if (next.endsWith('.js') && !skip.has(next)) found.add(next)
  return found
}
const total = list => [...list].reduce((sum, file) => sum + size(file), 0)
const kb = bytes => (bytes / 1024).toFixed(1) + ' KB'

const entry = closure([...html.matchAll(/(?:<script[^>]*src|rel="modulepreload"[^>]*href)="([^"]+)"/g)].map(m => m[1]))
const games = readdirSync('src/games', { withFileTypes: true }).filter(d => d.isDirectory()).map(({ name }) => {
  const own = files.filter(file => new RegExp(`^/assets/${name}-[\\w-]{8}\\.js$`).test(file))
  if (own.length !== 1) throw new Error(`expected one chunk for ${name}, found ${own.length}`)
  return [name, total(closure(own, entry))]
})
const [game, largest] = games.sort((a, b) => b[1] - a[1])[0]

console.log(`entry ${kb(total(entry))} of ${kb(entryLimit)}; largest game ${game} ${kb(largest)} of ${kb(gameLimit)}`)
if (!entry.size || total(entry) > entryLimit || largest > gameLimit) {
  console.error('bundle budget exceeded')
  process.exit(1)
}

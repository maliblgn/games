import { type Plugin, runnerImport } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'
import tailwindcss from '@tailwindcss/vite'

// Draws each game's set into its own hashed SVG file, so the hub loads pictures instead of markup.
function miniatures(): Plugin {
  let serving = false
  return {
    name: 'miniatures',
    configResolved(config) { serving = config.command === 'serve' },
    resolveId: id => id === 'virtual:miniatures' ? '\0' + id : undefined,
    async load(id) {
      if (id !== '\0virtual:miniatures') return
      const { module, dependencies } = await runnerImport<typeof import('./src/stage/miniatures')>('/src/stage/miniatures.tsx', { configFile: false })
      dependencies.forEach(file => this.addWatchFile(file))
      const urls = Object.entries(module.miniatures()).map(([game, source]) => {
        if (serving) return [game, 'data:image/svg+xml,' + encodeURIComponent(source)]
        return [game, '/' + this.getFileName(this.emitFile({ type: 'asset', name: game + '.svg', source }))]
      })
      return 'export default ' + JSON.stringify(Object.fromEntries(urls))
    },
  }
}

// The service worker reads this list to keep every game playable offline. needs holds what each
// file brings with it, for a worker that may only fetch the games played on this device.
const offlineList: Plugin = {
  name: 'offline-list',
  generateBundle(_, bundle) {
    const files = Object.keys(bundle).filter(name => name.startsWith('assets/')).map(name => '/' + name)
    const needs = Object.fromEntries(Object.values(bundle).flatMap(file => file.type !== 'chunk' ? []
      : [['/' + file.fileName, [...file.imports, ...file.viteMetadata?.importedCss ?? []].map(name => '/' + name)]]))
    this.emitFile({ type: 'asset', fileName: 'offline.json', source: JSON.stringify({ files, needs }) })
  },
}

// The first screen is written in this typeface; asking for it with the page saves a round trip.
const fontPreload: Plugin = {
  name: 'font-preload',
  transformIndexHtml: {
    order: 'post',
    handler: (_, { bundle }) => Object.keys(bundle ?? {}).filter(name => /^assets\/archivo-latin[^/]*\.woff2$/.test(name))
      .map(name => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: '/' + name, crossorigin: true }, injectTo: 'head' })),
  },
}

// Chunks carry their game's name: many would otherwise all be called index, and the service
// worker and scripts/size.mjs tell releases and games apart by name.
function chunkName({ facadeModuleId }: { facadeModuleId?: string | null }) {
  const [, game] = facadeModuleId?.match(/\/games\/([^/]+)\/(?:index|GravityType|GlitchMatrix)\.tsx$/) ?? []
  const [, set] = facadeModuleId?.match(/\/stage\/sets\/([^/]+)\.tsx$/) ?? []
  return 'assets/' + (game ?? (set ? 'set-' + set : '[name]')) + '-[hash].js'
}

export default defineConfig({
  plugins: [tailwindcss(), miniatures(), offlineList, fontPreload],
  build: { rolldownOptions: { output: { chunkFileNames: chunkName } } },
  test: { exclude: [...configDefaults.exclude, '.worktrees/**'] },
})

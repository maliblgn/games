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

// The service worker reads this list to keep every game playable offline.
const offlineList: Plugin = {
  name: 'offline-list',
  generateBundle(_, bundle) {
    this.emitFile({ type: 'asset', fileName: 'offline.json', source: JSON.stringify(Object.keys(bundle).filter(name => name.startsWith('assets/')).map(name => '/' + name)) })
  },
}

export default defineConfig({
  plugins: [tailwindcss(), miniatures(), offlineList],
  test: { exclude: [...configDefaults.exclude, '.worktrees/**'] },
})

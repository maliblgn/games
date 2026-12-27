import type { Plugin } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'
import tailwindcss from '@tailwindcss/vite'

// The service worker reads this list to keep every game playable offline.
const offlineList: Plugin = {
  name: 'offline-list',
  generateBundle(_, bundle) {
    this.emitFile({ type: 'asset', fileName: 'offline.json', source: JSON.stringify(Object.keys(bundle).filter(name => name.startsWith('assets/')).map(name => '/' + name)) })
  },
}

export default defineConfig({
  plugins: [tailwindcss(), offlineList],
  test: { exclude: [...configDefaults.exclude, '.worktrees/**'] },
})

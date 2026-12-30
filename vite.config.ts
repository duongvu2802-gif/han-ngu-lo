import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'

/** Small public files the app shell needs offline (data files are cached separately, on use or on request). */
const SHELL_PUBLIC = ['./', 'index.html', 'favicon.svg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'data/course.json']

/** Emits sw.js with the list of built files to precache, versioned by their content hashes. */
function serviceWorker(): Plugin {
  return {
    name: 'hnl-service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter(f => /\.(js|css)$/.test(f))
      const files = [...SHELL_PUBLIC, ...built]
      const build = createHash('sha256').update(built.sort().join('|')).digest('hex').slice(0, 12)
      const src = readFileSync('sw/sw.js', 'utf8').replace(`'__BUILD__'`, `'${build}'`).replace('= __PRECACHE__;', `= ${JSON.stringify(files)};`)
      if (src.includes('__BUILD__') || src.includes('__PRECACHE__')) this.error('sw/sw.js: placeholders not replaced')
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src })
    },
  }
}

/** The data files, so the app can offer "download everything for offline use". */
const dataFiles = readdirSync('public/data').filter(f => /\.(json|tsv)$/.test(f)).sort()

// base './' so the built site works from any static host or sub-folder (GitHub Pages, Cloudflare Pages...)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), serviceWorker()],
  define: { __DATA_FILES__: JSON.stringify(dataFiles) },
})

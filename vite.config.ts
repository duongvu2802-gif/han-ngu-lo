import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// base './' so the built site works from any static host or sub-folder (GitHub Pages, Cloudflare Pages...)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})

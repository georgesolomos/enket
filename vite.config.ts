import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [svelte({ configFile: false })],
  publicDir: false,
  server: {
    fs: { allow: ['.', '../src', '../node_modules', '../design/rooftop.svg'] },
  },
  worker: { format: 'es' },
})

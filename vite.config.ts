import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// Keep the notices with each downloadable bundle, including offline copies.
function notices(...files: string[]) {
  const paths = ['LICENSE', 'node_modules/zod/LICENSE', ...files]
  const text = paths.map((file) => readFileSync(new URL(file, import.meta.url), 'utf8'))
  return { output: { comments: { legal: true }, banner: '/*!\n' + text.join('\n') + '\n*/' } }
}

export default defineConfig({
  plugins: [svelte({ configFile: false })],
  publicDir: false,
  server: {
    fs: { allow: ['.', '../src', '../node_modules', '../design/rooftop.svg'] },
  },
  build: {
    rolldownOptions: {
      ...notices('node_modules/svelte/LICENSE.md', 'node_modules/esm-env/LICENSE'),
      input: ['index.html', 'how-enket-works.html'].map((file) =>
        fileURLToPath(new URL('site/' + file, import.meta.url)),
      ),
    },
  },
  worker: { format: 'es', rolldownOptions: notices() },
})

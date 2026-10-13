import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const root = path.dirname(fileURLToPath(import.meta.url))
const src = path.resolve(root, 'src')

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: '@app', replacement: path.join(src, 'app') },
      { find: '@pages', replacement: path.join(src, 'pages') },
      { find: '@widgets', replacement: path.join(src, 'widgets') },
      { find: '@features', replacement: path.join(src, 'features') },
      { find: '@entities', replacement: path.join(src, 'entities') },
      { find: '@shared', replacement: path.join(src, 'shared') },
    ],
  },
})

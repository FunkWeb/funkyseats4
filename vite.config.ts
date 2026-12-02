import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf-8')) as {
  version: string
}

export default defineConfig(({ mode }) => {
  const { PORT = '3000' } = loadEnv(mode, process.cwd(), 'PORT')

  return {
    root: 'frontend',
    build: { outDir: '../dist/frontend', emptyOutDir: true },
    plugins: [react()],
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
    },
    server: {
      proxy: {
        '/api': {
          target: `http://localhost:${PORT}`,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
        '/icons': `http://localhost:${PORT}`,
        '/seat-maps': `http://localhost:${PORT}`,
      },
    },
  }
})

import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { falProxyPlugin } from './vite.fal-proxy'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const falKey = env.FAL_KEY || ''

  return {
    plugins: [
      react(),
      tailwindcss(),
      falProxyPlugin({ falKey }),
    ],
  }
})

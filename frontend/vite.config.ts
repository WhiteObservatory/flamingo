import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  build: { rollupOptions: { input: ['index.html', 'math/index.html'] } },
  plugins: [react()],
})

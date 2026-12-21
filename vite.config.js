import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    watch: {
      // 后端读写 data.json / uploads 时不触发前端整页刷新
      ignored: ['**/server/**'],
    },
  },
})

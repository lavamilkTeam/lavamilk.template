import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ isSsrBuild }) => ({
  publicDir: isSsrBuild ? false : 'public',
  plugins: [vue(), tailwindcss()],
  preview: { proxy: { '/api/site-content': process.env.CMS_UPSTREAM || 'http://127.0.0.1:8092' } },
  server: {
    port: 5173,
    proxy: {
      '/api/site-content': 'http://127.0.0.1:8092',
      '/ai-chat/': { target: 'http://127.0.0.1:5174', changeOrigin: true },
      '/api/pig-king': { target: 'http://127.0.0.1:8091', changeOrigin: true },
    },
  },
}))

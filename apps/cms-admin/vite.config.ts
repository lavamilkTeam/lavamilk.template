import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'

export default defineConfig({
  base: './',
  plugins: [vue(), ui({ ui: { colors: { primary: 'blue', neutral: 'zinc' } } })],
  server: {
    port: 5175,
    proxy: { '/api/site-content': 'http://127.0.0.1:8092' },
  },
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
// npm run build        → dist/ для сайта и Telegram, рядом version.json: по нему открытые игры узнают об обновлении
// npm run build:site   → то же самое двумя файлами (index.html и version.json): их легко загрузить с телефона
// npm run build:single → один index.html для артефакта, без Supabase
export default defineConfig(({ mode, command }) => {
  const one = mode === 'single' || mode === 'site', v = command === 'build' && mode !== 'single' ? Date.now().toString(36) : ''
  return { base: './', define: { __BUILD__: JSON.stringify(v) }, plugins: [react(), ...(one ? [viteSingleFile()] : []), ...(v ? [{ name: 'version', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v }) }) } }] : [])], build: { outDir: mode === 'single' ? 'dist-single' : mode === 'site' ? 'dist-site' : 'dist', chunkSizeWarningLimit: 1200 } }
})

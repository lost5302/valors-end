import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
// npm run build        → dist/ для сайта и Telegram, рядом version.json: по нему открытые игры узнают об обновлении
// npm run build:site   → то же самое двумя файлами (index.html и version.json): их легко загрузить с телефона
// npm run build:single → один index.html для артефакта, без Supabase
// Загрузчик в index.html. Telegram и Safari до десяти минут держат старую страницу, а файлов прошлой сборки на сайте уже нет:
// раньше игра в это время не открывалась. Поэтому страница каждый раз сама спрашивает version.json, какие файлы грузить.
const loader = (js, css) => `<script>(function(){
var old={js:${JSON.stringify(js)},css:${JSON.stringify(css)}},boot=document.getElementById('boot'),done=0
function fail(){if(done)return;done=1;boot.innerHTML='<p>Игра не загрузилась. Проверьте интернет и попробуйте ещё раз.</p><button>Попробовать ещё раз</button>';boot.lastChild.onclick=function(){var u=new URL(location.href);u.searchParams.set('r',Date.now());location.replace(u)}}
function load(f){return new Promise(function(ok,no){var l=document.createElement('link');l.rel='stylesheet';l.href='./'+f.css;l.onload=ok;l.onerror=no;document.head.append(l)}).then(function(){return import('./'+f.js)})}
function ask(){return new Promise(function(ok,no){setTimeout(no,6000);fetch('./version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():Promise.reject()}).then(function(f){f.js&&f.css?ok(f):no()},no)})}
ask().catch(function(){return old}).then(function(f){return load(f).catch(function(){return new Promise(function(r){setTimeout(r,1500)}).then(ask).then(load)})}).then(function(){done=1},fail)
setTimeout(function(){if(!done&&boot.isConnected)boot.firstChild.textContent='Загружаем, интернет медленный…'},9000)
})()</script>`
const names = b => { const f = Object.values(b), js = f.find(x => x.type === 'chunk' && x.isEntry)?.fileName, css = f.find(x => x.fileName.endsWith('.css'))?.fileName; return { js, css } }
// что нового: заголовок последнего изменения, его покажут игрокам перед перезапуском
// что нового для игроков: верхняя запись src/news.json (её пишут вручную, понятным игрокам языком)
const news = () => { try { return JSON.parse(readFileSync(new URL('./src/news.json', import.meta.url), 'utf8'))[0] || null } catch { return null } }
const files = v => ({ name: 'version', generateBundle: { order: 'post', handler(_, b) { const n = names(b); this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v, msg: news()?.t || '', news: news(), ...(n.js && n.css && { ...n, all: Object.keys(b).filter(k => /\.(js|css)$/.test(k)) }) }) }) } } })
const boot = { name: 'loader', transformIndexHtml: { order: 'post', handler(html, { bundle }) { if (!bundle) return html; const { js, css } = names(bundle); return html.replace(/\s*<script type="module"[^>]*><\/script>/, '').replace(/\s*<link rel="stylesheet"[^>]*>/, '').replace('</body>', loader(js, css) + '</body>') } } }
export default defineConfig(({ mode, command }) => {
  const one = mode === 'single' || mode === 'site', v = command === 'build' && mode !== 'single' ? Date.now().toString(36) : ''
  return { base: './', define: { __BUILD__: JSON.stringify(v) }, plugins: [react(), ...(one ? [viteSingleFile()] : []), ...(v ? [files(v), ...(one ? [] : [boot])] : [])], build: { outDir: mode === 'single' ? 'dist-single' : mode === 'site' ? 'dist-site' : 'dist', chunkSizeWarningLimit: 1200 } }
})

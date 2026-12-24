// «Что нового»: записи короткие, разложены по разделам, снимки на месте
import assert from 'node:assert/strict'
import { readFileSync, existsSync, statSync } from 'node:fs'
const N = JSON.parse(readFileSync(new URL('../src/news.json', import.meta.url))), seen = new Set
for (const e of N) { assert(e.t && e.t.length <= 42, 'заголовок длиннее 42 знаков: ' + e.t); assert(!seen.has(e.t), 'повтор: ' + e.t); seen.add(e.t); assert(['world', 'town', 'fight', 'hero'].includes(e.k), e.t + ': раздел k'); assert(e.s && e.s.length <= 130, e.t + ': одно предложение s'); assert(Array.isArray(e.i) && e.i.length <= 5, e.t + ': не больше пяти пунктов'); for (const x of e.i) assert(x.length <= 130, e.t + ': длинный пункт: ' + x)
  { const [dd, mm, yy] = e.d.split('.').map(Number); if (yy * 1e4 + mm * 100 + dd >= 20261224) assert(e.p, e.t + ': нужен снимок p (public/news/<p>.jpg, 800×450) — игроки ждут картинку того, что сделано') }
  if (e.p) { const f = new URL(`../public/news/${e.p}.jpg`, import.meta.url); assert(existsSync(f), 'нет снимка ' + e.p); assert(statSync(f).size < 12e4, 'снимок тяжелее 120 КБ: ' + e.p) } }
console.log(`Что нового: ${N.length} записей, снимков ${N.filter(e => e.p).length}`)

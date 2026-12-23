// Обновление на лету. Сайт кладёт рядом version.json; вышла новая сборка — сохраняем героя
// и в спокойный момент перезапускаем страницу. Игрок оказывается там же, где стоял.
import { S, set, toast } from '../store.js'
import { G, travel } from '../game/engine.js'
import { cloud } from './cloud.js'
const ME = typeof __BUILD__ === 'string' ? __BUILD__ : '', RK = 'valor:resume', TK = 'valor:tried', OUT = ['forest', 'field', 'garden', 'port'], EVERY = +(import.meta.env.VITE_UPDATE_SEC || 60) * 1000
const ss = { get(k) { try { return JSON.parse(sessionStorage.getItem(k)) } catch { return null } }, set(k, v) { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)) } catch { } } }
// спокойно: стоим в мире без открытых окон. Бой, подземелье, обмен, рыбалку и стройку не прерываем
const calm = () => S.screen === 'game' && !['battle', 'panel', 'loot', 'dead', 'cine', 'fish', 'swim', 'act', 'build', 'fade', 'roll', 'trade', 'duel', 'conflict', 'sea', 'dive'].some(k => S[k]) && !G.du && !G.tr && !G.run && S.loc !== 'dungeon' && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')
let next = null, busy = false, msg = '', item = null
async function look() {
  try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const j = await r.json(), v = j.v; if (!v || v === ME || v === next) return; msg = typeof j.msg === 'string' ? j.msg.slice(0, 120) : ''; item = j.news && typeof j.news === 'object' && Array.isArray(j.news.i) ? { d: String(j.news.d || '').slice(0, 20), t: msg, k: String(j.news.k || '').slice(0, 10), p: /^[\w-]{1,30}$/.test(j.news.p || '') ? j.news.p : '', s: String(j.news.s || '').slice(0, 200), i: j.news.i.slice(0, 30).map(x => String(x).slice(0, 200)) } : null
    const t = ss.get(TK); if (t?.v === v && Date.now() - t.at < 3e5) return // уже пробовали, а браузер отдал старую страницу: подождём
    next = v; set({ upd: { msg, item } }) } catch { }
}
async function swap() {
  if (!next || busy) return; const idle = S.screen === 'create' && !document.querySelector('.auth') && S.roster?.length; if (!idle && !calm()) return; busy = true
  set({ upd: { msg, now: 1 } }); ss.set('valor:news', msg); if (S.screen === 'game') { await new Promise(r => setTimeout(r, 2500)); if (!calm()) { busy = false; set({ upd: { msg, item } }); return }
    const h = G.hero; h.savedAt = Date.now(); cloud.saveLocal(h); ss.set(RK, { id: h.id, loc: S.loc, x: G.pos.x, z: G.pos.z, at: Date.now() }); set({ fade: true }); await Promise.race([cloud.push(h), new Promise(r => setTimeout(r, 4000))]) }
  ss.set(TK, { v: next, at: Date.now() }); const u = new URL(location.href); u.searchParams.set('v', next); location.replace(u)
}
// после перезапуска: сразу в игру, на прежнее место
export async function resume() {
  const nw = ss.get('valor:news'); if (typeof nw === 'string') { ss.set('valor:news', null); set({ upd: { msg: nw, done: 1 } }); setTimeout(() => set({ upd: null }), 9000) }
  const r = ss.get(RK); ss.set(RK, null); if (!r || Date.now() - r.at > 12e4 || S.screen !== 'create') return; const h = S.roster?.find(x => x.id === r.id); if (!h) return
  cloud.enter(h); if ((OUT.includes(r.loc) || r.loc?.startsWith?.('isle_') && r.loc !== 'isle_abyss') && S.loc !== r.loc) await travel(r.loc); if (S.loc === r.loc && Number.isFinite(r.x) && !G.W.blocked(r.x, r.z, .38)) G.pos.set(r.x, 0, r.z); toast('Игра обновлена', 'good')
}
export function watchUpdates() { if (!ME || !/^https?:$/.test(location.protocol)) return; setInterval(look, EVERY); setInterval(swap, 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden) look() }); setTimeout(look, 4000) }

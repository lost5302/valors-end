// Домашний сундук. Один на героя: положили вещь дома в городе, достали в комнате посреди Сада.
import * as R from './rules.js'
import * as L from './loot.js'
export const ROOM = 120
export const box = h => (h.stash ||= { i: [], m: {} })
export const look = h => ({ i: h.stash?.i || [], m: h.stash?.m || {} })
export function put(h, id) { const s = box(h), k = h.inv.findIndex(x => x.id === id); if (k < 0) return 'нет'; if (s.i.length >= ROOM) return 'Сундук полон'; s.i.push(...h.inv.splice(k, 1)); return '' }
export function take(h, id) { const s = box(h), k = s.i.findIndex(x => x.id === id); if (k < 0) return 'нет'; if (h.inv.length >= R.BAG) return 'Рюкзак полон'; h.inv.push(...s.i.splice(k, 1)); return '' }
export function putAll(h, ok = () => true) { let n = 0; for (const it of [...h.inv]) if (ok(it) && !put(h, it.id)) n++; return n }
export function matPut(h, id, n) { n = Math.min(n, L.count(h, id)); if (!(n > 0)) return 0; const m = box(h).m; L.add(h, id, -n); m[id] = (m[id] || 0) + n; return n }
export function matTake(h, id, n) { const m = box(h).m; n = Math.min(n, m[id] || 0); if (!(n > 0)) return 0; m[id] -= n; if (!m[id]) delete m[id]; L.add(h, id, n); return n }

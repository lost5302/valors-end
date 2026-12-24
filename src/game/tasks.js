// Дела героя в одном списке: истории жителей и листовки гильдии. Что показать на экране, кто просил и куда идти.
import * as TL from './tales.js'
import * as QB from './quests.js'
import { TOWNSFOLK, STANDING, INSIDE } from './talk.js'
import { FORESTERS, WALKERS } from './tales.js'
import { FIELDERS, FIELD_WALKERS } from './fieldtales.js'
import { SIDE_FOLK } from './sidequests.js'
import { GARDEN_FOLK, GARDEN_WALKERS } from './serpents.js'
import { DEN_FOLK } from './market.js'
import { PORT_FOLK, PORT_WALKERS, PORT_DEN_FOLK } from '../sea/porttales.js'
import { ISLE_FOLK } from '../sea/seatales.js'
const val = (v, h) => (typeof v === 'function' ? v(h) : v)
export const LAND = { town: 'Старый Бор', forest: 'Шепчущий лес', field: 'Поле Тысячи Знамён', garden: 'Сад Сброшенных Кож', port: 'Последний Гвоздь', sea: 'Море Утонувших Корон', guild: 'Листовки гильдии' }
export const landOf = l => !l ? 'town' : l === 'garden' || l === 'in_wake' || l.startsWith('in_g_') ? 'garden' : l === 'port' || l.startsWith('in_p_') ? 'port' : l === 'sea' || l.startsWith('isle_') ? 'sea' : l === 'forest' || l === 'field' ? l : 'town'
// житель → [лицо, край, дом]
const WHO = new Map(), put = (l, land, inn) => { for (const p of l || []) if (p?.id && !WHO.has(land + ':' + p.id)) WHO.set(land + ':' + p.id, { p, land, inn }) }
let ready = 0; function fill() { if (ready) return; ready = 1
  put(TOWNSFOLK, 'town'); put(STANDING, 'town'); for (const k in INSIDE) put(INSIDE[k], 'town', 'in_' + k); put(FORESTERS, 'forest'); put(WALKERS, 'forest'); put(FIELDERS, 'field'); put(FIELD_WALKERS, 'field'); put(SIDE_FOLK, 'field'); put(SIDE_FOLK, 'forest'); put(GARDEN_FOLK, 'garden'); put(GARDEN_WALKERS, 'garden')
  for (const k in DEN_FOLK) put(DEN_FOLK[k][0], 'garden', 'in_g_' + k); put(PORT_FOLK, 'port'); put(PORT_WALKERS, 'port'); for (const k in PORT_DEN_FOLK) put(PORT_DEN_FOLK[k][0], 'port', 'in_p_' + k); for (const k in ISLE_FOLK) put([ISLE_FOLK[k]], 'sea') }
export function person(id, land) { fill(); return WHO.get(land + ':' + id) || ['town', 'forest', 'field', 'garden', 'port', 'sea'].map(l => WHO.get(l + ':' + id)).find(Boolean) || null }
const home = t => t.loc || 'forest'
// ─── Одно дело ───
function tale(h, t) {
  const s = h.tales[t.id], q = TL.steps(h, t)[s.i], g = TL.goal(h, t), full = TL.state(h, t.id) === 'full', ask = q?.ev.startsWith('ask:') ? q.ev.slice(4) : null, src = person(t.who, home(t)), to = full ? src : ask ? person(ask, t.where || home(t)) : null
  return { id: 't:' + t.id, kind: 'tale', t, name: t.name, face: to?.p || src?.p, src: src?.p, goal: g.text, k: s.k || 0, n: g.n || 1, full, land: to ? to.land : t.where || home(t), home: home(t), inn: to?.inn, who: to?.p.id, ev: q?.ev || '', key: s.i + (full ? 'f' : '') + (s.c || '') }
}
function flyer(s) { const q = QB.quest(s), full = QB.full(s); return { id: 'q:' + s.u, kind: 'flyer', s, q, name: q.name, mob: q.mob, ico: q.ico, goal: full ? 'Забрать награду в гильдии' : q.goal, k: s.k, n: s.n, full, land: full ? 'town' : null, home: 'guild', inn: full ? 'in_guild' : null, ev: q.ev, key: full ? 'f' : '' } }
// закреплённые, готовые здесь, здешние, листовки, остальное
export function list(h, loc = 'town') {
  const L = landOf(loc), pins = h.pins || [], all = [...TL.running(h).map(t => tale(h, t)), ...QB.active(h).map(flyer)]
  const w = x => (pins.includes(x.id) ? pins.indexOf(x.id) - 100 : x.land === L ? (x.full ? 0 : 1) : x.kind === 'flyer' ? 2 : x.full ? 3 : 4)
  return all.map((x, i) => [w(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2])
}
export function pin(h, id) { const l = (h.pins || []).filter(x => x !== id && (x.startsWith('t:') ? h.tales?.[x.slice(2)] && !h.tales[x.slice(2)].done : QB.active(h).some(s => 'q:' + s.u === x))); h.pins = (h.pins || []).includes(id) ? l : [id, ...l].slice(0, 2) }
export const first = (h, id) => { const l = (h.pins || []).filter(x => x !== id); h.pins = [id, ...l].slice(0, 2) }
export const done = h => TL.TALES.filter(t => h.tales?.[t.id]?.done).map(t => { const c = h.tales[t.id].c, o = c && t.pick?.find(q => q.k === c); return { id: 't:' + t.id, t, name: t.name, home: home(t), face: person(t.who, home(t))?.p, pick: o?.t, after: [].concat(val(o?.after || t.after || t.pick?.[0]?.after, h) || [])[0] } })
export const words = (h, t) => ({ ask: val(t.ask, h), yes: val(t.yes, h) })
// ─── Куда идти ───
const NEXT = { town: ['forest'], forest: ['town', 'field', 'port'], field: ['forest', 'garden'], garden: ['field'], port: ['forest', 'sea'], sea: ['port'] }
export function hop(a, b) { const Q = [[a]], seen = new Set([a]); while (Q.length) { const p = Q.shift(), l = p.at(-1); if (l === b) return p[1]; for (const n of NEXT[l] || []) if (!seen.has(n)) { seen.add(n); Q.push([...p, n]) } } return null }
const EXIT = { forest: { port: [59, 60.4] }, field: { garden: [64, 88] }, garden: { field: [-62, 107] }, port: { forest: [-48, -20], sea: [1.6, -25] } }
const nearest = (l, p) => l.reduce((a, b) => (!a || Math.hypot(b[0] - p.x, b[1] - p.z) < Math.hypot(a[0] - p.x, a[1] - p.z) ? b : a), null)
// точка в текущем месте: { x, z, t: что там }; null — указать нечего
export function aim(h, W, loc, x, pos, mobs = []) {
  if (!x || !W) return null; const L = landOf(loc), inside = !!W.inside, land = x.land || L
  const at = (p, t, o) => p && { x: p[0], z: p[1], t, ...o }, posOf = f => { const p = f.g?.position || f.pos; return [p.x, p.z] }
  if (x.who) { const f = W.folk?.all?.find(q => q.p.id === x.who); if (f) return at(posOf(f), f.p.n) }
  if (inside) { if (x.inn === loc) return null; const e = W.triggers?.find(t => t.to && !t.to.startsWith('in_')); return e ? { x: e.x, z: e.z, t: 'Выход', door: 1 } : null }
  if (L === land || !x.land) {
    if (x.inn) { const d = W.doors?.[x.inn], e = W.triggers?.find(t => t.to === x.inn); if (e) return { x: e.x, z: e.z, t: x.face?.n || 'Гильдия', door: 1 }; if (d) return at(d, x.face?.n || 'Гильдия') }
    if (x.kind === 'tale') { const id = x.t.id, only = Object.assign(Object.create(h), { tales: Object.fromEntries(Object.entries(h.tales).filter(([k, v]) => k === id || v.done)), sea: h.sea && { ...h.sea, maps: [], map: 0 } }); let l = []; try { l = (W.goals?.(only) || []).filter(m => m[2] !== '#ffffff') } catch { } const m = nearest(l, pos); if (m) return at(m, x.ev.startsWith('kill:') ? 'Враг' : x.ev.startsWith('find:') ? 'Искать здесь' : 'Сюда') }
    if (x.ev.startsWith('kill:')) { const k = x.ev.slice(5), m = nearest([...mobs.filter(m => !m.dead && m.kind === k).map(m => [m.g.position.x, m.g.position.z]), ...(W.spawns || []).filter(s => s.kind === k && !s.off).map(s => [s.x, s.z])], pos); if (m) return at(m, 'Враг') }
    return null
  }
  const n = hop(L, land); if (!n) return null; const e = W.triggers?.find(t => t.to === n), p = e ? [e.x, e.z] : EXIT[L]?.[n]; return p ? { x: p[0], z: p[1], t: LAND[n], door: 1, far: land } : null
}


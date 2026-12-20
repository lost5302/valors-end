// Управляющий деревней: стройка ногами героя, казна, время армии, гости. Связывает village.js с миром и облаком
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import * as V from './village.js'
import * as R from './rules.js'
import { add } from './loot.js'
import { stat } from './journal.js'
import { G, commit } from './engine.js'
import { cloud } from '../net/cloud.js'
export const DEMO_SPEED = 60
export const own = () => S.loc.startsWith('vil_') && G.vil?.own
export const here = () => own() ? (G.vil.demo ? G.vil.data : G.hero.vil) : null
export const speed = () => G.vil?.demo && own() ? DEMO_SPEED : 1
export const purse = () => G.vil?.demo && own() ? G.vil.gold : G.hero.gold
const refresh = () => set({ hero: { ...G.hero } })
export function pay(n) { if (purse() < n) { toast('Не хватает золота', 'warn'); sfx('miss'); return false } earn(-n); return true }
export const earn = n => { if (G.vil?.demo && own()) G.vil.gold += n; else G.hero.gold += n }
let pubT, dirty = 0
// сохранить и показать гостям
export function keep(world = true) {
  const v = here() || G.hero.vil; if (!v) return; v.rev = (v.rev || 0) + 1; dirty = 0; if (world && G.W?.sync && own()) G.W.sync(v); if (G.vil?.demo && own()) return refresh(); commit(); publish()
}
export function publish(now) { clearTimeout(pubT); pubT = setTimeout(() => { const v = G.hero?.vil; if (v) cloud.saveVillage(v).then(() => { G.vr = v.rev }).catch(() => { }) }, now ? 0 : 1800) }
// ─── Куда ведёт дорога ───
export function road() { const r = G.road; if (r && (r.demo || r.uid !== cloud.uid || G.hero.vil)) return r; return G.hero?.vil ? { uid: cloud.uid, own: 1, name: G.hero.vil.n } : null }
export function pickRoad(r) { G.road = r; sfx('key'); paintRoad(); toast(`Указатель повёрнут: ${r.name}. Ступайте в ворота`, 'good') }
export function clearRoad() { G.road = null; sfx('key'); paintRoad(); toast(G.hero.vil ? `Дорога снова ведёт в «${G.hero.vil.n}»` : 'Стрелка убрана. Дорога никуда не ведёт', 'good'); set({ panel: { ...S.panel } }) }
export function paintRoad() { const r = G.hero && road(); if (G.W?.roadLabel) G.W.roadLabel.text = r ? `Дорога: ${r.name}` : 'Дорога к деревням' }
// загрузить деревню перед переходом
export async function prepare() {
  const r = road(); if (!r) { toast('Дорога за воротами теряется в траве. Загляните на указатель', 'warn'); return null }
  if (r.demo) { G.vil = { uid: 'demo', own: 1, demo: 1, gold: 100000, data: G.demo ||= V.sample(), name: 'Пробный участок' }; return 'vil_demo' }
  if (r.own || r.uid === cloud.uid) { G.vil = { uid: cloud.uid, own: 1, data: G.hero.vil, name: G.hero.vil.n }; return 'vil_' + cloud.uid }
  const d = await cloud.village(r.uid).catch(() => null), v = V.clean(d?.d); if (!v) { toast('До этой деревни сейчас не добраться', 'warn'); return null }
  G.vil = { uid: r.uid, own: 0, data: v, name: v.n, owner: d.o, vr: 0 }; return 'vil_' + r.uid
}
// хозяин что-то построил, пока мы в гостях
export async function peek(vr) { if (!G.vil || G.vil.own || G.vil.vr === vr || G.vil.busy) return; G.vil.busy = 1; const d = await cloud.village(G.vil.uid).catch(() => null), v = V.clean(d?.d); if (v && S.loc === 'vil_' + G.vil?.uid) { G.vil.data = v; G.W.sync(v) } if (G.vil) { G.vil.vr = vr; G.vil.busy = 0 } }

// ─── Стройка: герой ходит, заготовка держится перед ним ───
export const start = (b) => { set({ build: b, panel: null }); sfx('door') }
export function stop() { const b = S.build; if (!b) return; if (b.back) { const v = here(); if (v) { v.b.push(b.back); keep() } } set({ build: null }); G.W?.ghost?.(null); if (dirty) keep(false) }
let g0 = null, cell = ''
const near = v => { let best = null, d = 2.4; for (const b of v.b) { const [w, dd] = V.size(b[0], b[3]), dx = Math.max(0, Math.abs(G.pos.x - b[1]) - w / 2), dz = Math.max(0, Math.abs(G.pos.z - b[2]) - dd / 2), k = Math.hypot(dx, dz) + (b[2] > G.pos.z ? .5 : 0); if (k < d) { d = k; best = b } } return best }
export function update(dt) {
  const b = S.build, v = here(); if (!b) return; if (!v || !G.W.ghost) { set({ build: null }); return }
  if (b.mode === 'put') { const [w, d] = V.size(b.id, b.rot), [x, z] = V.snap(b.id, b.rot, G.pos.x, G.pos.z - d / 2 - .9), bad = V.fit(v, b.id, x, z, b.rot); g0 = { id: b.id, x, z, rot: b.rot, w, d, bad }; G.W.ghost(g0); if (b.bad !== bad) set({ build: { ...b, bad } }) }
  else if (b.mode === 'pick') { const q = near(v); g0 = q; if (q) { const [w, d] = V.size(q[0], q[3]); G.W.ghost({ x: q[1], z: q[2], w, d, pick: 1 }) } else G.W.ghost(null); const n = q ? q[0] : null; if (b.on !== n) set({ build: { ...b, on: n } }) }
  else { const x = Math.floor(G.pos.x), z = Math.floor(G.pos.z), k = x + ',' + z, ok = Math.abs(x + .5) < V.HX && Math.abs(z + .5) < V.HZ; G.W.ghost({ x: x + .5, z: z + .5, w: 1, d: 1, bad: ok ? '' : 1 })
    if (b.pen && ok && k !== cell) { cell = k; if (b.path < 0) { if (v.p[k] !== undefined) { delete v.p[k]; dirty = 1; G.W.path(x, z, v.p); sfx('miss') } } else if (v.p[k] !== b.path) { const c = V.PATHS[b.path].cost; if (purse() < c) { toast('Золото на тропинку кончилось', 'warn'); set({ build: { ...b, pen: false } }); return } earn(-c); v.p[k] = b.path; dirty = 1; G.W.path(x, z, v.p); sfx('coin'); refresh() } }
    if (dirty && (dirty += dt) > 2.5) keep(false) }
}
export function put() {
  const b = S.build, v = here(); if (!b || !g0) return; const bad = V.fit(v, b.id, g0.x, g0.z, b.rot); if (bad) { sfx('miss'); return toast(bad, 'warn') }
  const I = V.item(b.id); if (!b.back && !pay(I.cost)) return; v.b.push([b.id, g0.x, g0.z, b.rot]); sfx('door'); buzz('medium'); G.W.emit?.(g0.x, .4, g0.z, ['#e8dcc0', '#a89080', '#8a6f5a'], 34, { v: 3, up: 2.4, g: 4, size: .16, life: .8, spread: g0.w }); if (b.back || I.one || I.w > 3) { set({ build: null }); G.W.ghost(null) } keep()
}
export const turn = () => { const b = S.build; if (b?.mode === 'put') { set({ build: { ...b, rot: (b.rot + 1) % 4 } }); sfx('coin') } }
export function lift() { const v = here(), q = S.build?.mode === 'pick' && near(v); if (!q) return; v.b = v.b.filter(b => b !== q); G.W.sync(v); set({ build: { mode: 'put', id: q[0], rot: q[3], back: q, bad: '' } }); sfx('key') }
export function raze() { const v = here(), q = S.build?.mode === 'pick' && near(v); if (!q) return; if (q[0] === 'hall') return toast('Ратушу можно только перенести', 'warn'); if (V.item(q[0]).beds && V.troops(v).all > V.beds(v) - V.item(q[0]).beds) return toast('Солдатам негде будет спать. Сначала постройте другой дом', 'warn'); const c = Math.floor(V.item(q[0]).cost / 2); v.b = v.b.filter(b => b !== q); earn(c); sfx('hurt'); G.W.emit?.(q[1], .5, q[2], ['#8a6f5a', '#6b4a35', '#a89080'], 40, { v: 3, up: 3, g: 6, size: .18, life: .8, spread: 2 }); toast(`Разобрано, вернулось ${c} золота`); keep() }

// ─── Армия ───
export function train(k, n) { const v = here(), c = V.UNITS[k].cost * n; if (purse() < c) return toast('Не хватает золота', 'warn'); if (!V.train(v, k, n, Date.now(), speed())) return toast('Не получилось: проверьте места в домах', 'warn'); earn(-c); sfx('coin'); keep(false) }
export function upForge() { const v = here(); if (v.forge >= V.FORGE || !pay(V.forgeCost(v.forge))) return; v.forge++; sfx('level'); keep(false) }
export function upHall() { const v = here(), L = V.HALL[v.hall + 1]; if (!L || !pay(L.cost)) return; v.hall++; sfx('level'); buzz('good'); toast(`Ратуша ${v.hall} уровня`, 'good', 'star'); keep() }
export function raid(id, u) { const v = here(); if (!V.send(v, id, u, Date.now(), speed())) { toast('Отряд не вышел', 'warn'); return false } sfx('warp'); toast('Отряд ушёл на вылазку', 'good'); keep(); return true }
export function claim(i) {
  const v = here(), h = G.hero, demo = G.vil.demo, o = V.claim(v, i, h.lvl, Date.now(), speed()); if (!o) return; earn(o.gold); const got = { title: `${o.raid.name}: ${o.mood}`, gold: o.gold, items: [], mats: o.mats, d20: o.d, demo, hurt: Object.entries(o.hurt).map(([k, n]) => [V.UNITS[k].name, n]) }
  for (const it of o.items) { if (demo) got.items.push(it); else if (h.inv.length >= R.BAG) { h.gold += R.sellPrice(it); got.full = true } else { h.inv.push(it); got.items.push(it) } }
  if (!demo) stat(h, 'raid')
  if (!demo) for (const [id, n] of o.mats) add(h, id, n)
  if (o.pots && !demo) { h.pots.hp++; got.pot = 'hp' } sfx(o.d === 20 ? 'crit' : 'coin'); keep(); set({ loot: got, panel: null })
}
// время идёт, даже когда героя нет в деревне
export function clock() {
  const now = Date.now(), h = G.hero; if (!h) return; const list = [[h.vil, 0], [G.demo, 1]]
  for (const [v, demo] of list) { if (!v) continue; const r = V.tick(v, now), at = here() === v; if (!r.ch) continue; if (!demo || at) for (const [k, u, n] of r.done) toast(k === 'raid' ? `Отряд вернулся: ${V.raidBy(u).name}. Добыча ждёт в казарме` : k === 'q' ? `Обучены: ${V.UNITS[u].name.toLowerCase()} ×${n}` : `Встали в строй: ${V.UNITS[u].name.toLowerCase()} ×${n}`, 'good', k === 'raid' ? 'star' : 'shield'); if (at) G.W.sync(v); demo ? refresh() : commit() }
}

// ─── Гости ───
export async function invite(uid, on) { const v = G.hero.vil; v.inv = on ? [...new Set([...(v.inv || []), uid])].slice(-60) : (v.inv || []).filter(x => x !== uid); keep(false); publish(true) }
export async function invites(quiet) {
  const h = G.hero, l = (await cloud.villages().catch(() => [])).filter(x => x.uid !== cloud.uid && ((x.inv || []).includes(cloud.uid) || (x.open && x.clan && x.clan === h?.clan?.id))); if (!quiet) return l
  let seen = []; try { seen = JSON.parse(localStorage.getItem('ashbones:inv')) || [] } catch { } const fresh = l.filter(x => !seen.includes(x.uid)); if (fresh.length && S.screen === 'game' && !S.battle) { toast(`${fresh[0].o} зовёт вас в деревню «${fresh[0].n}». Указатель в конце аллеи`, 'good', 'star'); try { localStorage.setItem('ashbones:inv', JSON.stringify([...seen, ...fresh.map(x => x.uid)].slice(-80))) } catch { } } return l
}

// Общий бой группы. Один враг на всех, до четырёх героев, ход за ходом:
//  раунд — каждый делает своё действие (одновременно), потом враг бьёт одного или нескольких, и снова раунд.
// Ведёт бой тот, кто его начал (st.h). Он хранит здоровье врага и журнал событий L, остальные шлют ему свои действия a
// и проигрывают журнал по порядку. Свои броски, урон и здоровье считает каждый у себя теми же правилами, что и в одиночном бою.
// Ведущий ушёл или пропал — бой подхватывает следующий из списка: всё нужное для этого лежит в состоянии.
//  cb: { id, a: [последние действия], s: состояние (только у ведущего) }, ce — то же для только что оконченного боя
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import * as R from './rules.js'
import { byId, anySkill } from './skills.js'
import { MOVES, HERO_DODGE, heroCrit, parseFx } from './moves.js'
import { G, E } from './engine.js'
import * as X from './expedition.js'
import * as SF from './serpfight.js'
import * as PT from './party.js'
import { ME } from './arena.js'
export const MAXC = 4, TURN = 30000
const now = () => Date.now(), num = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : 0)), int = (v, a, b) => Math.round(num(v, a, b)), txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, '').slice(0, n)
let C = null, tail = null; const skip = new Set(), done = new Set()

// ─── Проверка того, что пришло по сети ───
const T = ['a', 'f', 'r', 'n', 'j', 'b', 'z', 'k', 'e'], HP = 99999
const cleanAct = p => ({ n: int(p.n, 0, 1e6), k: p.k === 'r' ? 'r' : 'a', r: int(p.r, 0, 9999), a: txt(p.a, 16), d: int(p.d, 0, 9999), p: (Array.isArray(p.p) ? p.p : []).slice(0, 8).map(v => int(v, 0, 9999)), b: int(p.b, 0, 9999), c: p.c ? 1 : 0, o: p.o ? 1 : 0, w: p.w ? 1 : 0, s: int(p.s, 0, 3), u: p.u ? 1 : 0, g: int(p.g, 0, 9), v: p.v ? 1 : 0, hl: int(p.hl, 0, 9999), aid: num(p.aid, 0, .6), x: txt(p.x, 160), f: int(p.f, 0, 1e6), rip: int(p.rip, 0, 9999), lc: int(p.lc, 0, 9999), dn: p.dn ? 1 : 0, mg: p.mg ? 1 : 0 })
export function clean(c) {
  if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !/^[\w-]{4,40}$/.test(c.id)) return null
  const o = { id: c.id, a: (Array.isArray(c.a) ? c.a : []).slice(-6).filter(p => p && typeof p === 'object').map(cleanAct) }, s = c.s
  if (!s || typeof s !== 'object' || !Object.hasOwn(R.MOBS, s.kind) || !Array.isArray(s.ros) || !Array.isArray(s.L) || !Array.isArray(s.at) || s.at.length !== 5 || !s.at.every(Number.isFinite)) return o
  o.s = { h: txt(s.h, 16), q: int(s.q, 0, 1e6), kind: s.kind, lvl: int(s.lvl, 1, 99), k: int(s.k, -1, 999), at: s.at.map(v => num(v, -130, 130)), hp: int(s.hp, 0, HP), max: int(s.max, 1, HP), base: int(s.base, 1, HP), rd: int(s.rd, 1, 9999), hv: s.hv ? 1 : 0, ph: s.ph ? 1 : 0, M: { w: s.M?.w ? 1 : 0, s: int(s.M?.s, 0, 3), u: s.M?.u ? 1 : 0, z: s.M?.z ? 1 : 0 }, end: int(s.end, 0, 2),
    ros: s.ros.slice(0, MAXC).filter(m => m && typeof m === 'object').map(m => ({ i: txt(m.i, 16), n: txt(m.n, 16), dn: m.dn ? 1 : 0, ac: int(m.ac, 0, 9999), g: int(m.g, 0, 1e6), sl: int(m.sl, 0, 3), gd: m.gd ? 1 : 0, sh: m.sh ? 1 : 0 })),
    w: (Array.isArray(s.w) ? s.w : []).slice(0, 6).map(w => ({ i: txt(w?.i, 16), q: int(w?.q, 0, 1e6) })),
    L: s.L.slice(-18).filter(e => e && T.includes(e.t)).map(e => ({ ...cleanAct(e), t: e.t, q: int(e.q, 0, 1e6), i: txt(e.i, 16), nm: txt(e.nm, 16), hp: int(e.hp, 0, HP), max: int(e.max, 1, HP), rl: int(e.rl, 1, 20), hv: e.hv ? 1 : 0, sl: int(e.sl, 0, 3), rd: int(e.rd, 0, 9999), win: e.win ? 1 : 0 })) }
  return o
}
// ─── Что рассылаю я ───
export function state() {
  const o = {}; if (C) o.cb = { id: C.id, a: C.acts, ...(C.st.h === ME && { s: C.st }) }
  if (tail) { if (now() > tail.till) tail = null; else o.ce = { id: tail.id, a: [], s: tail.s } } return o
}
export const pos = () => (C ? G.bh : null)
const mem = i => C?.st.ros.find(m => m.i === i), host = () => C?.st.h === ME, up = () => C.st.ros.filter(m => !m.dn), ally = i => [...G.peers.values()].find(e => e.p.i === i), many = () => C?.st.ros.length > 1
export const crowd = () => C?.st.ros.length || 0
// места: герой напротив врага, друзья по бокам и за спиной; в стену никого не ставим
function slots(at) {
  const [cx, cz, dx, dz] = at, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, b = [cx - dx, cz - dz], o = [[0, 0], [1.55, -.25], [-1.55, -.25], [0, -1.6], [1.2, -1.4], [-1.2, -1.4], [.95, 0], [-.95, 0], [0, -.9]].map(([p, f]) => [b[0] - fz * p + fx * f, b[1] + fx * p + fz * f])
  const ok = o.filter((p, i) => !i || !G.W.blocked(p[0], p[1], .3)); while (ok.length < MAXC) ok.push([b[0] - fx * .5 * ok.length, b[1] - fz * .5 * ok.length]); return ok.slice(0, MAXC)
}
export function spot(i) { const m = mem(i); return m && C.sl[m.sl] }
const ui = () => S.battle?.co && E.bset({ ros: C.st.ros.map(m => ({ i: m.i, n: m.n, dn: m.dn, ok: m.ac >= C.st.rd })) })

// ─── Начать или войти ───
// вызывается из battle(): мой новый бой сразу открыт для группы
export function open(m, sp) {
  const mob = m.st, me = { i: ME, n: G.hero.name, dn: 0, ac: 0, g: 0, sl: 0, gd: 0, sh: 0 }, at = [...sp.c, sp.dx, sp.dz, sp.dir || 2]
  C = { id: R.uid().replace(/[^\w-]/g, '').slice(0, 20), m, acts: [], n: 0, Q: [], qd: 0, rt: now(), ft: 0, sl: slots(at), miss: new Map(), st: { h: ME, q: 0, kind: m.kind, lvl: m.lvl, k: m.k ?? -1, at, hp: mob.hp, max: mob.max, base: mob.max, rd: 1, hv: 0, ph: 0, M: { w: G.bs.weak ? 1 : 0, s: 0, u: 0, z: 0 }, end: 0, ros: [me], w: [], L: [] } }
  E.bset({ co: 1 }); ui(); C.mt = now(); E.kick()
}
const inRun = p => p.l === S.loc && (S.loc !== 'dungeon' || (p.rn && p.rn === X.runKey()))
// бой друга с этим же врагом: вместо второго боя войдём в него
export function taken(m) { if (m.k === undefined) return null; for (const p of PT.all()) if (inRun(p) && p.cb?.s && !p.cb.s.end && p.cb.s.k === m.k && p.cb.s.kind === m.kind && p.cb.s.ros.length < MAXC && !C) return p; return null }
export function enter(p) {
  const s = p.cb?.s; if (C || S.battle || !s || s.end || s.ros.length >= MAXC) return false
  let m = s.k >= 0 && G.mobs.find(q => q.k === s.k && q.kind === s.kind && !q.gone && !q.dead); if (!m) m = E.spawn(s.kind, s.lvl, s.at[0] + s.at[2], s.at[1] + s.at[3])
  m.lvl = s.lvl; m.st = { ...R.makeMob(s.kind, s.lvl), dungeon: S.loc === 'dungeon' }; m.spot = { c: [s.at[0], s.at[1]], dx: s.at[2], dz: s.at[3], dir: s.at[4] }; skip.delete(p.cb.id)
  const old = [G.pos.x, G.pos.z], sl = slots(s.at), busy = s.ros.map(x => x.sl), my = [0, 1, 2, 3].find(i => !busy.includes(i)) ?? 3
  E.battle(m, 1); m.st.hp = s.hp; m.st.max = s.max
  C = { id: p.cb.id, m, acts: [], n: now() % 1e6 | 0, Q: [], qd: s.q, rt: now(), ft: 0, sl, join: now(), miss: new Map(), st: s }
  stand(sl[my]); G.back = Math.hypot(old[0] - sl[my][0], old[1] - sl[my][1]) < 9 ? old : [...sl[my]]
  E.bset({ co: 1, phase: 'wait', mob: { ...m.st }, say: `Вы вступаете в бой: ${m.st.name}` }); ui(); set({ coop: null }); E.kick(); return true
}
function stand(p) { const h = E.hero(), a = Math.atan2(G.bm[0] - p[0], G.bm[1] - p[1]); G.bh = [...p]; h.g.position.set(p[0], 0, p[1]); h.face(a) }

// ─── Ведущий ───
function log(t, o = {}) { const s = C.st; s.q++; const e = { t, q: s.q, hp: s.hp, max: s.max, ...o }; s.L = [...s.L, e].slice(-18); C.Q.push(e); C.qd = s.q; E.kick(); queueMicrotask(drain); return e }
function apply(i, p) { // действие участника
  const s = C.st, m = mem(i); if (!m || s.end || p.n <= m.g) return; m.g = p.n
  if (p.k === 'r') { const w = s.w.findIndex(x => x.i === i && x.q === p.f); if (w < 0) return; s.w.splice(w, 1); s.hp = Math.max(0, Math.min(s.max, s.hp - p.rip + p.lc)); m.dn = p.dn; m.gd = 0; log('r', { ...p, i }); return judge() }
  if (m.dn) return; s.hp = Math.max(0, s.hp - p.d - p.b); m.gd = p.g ? 1 : 0; m.sh = p.v; if (p.r === s.rd) m.ac = s.rd; if (p.w) s.M.w = 1; if (p.s) s.M.s = Math.max(s.M.s, p.s); if (p.u && !s.M.z) s.M.u = 1
  log('a', { ...p, i }); if (p.aid > 0) for (const q of s.ros) if (q.dn) { q.dn = 0; q.ac = s.rd } judge()
}
function judge() { // чем закончился шаг
  const s = C.st; if (s.end) return; if (s.hp <= 0) return over(1); if (!up().length) return over(0)
  if (s.ph) { if (!s.w.length) round() } else if (up().every(m => m.ac >= s.rd)) foe()
}
function over(win) { const s = C.st; s.end = win ? 1 : 2; log('e', { win }); tail = { id: C.id, s, till: now() + 12000 } }
function foe() {
  const s = C.st, M = s.M; s.ph = 1; C.ft = now(); if (M.u) { M.u = 0; M.z = 1; M.w = 0; log('k'); return round() }
  // один удар за ход; вожак и хозяин против группы бьют чаще, а оборона притягивает удар на себя
  const big = C.m.st.boss || C.m.st.elite, n = s.ros.length, hits = !s.hv && SF.wide(C.m, s.rd) ? up().length : Math.min(up().length, big ? Math.max(1, Math.ceil(n * .6)) : n > 2 ? 2 : 1), pool = [...up()]
  for (let j = 0; j < hits; j++) { const wt = pool.map(m => (m.gd ? 2.6 : m.sh ? .25 : 1)); let r = Math.random() * wt.reduce((a, b) => a + b, 0), x = 0; while (x < pool.length - 1 && (r -= wt[x]) > 0) x++; const t = pool.splice(x, 1)[0], e = log('f', { i: t.i, rl: G.force?.length && t.i !== ME ? G.force.shift() : R.d20(), hv: s.hv, w: M.w, s: M.s }); s.w.push({ i: t.i, q: e.q }) }
  M.w = 0; if (M.s) M.s--; M.z = 0
}
function round() { const s = C.st; s.ph = 0; s.w = []; s.rd++; s.hv = (C.m.st.boss || C.m.st.elite) && s.rd % 3 === 0 ? 1 : 0; for (const m of s.ros) { m.sh = 0; m.gd = 0 } C.rt = now(); log('n', { rd: s.rd, hv: s.hv, s: s.M.s }) }
function drop(i) { const s = C.st, m = mem(i); if (!m) return; s.ros = s.ros.filter(x => x !== m); s.w = s.w.filter(w => w.i !== i); if (s.ros.length) thin(s); log('b', { i, nm: m.n }); if (s.ros.length) judge() }
function thin(s) { const k = s.hp / s.max; s.max = Math.max(s.base, s.max - Math.round(s.base * .6)); s.hp = Math.max(1, Math.min(s.max, Math.round(s.max * k))) } // героев меньше — враг слабее
function admit(p) { // новый участник: враг крепчает на 60% своего здоровья
  const s = C.st; if (s.end || s.ros.length >= MAXC || mem(p.i)) return; const sl = [0, 1, 2, 3].find(i => !s.ros.some(m => m.sl === i)), k = s.hp / s.max, add = Math.round(s.base * .6)
  s.max += add; s.hp = Math.min(s.max, Math.round(s.hp + add * k)); s.ros.push({ i: p.i, n: p.n, dn: 0, ac: s.ph ? s.rd : s.rd - 1, g: 0, sl, gd: 0, sh: 0 }); C.rt = now(); log('j', { i: p.i, nm: p.n, sl })
}
// ─── Новости от друзей (только свои по группе) ───
export function hear(p) {
  const near = inRun(p)
  if (C) {
    for (const c of [p.cb, p.ce]) if (c?.id === C.id && c.s && c.s.q > C.st.q) take(c.s)
    if (!C) return; const s = C.st, mine = p.cb?.id === C.id
    if (host() && near && !s.end) { if (mine) { if (!mem(p.i)) admit(p); C.miss.delete(p.i); for (const a of p.cb.a) apply(p.i, a) } else if (mem(p.i)) { const t = C.miss.get(p.i) || now(); C.miss.set(p.i, t); if (now() - t > 2500) drop(p.i) } }
    else if (host() && !near && mem(p.i)) drop(p.i)
    // двое ударили одного врага одновременно: остаётся бой того, чей номер меньше
    if (C && host() && near && !s.end && s.ros.length === 1 && p.cb?.s && !p.cb.s.end && p.cb.id !== C.id && s.k >= 0 && p.cb.s.k === s.k && p.cb.s.kind === s.kind && p.i < ME && !C.mine && !C.run) { const m = C.m; C = null; set({ battle: null }); m.spot = null; G.pos.set(G.back[0], 0, G.back[1]); enter(p) }
    return
  }
  // друг дерётся рядом: его враг стоит на месте и у нас
  const s = p.cb?.s; if (!near || !s || s.end || S.battle) { if (S.coop?.i === p.i) set({ coop: null }); return }
  const q = s.k >= 0 && G.mobs.find(q => q.k === s.k && q.kind === s.kind && !q.dead && !q.gone); if (q) { q.calm = Math.max(q.calm || 0, 2); q.vx = q.vz = 0; q.t = 2; q.g.position.set(s.at[0] + s.at[2], 0, s.at[1] + s.at[3]); q.rig.face(Math.atan2(-s.at[2], -s.at[3])) }
  if (s.ros.length >= MAXC || done.has(p.cb.id)) return; const d = Math.hypot(s.at[0] - G.pos.x, s.at[1] - G.pos.z)
  if (!skip.has(p.cb.id) && d < (S.loc === 'dungeon' ? 20 : 15) && E.free()) { sfx('crit'); buzz('good'); return void enter(p) }
  if (S.coop?.id !== p.cb.id) set({ coop: { i: p.i, n: p.n, id: p.cb.id, kind: s.kind, name: R.MOBS[s.kind].name } })
}
export function help() { const c = S.coop, p = c && PT.all().find(q => q.i === c.i); if (p && E.free()) enter(p) }
function take(s) { // состояние новее моего
  const was = C.qd; C.st = s; for (const e of s.L) if (e.q > was) C.Q.push(e); C.qd = s.q; if (s.h === ME) { C.rt = now(); C.ft = now(); C.miss.clear() } ui(); drain()
}
// раз в полсекунды
export function watch() {
  if (S.coop && !PT.all().some(p => p.i === S.coop.i && p.cb?.id === S.coop.id && inRun(p))) set({ coop: null }); if (!C) return; const s = C.st, a = new Map(PT.all().map(p => [p.i, p])), gone = i => i !== ME && !a.has(i)
  if (!S.battle?.co) { C = null; return }
  if (host()) {
    if (s.end) return drain(); for (const m of [...s.ros]) if (gone(m.i)) drop(m.i); if (!C) return
    if (!s.ph && many() && now() - C.rt > TURN + 2500) for (const m of up()) if (m.ac < s.rd && !(m.i === ME && C.mine)) { m.ac = s.rd; log('z', { i: m.i, nm: m.n }) }
    if (s.ph && now() - C.ft > 24000) for (const w of [...s.w]) if (w.i !== ME) { s.w = s.w.filter(x => x !== w); log('r', { i: w.i, f: w.q, x: 'удар прошёл мимо' }) }
    judge()
  } else if (!s.end) {
    if (gone(s.h)) { const next = s.ros.find(m => m.i === ME || !gone(m.i)); if (next?.i === ME) { const h = s.h; s.h = ME; C.rt = C.ft = now(); toast('Ведущий пропал. Бой продолжается', 'warn'); drop(h) } }
    if (C.join && !mem(ME) && now() - C.join > 12000) { toast('Не удалось войти в бой: связь подвела', 'warn'); return E.end() }
  }
  if (many() && S.battle.phase === 'player') { const left = Math.max(0, Math.ceil((TURN - (now() - (C.mt || now()))) / 1000)); if (S.battle.left !== left) E.bset({ left }) }
  drain()
}
// ─── Мой ход ───
export async function turn() { const c = C; if (!c) return true; c.mine = 1; while (c.run && C === c) await new Promise(r => setTimeout(r, G.fast ? 4 : 30)); if (C !== c || c.st.end) { if (C === c) { c.mine = 0; drain() } return false } G.bs.dazed = c.st.M.z; G.bs.stun = 0; return true }
function send(p) { p = { ...cleanAct({ ...p, n: ++C.n }) }; C.acts = [...C.acts, p].slice(-6); if (host()) apply(ME, p); else { C.pend = (C.pend || 0) + (p.k === 'a' ? p.d + p.b : p.rip - p.lc); E.kick() } return p }
export function acted(a, r, burn, stone) {
  const c = C, st = G.bs; if (!c) return; if (stone) c.stone = 1; c.mine = 0; E.bset({ phase: 'wait' })
  send({ k: 'a', r: c.st.rd, a: a.id, d: r.dmg, p: r.parts, b: burn, c: r.crit, o: r.ok, w: st.weak > 0, s: st.slow, u: r.stun, g: st.guard, v: st.stealth > 0, hl: r.heal, aid: a.self?.heal && G.hero.cls === 'priest' ? (r.ok ? .5 : .25) * a.self.heal : 0, x: r.text }); st.stun = 0; ui(); drain()
}
// ─── Проигрываем журнал ───
async function drain() {
  const c = C; if (!c || c.run) return; c.run = 1
  try { while (C === c && !c.mine && c.Q.length && S.battle) await play(c.Q.shift()) } catch (e) { console.warn('coop', e) } c.run = 0
}
const back = e => { e.rig.act?.end(); e.rig.act = null; const b = e.rig.j.body.rotation; b.x = b.y = b.z = 0 }
async function play(e) {
  const c = C, s = c.st, m = c.m, mob = m.st, h = G.hero, mine = e.i === ME, who = mine ? null : ally(e.i), name = mine ? h.name : mem(e.i)?.n || e.nm || 'Друг'
  const sync = () => { if (mine && !host() && (e.t === 'a' || e.t === 'r')) c.pend = Math.max(0, (c.pend || 0) - (e.t === 'a' ? e.d + e.b : e.rip - e.lc)); mob.max = e.max; mob.hp = Math.max(0, e.hp - (host() ? 0 : c.pend || 0)); E.bset({ mob: { ...mob } }) }
  if (e.t === 'j') { if (mine) { c.join = 0; stand(c.sl[e.sl]); if (!s.ph) ready() } else { toast(`${name} вступает в бой`, 'good', 'sword'); sfx('crit') } sync(); ui(); return E.bset({ say: `${mine ? 'Вы' : name} в бою. ${mob.name} крепчает` }) }
  if (e.t === 'b') { sync(); ui(); return E.bset({ say: `${name} покидает бой` }) }
  if (e.t === 'z') { if (mine && S.battle.phase === 'player') E.bset({ phase: 'wait' }); ui(); return E.bset({ say: `${mine ? 'Вы пропустили' : name + ' пропускает'} ход` }) }
  if (e.t === 'a') {
    if (mine) return sync(); if (who) await show(who, e, mob); sync(); ui(); E.bset({ say: `${name}. ${e.x}` }); const d = R.derive(h)
    if (e.aid > 0) { const n = Math.min(d.hp - h.hp, Math.round(d.hp * e.aid)); if (n > 0) { const was = c.down; h.hp += n; E.pop(G.bh, '+' + n, 'heal'); E.hero().flash('#ffe9a0'); sfx('heal'); if (was) { c.down = 0; const H = E.hero(); H.act?.end(); H.act = null; E.bset({ phase: 'wait', say: `${name} поднимает вас на ноги` }) } else E.bset({}) } }
    return E.wait(160)
  }
  if (e.t === 'k') { E.bset({ phase: c.down ? 'down' : 'enemy', say: `${mob.name} оглушён и пропускает ход` }); G.bs.heavy = 0; for (let i = 0; i < 3; i++) { E.stars(m); await E.wait(230) } return }
  if (e.t === 'f') {
    if (!c.down) E.bset({ phase: 'enemy' }); if (!mine) return E.bset({ say: `${mob.name} ${e.hv ? 'обрушивается на' : 'бросается на'} героя ${name}` })
    Object.assign(G.bs, { heavy: e.hv, weak: e.w, slow: e.s, turn: s.rd }); c.hit = 1; const hp0 = mob.hp; G.force = [e.rl]; const er = await E.foe(m); if (C !== c) return; G.bs.heavy = 0; const dn = h.hp <= 0
    if (!host()) mob.hp = hp0; send({ k: 'r', f: e.q, d: er.dmg, c: er.crit, o: er.ok, mg: er.mega, g: er.guard, rip: er.rip || 0, lc: er.leech || 0, dn, x: er.text }); if (dn) fall(); return
  }
  if (e.t === 'r') {
    if (mine) return sync(); if (who) { const sp = SF.plan(m, { turn: s.rd, heavy: s.hv }, 1), mv = { ...MOVES[m.kind], ...(sp?.mv && { a: sp.mv, c: sp.mv }) }, info = R.MOBS[m.kind], to = spot(e.i) || [who.g.position.x, who.g.position.z]; who.busy = 1; if (sp?.id === 'gaze') { m.rig.play('ana_gaze'); E.pop(to, 'взгляд', 'miss'); await E.wait(260) } else
      await E.strike({ who: 'foe', rig: m.rig, from: G.bm, frig: who.rig, to, move: e.mg ? mv.c : mv.a, dodges: HERO_DODGE[who.p.c], fatal: e.dn, far: !!info.ranged, speed: mob.boss ? .85 : 1, ranged: info.ranged && (!e.mg || mv.c[0] === 'volley') && [info.ranged, '#ffffff'], outcome: e.o ? (e.mg ? 'crit' : 'hit') : e.g ? 'block' : 'miss', onHit() { if (e.o) { sfx('hit'); E.shake(.2); E.pop(to, e.d ? '−' + e.d : 'щит', e.d ? 'hurt' : 'miss'); if (e.lc) E.pop(G.bm, '+' + e.lc, 'heal') } else { sfx('miss'); E.pop(to, e.g ? 'блок' : 'уклонение', 'miss') } if (e.rip) E.pop(G.bm, '−' + e.rip, 'dmg') } }); who.busy = 0; if (e.dn) who.rig.play('kneel', .9) }
    sync(); ui(); E.bset({ say: `${name}${e.dn ? ' падает' : ''}. ${e.x}` }); return E.wait(180)
  }
  if (e.t === 'n') { sync(); for (const q of s.ros) { const a = ally(q.i); if (a && !q.dn && a.rig.act?.name === 'kneel') back(a) } if (!c.hit) { G.bs.open = 0; if (G.bs.stealth > 0) G.bs.stealth-- } c.hit = 0; Object.assign(G.bs, { weak: 0, slow: e.s, heavy: e.hv }); ui(); if (c.down) return; await E.dot(); if (C === c) ready(); return }
  if (e.t === 'e') {
    done.add(c.id); sync(); const H = E.hero(); for (const q of s.ros) { const a = ally(q.i); if (a) { if (a.rig.act?.name === 'kneel') back(a); if (e.win) a.rig.play('cheer') } }
    if (e.win) { if (c.down || h.hp <= 0) { h.hp = Math.max(1, Math.ceil(R.derive(h).hp * .3)); H.act?.end(); H.act = null; c.down = 0 } mob.hp = 0; mob.xp = Math.min(mob.xp, R.makeMob(m.kind, h.lvl + 3).xp); void E.win(m, c.id) } else { h.hp = 0; void E.lose(mob) }
  }
}
function ready() { if (!S.battle || C.down || mem(ME)?.ac >= C.st.rd) return; if (C.stone) { C.stone = 0; E.hero().flash('#c8d4cc'); E.bset({ phase: 'wait', say: 'Вы каменный и пропускаете ход' }); send({ k: 'a', r: C.st.rd, a: 'stone', d: 0, x: 'Окаменел и пропускает ход' }); return void drain() } C.mt = now(); E.bset({ phase: 'player', st: { ...G.bs }, left: TURN / 1000 }); if (many()) sfx('coin') }
function fall() { const c = C; if (!c) return; c.down = 1; E.hero().play('kneel', .9); sfx('fumble'); buzz('bad'); if (c.st.ros.some(m => m.i !== ME && !m.dn)) E.bset({ phase: 'down', say: 'Вы упали. Победят друзья — встанете вместе с ними' }) }
// действие друга: то же движение и те же вспышки, что видит он сам
async function show(w, e, mob) {
  const a = byId[w.p.c]?.[e.a] || anySkill(e.a), from = spot(e.i) || [w.g.position.x, w.g.position.z], to = G.bm, m = C.m, icon = w.p.e?.w?.[0], fx = E.fx(); w.busy = 1
  if (a?.mult) {
    const far = !!(a.far || a.shot), big = f => { const q = parseFx(f); return `${f.replace(/ x[\d.]+/, '')} x${(q.s * 1.3).toFixed(2)}` }, move = e.c && a.tab === 'hit' && !far ? heroCrit(w.p.c, icon, false) : e.c ? [a.v[0], ...a.v.slice(1).map(big), 'ring #ffffff x1.5'] : a.v
    await E.strike({ who: 'ally', rig: w.rig, from, frig: m.rig, to, move, dodges: MOVES[m.kind].d, fatal: e.hp <= 0, far, shots: a.shots || 1, ranged: a.shot, big: a.big, speed: 1.15, run: v => { w.run = v }, outcome: e.c ? 'crit' : e.o ? 'hit' : 'miss', onHit() { if (e.o) e.p.forEach((n, i) => setTimeout(() => { if (!S.battle) return; sfx('hit'); E.pop([to[0] + (i - (e.p.length - 1) / 2) * .5, to[1]], '−' + n, e.c ? 'crit' : 'ally') }, i * (G.fast ? 1 : 130))); else { sfx('miss'); E.pop(to, 'мимо', 'miss') } } }); if (e.u) E.stars(m)
  } else if (a?.self) { const at = a.onFoe ? to : from, q = w.rig.play(a.v[0], 1.2); await q.hit; sfx(a.self.heal ? 'heal' : 'warp'); for (const f of a.v.slice(1)) fx.play({ ...parseFx(f), x: at[0], z: at[1], dx: 0, dz: 1, ang: 0 }); await q.done }
  else if (e.a === 'stone') { w.rig.flash('#c8d4cc'); await E.wait(300) } else if (e.a === 'guard' || e.a === 'run') { w.rig.play('block'); await E.wait(380) } else { const q = w.rig.play('drink', 1.2); await q.done }
  if (e.hl) E.pop(from, '+' + e.hl, 'heal'); if (e.b) { E.pop(to, '−' + e.b, 'burn'); m.rig.flash('#ff7a2e') } w.busy = 0
}
// бой для меня закончен: победа, поражение или побег
export function closed() {
  const c = C; if (!c) return; C = null; c.m.spot = null; for (const e of G.peers.values()) { e.run = 0; e.busy = 0; if (e.rig.act?.name === 'kneel') back(e) } skip.add(c.id); set({ coop: null })
  if (c.st.end) return; if (c.st.ros.length > 1) c.m.st = null
  // ушёл ведущий: передаём бой следующему
  if (c.st.h === ME && c.st.ros.length > 1) { const s = { ...c.st, ros: c.st.ros.filter(m => m.i !== ME), w: c.st.w.filter(w => w.i !== ME) }; s.h = s.ros[0].i; thin(s); s.q++; s.L = [...s.L, { t: 'b', q: s.q, i: ME, nm: G.hero.name, hp: s.hp, max: s.max }].slice(-18); tail = { id: c.id, s, till: now() + 12000 } } E.kick()
}

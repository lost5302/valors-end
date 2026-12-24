// Море на всех. Чужие корабли видно в вольном море, а друзья из группы плывут на одном корабле.
// Корабль ведёт капитан: у него настоящие ветер, враги и чудища. Гости рисуют то же самое по его рассказу и шлют ему свои дела.
//  sh капитана: { x, z, y, v, s, h, n, lk, m, dx, dz, wx, e: враг, b: чудище, fl: находки, w: волна, a: [последние дела] }
//  sh гостя:    { c: номер капитана, m, dx, dz, hm: [поворот, паруса], a }
// Дела повторяются в нескольких посылках и имеют номер, поэтому потеря одной посылки не страшна.
import * as THREE from 'three'
import { S, set, toast } from '../store.js'
import { buzz } from '../sfx.js'
import { cloud } from '../net/cloud.js'
import * as PT from '../game/party.js'
import { ME } from '../game/arena.js'
import { heroRig } from '../game/voxel.js'
import { appear } from '../game/looks.js'
import * as SN from './sound.js'
import { makeShip, lookOf, deckY, PAINT, HULLS, SAILS, INKS, FLAGS, MARKS, FIGS } from './ship.js'
import { makeWake, height, sea as wave } from './water.js'
import { WEATHER } from './heaven.js'
import { makeFloat, FLOAT } from './faraway.js'
import { makeKraken, makeSerpent } from './beasts.js'
import { KIT, PETS, TROPHY, HEADS, UPMAX, ISLES, EDGE, sea as own, stow, count, note, onIsle } from './isledata.js'
import { MATES } from './seatales.js'
import { HIRE_IDS, hired } from './hires.js'
import * as SEA from './voyage.js'
const { sin, cos, min, max, abs, hypot, PI, round } = Math
const now = () => Date.now(), num = (v, a, b) => max(a, min(b, Number.isFinite(v) ? v : 0)), int = (v, a, b) => round(num(v, a, b)), txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, n), has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), r1 = v => round(v * 10) / 10, r2 = v => round(v * 100) / 100
const EX = [EDGE[0] - 300, EDGE[1] + 300], EZ = [EDGE[2] - 300, 200] // пределы моря с запасом: карта растёт, числа берём из неё
const MODES = ['helm', 'deck', 'guns', 'shore'], LIVE = 8000, KINDS = ['tsar', 'corsair', 'trade', 'hunter', 'ghost', 'head', 'kraken', 'serpent'], HEADK = Object.keys(HEADS)

// ─── Проверка того, что пришло по сети ───
const cleanLk = l => { const a = Array.isArray(l) ? l : [], u = Array.isArray(a[6]) ? a[6] : []; return { o: { hull: has(HULLS, a[0]) ? a[0] : 'oak', sail: has(SAILS, a[1]) ? a[1] : 'linen', ink: int(a[2], 0, INKS.length - 1), flag: int(a[3], 0, FLAGS.length - 1), mark: has(MARKS, a[4]) ? a[4] : 'crown', fig: has(FIGS, a[5]) ? a[5] : 'horse', up: { hull: int(u[0], 0, UPMAX), guns: int(u[1], 0, UPMAX), sails: int(u[2], 0, UPMAX) } }, save: { kit: Object.fromEntries((Array.isArray(a[7]) ? a[7] : []).filter(k => has(KIT, k) || k === 'harpoon').slice(0, 24).map(k => [k, 1])), tro: (Array.isArray(a[8]) ? a[8] : []).filter(k => has(TROPHY, k)).slice(0, 12) }, hire: (Array.isArray(a[9]) ? a[9] : []).filter(k => HIRE_IDS.includes(k)).slice(0, 14), mates: (Array.isArray(a[10]) ? a[10] : []).filter(k => has(MATES, k)).slice(0, 8), pet: has(PETS, a[11]) ? a[11] : '' } }
export function clean(s) {
  if (!s || typeof s !== 'object') return null; const o = { m: MODES.includes(s.m) ? s.m : 'deck', dx: num(s.dx, -3.4, 3.4), dz: num(s.dz, -12.5, 11.5), a: (Array.isArray(s.a) ? s.a : []).slice(-8).filter(a => Array.isArray(a) && Number.isInteger(a[0]) && typeof a[1] === 'string') }
  if (typeof s.c === 'string') { o.c = txt(s.c, 16); if (Array.isArray(s.hm)) o.hm = [num(s.hm[0], -1, 1), int(s.hm[1], 0, 3)]; return o }
  if (!Number.isFinite(s.x) || !Number.isFinite(s.z)) return null
  Object.assign(o, { x: num(s.x, ...EX), z: num(s.z, ...EZ), y: num(s.y, -4, 4), v: num(s.v, 0, 24), s: int(s.s, 0, 3), h: int(s.h, 0, 100), n: txt(s.n, 24) || 'Без имени', lk: s.lk, wx: has(WEATHER, s.wx) ? s.wx : '' })
  const e = s.e; if (e && typeof e === 'object' && has(PAINT, e.p)) o.e = { id: int(e.id, 0, 1e9), p: e.p, n: txt(e.n, 24), x: num(e.x, ...EX), z: num(e.z, ...EZ), y: num(e.y, -4, 4), v: num(e.v, 0, 30), s: num(e.s, 0, 1), hp: num(e.hp, 0, 9999), max: num(e.max, 1, 9999), t: e.t ? 1 : 0, c: int(e.c, 0, 1e6), f: e.f ? 1 : 0, off: e.off ? 1 : 0, k: e.k ? 1 : 0, sp: (Array.isArray(e.sp) ? e.sp : []).slice(0, 4).filter(Array.isArray).map(q => [q[0] > 0 ? 1 : -1, num(q[1], -9, 9)]) }
  const b = s.b; if (b && typeof b === 'object' && ['kraken', 'serpent'].includes(b.k)) o.b = { k: b.k, hp: num(b.hp, 0, 9999), max: num(b.max, 1, 9999), ph: b.ph ? 1 : 0, x: num(b.x, ...EX), z: num(b.z, ...EZ), y: num(b.y, -4, 4), st: ['ring', 'aim', 'rush'].includes(b.st) ? b.st : 'ring', l: b.l ? 1 : 0, T: (Array.isArray(b.T) ? b.T : []).slice(0, 6).map(q => [num(q?.[0], -99, 99), int(q?.[1], 0, 2)]) }
  o.fl = (Array.isArray(s.fl) ? s.fl : []).slice(0, 6).filter(f => Array.isArray(f) && has(FLOAT, f[0])).map(f => [f[0], int(f[1], ...EX), int(f[2], ...EZ)])
  if (Array.isArray(s.w)) o.w = [num(s.w[0], ...EX), num(s.w[1], ...EZ), num(s.w[2], -1, 1), num(s.w[3], -1, 1), num(s.w[4], 0, 14)]
  return o
}
export const cleanDeck = b => b && typeof b === 'object' && typeof b.key === 'string' && has(PAINT, b.paint) && ['corsair', 'marine', ...HEADK].includes(b.kind) ? { key: txt(b.key, 24), kind: b.kind, paint: b.paint, n: txt(b.n, 24), lvl: int(b.lvl, 1, 99) } : null

// ─── Кто сейчас в море ───
const NET = new Map(); let CAP = null, GO = null, goN = now() % 1e8, calls = new Map(), nope = new Set(), wasN = new Map()
const live = i => { const q = NET.get(i); return q && now() - q.t < LIVE ? q : null }, mate = i => PT.all().some(p => p.i === i)
export const captain = () => CAP
// вид и место корабля, на который садимся
export const lookFrom = i => cleanLk(NET.get(i)?.p.sh?.lk), where = i => { const s = NET.get(i)?.p.sh; return s && !s.c ? [s.x, s.z, s.y] : null }, deckKey = () => ME + '.' + (now() % 1e7)
export const nameOf = i => NET.get(i)?.p.sh?.n || 'Корабль друга'
export const shipOf = i => { const s = live(i)?.p.sh; return s ? s.c || i : null }
export function hear(list) { for (const p of list) { if (!p.i || p.i === ME) continue; const q = NET.get(p.i); if (q?.p.t0 === p.t0) continue; NET.set(p.i, { p, t: now() }) } for (const [k, q] of NET) if (now() - q.t > 3e4) NET.delete(k) }
// что добавить к обычной посылке, пока герой на суше
export function extra() { const o = {}; if (GO && now() - GO.t < 9000) o.sg = [GO.n, GO.loc]; if (S.loc === 'sea_deck' && G()?.deck?.key) { const d = G().deck; o.bk = d.key; if (!d.guest) o.bd = { key: d.key, kind: d.kind, paint: d.paint, n: d.n, lvl: d.lvl } } return o }
let LK = null; export const link = (g, e) => { LK = { g, e } }; const G = () => LK?.g, E = () => LK?.e

// ─── Отплыть вместе ───
const ready = h => SEA.allowed(h) && !!h.sea?.port, here = () => PT.all().filter(p => p.l === S.loc && live(p.i))
export async function sail(star, from) {
  if (from && from !== 'free') return SEA.depart(star, from); if (S.seaGo) return; CAP = null; const l = here(), g = (GO = PT.on() ? { n: ++goN, loc: S.loc, t: now() } : null); if (!l.length) return SEA.depart(star); E().kick?.(); for (let k = 5; k > 0; k--) { set({ panel: null, seaGo: { left: k, n: l.map(p => p.n).join(', ') } }); await E().wait(1000); if (GO !== g || S.battle || S.dead) { set({ seaGo: null }); return } } set({ seaGo: null }); SEA.depart(star)
}
export const callOff = () => { GO = null; set({ seaGo: null }) }
export function answer(yes) { const c = S.seaCall; if (!c) return; set({ seaCall: null }); if (!yes) { nope.add(c.i + c.k); SN.fx('miss'); return } CAP = c.i; if (!E().free()) return void toast('Закончите дело и догоните корабль: «Группа», «На корабль»', 'warn'); if (S.loc === c.loc && G().W.berth) SEA.depart(null, 'free', c.i); else void join(c.i) }
// раз в полсекунды, пока герой на суше
export function watch() {
  const h = G().hero; if (!h || G().sea) return
  if (S.loc === 'sea_deck' && G().deck?.guest) { const q = live(G().deck.cap); if (!q || q.p.l !== 'sea_deck') { G().deck.w = (G().deck.w || 0) + 1; if (G().deck.w > 5 && !S.battle && !S.loot && !S.dead && !S.fade) void E().unboard(true) } else G().deck.w = 0; return }
  const c = S.seaCall; if (c) { const left = max(0, Math.ceil(5 - (now() - c.t) / (G().fast ? 100 : 1000))); if (!live(c.i)) return void set({ seaCall: null }); if (left !== c.left) set({ seaCall: { ...c, left } }); if (!left) answer(true); return }
  for (const p of PT.all()) if (p.sg && (p.l === S.loc || p.l === 'sea') && p.sg[1] === S.loc && ready(h) && calls.get(p.i) !== p.sg[0]) { calls.set(p.i, p.sg[0]); if (nope.has(p.i + p.sg[0])) continue; const s = NET.get(p.i)?.p; set({ seaCall: { i: p.i, k: p.sg[0], n: p.n, r: p.r, a: p.a, loc: S.loc, t: now(), left: 5 } }); SN.fx('bell'); buzz('good'); void s; return }
}
// ─── Перейти на корабль друга ───
export const canJoin = i => { const q = live(i); return !!q?.p.sh && !q.p.sh.c && q.p.l === 'sea' && mate(i) && ready(G().hero) }
export async function join(i) {
  const q = live(i), t = q?.p.sh?.c || i; if (!canJoin(t)) return void toast('Сейчас на этот корабль не подняться', 'warn'); if (S.battle || S.fish || S.swim) return; set({ panel: null }); CAP = t
  if (SEA.voyage()) { set({ fade: true, deep: true }); await E().wait(500); SEA.leave(true, true) } else { set({ fade: true, deep: true }); SN.fx('splash'); await E().wait(500) }
  SEA.open('free', { guest: t }); set({ fade: false }); setTimeout(() => set({ deep: false }), 700)
}

// с чужого корабля на свой: он ждёт рядом
export function home() { const q = CAP && NET.get(CAP)?.p.sh, h = G().hero; if (!SEA.voyage() || !h.sea?.sunk) return; CAP = null; SEA.leave(true, true); SEA.open('free', { at: q && !q.c ? [q.x + 46 * cos(q.y), q.z - 46 * sin(q.y), q.y] : null }) }

// ═══ Флот одного плавания ═══
export function makeFleet(V, A, F, D) {
  const p = V.p, scene = V.scene, hero = A.G.hero, s = own(hero), cap = V.opt.guest || null, acts = [], boats = new Map(), folk = new Map(), tags = new Map(), done = new Set(), up = new Set(), P3 = new THREE.Vector3(); let n = now() % 1e8, beatT = 0, puppet = null, floats = new Map(), sail0 = 0, lost = 0, idle = 0, fxT = 0, stop = 0, mine = 0, shots = 0, eid = 0, follow = 0
  const info = (t, c = 'good') => A.ui({ note: { t, c, id: V.T } }), send = (...a) => { acts.push([++n, ...a, now()]); while (acts.length > 8) acts.shift(); beatT = min(beatT, .05) }
  const aboard = () => [...NET.values()].filter(q => now() - q.t < LIVE && q.p.l === 'sea' && q.p.sh?.c === (cap || ME) && (cap ? true : mate(q.p.i))).slice(0, 3), capNet = () => cap && live(cap)
  const share = h => { const q = { ...h.sea?.ship }, u = q.up || {}; return [q.hull || 'oak', q.sail || 'linen', q.ink || 0, q.flag || 0, q.mark || 'crown', q.fig || 'horse', [u.hull || 0, u.guns || 0, u.sails || 0], Object.keys(s.kit).filter(k => s.kit[k]), s.tro, hired(h), Object.keys(s.crew).filter(k => s.crew[k]), s.pet || ''] }
  // ── что рассылаю ──
  function pack() {
    const t = now(), a = acts.filter(q => t - q.at(-1) < 6000).map(q => q.slice(0, -1)), o = { m: MODES.includes(V.mode) ? V.mode : 'deck', dx: r1(V.pos[0]), dz: r1(V.pos[1]), a }
    if (cap) return { ...o, c: cap, ...(V.mode === 'helm' && { hm: [r2(mine), p.sail] }) }
    const e = V.e && !V.e.net ? V.e : F.ship, w = wave.rg, M = F.mon, near = up.size > 0
    Object.assign(o, { x: r1(p.x), z: r1(p.z), y: r2(p.yaw), v: r1(p.v), s: p.sail, h: round(max(0, p.hp) / p.max * 100), n: D.name(hero), lk: share(hero), wx: F.wx })
    if (e) { e.nid ||= ++eid + (t % 1e6) * 100; o.e = { id: e.nid, p: e.paint, n: e.n, x: r1(e.x), z: r1(e.z), y: r2(e.yaw), v: r1(e.v), s: r1(e.ship.sail), hp: round(e.hp), max: round(e.max), t: e.tele > 0 ? 1 : 0, c: e.shots || 0, f: V.fight && V.e === e ? 1 : 0, off: e.off ? 1 : 0, k: e.sink != null ? 1 : 0, ...(near && V.spots.length && { sp: V.spots.map(q => [q.s, r1(q.z)]) }) } }
    if (near) { if (M) o.b = M.net(); o.fl = F.float.filter(f => !f.got && D.dist(f.x, f.z) < 190).slice(0, 6).map(f => [f.k, round(f.x), round(f.z)]); if (w.on) o.w = [r1(w.x), r1(w.z), r2(w.dx), r2(w.dz), w.top] }
    return o
  }
  const beat = dt => { if ((beatT -= dt) > 0 || cloud.api.mode === 'local' && !window.__lan) return; beatT = cap || up.size || [...boats.values()].some(b => D.dist(b.o.x, b.o.z) < 260) ? .24 : 1; cloud.sendState(A.E.me({ l: 'sea', x: 0, z: 0, d: 0, b: V.fight || F.mon ? 1 : 0, sh: pack() })) }
  // ── люди на палубе ──
  function people(ship, list, dt) {
    for (const { p: q } of list) { const sh = q.sh; let f = folk.get(q.i); const key = JSON.stringify([q.r, q.c, q.a, q.e]); if (f && (f.key !== key || f.ship !== ship)) { f.rig.g.removeFromParent(); folk.delete(q.i); f = null } if (!f) { const rig = heroRig(q.r, q.c, appear(q.r, q.a), q.e); ship.g.add(rig.g); f = { rig, key, ship, x: sh.dx, z: sh.dz }; folk.set(q.i, f) }
      f.t = V.T; const m = sh.m, side = V.e || F.mon ? (gunSide() > 0 ? 1 : -1) : 1, [tx, tz] = m === 'helm' ? [0, 10.35] : m === 'guns' ? [side * 1.7, q.i.charCodeAt(0) % 2 ? -1 : -3.4] : [sh.dx, sh.dz], dx = tx - f.x, dz = tz - f.z, d = hypot(dx, dz), k = min(1, dt * 7); f.x += dx * k; f.z += dz * k; f.rig.g.visible = m !== 'shore'; f.rig.g.position.set(f.x, deckY(f.x, f.z), f.z); if (m === 'helm') f.rig.face(PI); else if (m === 'guns') f.rig.face(side * PI / 2); else if (d > .15) f.rig.face(Math.atan2(dx, dz)); f.rig.update(dt, d > .12 && m === 'deck' ? 4.4 : 0)
      if (m === 'helm') { f.rig.j.aL.rotation.x = f.rig.j.aR.rotation.x = -1.25 } }
  }
  const gunSide = () => { const e = V.e || F.mon?.target?.(); return e ? A.lz(p, e.x, e.z)[0] : 1 }
  // корабль плывёт по рассказу: досчитываем путь между посылками
  function drift(o, q, t, dt, k = 2.6) { const age = min(1.4, (now() - t) / 1000), tx = q.x - sin(q.y) * q.v * age, tz = q.z - cos(q.y) * q.v * age; if (hypot(tx - o.x, tz - o.z) > 90) { o.x = tx; o.z = tz; o.yaw = q.y; o.wake?.reset() } else { o.x += -sin(o.yaw) * o.v * dt * .7 + (tx - o.x) * min(1, dt * k * .55); o.z += -cos(o.yaw) * o.v * dt * .7 + (tz - o.z) * min(1, dt * k * .55) } const dy = A.wrap(q.y - o.yaw); o.yaw = A.wrap(o.yaw + dy * min(1, dt * k)); o.turn = A.clamp(-dy * 1.4, -1, 1); o.v += (q.v - o.v) * min(1, dt * 2) }
  const body = (ship, q) => ({ ship, x: q.x, z: q.z, yaw: q.y, v: q.v, turn: 0, y: 0, pit: 0, rol: 0, vy: 0, vp: 0, vr: 0 }), wind = () => V.heaven.now.wind
  const free = o => { o.ship.g.removeFromParent(); o.ship.g.traverse(m => { if (m.geometry && !m.geometry.userData.keep) m.geometry.dispose() }); if (o.wake) { scene.remove(o.wake.m); o.wake.m.geometry.dispose() } }
  // залп для вида: 1 никого не задевает, 2 бьёт щепки из врага, но без урона
  function volley(o, L, am, ghost) { const side = L.s > 0 ? 'R' : 'L'; o.ship.recoil(side); o.ship.guns[side].forEach((g, i) => V.late.push([V.T + i * .09, () => { if (V.fleet !== X) return; const b = A.lob(o, g, L, L.off + A.rnd(-.04, .04)); V.balls.push({ ...b, mine: 0, ghost, am, t: 0 }); A.blast(b); SN.fx('gun', D.dist(o.x, o.z) < 90 ? .7 : .25) }])) }
  // ── чужой враг: корабль, с которым дерётся другой капитан ──
  function foe(h, q, t, dt, vs) {
    let r = h.re; if (r && (!q || r.id !== q.id || r.paint !== q.p)) { if (V.e === r) { V.e = null } free(r); r = h.re = null } if (!q) return
    if (!r) { r = h.re = { ...body(makeShip(q.p, {}), q), net: 1, id: q.id, paint: q.p, n: q.n, hp: q.hp, max: q.max, cd: 9, tele: 0, slow: 0, c: q.c, sp: 1 }; scene.add(r.ship.g); r.wake = makeWake(scene) }
    drift(r, q, t, dt); r.hp = q.hp; r.max = q.max; r.off = q.off; r.ship.sail = q.s; if (q.k) r.sk = (r.sk || 0) + dt; A.floatOn(r, dt); if (r.sk) { r.y -= r.sk * r.sk * .13; r.rol += r.sk * .035 } A.pose(r, dt, wind()); r.wake.tick(dt, r.x, r.z, r.yaw, r.v, 2.6); r.ship.hole(A.clamp((80 - r.hp) / 110, 0, .7))
    if (q.c > r.c) { r.c = q.c; const L = A.laying(r, vs, .1); volley(r, L, 'ball', vs === p ? 0 : 1); if (vs === p) for (const b of V.balls.slice(-9)) void b }
    if (V.e === r) { A.ui({ foe: { hp: round(r.hp), max: round(r.max), n: `«${r.n}»` } }); if (!V.spots.length && q.sp?.length) V.spots = q.sp.map(([a, z]) => ({ s: a, z, y: 1.6, t: 9 })); if (!q.sp?.length) V.spots = [] }
  }
  // ── чужие корабли ──
  function ships(dt) {
    const L = [...NET.values()].filter(q => now() - q.t < LIVE && q.p.l === 'sea' && q.p.sh && !q.p.sh.c && q.p.i !== cap).map(q => ({ ...q, d: D.dist(q.p.sh.x, q.p.sh.z) })).filter(q => q.d < 430).sort((a, b) => a.d - b.d).slice(0, V.low ? 5 : 9), on = new Set(L.map(q => q.p.i))
    for (const { p: q, t, d } of L) { const sh = q.sh, lk = JSON.stringify(sh.lk); let b = boats.get(q.i); if (b && b.lk !== lk) { free(b.o); boats.delete(q.i); b = null } if (!b) { const c = cleanLk(sh.lk), ship = makeShip('mine', lookOf(c.o, c.save)); b = { i: q.i, lk, o: body(ship, sh) }; b.o.wake = makeWake(scene); scene.add(ship.g); boats.set(q.i, b); if (wasN.get(q.i) !== 1) { wasN.set(q.i, 1); void A.say('tishka', `Парус! «${sh.n}». За штурвалом ${q.n}!`, 2.8) } }
      b.p = q; b.d = d; drift(b.o, sh, t, dt); b.o.ship.sail = sh.s ? .35 + sh.s * .217 : 0; A.floatOn(b.o, dt); A.pose(b.o, dt, wind()); b.o.wake.tick(dt, b.o.x, b.o.z, b.o.yaw, b.o.v, 2.6); people(b.o.ship, [{ p: q }, ...[...NET.values()].filter(g => now() - g.t < LIVE && g.p.sh?.c === q.i && g.p.l === 'sea')], dt); foe(b, sh.e, t, dt, b.o); take(q, b)
      if (!cap && !V.auto && d < 13) { const k = (13 - d) / max(d, .1) * .4; p.x += (p.x - b.o.x) * k; p.z += (p.z - b.o.z) * k; p.v *= .97 } }
    for (const [k, b] of boats) if (!on.has(k)) { if (b.re) { if (V.e === b.re) V.e = null; free(b.re) } free(b.o); boats.delete(k) }
  }
  // ── дела других ──
  const nmax = new Map()
  function take(q, b) {
    const L = q.sh?.a || []; if (!nmax.has(q.i)) { nmax.set(q.i, L.reduce((m, a) => max(m, a[0]), 0)); return } let top = nmax.get(q.i)
    for (const a of L) { if (a[0] <= top) continue; top = a[0]; nmax.set(q.i, top); try { act(q, a, b) } catch (e) { console.warn('fleet', e) } }
  }
  function act(q, [, k, x, y, z, w], b) {
    const M = mate(q.i), onMine = !cap && q.sh.c === ME && M, fromCap = cap && q.i === cap && M
    if (k === 'v') { const L = { s: x > 0 ? 1 : -1, d: num(y, 14, 72), off: num(z, -.5, .5), spread: 0 }, o = onMine || fromCap || cap && q.sh.c === cap ? p : b?.o; if (o) volley(o, L, has(SEA.FIRE, w) ? w : 'ball', o === p || V.e && b?.re === V.e ? 2 : 1); return }
    if (k === 's' && b) { const o = b.o; for (const sd of ['L', 'R']) { o.ship.recoil(sd); o.ship.guns[sd].forEach((g, i) => V.late.push([V.T + i * .16, () => { if (V.fleet !== X) return; const v = A.lob(o, g, { s: sd === 'R' ? 1 : -1, d: 40 }, 0); A.blast(v); SN.fx('gun', .5) }])) } if (x === ME) info(`«${b.p.sh.n}» салютует вам!`); return }
    // урон врагу: от гостей на борту и от друзей, что дерутся рядом
    if (k === 'h' && !cap && M && V.fight && V.e && !V.e.net && y === V.e.nid) { const d = num(x, 0, 45); A.wound(d, { x: V.e.x, y: 2, z: V.e.z, lx: num(z, -4, 4), lz: num(w, -12, 12), vx: 0, vz: 0 }, d > 14 ? 1 : 0); return }
    if (k === 'm' && onMine && F.mon && !F.mon.dead) return void F.mon.apply(num(x, 0, 20), int(y, -1, 5))
    if (k === 'fx' && onMine) return void fix(q.n)
    if (!fromCap) { if (k === 'w' && b?.helped && M) { b.helped = 0; prize(x, num(y, 0, 6000) * .5, z) } return }
    if (k === 'g') { const o = { wood: int(x?.[0], 0, 20), cloth: int(x?.[1], 0, 20), iron: int(x?.[2], 0, 20), powder: int(x?.[3], 0, 20) }, l = hero.sea?.launched || s.sunk ? stow(hero, o) : []; const g = int(x?.[4], 0, 500); if (g) { hero.gold += g; l.push(`${g} золота`) } if (l.length) info('Ваша доля: ' + l.join(', ')); A.E.save(); return }
    if (k === 'w') return prize(x, num(y, 0, 6000), z)
    if (k === 'sy') return void A.say(typeof x === 'string' && x.length < 12 && D.known(x) ? x : { n: txt(x, 24) }, txt(y, 170), num(z, 0, 6))
    if (k === 'nt') return info(txt(x, 90), y ? 'bad' : 'good')
    if (k === 'ld' && (has(ISLES, x) || x === 'port')) return void ashore(x)
    if (k === 'dv') return void deep()
  }
  function prize(kind, gold, key) { if (!KINDS.includes(kind)) return; const g = round(gold * .7 + hero.lvl * 4); hero.gold += g; if (kind === 'kraken' || kind === 'serpent') { if (!s[kind]) { s[kind] = 'end'; (hero.slain ||= {})[kind] = 1; D.bump('sea:' + kind, kind) } if (!s.tro.includes(kind)) s.tro.push(kind); note(hero, kind === 'kraken' ? 'Били Кракена с палубы друга. Одну руку поделили' : 'Гнали Полоза на чужом корабле, как на своём') } else { count(hero, 'sunk'); if (kind === 'head' && HEADK.includes(key) && !s.heads.includes(key)) { s.heads.push(key); if (has(TROPHY, key) && !s.tro.includes(key)) s.tro.push(key); hero.gold += HEADS[key].pay; note(hero, `«${HEADS[key].ship}» на дне. Топили вместе`) } } A.E.xp?.(round(60 + hero.lvl * 12)); info(`Ваша доля: ${g} золота`); A.E.save() }
  // ── латать корпус может любой, кто стоит у люка ──
  function fix(who) { if (p.hp >= p.max || p.hp <= 0) return; if (!s.hold.wood) return info('Досок в трюме нет', 'bad'); s.hold.wood--; p.hp = min(p.max, p.hp + 6); A.ui({ hp: round(p.hp / p.max * 100) }); SN.fx('wood', .4); if (who) info(`${who} латает корпус`) }
  const patch = () => { const [x, z] = V.pos; if (V.mode !== 'deck' || abs(x) > 2.1 || z < -.4 || z > 4 || p.hp > p.max * .96) return null; return V.T < fxT ? { t: 'Доска встала', off: 1 } : { t: 'Латать корпус', f() { fxT = V.T + 1.8; V.hero.play('chop', 1.2); buzz('light'); SN.fx('wood', .5); cap ? send('fx') : fix('') } } }
  // ── встреча двух кораблей ──
  async function hail(b) {
    F.busy = 1; const M = mate(b.i), C = []; if (M && canJoin(b.i) && !up.size) C.push(['on', 'Подняться на борт', 'Ваш корабль пойдёт в порт сам']); C.push(['hi', 'Салют из всех пушек', 'Без ядер. Просто приятно']); if (!M && PT.net()) C.push(['inv', 'Позвать в группу', 'Тогда можно плыть на одном корабле']); C.push(['bye', 'Плыть дальше', '']); const k = await A.choose(C); F.busy = 0
    if (k === 'on') return void join(b.i); if (k === 'inv') PT.invite(b.p); if (k === 'hi') { send('s', b.i); for (const sd of ['L', 'R']) { p.ship.recoil(sd); p.ship.guns[sd].forEach((g, i) => V.late.push([V.T + i * .16, () => { if (V.fleet !== X) return; A.blast(A.lob(p, g, { s: sd === 'R' ? 1 : -1, d: 40 }, 0)); SN.fx('gun', .8) }])) } void A.say('ragna', 'Салют! Уши закрывать не надо, это музыка.', 2) }
  }
  // помочь другу, который дерётся рядом на своём корабле
  async function assist(b) { F.busy = 1; V.e = b.re; V.fight = 1; V.ph = 'fight'; b.helped = 1; SN.fx('bell'); A.ui({ fight: true, goal: '', load: 1 }); if (p.sail < 1) p.sail = 1; await A.until(() => V.e !== b.re || !b.re || b.re.hp <= 0 || b.re.off || !b.p.sh.e?.f || D.dist(b.re.x, b.re.z) > 250 || p.hp <= 0); V.fight = 0; V.ph = 'sail'; V.hold = 0; V.spots = []; V.e = null; A.ui({ fight: false, warn: '', aim: 0 }); F.busy = 0; F.nextShip = 40 }
  const seaAct = () => { let b = null; for (const q of boats.values()) if (q.re && q.p.sh.e?.f && mate(q.i) && D.dist(q.re.x, q.re.z) < 210 && !q.re.off) return { t: `Помочь: ${q.p.n}`, f: () => void assist(q).catch(() => { }) }; for (const q of boats.values()) if (q.d < 62 && (!b || q.d < b.d)) b = q; return b && { t: `Окликнуть «${b.p.sh.n}»`, f: () => void hail(b).catch(() => { }) } }

  // ═══ Гость ═══
  const cv = () => capNet()?.p.sh, fighting = () => !!(V.fight || F.mon && !F.mon.dead), toDeck = (x = 1.3, z = 6.2) => { V.pos = [x, z]; A.mountHero('deck') }
  // причалить следом за капитаном
  async function ashore(id) { if (follow || stop) return; follow = 1; F.busy = 1; if (V.mode !== 'deck') toDeck(); V.guest = null; clearFoe(); await V.shore.land(id, clear) }
  async function deep() { if (follow || stop) return; follow = 1; if (s.prong.length >= 3 && !s.end) { V.guest = null; return void D.dive() } stop = 1; A.leave(false, true); toast('Воронка пускает только тех, у кого три зубца. Волна вынесла вас в порт', 'warn'); await A.E.travel('port', { at: [1.6, -22] }) }
  // капитан пропал или сошёл не так, как мы видели
  async function part(l) { if (stop) return; stop = 1; const sh = NET.get(cap)?.p.sh; if (l === 'port' || onIsle(l) && l !== 'isle_abyss') { set({ fade: true, deep: true }); A.leave(false, true); await A.E.travel(l, l === 'port' ? { at: [1.6, -22] } : {}); set({ deep: false }); return } CAP = null; if (s.sunk) { A.leave(true, true); SEA.open('free', { at: sh ? [sh.x, sh.z, sh.y] : null }); toast('Капитан покинул корабль. Вы на своём', 'warn') } else { set({ fade: true }); A.leave(false, true); await A.E.travel('port', { at: [1.6, -22] }); toast('Капитан покинул корабль. Вас высадили в порту', 'warn') } }
  function clearFoe() { if (hold.re) { free(hold.re); hold.re = null } V.e = null; V.fight = 0; if (puppet) { puppet.drop(); puppet = null; F.mon = null } A.ui({ fight: false, warn: '' }) }
  const hold = { re: null }
  function monster(b, dt) {
    if (puppet && (!b || puppet.kind !== b.k)) { puppet.drop(); puppet = null; F.mon = null; A.ui({ fight: false, warn: '', foe: null }) } if (!b) return
    if (!puppet) { const quiet = { ...A, hurt() { }, say: () => Promise.resolve(), ui: o => { if ('warn' in o) A.ui({ warn: o.warn }) } }; puppet = b.k === 'kraken' ? makeKraken(V, quiet, A.G) : makeSerpent(V, quiet, A.G, [b.x, b.z]); puppet.kind = b.k; puppet.wound = d => { send('m', r1(d), puppet.li ?? -1); puppet.li = -1 }; F.mon = puppet; A.ui({ fight: true, load: 1 }); SN.fx('whale') }
    puppet.tick(dt); puppet.sync(b, dt); A.ui({ fight: true, foe: { hp: round(b.hp), max: round(b.max), n: puppet.name } })
  }
  function things(L) { const on = new Set(); for (const [k, x, z] of L || []) { const id = k + x + ',' + z; on.add(id); let g = floats.get(id); if (!g) { g = makeFloat(k); g.position.set(x, 0, z); scene.add(g); floats.set(id, g) } g.position.y = height(x, z) + .2; g.rotation.set(sin(V.T + x) * .13, V.T * .08 + x, cos(V.T * .8 + z) * .13) } for (const [id, g] of floats) if (!on.has(id)) { A.plume(g.position.x, g.position.z, 8, .7); scene.remove(g); floats.delete(id) } }
  let deckKey = ''
  function guest(dt) {
    const q = capNet(), l = q?.p.l; if (follow || stop) return
    if (!q || !mate(cap) && now() - mine0 > 9000) { if ((lost += dt) > 3) void part(''); return } if (l === 'sea_deck') { lost = 0; const bd = q.p.bd; if (bd && bd.key !== deckKey) { deckKey = bd.key; void aboardFoe(bd) } return } if (l !== 'sea' || q.p.sh?.c) { if ((lost += dt) > 2.5) void part(l); return } lost = 0
    const sh = q.p.sh; if (F.wx !== sh.wx && sh.wx) { V.heaven.set(sh.wx, F.wx ? 7 : .01); F.wx = sh.wx } const hp = sh.h; if (p.hp !== hp) { if (hp < p.hp - 2) A.shake(.5); p.hp = hp; p.max = 100; A.ui({ hp, hit: V.T }); p.ship.hole(A.clamp((60 - hp) / 90, 0, .6)) }
    const w = wave.rg; if (sh.w) { if (!w.on) { w.on = 1; w.h = .01; w.w = 15;[w.x, w.z, w.dx, w.dz, w.top] = sh.w } } else if (w.on) { w.on = 0; w.h = 0 }
    foe(hold, sh.e, q.t, dt, p); const f = sh.e?.f && hold.re; if (f && V.e !== hold.re) { V.e = hold.re; V.fight = 1; V.ph = 'fight'; A.ui({ fight: true, load: 1, goal: V.mode === 'deck' ? 'К пушкам!' : '' }); SN.fx('bell') } if (!f && V.fight) { V.fight = 0; V.ph = 'sail'; V.hold = 0; V.spots = []; A.ui({ fight: false, warn: '', aim: 0, goal: '' }) } if (V.fight) A.ui({ warn: sh.e?.t ? 'Держись!' : '', ...(V.mode !== 'deck' && { goal: '' }) })
    monster(sh.b, dt); things(sh.fl); take(q.p); if (V.mode === 'guns' && !fighting()) { if ((idle += dt) > 2) toDeck(1.6, -1) } else idle = 0; if (V.mode === 'helm' && sh.m === 'helm') { toDeck(1.4, 8.8); info('Капитан взял штурвал') }
  }
  const mine0 = now()
  async function aboardFoe(bd) { F.busy = 1; if (V.mode !== 'deck') toDeck(); await A.fade(async () => { }); A.ui({ fade: true }); await A.sec(.5); await A.E.board({ ...bd, guest: 1, cap }); if (!V.scene) return; resume(); A.ui({ fade: false }); F.busy = 0 }
  const X = {
    send, beat, hail, cap, crew: () => aboard().length, many: () => !!cap || up.size > 0, lk: () => cleanLk(cv()?.lk), clear, patch, seaAct,
    // кто-то из друзей стоит у штурвала вместо капитана
    helm() { if (cap) return null; const q = aboard().find(q => q.p.sh.m === 'helm'); return q ? q.p.sh.hm || [0, p.sail] : null },
    steer(mx) { mine = mx }, echo(k, t, hold2) { if (!cap && up.size) send('sy', typeof k === 'string' ? k : k?.n || '', t, hold2 || 0) },
    shot(L, am) { send('v', L.s, r1(L.d), r2(L.off), am) }, hit(d, b, crit) { if (V.e?.net) send('h', r1(crit ? max(17, d) : d), V.e.id, r1(b.lx || 0), r1(b.lz || 0)) },
    act(a) { // подсказки гостю
      if (follow || stop) return null; const sh = cv(), fx = patch(); if (V.mode === 'guns') return fighting() ? null : { t: 'Отойти от пушек', f: () => toDeck(1.6, -1) }; if (V.mode === 'helm') return { t: 'Отойти от штурвала', f: () => toDeck(1.4, 8.8) }; if (V.mode !== 'deck') return null
      if (a?.t === 'Встать к штурвалу') return sh?.m === 'helm' ? { t: 'У штурвала капитан', off: 1 } : a; if (fighting()) return fx && p.hp < 45 ? fx : { t: 'К пушкам', f() { A.mountHero('guns'); buzz('light') } }; return fx || a },
    move(dt, mx) { const q = capNet(), sh = q?.p.sh; if (!sh || sh.c) { p.v *= .98; return } if (V.mode === 'helm') { A.sailing(p, dt, mx, 1); const age = min(1.4, (now() - q.t) / 1000), k = min(1, dt * .5); p.x += (sh.x - sin(sh.y) * sh.v * age - p.x) * k; p.z += (sh.z - cos(sh.y) * sh.v * age - p.z) * k; p.yaw = A.wrap(p.yaw + A.wrap(sh.y - p.yaw) * k) } else { drift(p, sh, q.t, dt, 3); p.sail = sh.s } p.ship.sail = p.sail ? .35 + p.sail * .217 : 0 },
    guest: cap ? guest : null,
    tick(dt) {
      const L = aboard(), ids = new Set(L.map(q => q.p.i)); if (!cap) { for (const q of L) { if (!up.has(q.p.i)) { up.add(q.p.i); info(`${q.p.n} на борту`); SN.fx('bell') } take(q.p) } for (const i of up) if (!ids.has(i)) { up.delete(i); info(`${NET.get(i)?.p.n || 'Друг'} сошёл с корабля`) } } else for (const q of L) if (q.p.i !== ME) take(q.p)
      people(p.ship, cap ? [capNet(), ...L.filter(q => q.p.i !== ME)].filter(q => q?.p.sh && q.p.l === 'sea') : L, dt); ships(dt); for (const [i, f] of folk) if (V.T - f.t > .5) { f.rig.g.removeFromParent(); folk.delete(i) } label(); void sail0; void shots
    },
  }
  function resume() { cloud.setLoc('sea') }
  function clear() { for (const f of folk.values()) f.rig.g.removeFromParent(); folk.clear(); for (const e of tags.values()) e.remove(); tags.clear() }
  X.resume = resume
  // ── подписи над кораблями и людьми ──
  function label() {
    const box = SEA.els.tags; if (!box) return; const want = new Map(), hide = V.cine || S.sea?.cine || S.sea?.choice; if (!hide) { for (const b of boats.values()) if (b.d < 330) want.set('b' + b.i, [b.o.x, 19, b.o.z, `«${b.p.sh.n}»`, `${b.p.n}, ур. ${b.p.v}`, b.p.say, mate(b.i)]); for (const [i, f] of folk) { const q = NET.get(i)?.p; if (!q || !f.rig.g.visible || f.ship !== p.ship) continue; P3.set(f.x, deckY(f.x, f.z) + 2.5, f.z); p.ship.g.localToWorld(P3); want.set('p' + i, [P3.x, P3.y, P3.z, '', q.n, q.say, 1]) } }
    for (const [k, e] of tags) if (!want.has(k)) { e.remove(); tags.delete(k) }
    for (const [k, [x, y, z, a, b, say, m]] of want) { let e = tags.get(k); if (!e) { e = document.createElement('div'); e.append(document.createElement('q'), document.createElement('b'), document.createElement('small')); box.append(e); tags.set(k, e) } const [q, t, u] = e.children; if (q.textContent !== (say || '')) q.textContent = say || ''; if (t.textContent !== a) t.textContent = a; if (u.textContent !== b) u.textContent = b; e.className = m ? 'mate' : ''; P3.set(x, y, z).project(V.cam); const on = P3.z < 1 && abs(P3.x) < 1.05 && abs(P3.y) < 1.1; e.style.visibility = on ? '' : 'hidden'; if (on) e.style.transform = `translate(${(P3.x * .5 + .5) * innerWidth | 0}px,${(-P3.y * .5 + .5) * innerHeight | 0}px)` }
  }
  resume(); return X
}

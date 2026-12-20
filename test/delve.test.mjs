// Вороний замок и Провал: всё достижимо, ловушки честно предупреждают, у каждого врага есть модель поведения и добыча
import assert from 'node:assert/strict'
import * as D from '../src/game/delve.js'
import { flood, N, at } from '../src/game/dungeon.js'
import * as R from '../src/game/rules.js'
import { LOOT, MATS } from '../src/game/loot.js'
import { MOVES } from '../src/game/moves.js'
import { DELVERS, EGGS, FIELDERS, FIELD_TALES } from '../src/game/fieldtales.js'
import * as TL from '../src/game/tales.js'
import * as SC from '../src/game/scenes.js'
const k = p => p.y * N + p.x, cat = p => p.x >= 14 && p.x <= 16 && p.y >= 41 && p.y <= 43
{ const a = D.plan('castle', 1, 1).D, b = D.plan('castle', 1, 99).D; assert.equal(Buffer.compare(Buffer.from(a.g), Buffer.from(b.g)), 0, 'замок всегда один'); const f = flood(a.g, a.start), o = flood(a.g, a.start, true); assert(f[k(a.key)] > 0 && f[k(a.porch)] > 0 && o[k({ x: a.boss.cx, y: a.boss.cy })] > 0 && f[k({ x: a.boss.cx, y: a.boss.cy })] < 0); for (const q of [...a.mobs, ...a.chests, ...a.looks, ...a.npcs.map(n => ({ x: n[1], y: n[2] })), ...a.traps]) assert(cat(q) || f[k(q)] >= 0, JSON.stringify(q)) }
const mini = {}; let cart = 0; for (let s = 1; s < 260; s++) for (const fl of [1, 2, 3]) { const { D: d, theme } = D.plan('deep', fl, s), f = flood(d.g, d.start); assert.equal(theme, ['mine', 'clock', 'dragon'][fl - 1]); assert(f[k(d.key)] > 0 && f[k(d.porch)] > 0); for (const q of [...d.mobs, ...d.looks, ...d.npcs.map(n => ({ x: n[1], y: n[2] }))]) assert(f[k(q)] >= 0); assert(d.npcs.length >= 1 && d.looks.some(q => q.id === 'altar'), `${fl} ${s}`); for (const q of [...d.looks, ...d.npcs.filter(n => !n[4]).map(n => ({ x: n[1], y: n[2] }))]) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) assert(at(d.g, q.x + i, q.y + j)); if (d.mini) mini[d.mini] = (mini[d.mini] || 0) + 1; if (d.cart) { cart++; for (let i = 1; i < d.cart.length; i++) assert.equal(Math.abs(d.cart[i].x - d.cart[i - 1].x) + Math.abs(d.cart[i].y - d.cart[i - 1].y), 1) } }
for (const m of ['foreman', 'overseer', 'confessor']) assert(mini[m] > 90 && mini[m] < 180, m + mini[m]); assert(cart > 200)
for (const type of ['spike', 'flame', 'steam', 'rock']) { let on = 0, was = 'warn', t0 = 0; for (let t = 0; t < 40; t += .02) { const s = D.trapState({ type, ph: .3 }, t); if (s === 'on') { on++; assert(was !== 'off', 'бьёт без предупреждения: ' + type) } was = s } assert(on > 0 && on < 1000); void t0 }
for (const d of Object.values(D.DELVES)) { for (const m of [...d.foes, ...d.rare, d.boss]) assert(R.MOBS[m] && LOOT[m] && MOVES[m], m); for (const p of d.prize) assert(MATS[p] || /^w_|amulet/.test(p)); assert(SC.MEET[d.boss] && SC.FELL[d.boss]); for (const f of d.floors) assert(SC.ARRIVE[f] && SC.KEYED[f] && D.DEEP[f]) }
// задания поля: у каждого просителя есть место на карте, шаги понятны, выполнить можно до конца
const h = R.newHero('Т', 'human', 'mage'), who = new Set(FIELDERS.map(p => p.id)); for (const t of FIELD_TALES) { assert(who.has(t.who), t.who); assert.equal(TL.state(h, t.id), 'new'); TL.start(h, t.id); for (const s of t.steps) for (let i = 0; i < s.n; i++) TL.bump(h, s.ev, s.ev.startsWith('find:') ? 'x' + i : undefined); assert.equal(TL.state(h, t.id), 'full', t.id); assert(TL.finish(h, t.id)) }
for (const p of [...FIELDERS, ...Object.values(DELVERS)]) assert(p.says.length && p.topics.length && p.topics.every(x => x[0] && x[1])); assert(Object.keys(EGGS).length >= 14)
console.log('Ярусов проверено 777, старшие:', mini, 'вагонетка на', cart, 'из 259 штолен, просьб на поле', FIELD_TALES.length, 'жителей', FIELDERS.length)

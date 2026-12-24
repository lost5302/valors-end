// Деревня: условия, стройка, армия, вылазки, поединки
import assert from 'node:assert'
import * as V from '../src/game/village.js'
import * as R from '../src/game/rules.js'
import * as D from '../src/game/duel.js'
import { kit as mk } from './balance_all.mjs'
const h = R.newHero('Т', 'human', 'warrior'); assert(!V.found(h, 'Х')); Object.assign(h, { lvl: 20, bosses: 10, gold: 29999 }); assert(!V.found(h, 'Х')); h.gold = 30500; h.bosses = 9; assert(!V.found(h, 'Х')); h.bosses = 10; assert(V.found(h, 'Бор')); assert.equal(h.gold, 500); assert(!V.found(h, 'Бор'))
const v = h.vil; let bad0 = 0
for (const L of [v, V.sample()]) { const t = { ...L, b: [], hall: 3 }; for (const b of L.b) { assert.deepEqual(V.snap(b[0], b[3], b[1], b[2]), [b[1], b[2]], 'сетка ' + b); const e = b[0] === 'hall' || b[0] === 'arch' ? '' : V.fit(t, ...[b[0], b[1], b[2], b[3]]); if (e) console.log('НЕ ВСТАЛО', b, e); bad0 += !!e; t.b.push(b) } }
assert.equal(bad0, 0)
assert.equal(V.fit(v, 'hut', -9, -4, 0), 'Место занято'); assert.match(V.fit(v, 'hut', 21, 0, 0), /краем/); assert.match(V.fit(v, 'fence', 0, 15.5, 0), /въезд/); assert.match(V.fit(v, 'elf', -8.5, 6.5, 0), /ратуша/); assert.match(V.fit(v, 'barracks', -9, 8, 0), /уже есть/); assert.equal(V.fit(v, 'izba', -9.5, 8, 0), '')
// обучение: по одному бойцу, без обгона, не больше коек
let t = 1e6; assert(V.train(v, 'militia', 5, t) === true); assert(!V.train(v, 'militia', 1, t), 'коек больше нет'); assert(!V.train(v, 'archer', 1, t)); V.tick(v, t + 125e3); assert.equal(v.u.militia, 5); assert.equal(v.q[0].n, 3); V.tick(v, t + 301e3); assert.equal(v.u.militia, 8); assert.equal(v.q.length, 0); assert.equal(V.troops(v).all, 8)
assert(!V.send(v, 'orc', { militia: 8 }, t), 'слабых не пускаем'); assert(V.send(v, 'slime', { militia: 6 }, t)); assert(!V.send(v, 'slime', { militia: 2 }, t), 'один отряд'); assert.equal(v.u.militia, 2); assert.equal(V.claim(v, 0, 20, t + 5e5), null)
assert.equal(JSON.stringify(V.outcome(v.raids[0], 20)).replace(/"id":"[^"]+"/g, ''), JSON.stringify(V.outcome(v.raids[0], 20)).replace(/"id":"[^"]+"/g, ''), 'исход не перебрасывается')
const got = V.claim(v, 0, 20, t + 601e3); assert(got.gold > 0); assert.equal(V.troops(v).all, 8, 'никто не потерян'); V.tick(v, t + 9e6); assert.equal(v.u.militia, 8)
// средняя добыча растёт с силой
for (const Q of V.RAIDS) { const row = [.5, 1, 1.5].map(k => { let g = 0, it = 0, hu = 0; const n = Math.ceil(Q.need * k / 8), N = 3000; for (let i = 0; i < N; i++) { const o = V.outcome({ id: Q.id, u: { knight: n }, f: 0, seed: i * 7919 }, 20); g += o.gold; it += o.items.length; hu += (o.hurt.knight || 0) / n; if (i < 300) o.items.forEach(x => assert(x.name && !/undefined|NaN/.test(JSON.stringify(x)))) } const f = V.forecast(Q, { knight: n }, 0); return `${g / N | 0} зол. (${f.gold.join('–')}), вещей ${(it / N).toFixed(1)}, ранено ${(hu / N * 100) | 0}%` }); console.log(Q.name.padEnd(20), (Q.min / 60).toFixed(1) + ' ч |', row.join(' | ')) }
// обмен по сети
const s = V.clean(JSON.parse(JSON.stringify(V.share(V.sample())))), S0 = V.sample(); assert.deepEqual(s.b, S0.b); assert.deepEqual(s.p, S0.p); for (const bad of [null, 5, {}, { b: 'x' }, { b: [['constructor', 0, 0]], p: 7, u: 3 }]) { const q = V.clean(bad); assert(!q || q.b.length === 0) }
console.log('деревня в сети', JSON.stringify(V.share(S0)).length, 'байт')
// поединки: две стороны считают одинаково
let turns = 0; for (let i = 0; i < 300; i++) { const c = Object.keys(R.CLASSES), a = D.pack(mk(c[i % 5], 1 + i % 20)), b = D.pack(mk(c[(i / 5 | 0) % 5], 1 + i % 20)), x = D.makeDuel(D.unpack(a), D.unpack(b), 's' + i), y = D.makeDuel(D.unpack(JSON.parse(JSON.stringify(a))), D.unpack(b), 's' + i); while (!x.over) { const o = D.options(x, x.turn).filter(q => !q.off), id = R.pick(o).id; assert(D.step(x, id)); assert(D.step(y, id)); assert.equal(D.stamp(x), D.stamp(y)) } turns += x.n }
for (const bad of [null, {}, { r: 'human', c: 'constructor' }, { r: 'human', c: 'mage', s: [], e: [] }, { r: 'orc', c: 'rogue', s: [999, 'x'], e: [['sword', 99, 1e9, [99, 99], 1e9]], t: 'zz.--', p: [1, 1, 1, 1] }]) { const q = D.unpack(bad); if (q) { const d = R.derive(q); assert(Number.isFinite(d.hp) && d.flat < 200) } }
console.log('300 поединков совпали на обеих сторонах, в среднем ходов', (turns / 300).toFixed(1))

// Добыча, мастерская и проверка чужих предложений при обмене
import assert from 'node:assert'
import * as L from '../src/game/loot.js'
import * as R from '../src/game/rules.js'
import * as D from '../src/game/duel.js'
const real = Object.keys(R.MOBS).filter(k => k !== 'dummy'); const sets = new Set()
for (const k of real) { const d = L.LOOT[k]; assert(d, k); assert(d.m.every(([id, p, a, b]) => L.MATS[id] && p > 0 && p <= 100 && a <= b)); sets.add(JSON.stringify(d.m.map(x => x[0]).sort()) + d.g); assert(L.REGIONS.some(r => r[1].includes(k)), k) } assert.equal(sets.size, real.length, 'у всех разная добыча')
const needed = new Set(L.RECIPES.flatMap(r => Object.keys(r.need))); for (const id in L.MATS) { if (L.MATS[id].fish || L.MATS[id].smith) continue; assert(L.sources(id).length, id + ' неоткуда'); assert(needed.has(id), id + ' не нужен') }
// шансы совпадают с написанными в книге
for (const k of ['wolf', 'slime', 'orc', 'skeleton']) { const n = 20000, c = {}; let g = 0; for (let i = 0; i < n; i++) { const o = L.drop(k, 'mage'); o.mats.forEach(([id]) => (c[id] = (c[id] || 0) + 1)); g += !!o.gear } for (const [id, p] of L.LOOT[k].m) assert(Math.abs(c[id] / n * 100 - p) < 2, k + id); assert(Math.abs(g / n * 100 - L.LOOT[k].g) < 2) }
// ремесло
const h = R.newHero('Т', 'human', 'ranger'); h.gold = 1e6; h.inv = []; assert.match(L.can(h, L.recipe('wolf'), 2), /уровень/); h.lvl = 12; assert.equal(L.can(h, L.recipe('wolf'), 2), 'Не хватает материалов')
for (const r of L.RECIPES) for (const lvl of new Set([...L.range(h, r)])) { const c = L.cost(r, lvl); for (const [id, n] of c.need) L.add(h, id, n); const g = h.gold, was = { ...h.pots }; const x = L.craft(h, r.id, lvl, 10); assert(x, r.id); assert.equal(h.gold, g - c.gold); assert.equal(Object.keys(h.mats).length, 0, 'всё потрачено'); if (x.it) { assert.equal(x.it.lvl, lvl); assert.equal(x.it.rar, r.rar); assert(!/undefined|NaN/.test(JSON.stringify(x.it) + R.itemLines(x.it))); h.inv = [] } else if (x.pot) assert(h.pots[x.pot[0]] === was[x.pot[0]] + x.pot[1]) }
assert.equal(L.build(L.recipe('wolf'), 5, 20).rar, 2); assert.equal(L.build(L.recipe('wolf'), 5, 1).rar, 0)
// плащ работает и доезжает до соперника на арене
h.eq.cloak = L.build(L.recipe('alpha'), 12, 10); const a = R.derive(h), b = R.derive(D.unpack(JSON.parse(JSON.stringify(D.pack(h))))); assert.equal(a.ac, b.ac); assert.equal(a.hp, b.hp); const q = { ...h, eq: { ...h.eq, cloak: null } }; assert(R.derive(q).ac < a.ac)
for (let i = 0; i < 4000; i++) assert(R.lootBase('mage') !== 'cloak')
const kills = L.cost(L.recipe('wolf'), 2).need.reduce((m, [id, n]) => Math.max(m, n / (1.5 * L.LOOT.wolf.m.find(x => x[0] === id)[1] / 100)), 0); console.log(`Материалов ${Object.values(L.MATS).filter(m => !m.fish).length}, рецептов ${L.RECIPES.length}; на волчий плащ нужно около ${Math.ceil(kills)} волков`)

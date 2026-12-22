// Летопись: подсчёт, подвиги, рыба в бою
import assert from 'node:assert'
import { ARMS_LIST } from '../src/game/arms.js'
import * as J from '../src/game/journal.js'
import * as R from '../src/game/rules.js'
import * as L from '../src/game/loot.js'
import * as F from '../src/game/fish.js'
assert.equal(new Set(J.ACH.map(a => a.id)).size, J.ACH.length); const t = J.ACH.filter(a => a.title).map(a => a.title); assert.equal(new Set(t).size, t.length); for (const a of J.ACH) assert(J.GROUPS[a.g] && a.n > 0 && a.name && a.text, a.id)
const names = new Set(Object.values(J.GEAR).flat().flatMap(g => g.list.map(x => x[0]))); assert.equal(names.size, J.GEAR_ALL, 'без повторов')
for (let i = 0; i < 4000; i++) { const it = R.makeItem(5, i % 5, undefined, i % 2 ? R.MOBS[R.pick(R.BOSSES)].of : undefined); { const nm = ARMS_LIST[it.icon] ? R.weaponName(it.icon) : it.name; assert(names.has(nm), nm) } } assert(names.has(R.makeUnique('katana', 5, 'rogue').name)); for (const r of L.RECIPES) if (r.tab !== 'use' && r.tab !== 'oil') assert(names.has(r.name))
const h = R.newHero('Т', 'human', 'priest'); assert.equal(J.check(h).length, 0, JSON.stringify(J.check(h))); J.scan(h); assert.equal(J.totals(h).gear[0], 3); J.scan(h); assert.equal(J.totals(h).gear[0], 3)
h.kills = 1; const g = h.gold, o = J.check(h); assert.equal(o[0][0].id, 'k1'); assert.equal(h.gold, g + o[0][1]); assert.equal(J.check(h).length, 0)
assert.deepEqual(J.caught(h, 'karas', 20), { first: true, record: false }); assert.deepEqual(J.caught(h, 'karas', 25), { first: false, record: true }); assert.equal(h.log.fish.karas[0], 2); J.caught(h, 'boot', 0); assert.equal(J.totals(h).fish[0], 1); assert.equal(J.totals(h).junk[0], 1)
// рыба в бою
L.add(h, 'f_ded', 1); L.add(h, 'f_perec', 2); h.hp = 5; const m = R.makeMob('wolf', 1), st = {}; let a = R.actions(h, m, st).find(x => x.id === 'f_ded'); assert(a); R.playerAct(h, m, a, 12, st); assert(h.hp > 5 && st.ward > 0 && !h.mats.f_ded); a = R.actions(h, m, st).find(x => x.id === 'f_perec'); R.playerAct(h, m, a, 12, st); assert(st.rage > 0); assert.equal(h.mats.f_perec, 1)
for (const id in L.MATS) assert(L.matPrice(id) > 0); console.log('Подвигов', J.ACH.length, 'прозвищ', t.length, 'вещей в летописи', J.GEAR_ALL, 'рыб', Object.keys(F.FISH).length)

// Мастерская кубика: бесплатное доступно сразу, платное только после покупки, по сети приходит только то, что есть в каталоге
import assert from 'node:assert'
import * as DL from '../src/game/dicelook.js'
const h = { gold: 0 }
for (const s of DL.SLOTS) { const L = DL.PARTS[s].list; assert.equal(L[0].price, 0, s + ': первое бесплатно'); assert.equal(new Set(L.map(p => p.id)).size, L.length) }
assert.deepEqual(DL.look(h), DL.DEF)
h.dice = { mat: 'lava', body: '#123456', shape: 'nope' }; const l = DL.look(h); assert.equal(l.mat, 'paint', 'лава не куплена'); assert.equal(l.body, '#123456'); assert.equal(l.shape, 'classic')
assert.equal(DL.buy(h, 'mat', 'lava'), false); h.gold = 4000; assert.ok(DL.buy(h, 'mat', 'lava')); assert.equal(h.gold, 500); assert.equal(DL.look(h).mat, 'lava'); assert.equal(DL.buy(h, 'mat', 'lava'), false, 'второй раз не купить')
DL.pick(h, 'anim', 'slam'); assert.equal(DL.look(h).anim, 'tumble', 'не купленный бросок не надевается')
for (const S of DL.SETS) for (const s of DL.SLOTS) assert.ok(DL.part(s, S.l[s]), S.name + ' ' + s)
const p = DL.pack(DL.SETS[0].l), u = DL.unpack(p); for (const s of DL.SLOTS) assert.equal(u[s], DL.SETS[0].l[s]); assert.equal(u.glow, DL.SETS[0].l.glow)
assert.equal(DL.unpack('x|y|<script>').shape, 'classic'); assert.equal(DL.unpack(null), null); assert.equal(DL.unpack('a'.repeat(500)), null)
const all = DL.SLOTS.reduce((a, s) => a + DL.PARTS[s].list.reduce((b, q) => b + q.price, 0), 0)
console.log('Мастерская кубика: ок, всё вместе стоит', all)

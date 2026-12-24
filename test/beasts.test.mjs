// Приют и лавки: питомцы дорожают по порядку, срабатывают как задумано, в лавках нет простых вещей, хорошее стоит дороже
import assert from 'node:assert'
import * as BS from '../src/game/beasts.js'
import * as R from '../src/game/rules.js'
import * as L from '../src/game/loot.js'
const P = BS.ORDER.map(k => BS.BEASTS[k].price)
assert.ok(P[0] >= 2000, 'хомяк от 2000'); for (let i = 1; i < P.length; i++) assert.ok(P[i] > P[i - 1], 'дороже по порядку')
const h = R.newHero('x', 'human', 'warrior'); assert.equal(BS.buy(h, 'hamster'), false, 'без денег не купить'); h.gold = 3000
assert.ok(BS.buy(h, 'hamster')); assert.equal(h.gold, 1000); assert.equal(BS.cur(h), 'hamster'); assert.equal(BS.buy(h, 'hamster'), false, 'второй раз не купить')
assert.equal(BS.goldMul(h), 1.4); assert.equal(BS.on20(h, 10, 90), null, 'хомяк на 20 не бьёт')
h.gold = 1e6; for (const k of ['cat', 'dog', 'wolf']) BS.buy(h, k)
BS.take(h, 'cat'); assert.equal(BS.on20(h, 10, 90).heal, 30); assert.equal(BS.goldMul(h), 1)
BS.take(h, 'dog'); const d = BS.on20(h, 10, 90).dmg; BS.take(h, 'wolf'); const w = BS.on20(h, 10, 90).dmg; assert.ok(w > d && d > 10, 'волк бьёт сильнее собаки')
assert.ok(BS.wolfLoot(h)); BS.take(h, null); assert.equal(BS.cur(h), null)
for (const lvl of [1, 5, 9, 15]) { const r = R.shopRars(lvl, 400); assert.ok(!r.includes(0), 'в лавке нет простых'); assert.equal(r.includes(3), lvl >= 7); assert.equal(r.includes(4), lvl >= 12) }
const it = R.makeItem(10, 3, 'sword'); assert.ok(R.shopPrice(h, it) >= it.price * 3.5, 'эпик с наценкой'); assert.ok(R.sellPrice(it) < it.price * .3)
const t = R.tune(R.makeItem(10, 2, 'sword'), 4), b = R.makeItem(10, 2, 'sword'); assert.ok(t.dmg > b.dmg, 'вещь лавки под силу дальней земли')
assert.ok(L.matSell('wolfhide') < L.matPrice('wolfhide'))
console.log('Приют и лавки: ок, цены', P.join(' / '))
// добыча: обувь и другие места выпадают ровно, давно не выпадавшее место приходит обязательно
{ const h = R.newHero('y', 'human', 'mage'); h.lvl = 8; h.inv = []; R.where.land = 1; const c = {}; for (let i = 0; i < 2000; i++) { const it = R.makeItem(8, 1, R.garbFor('armor', h, ['armor'])); c[it.slot] = (c[it.slot] || 0) + 1; h.inv.push(it) } for (const s of R.WEAR_SLOTS) assert.ok(c[s] > 150, 'место ' + s + ' выпадает: ' + c[s]); for (const s of R.WEAR_SLOTS) assert.ok((h.dry[s] || 0) < 15, 'не дольше 14 вещей без ' + s) }

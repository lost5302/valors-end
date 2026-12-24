// Приют и лавки: питомцы дорожают по порядку, дерутся сами и не решают бой за героя; в лавках нет простых вещей, хорошее стоит дороже
import assert from 'node:assert'
import * as BS from '../src/game/beasts.js'
import * as R from '../src/game/rules.js'
import * as L from '../src/game/loot.js'
import { opening } from '../src/game/perks.js'
const P = BS.ORDER.map(k => BS.BEASTS[k].price)
assert.ok(BS.ORDER.length >= 14); assert.ok(P[0] >= 2000, 'хомяк от 2000'); for (let i = 1; i < P.length; i++) assert.ok(P[i] > P[i - 1], 'дороже по порядку')
const h = R.newHero('x', 'human', 'warrior'); assert.equal(BS.buy(h, 'hamster'), false, 'без денег не купить'); h.gold = 3000
assert.ok(BS.buy(h, 'hamster')); assert.equal(h.gold, 1000); assert.equal(BS.cur(h), 'hamster'); assert.equal(BS.buy(h, 'hamster'), false, 'второй раз не купить')
assert.equal(BS.goldMul(h), 1.4); h.gold = 1e6; for (const k of BS.ORDER) BS.buy(h, k); assert.equal(h.beasts.length, BS.ORDER.length)
h.beast = 'constructor'; assert.equal(BS.cur(h), null); assert.equal(BS.turn(h, 20, 10, 90, {}), null)
// каждый зверь дерётся и без двадцатки, но слабее героя
for (const k of BS.ORDER) {
  BS.take(h, k); let sum = 0, n = 0; for (let i = 0; i < 6000; i++) { const st = { pounce: 1 }, r = BS.turn(h, 7, 100, 900, st); if (r) { n++; sum += r.dmg; assert.ok(r.dmg > 0 && !r.big && r.say) } }
  assert.ok(Math.abs(n / 6000 - BS.BEASTS[k].p) < .04, k + ' бьёт с заявленным шансом'); assert.ok(sum / 6000 > 6 && sum / 6000 < 50, k + ' не бьёт за героя: ' + sum / 6000)
  assert.ok(BS.pips(k) >= 1 && BS.pips(k) <= 5); assert.ok(BS.BEASTS[k].text.length < 90)
}
BS.take(h, 'cat'); assert.equal(BS.turn(h, 20, 10, 100, {}).heal, 25); assert.equal(BS.goldMul(h), 1)
BS.take(h, 'goat'); { const st = {}, r = BS.turn(h, 20, 10, 100, st); assert.ok(r.stun && st.stun); const s2 = { dazed: 1 }; assert.ok(!BS.turn(h, 20, 10, 100, s2).stun, 'оглушить дважды подряд нельзя') }
BS.take(h, 'griffon'); assert.ok(BS.turn(h, 3, 10, 100, {}), 'грифон бьёт первым ходом всегда')
BS.take(h, 'turtle'); assert.ok(opening(h, R.makeMob('wolf', 3)).ward > 0, 'щит черепахи'); assert.ok(!opening(h, null).ward, 'в поединке щита нет')
BS.take(h, 'hedgehog'); { let ok = 0; for (let i = 0; i < 40; i++) { h.hp = 50; const m = R.makeMob('wolf', 3), hp = m.hp, r = R.enemyAct(h, m, 20, { guard: 0 }); if (r.thorn && m.hp < hp) ok++ } assert.equal(ok, 40, 'ёж колет в ответ') }
BS.take(h, 'wolf'); assert.ok(BS.wolfLoot(h)); BS.take(h, 'raccoon'); assert.ok(BS.findPot(h, () => .1) && !BS.findPot(h, () => .9)); BS.take(h, null); assert.equal(BS.cur(h), null); assert.equal(BS.wolfLoot(h), null)
// зелья в одном бою слабеют, в новом снова в полную силу
{ const st = {}, a = R.potHeal(h, st); st.sips = 1; const b = R.potHeal(h, st); st.sips = 9; assert.ok(a > b && b > R.potHeal(h, st) && R.potHeal(h, st) > 0); assert.equal(R.potHeal(h), a) }
// враги крепчают ровно, без провалов: каждый следующий уровень не слабее предыдущего
for (const k of ['wolf', 'orc', 'alpha', 'ashlord']) for (let l = 2; l <= 60; l++) { const a = R.makeMob(k, l - 1), b = R.makeMob(k, l); assert.ok(b.hp >= a.hp * .97 && b.hit >= a.hit, k + ' ' + l + ': ' + a.hp + ' → ' + b.hp) }
for (const lvl of [1, 5, 9, 15]) { const r = R.shopRars(lvl, 400); assert.ok(!r.includes(0), 'в лавке нет простых'); assert.equal(r.includes(3), lvl >= 7); assert.equal(r.includes(4), lvl >= 12) }
const it = R.makeItem(10, 3, 'sword'); assert.ok(R.shopPrice(h, it) >= it.price * 3.5, 'эпик с наценкой'); assert.ok(R.sellPrice(it) < it.price * .3)
const t = R.tune(R.makeItem(10, 2, 'sword'), 4), b = R.makeItem(10, 2, 'sword'); assert.ok(t.dmg > b.dmg, 'вещь лавки под силу дальней земли')
assert.ok(L.matSell('wolfhide') < L.matPrice('wolfhide'))
console.log('Приют и лавки: ок, цены', BS.ORDER.length, 'зверей')
// добыча: обувь и другие места выпадают ровно, давно не выпадавшее место приходит обязательно
{ const h = R.newHero('y', 'human', 'mage'); h.lvl = 8; h.inv = []; R.where.land = 1; const c = {}; for (let i = 0; i < 2000; i++) { const it = R.makeItem(8, 1, R.garbFor('armor', h, ['armor'])); c[it.slot] = (c[it.slot] || 0) + 1; h.inv.push(it) } for (const s of R.WEAR_SLOTS) assert.ok(c[s] > 150, 'место ' + s + ' выпадает: ' + c[s]); for (const s of R.WEAR_SLOTS) assert.ok((h.dry[s] || 0) < 15, 'не дольше 14 вещей без ' + s) }

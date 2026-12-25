// Кузнечное дело: перековка, возвышение, клейма на d20, разбор, душа оружия и бой
import assert from 'node:assert/strict'
import * as R from '../src/game/rules.js'
import * as SM from '../src/game/smithing.js'
import * as L from '../src/game/loot.js'

const h = R.newHero('Кузя', 'human', 'warrior'); h.gold = 1e6; h.lvl = 20; h.mats = {}
const w = R.makeItem(5, 1, 'sword'); w.slot = 'weapon'; h.inv.push(w)
const d0 = w.dmg

// материалы есть в каталоге
for (const id of [SM.SCRAP, SM.STEEL, SM.SHARD]) assert.ok(L.MATS[id], 'материал ' + id)
// у каждого мастера четыре своих клейма, все существуют
for (const [k, M] of Object.entries(SM.MASTERS)) { assert.equal(M.marks.length, 4, k); for (const id of M.marks) assert.ok(SM.MARKS[id], id) }
assert.equal(new Set(Object.values(SM.MASTERS).flatMap(M => M.marks)).size, 16, 'клейма не повторяются')

// перековка: оружие догоняет героя, урон растёт, закалка добавляет
const c = SM.reforgeCost(w, h.lvl); assert.ok(!SM.canPay(h, c), 'без лома нельзя'); L.add(h, SM.SCRAP, 50); L.add(h, SM.STEEL, 20); assert.ok(SM.pay(h, c))
const gain = SM.reforge(h, w, 3); assert.equal(w.lvl, 20); assert.ok(w.dmg > d0 && gain > 0, 'урон вырос'); assert.equal(w.master, 1, 'мастерская закалка'); assert.equal(w.up, 1)
const dm = w.dmg; SM.reforge(h, w, 0); assert.ok(w.dmg >= dm, 'перековка не ослабляет')

// возвышение до эпической, не дальше
assert.ok(SM.ascend(h, w, 1)); assert.equal(w.rar, 2); assert.ok(SM.ascend(h, w, 1)); assert.equal(w.rar, 3); assert.equal(SM.ascend(h, w, 1), false)
assert.equal(SM.slots(w), 2)

// клеймо: 1 не ложится, обычно первая ступень, 18 — вторая, 20 — третья, повтор усиливает
assert.equal(SM.brand(w, 'bleed', 1).ok, false); assert.ok(!w.props?.length)
assert.equal(SM.brand(w, 'bleed', 10).t, 1); assert.equal(SM.brand(w, 'bleed', 10).t, 2); assert.equal(SM.brand(w, 'bleed', 18).t, 3)
assert.equal(SM.brand(w, 'venom', 20).t, 3); assert.equal(w.props.length, 2)
assert.ok(R.itemLines(w).some(s => s.startsWith('Кровопуск III')), 'клеймо видно в описании')

// бой: с клеймом кровь и яд срабатывают, душа добавляет урон
h.eq.weapon = w; const mob = { name: 'Чучело', hp: 100, max: 100, kind: 'wolf' }
let bled = 0; for (let i = 0; i < 300; i++) { const fx = [], st = {}; SM.onStrike(h, mob, st, { crit: false }, { cat: 'hit' }, fx, Math.random); if (fx.includes('bleed')) bled++ }
assert.ok(bled > 60 && bled < 160, 'кровопуск III ~36%: ' + bled)
w.soul = 0; assert.equal(SM.onStrike(h, mob, {}, {}, { cat: 'skill' }, []), 1)
w.soul = 75; assert.equal(SM.soulLvl(w), 3); assert.ok(Math.abs(SM.onStrike(h, mob, {}, {}, { cat: 'skill' }, []) - 1.09) < 1e-9)
// казнь и абордаж
const x = R.makeItem(10, 2, 'sword'); x.props = [{ id: 'exec', t: 3 }, { id: 'board', t: 1 }]; h.eq.weapon = x
const st = {}; assert.ok(Math.abs(SM.onStrike(h, { hp: 20, max: 100 }, st, {}, { cat: 'hit' }, []) - 1.55 * 1.4) < 1e-9, 'казнь и первый удар'); assert.ok(Math.abs(SM.onStrike(h, { hp: 90, max: 100 }, st, {}, { cat: 'hit' }, []) - 1) < 1e-9, 'второй удар обычный')
// жадный клинок
x.props = [{ id: 'greed', t: 2 }]; assert.ok(Math.abs(SM.goldK(h) - 1.35) < 1e-9)

// душа растёт от побед
h.eq.weapon = w; w.soul = 8; assert.equal(SM.felled(h, { }), null); assert.equal(SM.felled(h, { }), 1); assert.equal(SM.felled(h, { dummy: 1 }), null)
assert.equal(SM.rename(w, 'Шип'), false, 'имя рано'); w.soul = 30; assert.ok(SM.rename(w, '  <Шип>  ')); assert.equal(w.nick, 'Шип')

// разбор: материалы, клейма уходят герою, душа — в осколки, и их можно влить в другое оружие
h.eq.weapon = null; const s0 = L.count(h, SM.SCRAP), out = SM.salvage(h, w)
assert.ok(!h.inv.includes(w)); assert.ok(L.count(h, SM.SCRAP) > s0); assert.equal(h.sigils.length, 2); assert.ok(out.some(([id]) => id === SM.SHARD))
const y = R.makeItem(20, 0, 'sword'); h.inv.push(y); assert.ok(SM.setSigil(h, y, 0)); assert.equal(y.props.length, 1); assert.equal(SM.setSigil(h, y, 0), false, 'у обычного одно место')
const n = SM.pourSoul(h, y, 99); assert.ok(n > 0 && y.soul === n * 8)

// настоящий бой не ломается: удар с клеймами и эхом
h.eq.weapon = R.makeItem(20, 3, 'sword'); h.eq.weapon.props = [{ id: 'echo', t: 3 }, { id: 'bleed', t: 3 }]
{ let ok = 0, echo = 0; for (let i = 0; i < 60; i++) { const m = R.makeMob('kingbone', 20), st = { guard: 0 }, a = R.actions(h, m, st)[0], r = R.playerAct(h, m, a, 20, st); if (r.dmg > 0) ok++; if (r.parts.length > (a.n || 1)) echo++ } assert.equal(ok, 60, 'удары на 20 проходят'); assert.ok(echo > 5, 'эхо срабатывает: ' + echo) }
console.log('smithing ok')

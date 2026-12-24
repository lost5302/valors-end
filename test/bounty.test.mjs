// Охота за головами: формула награды, заказ, кодекс и итоги
import assert from 'node:assert/strict'
import * as B from '../src/game/bounty.js'

const hero = o => ({ id: 'me', name: 'Я', lvl: 20, gold: 10000, kills: 300, bosses: 5, duels: { w: 1, l: 0 }, log: { ev: { eliteWins: 10, sunk: 3 } }, ...o })
const row = o => ({ hid: 'x1', name: 'Цель', lvl: 20, b: 300000, safe: false, ...o })

// награда растёт от подвигов и круглая
const a = B.bountyOf({ b: 1 }, 10), b = B.bountyOf({ b: 2 }, 10)
assert.ok(b > a, 'босс дорожит голову')
for (const v of [8000, 51000, 545000, 1234567]) { const n = B.nice(v); assert.ok(n % 100 === 0, 'круглые числа ' + n) }
assert.equal(B.titleOf(0), 'Мелкая сошка'); assert.equal(B.titleOf(800000), 'Сверхновая')
assert.ok(B.rewardOf(1e9) <= 25000 && B.rewardOf(0) >= 300, 'награда охотнику в пределах')

// кодекс
const h = hero()
assert.ok(B.canTake(h, row({ hid: 'me' })), 'себя нельзя')
assert.ok(B.canTake(h, row({ lvl: 4 })), 'новичков нельзя')
assert.ok(B.canTake(h, row({ lvl: 11 })), 'намного слабее нельзя')
assert.ok(B.canTake(h, row({ safe: true })), 'пойманных нельзя')
assert.ok(B.canTake(h, row({ name: 'Друг' }), ['Друг']), 'своих по группе нельзя')
assert.ok(B.canTake(hero({ lvl: 3 }), row()), 'охотнику нужен 5 уровень')
assert.equal(B.canTake(h, row()), null, 'обычная цель доступна')

// заказ: задаток, лимит в день, один за раз
const g0 = h.gold, fee = B.take(h, row()); assert.equal(h.gold, g0 - fee); assert.ok(B.active(h)); assert.ok(B.canTake(h, row({ hid: 'x2' })), 'второй заказ нельзя')
const r = h.hunt.r, got = B.caught(h); assert.equal(got, r); assert.equal(h.hunter.w, 1); assert.equal(B.active(h), null)
assert.ok(B.canTake(h, row()), 'на пойманного сразу снова нельзя'); B.take(h, row({ hid: 'x3' })); B.failed(h); B.take(h, row({ hid: 'x4' }))
assert.equal(B.left(h), 0); B.drop(h); assert.ok(B.canTake(h, row({ hid: 'x5' })), 'три в день')

// слабая добыча — меньше золота
assert.ok(B.payFor(hero({ lvl: 30 }), row({ lvl: 22 })) < B.payFor(hero({ lvl: 20 }), row({ lvl: 22 })))

assert.ok(B.payFor(hero({ lvl: 10 }), row({ lvl: 10, b: 5e6 })) <= B.capOf(hero({ lvl: 10 })), 'потолок по уровню')
// сторона цели
const t = hero({ id: 't' }), before = B.mine(t); B.defended(t); assert.ok(B.mine(t) > before, 'отбился — дороже')
const mid = B.mine(t); B.gotCaught(t); assert.ok(B.mine(t) < mid, 'поймали — дешевле'); assert.ok(B.immune(t.wanted), 'пойманный под защитой')
const gold = t.gold; B.boughtOff(t, 500); assert.equal(t.gold, gold - 500)
const hh = hero(); B.take(hh, row()); assert.ok(B.paid(hh, 1e9) <= B.payFor(hero(), row()), 'откуп не больше награды')

// где можно охотиться
for (const l of ['town', 'forest', 'field', 'garden', 'port']) assert.ok(B.HUNT_OK(l), l)
for (const l of ['dungeon', 'in_tavern', 'vil_x', 'sea', 'sea_deck']) assert.ok(!B.HUNT_OK(l), l)
console.log('Охота за головами: формула, кодекс, заказ и итоги в порядке')

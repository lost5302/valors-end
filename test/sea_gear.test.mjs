// Море Утонувших Корон: 432 вида оружия (по 72 на род) и 77 морских вещей; всё рисуется, падает только в море и подходит своим классам
import assert from 'node:assert/strict'
import * as R from '../src/game/rules.js'
import { WEAR, fitsWear, pickWear } from '../src/game/wear.js'
import { ART, PEND } from '../src/game/uniques.js'
import { ARMS4, KINDS } from '../src/game/arms.js'
import { SIG } from '../src/game/relics.js'
const sea = Object.keys(WEAR).filter(k => k[1] === 'q'); assert.equal(sea.length, 77)
for (const k of sea) { assert(ART[k]?.wear, k); assert.equal(WEAR[k].land, 4); if (WEAR[k].slot === 'amulet') assert(PEND[k], 'подвеска ' + k); const it = R.makeItem(16, 2, k); assert(it.slot === WEAR[k].slot && it.name, k) }
const arms = Object.keys(ARMS4); assert.equal(arms.length, 432); for (const k of KINDS) assert.equal(arms.filter(i => ARMS4[i].kind === k).length, 72, k)
assert.equal(new Set(arms.map(i => ARMS4[i].name)).size, 432, 'у каждого оружия своё имя')
for (const k of arms) { assert(ART[k]?.arm, k); assert(SIG[k], 'анимация ' + k) }
// в море падает только морское, на суше — нет
let r = 1; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647
const was = R.where.land
R.where.land = 4; const got = new Set(); for (let i = 0; i < 4000; i++) { const it = R.makeItem(16, i % 4, R.garb(R.pick(['sword', 'axe', 'dagger', 'staff', 'mace', 'bow', 'armor', 'robe', 'amulet']), R.pick(['warrior', 'mage', 'rogue', 'ranger', 'priest']), i % 4)); got.add(it.icon) }
assert([...got].every(i => !WEAR[i] || WEAR[i].land === 4), 'в море только морская одежда'); assert([...got].filter(i => WEAR[i]).length > 60, 'морской одежды выпало мало: ' + [...got].filter(i => WEAR[i]).length); assert([...got].filter(i => ARMS4[i]).length > 300, 'оружие моря разнообразно: ' + [...got].filter(i => ARMS4[i]).length)
R.where.land = 1; for (let i = 0; i < 2000; i++) { const it = R.makeItem(5, i % 4, R.garb(R.pick(['sword', 'armor', 'amulet']), 'warrior', i % 4)); assert(!ARMS4[it.icon] && WEAR[it.icon]?.land !== 4, 'морское на суше: ' + it.icon) }
R.where.land = was
for (const cls of ['warrior', 'mage', 'priest', 'rogue', 'ranger']) { const l = new Set(); for (let i = 0; i < 3000; i++) l.add(pickWear('armor', cls, i % 4, rand, 4)); assert([...l].filter(i => fitsWear(cls, i) && WEAR[i].slot === 'armor').length >= 4, cls) }
console.log('Море: оружия', arms.length, 'вещей', sea.length, 'выпало в пробе', got.size)

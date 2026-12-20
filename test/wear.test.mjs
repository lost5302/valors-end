// Одежда с рисунков автора: 120 вещей, у каждой рисунок и имя; старт, добыча, классы, обмен, старые сохранения
import assert from 'node:assert/strict'
import * as R from '../src/game/rules.js'
import { WEAR, START, fitsWear, pickWear, wearOf } from '../src/game/wear.js'
import { ART } from '../src/game/uniques.js'
import { ARMS_LIST } from '../src/game/arms.js'
import { RECIPES } from '../src/game/loot.js'
import { canUse } from '../src/game/skills.js'
import * as J from '../src/game/journal.js'
import { packIt, unItem, pack, unpack } from '../src/game/duel.js'
const all = Object.keys(WEAR), more = all.filter(i => i[1] === 'x'); for (const i of more) { assert(ART[i]?.wear, i); const it = R.makeItem(8, 2, i); assert(it.slot === 'armor' && it.ac && (WEAR[i].soft ? it.mp : it.hp), i) } for (const c in R.CLASSES) for (let k = 0; k < 300; k++) { const i = pickWear('armor', c, k % 5, Math.random, 2); assert(WEAR[i].c) }
assert.equal(more.filter(i => WEAR[i].made).length, RECIPES.filter(r => r.tab === 'armor').length); for (const r of RECIPES) if (r.tab === 'armor') assert(WEAR[r.icon], r.name)
const ids = all.filter(i => i[1] !== 'x'); assert.equal(ids.length, 120); for (const c of 'wmrf') assert.equal(ids.filter(i => WEAR[i].by === c).length, 30)
for (const i of ids) { const A = ART[i]; assert(A?.wear && A.rows.length === A.h && A.rows.every(r => r.length <= A.w), i); assert(R.SLOTS[WEAR[i].slot], i) }
const names = [...all.filter(i => !WEAR[i].made).map(i => WEAR[i].name), ...Object.values(ARMS_LIST).map(a => a.name), ...RECIPES.map(r => r.name.toLowerCase())]; assert.equal(new Set(names).size, names.length, 'одинаковые имена: ' + names.filter((n, i) => names.indexOf(n) !== i))
const got = new Set(); for (const i of ids) for (let r = 0; r < 5; r++) for (const l of [1, 7, 30]) { const it = R.makeItem(l, r, i); assert.equal(it.slot, WEAR[i].slot); assert(it.price > 0 && R.itemLines(it).length && !/undefined|NaN/.test(JSON.stringify(it)), i); assert(!/(ый|ий|ой) \S*(а|я)$/.test(it.name) || !['f'].includes(WEAR[i].g), it.name); const b = unItem(JSON.parse(JSON.stringify(packIt(it))), it.slot); for (const k of ['ac', 'hp', 'mp', 'hit']) assert.equal(b[k] || 0, it[k] || 0, i + k) }
assert.equal(unItem(packIt(R.makeItem(3, 1, 'gw_mail')), 'head'), null); assert.equal(unItem(['__proto__', 1, 1], 'head'), null)
for (const cls in R.CLASSES) { assert.equal(START[cls].length, 3); for (let w = 0; w < 3; w++) { const h = R.newHero('x', 'human', cls, { wear: w }); assert.equal(h.eq.armor.icon, START[cls][w][0]); assert.equal(h.eq.head.icon, START[cls][w][1]); assert(fitsWear(cls, h.eq.armor.icon) && fitsWear(cls, h.eq.head.icon)); const u = unpack(JSON.parse(JSON.stringify(pack(h)))); assert.equal(R.derive(u).ac, R.derive(h).ac); assert.equal(R.derive(u).hp, R.derive(h).hp) }
  let fit = 0, n = 4000; const sl = {}; for (let i = 0; i < n; i++) { const id = pickWear('armor', cls, i % 5, Math.random); got.add(id); sl[WEAR[id].slot] = (sl[WEAR[id].slot] || 0) + 1; if (canUse(cls, id)) fit++; got.add(pickWear('amulet', cls, i % 5, Math.random)) } assert(fit / n > .85, cls + fit / n); assert(sl.head > 500 && sl.hands > 350 && sl.legs > 150 && sl.cloak > 400) }
assert.equal(got.size, 120, 'каждая вещь когда-нибудь падает')
R.where.land = 1; assert(WEAR[R.garb('robe', 'mage', 1)]); R.where.land = 2; assert(WEAR[R.garb('armor', 'mage', 1)].by === 'x'); assert.equal(R.garb('amulet', 'mage', 1), 'amulet'); R.where.land = 1
const old = R.newHero('y', 'orc', 'warrior'); delete old.garb; delete old.eq.head; old.eq.armor = R.makeItem(1, 0, 'armor'); R.modernHero(old); assert.equal(old.eq.armor.icon, START.warrior[0][0]); assert(old.eq.head); const k = old.eq.head = null; R.modernHero(old); assert.equal(old.eq.head, k, 'набор выдаётся один раз')
const rich = R.newHero('z', 'elf', 'mage'); delete rich.garb; rich.eq.armor = R.makeItem(9, 3, 'robe'); const keep = rich.eq.armor.id; R.modernHero(rich); assert.equal(rich.eq.armor.id, keep, 'хорошую вещь не трогаем')
const h = R.newHero('j', 'human', 'ranger'); h.inv.push(R.makeItem(3, 2, 'gf_acorn'), R.makeItem(3, 4, 'gf_acorn')); J.scan(h); assert.equal(h.log.items['Крупный жёлудь'][0], 2); assert.equal(h.log.items['Крупный жёлудь'][3], 4); assert(J.GEAR.hands.length >= 4 && J.GEAR_ALL > 290)
console.log('Одежды и амулетов', ids.length, 'мест', Object.keys(R.SLOTS).map(s => s + ' ' + wearOf(s).length).join(', '))

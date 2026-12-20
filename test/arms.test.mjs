// Оружие: у каждого из 60 предметов есть рисунок, имя склоняется, старые сохранения переходят на новые рисунки без потерь
import assert from 'node:assert/strict'
import * as R from '../src/game/rules.js'
import { ARMS_LIST, KINDS, kindOf } from '../src/game/arms.js'
import { ART } from '../src/game/uniques.js'
import { canUse } from '../src/game/skills.js'
import { RECIPES } from '../src/game/loot.js'
import * as J from '../src/game/journal.js'
const ids = Object.keys(ARMS_LIST); assert.equal(ids.length, 60); assert.equal(ids.filter(i => ARMS_LIST[i].mag).length, 30); assert.equal(new Set(ids.map(R.weaponName)).size, 60)
for (const i of ids) { const a = ART[i]; assert(a && a.rows.length === a.h && a.rows.every(r => r.length <= a.w && [...r].every(c => c === '.' || a.pal[c]))); const [x, y] = a.grip; assert([-5, -1, 0, 1, 2].some(d => (a.rows[y]?.[x + d] || '.') !== '.') || a.up, 'рукоять ' + i) }
const seen = {}, names = new Set(); for (let n = 0; n < 20000; n++) { const it = R.makeItem(5, n % 5, KINDS[n % 6]); assert.equal(kindOf(it.icon), KINDS[n % 6]); assert(it.die && it.slot === 'weapon'); seen[it.icon] = 1; names.add(it.name) } assert.equal(Object.keys(seen).length, 60)
for (const i of ids) for (const c in R.CLASSES) if (ARMS_LIST[i].mag) assert.equal(canUse(c, i), c === 'mage' || c === 'priest'); assert(ids.filter(i => canUse('mage', i)).length === 30)
// старый герой
for (const cls in R.CLASSES) { const h = R.newHero('x', 'human', cls); delete h.log; for (const k of KINDS) h.inv.push({ ...R.makeItem(6, 3, k), icon: k, name: 'Лунная штука ' + k, id: 'q' + k }); h.inv.push({ ...R.makeItem(3, 1, 'bow'), icon: 'bow', name: 'Костяной лук', made: 1 }, { ...R.makeItem(3, 1, 'sword'), icon: 'sword', name: 'Костяной меч', made: 1 }, R.makeUnique('katana', 5, cls))
  h.eq.weapon = { ...R.makeItem(9, 4, cls === 'mage' ? 'dagger' : cls === 'priest' ? 'mace' : R.CLASSES[cls].weapon) }; h.eq.weapon.icon = cls === 'mage' ? 'dagger' : kindOf(h.eq.weapon.icon); h.log = { items: { 'Ржавый меч': [3, 4, 'sword', 0], 'Лунный меч': [1, 6, 'sword', 2], 'Костяной меч': [1, 4, 'sword', 2], 'Старая мантия': [1, 1, 'robe', 0] } }
  const was = JSON.stringify(h.inv.map(i => [i.dmg, i.die, i.lvl, i.rar, i.hit])); R.modernHero(h); assert.equal(JSON.stringify(h.inv.map(i => [i.dmg, i.die, i.lvl, i.rar, i.hit])), was); assert(h.inv.every(i => i.slot !== 'weapon' || ART[i.icon])); assert(canUse(cls, h.eq.weapon.icon)); assert(h.inv.some(i => i.name === 'Заточенная кость' && i.icon === 'w_bone') && h.inv.some(i => i.icon === 'katana'))
  const l = h.log.items; assert(l['Ржавый меч'][0] >= 3 && l['Ржавый меч'][2] === 'w_rust' && l['Заточенная кость'] && l['Старая мантия']); const snap = JSON.stringify(h); R.modernHero(h); assert.equal(JSON.stringify(h), snap); J.scan(h); assert(J.totals(h).gear[0] <= J.GEAR_ALL) }
for (const r of RECIPES) if (r.tab === 'weapon') assert(ART[r.icon], r.name)
console.log('Предметов 60, имён встретилось', names.size, 'пример:', [...names].filter(n => /вилы|весло|кочерга|копьё|перо/i.test(n)).slice(0, 7).join(', '))

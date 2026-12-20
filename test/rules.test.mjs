import { generate, verify, N } from '../src/game/dungeon.js'
import * as R from '../src/game/rules.js'
import assert from 'node:assert'
let t = Date.now(), area = 0, mobs = 0; const seen = new Set()
for (let i = 0; i < 3000; i++) { const [st, pl] = [['rooms', 0], ['cave', 0], ['wide', 1], ['halls', 1], ['cave', 1]][i % 5], d = generate(Math.random, st, !!pl); assert(verify(d)); area += d.g.filter(Boolean).length; mobs += d.mobs.length; seen.add(d.g.join('')) }
assert.equal(seen.size, 3000)
console.log(`3000 подземелий: все проходимы, все разные; пол ${(area / 3000) | 0} клеток, мобов ${(mobs / 3000).toFixed(1)}, ${((Date.now() - t) / 3000).toFixed(1)} мс на карту`)
// Симуляция боёв простым ИИ
const fight = (h, mob) => {
  const st = { guard: 0 }; let n = 0
  while (n++ < 80) {
    const d = R.derive(h), A = R.actions(h, mob, st), by = id => A.find(a => a.id === id)
    let a = by('hit'); if (!by('skill').off) a = by('skill'); if (st.heavy) a = by('guard'); if (h.hp < d.hp * .35 && h.pots.hp) a = by('potion')
    R.heroTick(h, st); const r = R.playerAct(h, mob, a, R.d20(), st); R.burnTick(h, mob, st)
    if (mob.hp <= 0) return n
    R.enemyAct(h, mob, R.d20(), st); if (h.hp <= 0) return -n
  }
  return -n
}
const gear = (h, L, rar) => { const C = R.CLASSES[h.cls]; h.eq = { weapon: R.makeItem(L, rar, C.weapon), armor: R.makeItem(L, rar, 'armor'), amulet: L > 2 ? R.makeItem(L, rar, 'amulet') : null } }
for (const cls in R.CLASSES) {
  const row = []
  for (const L of [1, 3, 6, 10]) {
    let w = 0, turns = 0, bw = 0; const T = 600
    for (let i = 0; i < T; i++) {
      const mk = () => { const h = R.newHero('x', 'human', cls); while (h.lvl < L) { R.gainXp(h, R.xpNeed(h.lvl)); h.st[R.CLASSES[cls].main]++; h.st.con++ } ; if (L > 1) gear(h, L, 1); const d = R.derive(h); h.hp = d.hp; h.mp = d.mp; return h }
      const h = mk(); h.pots.hp = 0; const n = fight(h, R.makeMob(R.pick(Object.keys(R.MOBS).filter(k => !R.MOBS[k].boss)), L)); if (n > 0) { w++; turns += n }
      const b = mk(); b.pots.hp = 3; if (fight(b, R.makeMob(R.pick(R.BOSSES), L + 1)) > 0) bw++
    }
    row.push(`ур.${L}: моб ${(w / T * 100) | 0}% за ${(turns / w).toFixed(1)} хода, босс ${(bw / T * 100) | 0}%`)
  }
  console.log(R.CLASSES[cls].name.padEnd(9), row.join(' | '))
}
for (const r of [0, 1, 2, 3, 4]) console.log([1, 2, 3, 4].map(() => R.makeItem(3, r).name).join(', '))
// Разговоры
const K = await import('../src/game/talk.js')
assert(K.CHATS.every(c => c.length >= 2 && c.every(l => l.trim().length > 1 && l.length < 90)))
const folk = [...K.TOWNSFOLK, ...K.STANDING, ...Object.values(K.INSIDE).flat()]; assert.equal(new Set(folk.map(p => p.id)).size, folk.length)
for (let i = 0; i < 3000; i++) { const h = R.newHero('Павло', R.pick(Object.keys(R.RACES)), R.pick(Object.keys(R.CLASSES))); h.bosses = i % 7; h.gold = i; h.hp = 1 + i % 30; for (const t of [K.greet(h), K.advice(h), K.rumor()]) assert(t && !/undefined|\{n\}|null/.test(t), t) }
console.log(`${folk.length} жителей, ${K.CHATS.length} диалогов, ${K.BARKS.length} реплик вслух, ${K.RUMOR_COUNT} слухов. Пример: ${K.rumor()}`)

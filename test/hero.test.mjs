// Перки, внешность и стартовое оружие: всё корректно для каждой расы и класса, старые герои не ломаются.
import assert from 'node:assert/strict'
import * as R from '../src/game/rules.js'
import { ARMS_LIST, kindOf } from '../src/game/arms.js'
import * as P from '../src/game/perks.js'
import { defLook, randLook, cleanLook, appear } from '../src/game/looks.js'
for (const race in R.RACES) for (const cls in R.CLASSES) { const a = R.startWeapons(race, cls); assert(a.length >= 2 && a.every(w => ARMS_LIST[w] && canUse(cls, w))); for (const w of a) for (const p of P.PERKS[cls]) { const h = R.newHero('x', race, cls, { weapon: w, look: randLook(race), perk: p.id }); assert(R.validHero(h) && h.eq.weapon.icon === w && P.has(h, p.id) && P.free(h) === 0) } }
assert.equal(R.startWeapons('elf', 'ranger')[0], 'w_bow'); assert.equal(R.startWeapons('human', 'warrior')[0], 'w_wood'); assert.equal(R.startWeapons('elf', 'mage')[0], 'w_crook')
const old = R.newHero('x', 'human', 'mage'); delete old.perks; delete old.look; old.lvl = 8; assert(R.validHero(old)); R.derive(old); assert.equal(P.free(old), 3); assert(P.learn(old, 'pyro') && !P.learn(old, 'pyro') && !P.learn(old, 'wall')); assert.equal(appear('human', old.look), null)
for (const bad of [null, 5, 'x', [], { hs: 99, g: -1, sk: 1e9, cl: 'a' }, { hc: 1.5 }]) { const c = cleanLook(bad); if (c) { assert(Object.values(c).every(Number.isInteger)); assert(appear('orc', c).skin) } }
const kt = R.newHero('x', 'human', 'warrior'); kt.eq.weapon = R.makeUnique('katana', 5, 'warrior'); kt.lvl = 5; { let hits = 0, bled = 0; for (let i = 0; i < 6000; i++) { const m = R.makeMob('kingbone', 9), st = { guard: 0 }, r = R.playerAct(kt, m, R.actions(kt, m, st)[0], 12, st); if (r.ok) { hits++; if (r.bled) { bled++; const a = m.hp; for (let k = 0; k < 5; k++) R.burnTick(kt, m, st); assert.equal(a - m.hp, 21) } } } const k = bled / hits; assert(k > .31 && k < .39); console.log('Катана: кровотечение в', Math.round(k * 100) + '% попаданий, 21 урона за 3 хода;', R.itemLines(kt.eq.weapon).join(', ')) }
for (let i = 0; i < 3000; i++) assert.notEqual(R.makeItem(5, 4).icon, 'katana')
// Приёмы: каждый только у своего класса, чужие звёзды-умения не зажечь, путь к своим есть
import { SKILLS, canUse } from '../src/game/skills.js'
import * as S from '../src/game/stars.js'
for (const cls in SKILLS) { if (!R.CLASSES[cls]) continue
  const h = R.newHero('x', 'human', cls); h.lvl = 60; const m = R.makeMob('orc', 5); h.mp = 500
  const ids = () => R.actions(h, m, {}).map(a => a.id); assert(['hit', 'skill', 'power', 'guard', 'potion', 'run'].every(k => ids().includes(k)))
  for (const o in SKILLS) for (const a of SKILLS[o]) { const id = 'a:' + o + ':' + a.id; if (a.base) continue; if (o !== cls) { assert.equal(S.path(h, id).length, 0); assert(!S.light(h, id)) } else { const p = S.path(h, id); assert(p.length >= 1); for (const q of p) assert(S.light(h, q)); assert(ids().includes(a.id) || a.need) } }
  assert.equal(ids().filter(k => !['guard', 'potion', 'run'].includes(k)).length, SKILLS[cls].filter(a => a.need !== (kindOf(h.eq.weapon.icon) === 'bow' ? '!bow' : 'bow')).length)
  const st = { guard: 0 }; for (const a of R.actions(h, R.makeMob('kingbone', 30), st)) for (const roll of [1, 2, 12, 20]) { const mob = R.makeMob('kingbone', 30), s2 = { guard: 0 }, d = R.derive(h); h.hp = d.hp >> 1; h.mp = d.mp; h.pots.hp = 9; const r = R.playerAct(h, mob, a, roll, s2); assert(Number.isFinite(h.hp) && h.hp <= d.hp && h.hp > 0 && h.mp <= d.mp && Number.isFinite(mob.hp) && Number.isFinite(r.dmg), a.id); R.burnTick(h, mob, s2); R.skipTurn(s2) || R.enemyAct(h, mob, 15, s2); R.heroTick(h, s2) }
  assert(S.total(h) >= S.spent(h)); h.tree = []; assert.deepEqual(S.mods(h), {})
}
{ const h = R.newHero('x', 'human', 'warrior'), m = R.makeMob('wolf', 2), st = { guard: 0 }; const a = R.actions(h, m, st).find(q => q.id === 'spin'); R.playerAct(h, m, a, 15, st); assert(R.actions(h, m, st).find(q => q.id === 'spin').off); R.playerAct(h, m, R.actions(h, m, st)[0], 2, st); assert(!R.actions(h, m, st).find(q => q.id === 'spin').off) }
assert(!canUse('warrior', 'bow') && !canUse('ranger', 'sword') && canUse('mage', 'katana')); for (let i = 0; i < 500; i++) assert(R.startWeapons('elf', 'warrior').every(w => canUse('warrior', w)))
console.log('Приёмов', Object.values(SKILLS).flat().length, 'звёзд', S.NODES.size, 'из них яркие, умения и ключевые', [...S.NODES.values()].filter(n => n.kind !== 'small' && n.kind !== 'start').length)
// приёмы пар и чужих созвездий: зажжены врата — приёмы работают в бою, класс можно сменить без потерь
{ const { HYBRID, attuned } = await import('../src/game/skills.js')
  for (const [k, H] of Object.entries(HYBRID)) { const h = R.newHero('x', 'human', H.pair[0]); h.lvl = 40; const g = S.home(H.pair[1]); for (const q of S.path(h, g)) assert(S.light(h, q)); assert(attuned(h).includes(H.pair[1]))
    for (const a of SKILLS[k]) { const id = 'a:' + k + ':' + a.id, p = S.path(h, id); assert(p.length, id); for (const q of p) assert(S.light(h, q), q) }
    const m = R.makeMob('kingbone', 20), list = R.actions(h, m, {}); for (const a of SKILLS[k]) { const x = list.find(q => q.id === a.id); assert(x, a.id); for (const roll of [1, 12, 20]) { const s2 = { guard: 0 }, mob = R.makeMob('kingbone', 20); h.mp = 99; const r = R.playerAct(h, mob, x, roll, s2); assert(Number.isFinite(mob.hp) && Number.isFinite(r.dmg), a.id) } } }
  const h = R.newHero('x', 'human', 'rogue'); h.lvl = 30; assert.equal(S.path({ ...h, lvl: 4 }, S.home('mage')).length, 0); for (const q of S.path(h, S.home('mage'))) S.light(h, q); for (const n of S.NODES.values()) if (n.cls === 'mage' && S.inSign(h, 'mage') < S.REBIRTH && S.open(h, n.id)) S.light(h, n.id)
  const was = S.spent(h); assert(S.reborn(h, 'mage')); assert.equal(h.cls, 'mage'); assert.equal(S.spent(h), was - 1); assert(attuned(h).includes('rogue')); assert(canUse(h, 'dagger') && canUse(h, 'staff') && !canUse('mage', 'dagger'))
  console.log('Пар созвездий', Object.keys(HYBRID).length, 'приёмов пар', Object.keys(HYBRID).reduce((s, k) => s + SKILLS[k].length, 0), 'звёзд всего', S.NODES.size) }

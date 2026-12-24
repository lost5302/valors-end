// Расчёт баланса по всей игре: node test/balance_all.mjs [уровни через запятую] [зверь] [подробно]
// Герой одет как живой игрок того же уровня: все семь мест, вещи чуть отстают от уровня. Каждый шестой ход играет неидеально.
import * as R from '../src/game/rules.js'; import * as P from '../src/game/perks.js'; import * as S from '../src/game/stars.js'; import * as BS from '../src/game/beasts.js'
const plan = { warrior: ['quake', 'feint'], rogue: ['sand', 'rupture'], mage: ['arc', 'storm'], priest: ['heal', 'judge'], ranger: ['quick', 'venomarrow'] }
const race = { warrior: 'human', rogue: 'orc', mage: 'ash', priest: 'dwarf', ranger: 'elf' }
export const landOf = L => L < 7 ? 1 : L < 12 ? 2 : L < 17 ? 3 : 4
export function kit(cls, L) {
  R.where.land = landOf(L); const h = R.newHero('x', race[cls], cls), C = R.CLASSES[cls].main; h.lvl = L; h.pts = (L - 1) * 2; while (h.pts > 0) { h.st[h.pts % 4 ? C : 'con']++; h.pts-- }
  const q = () => { const r = Math.random(); return L < 3 ? 0 : L < 5 ? (r < .6 ? 1 : 0) : L < 9 ? (r < .5 ? 1 : r < .92 ? 2 : 3) : L < 14 ? (r < .25 ? 1 : r < .75 ? 2 : r < .97 ? 3 : 4) : (r < .45 ? 2 : r < .88 ? 3 : 4) }, il = () => Math.max(1, L - R.rnd(0, 3))
  if (L > 1) { h.eq.weapon = R.makeItem(il(), Math.max(q(), L > 9 ? 2 : 0), R.CLASSES[cls].weapon); for (const s of L < 3 ? ['armor'] : L < 5 ? ['armor', 'head', 'cloak'] : ['armor', 'head', 'cloak', 'hands', 'legs', 'amulet']) for (let i = 0; i < 60; i++) { const x = R.makeItem(il(), q(), R.garb(s === 'amulet' ? 'amulet' : 'armor', cls)); if (x.slot === s) { h.eq[s] = x; break } } }
  h.perks = []; for (const p of [...P.PERKS[cls]].sort(() => Math.random() - .5)) if (P.free(h)) P.learn(h, p.id)
  h.tree = []; h.felled = Array.from({ length: Math.min(12, L >> 1) }, (_, i) => 'b' + i); for (const a of plan[cls]) for (const n of S.path(h, 'a:' + cls + ':' + a)) S.light(h, n)
  for (let g = 0; S.left(h) && g < 600; g++) { const op = [...S.NODES.values()].filter(n => S.open(h, n.id) && n.kind !== 'key'), m = op.filter(n => n.cls === cls), b = m.filter(n => n.kind === 'big'), c = b.length ? b : m.length ? m : op; if (!c.length) break; S.light(h, R.pick(c).id) }
  const d = R.derive(h); h.hp = d.hp; h.mp = d.mp; return h
}
export function fight(h, kind, ml, pots = h.pots.hp) {
  h.pots.hp = pots; const d = R.derive(h), av = R.avgHit(h), m = R.makeMob(kind, ml), st = P.opening(h, m)
  for (let t = 1; t < 90; t++) {
    const A = R.actions(h, m, st).filter(a => !a.off), g = i => A.find(a => a.id === i), hits = A.filter(a => a.mult); let a
    if (h.hp < d.hp * .35 && (g('heal') || g('potion'))) a = g('heal') || g('potion')
    else if (st.heavy && Math.random() < .6) a = A.find(a => a.self?.ward) || g('guard')
    else if (Math.random() < .16) a = R.pick(hits)
    else { a = hits.map(a => [a.avg * a.chance / 100 * (a.fx.length ? 1.12 : 1), a]).sort((x, y) => y[0] - x[0])[0][1]; const s = A.filter(a => a.self && !a.self.heal && !(a.self.ward && st.ward > 0) && !(a.self.rage && st.rage) && !(a.self.mark && st.mark) && !st.stealth); if ((m.boss || m.elite) && s.length && Math.random() < .3) a = R.pick(s) }
    const v = R.d20(); R.playerAct(h, m, a, v, st); if (m.hp > 0) R.burnTick(h, m, st)
    if (m.hp > 0) { const p = BS.turn(h, v, av, d.hp, st, m); if (p) { m.hp -= p.dmg || 0; h.hp = Math.min(d.hp, h.hp + (p.heal || 0)) } }
    if (m.hp <= 0) return t
    if (!R.skipTurn(st)) { R.enemyAct(h, m, R.d20(), st); if (m.hp <= 0 && h.hp > 0) return t; if (h.hp <= 0) return 0 }
    R.heroTick(h, st)
  } return 0
}
const FOES = { 1: ['wolf', 'spider', 'orc', 'goblin', 'orcbow'], 2: ['bandit', 'crossbow', 'knight', 'vampire', 'darkelf'], 3: ['viper', 'nagaspear', 'gorgon', 'spitcobra'], 4: ['drowned', 'crab', 'knight', 'viper'] }
const ELITE = { 1: ['alpha', 'spinner', 'warlord'], 2: ['ataman', 'captain', 'countess', 'overseer'], 3: ['cobraking', 'twins', 'piper'], 4: ['captain', 'cobraking', 'overseer'] }
const BOSS = { 1: R.BOSSES, 2: ['baron', 'dragon'], 3: ['ssaera', 'abyss'], 4: ['ssaera', 'abyss', 'frostgiant'] }
export function measure(pool, L, land, N = 300, beast = null) {
  return [[FOES[land], 0, 0], [ELITE[land], 0, 3], [BOSS[land], L > 2 ? 1 : 0, 3]].map(([ks, dl, pots]) => {
    let w = 0, t = 0, lost = 0, sip = 0; for (let i = 0; i < N; i++) { const h0 = pool[i % pool.length], h = { ...h0, pots: { ...h0.pots }, mats: {}, beasts: beast ? [beast] : [], beast }; R.where.land = land; const full = h.hp, n = fight(h, R.pick(ks), L + dl, pots); if (n) { w++; t += n; lost += 1 - h.hp / full; sip += pots - h.pots.hp } }
    return { win: w / N * 100, turns: t / w, lost: lost / w * 100, sips: sip / w }
  })
}
export const show = r => r.map((x, i) => `${['враг', 'вожак', 'босс'][i]} ${x.win.toFixed(i ? 0 : 1).padStart(3)}% ${x.turns.toFixed(1)}х −${x.lost.toFixed(0)}%${i ? ' зел ' + x.sips.toFixed(1) : ''}`).join(' | ')
export const mean = l => [0, 1, 2].map(i => Object.fromEntries(['win', 'turns', 'lost', 'sips'].map(k => [k, l.reduce((a, r) => a + (r[i][k] || 0), 0) / l.length])))
if (process.argv[1].endsWith('balance_all.mjs')) {
  const [, , lv = '1,2,3,5,7,10,14,18,24,30,36', beast, more] = process.argv
  for (const L of lv.split(',').map(Number)) { const all = Object.keys(R.CLASSES).map(c => { const r = measure(Array.from({ length: 24 }, () => kit(c, L)), L, landOf(L), 300, BS.clean(beast)); if (more) console.log('  ', c.padEnd(8), show(r)); return r }); console.log(String(L).padEnd(3), show(mean(all))) }
}

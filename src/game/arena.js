// Поединки на арене и тренировка на манекене.
// Сеть: каждый рассылает своё состояние du. ask — вызов, yes — согласие, go — бой и список своих ходов, no — отказ.
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import * as R from './rules.js'
import * as PK from './perks.js'
import * as D from './duel.js'
import { stat } from './journal.js'
import { heroRig, gearOf } from './voxel.js'
import { appear } from './looks.js'
import { HERO_DODGE, heroCrit, parseFx } from './moves.js'
import { G, E, roll, commit } from './engine.js'
export const ME = R.uid().slice(-10)
const now = () => Date.now(), nonce = () => Math.random().toString(36).slice(2, 9)
let cur = null, off = [], offT = 0 // off — вызовы, на которые уже ответили
const peer = i => [...G.peers.values()].find(e => e.p.i === i)?.p
const out = du => { G.du = du }
// ближайший игрок на арене
export function rival() { if (S.battle || S.fish) return null; let b = null, d = 3.2; for (const e of G.peers.values()) { const q = Math.hypot(e.g.position.x - G.pos.x, e.g.position.z - G.pos.z); if (e.p.i && !e.p.b && q < d) { d = q; b = e.p } } return b }
export function challenge(p) { if (cur || S.trade || !p?.i) return; cur = { role: 0, to: p.i, name: p.n, q: nonce(), s: nonce(), t: now(), st: 'ask' }; out({ k: 'ask', to: p.i, q: cur.q, s: cur.s, c: D.pack(G.hero) }); set({ duel: { wait: p.n } }); sfx('key') }
export function cancel(msg) { if (cur?.st === 'ask' || cur?.st === 'asked') { cur = null; out(null); set({ duel: null }); if (msg) toast(msg, 'warn') } }
export function answer(yes) {
  const a = cur; if (a?.st !== 'asked') return; off.push(a.q); if (!yes) { out({ k: 'no', to: a.to, q: a.q }); offT = now() + 4000; cur = null; return set({ duel: null }) }
  const foe = D.unpack(a.c); if (!foe) return cancel('Не удалось разобрать вызов'); a.s2 = nonce(); out({ k: 'yes', to: a.to, q: a.q, s: a.s2, c: D.pack(G.hero), a: [] }); a.role = 1; begin(a, foe)
}
// вызывается, когда приходят новости от игроков рядом
export function hear() {
  if (S.screen !== 'game') return
  if (cur?.st === 'ask') { const p = peer(cur.to), u = p?.du; if (u?.to === ME && u.q === cur.q) { if (u.k === 'no') { out(null); const n = cur.name; cur = null; set({ duel: null }); toast(`${n} отказывается от боя`, 'warn') } else if (u.k === 'yes') { const foe = D.unpack(u.c); if (foe) { cur.s2 = String(u.s); out({ k: 'go', to: cur.to, q: cur.q, a: [] }); begin(cur, foe) } } } }
  else if (cur?.st === 'asked') { const u = peer(cur.to)?.du; if (!u || u.q !== cur.q) cancel('Вызов отозван') }
  else if (cur?.st === 'fight') { const u = peer(cur.to)?.du; if (u && u.q === cur.q && u.to === ME) { cur.seen = now(); if (cur.role && u.k === 'go' && G.du?.k === 'yes') out({ k: 'go', to: cur.to, q: cur.q, a: cur.acts }); if (Array.isArray(u.a)) cur.inbox = u.a.slice(0, 130); cur.wake?.() } }
  else if (!cur && S.loc === 'in_arena' && !S.battle && !S.trade) for (const e of G.peers.values()) { const u = e.p.du; if (u?.k === 'ask' && u.to === ME && typeof u.q === 'string' && !off.includes(u.q)) { const foe = D.unpack(u.c); if (!foe) continue; cur = { role: 1, st: 'asked', to: e.p.i, name: e.p.n, q: u.q, s: String(u.s), c: u.c, t: now() }; set({ duel: { from: foe.name, foe } }); sfx('crit'); buzz('good'); break } }
}
export function watch() { // раз в полсекунды
  if (cur?.st === 'ask' && now() - cur.t > 30000) cancel(`${cur.name} не отвечает`); if (cur?.st === 'asked' && now() - cur.t > 32000) cancel(); if (cur && cur.st !== 'fight' && S.loc !== 'in_arena') cancel(); if (offT && now() > offT) { offT = 0; if (!cur) out(null) } if (cur?.st === 'fight') { cur.wake?.(); if (S.battle?.duel) { const left = Math.max(0, Math.ceil((cur.until - now()) / 1000)); if (S.battle.left !== left) set({ battle: { ...S.battle, left } }) } }
}
const bset = p => set(s => ({ battle: s.battle && { ...s.battle, ...p, log: p.say ? [...s.battle.log.slice(-5), p.say] : s.battle.log } }))
const face = () => { const d = cur.d, i = cur.role; return { me: { ...d.h[i] }, mob: { ...D.view(d, 1 - i), hero: d.h[1 - i] }, st: { ...d.st[i] }, fst: { ...d.st[1 - i] }, list: D.options(d, i) } }
function begin(a, foe) {
  const me = D.unpack(D.pack(G.hero)), pair = a.role ? [foe, me] : [me, foe]; Object.assign(a, { st: 'fight', d: D.makeDuel(pair[0], pair[1], a.q + a.s + a.s2), acts: [], inbox: [], used: 0, seen: now(), until: now() + 60000 })
  const rig = heroRig(foe.race, foe.cls, appear(foe.race, foe.look), gearOf(foe)), m = { id: 'duel', kind: 'hero', rig, g: rig.g, st: {}, duel: 1 }; a.m = m; E.scene().add(rig.g); G.mobs.push(m)
  G.back = [G.pos.x, G.pos.z]; G.bh = [-1.75, 0]; G.bm = [1.75, 0]; G.pos.set(a.role ? 1.75 : -1.75, 0, 0); const h = E.hero(); h.g.position.set(-1.75, 0, 0); h.face(Math.PI / 2); rig.g.position.set(1.75, 0, 0); rig.yaw = -Math.PI / 2; rig.face(-Math.PI / 2); rig.play('roar', 1.1); G.keys.clear(); G.pad.x = G.pad.z = 0
  G.W.hot = 1; G.W.cheer?.(); set({ duel: null, panel: null, near: null, battle: { ref: m, duel: 1, cx: 0, cz: 0, phase: 'wait', log: [`${foe.name}, уровень ${foe.lvl}. Бой начинается`], ...face() } }); sfx('crit'); buzz('good'); run(a)
}
export const choose = id => cur?.pick?.(id)
async function run(a) {
  const d = a.d; await E.wait(900)
  while (!d.over && cur === a) {
    const mine = d.turn === a.role; a.until = now() + (mine ? 40000 : 75000); bset({ phase: mine ? 'player' : 'enemy', ...face(), left: 40 }); let id, want
    if (mine) {
      id = await new Promise(r => { a.pick = q => { const o = D.options(d, a.role).find(x => x.id === q); if (q === 'yield' || (o && !o.off)) r(q) }; a.wake = () => { if (now() > a.until) r('guard') } }); a.pick = a.wake = null
    } else {
      want = await new Promise(r => { const f = () => { if (a.inbox.length > a.used) r(a.inbox[a.used++]); else if (now() - a.seen > 20000 || now() > a.until) r(null) }; a.wake = f; f() }); a.wake = null
      if (!want) { d.over = { win: a.role, why: 'gone' }; break } id = String(want[0])
    }
    bset({ phase: 'roll' }); const i = d.turn, r = D.step(d, id); if (!r) { d.over = { win: -1, why: 'desync' }; break }
    if (mine) { a.acts = [...a.acts, [id, D.stamp(d)]]; out({ ...G.du, a: a.acts }) } else if (want[1] !== D.stamp(d)) { d.over = { win: -1, why: 'desync' }; break }
    if (id !== 'yield') await show(a, r, i === a.role)
  }
  if (cur === a) finish(a)
}
async function show(a, r, mine) {
  const A = r.a, q = r.r, hero = E.hero(), [rig, oth, from, to] = mine ? [hero, a.m.rig, G.bh, G.bm] : [a.m.rig, hero, G.bm, G.bh], me = a.d.h[r.who], foe = a.d.h[1 - r.who], fx = E.fx(), pop = E.pop
  G.force = [r.roll]; await roll({ who: mine ? 'me' : 'foe', title: `${me.name}: ${A.name}`, bonus: A.bonus, dc: A.dc, crit: A.crit })
  if (A.mult) {
    const wp = me.eq.weapon?.icon, far = !!(A.far || A.shot), big = f => { const z = parseFx(f); return `${f.replace(/ x[\d.]+/, '')} x${(z.s * 1.3).toFixed(2)}` }, mv = q.crit && A.tab === 'hit' && !far ? heroCrit(me.cls, wp, false) : q.crit ? [A.v[0], ...A.v.slice(1).map(big), 'ring #ffffff x1.5'] : A.v
    await E.strike({ who: mine ? 'me' : 'foe', rig, from, frig: oth, to, move: mv, dodges: HERO_DODGE[foe.cls], fatal: foe.hp <= 0, far, shots: A.shots || 1, ranged: A.shot, big: A.big, outcome: q.crit ? 'crit' : q.ok ? 'hit' : 'miss', onHit() { if (q.ok) { if (q.crit) { E.shake(.6); G.W.cheer?.() } q.parts.forEach((n, i) => setTimeout(() => { if (!S.battle) return; sfx(mine ? 'hit' : 'hurt'); pop([to[0] + (i - (q.parts.length - 1) / 2) * .5, to[1]], r.ward ? 'щит' : '−' + n, r.ward ? 'miss' : q.crit ? 'crit' : mine ? 'dmg' : 'hurt') }, i * (G.fast ? 1 : 150))); if (!mine) buzz('heavy') } else { sfx('miss'); pop(to, 'мимо', 'miss') } } })
    if (q.stun) pop(to, 'оглушён', 'crit')
  } else if (A.self) { const at = A.onFoe ? to : from, z = rig.play(A.v[0]); await z.hit; sfx(A.self.heal ? 'heal' : 'warp'); for (const f of A.v.slice(1)) fx.play({ ...parseFx(f), x: at[0], z: at[1], dx: 0, dz: 1, ang: 0 }); await z.done }
  else { rig.play('block'); if (q.ok) pop(from, 'оборона', 'heal'); await E.wait(420) }
  if (q.heal) pop(from, '+' + q.heal, 'heal'); if (r.rip) { pop(from, '−' + r.rip, 'burn'); rig.flash() } if (r.saved) pop(to, 'второе дыхание', 'heal')
  bset({ ...face(), say: `${mine ? '' : me.name + '. '}${q.text}${r.ward ? `. Щит поглотил ${r.ward}` : ''}` }); await E.wait(360)
  if (r.dot) { pop(to, '−' + r.dot, 'burn'); oth.flash('#ff7a2e'); await E.wait(340) } if (r.skip) { bset({ say: `${foe.name} пропускает ход` }); await E.wait(500) }
}
async function finish(a) {
  const { win, why } = a.d.over, won = win === a.role, draw = win < 0, h = G.hero; bset({ phase: 'end', ...face() }); G.W.cheer?.(); const last = G.du
  if (!draw) { if (why === 'ko' || why === 'yield') (won ? a.m.rig : E.hero()).play('kneel', .9); (won ? E.hero() : a.m.rig).play('cheer'); sfx(won ? 'level' : 'fumble'); buzz(won ? 'good' : 'bad') } await E.wait(1500)
  E.scene().remove(a.m.g); G.mobs = G.mobs.filter(x => x !== a.m); const H = E.hero(); H.act?.end(); H.act = null; H.j.body.rotation.set(0, 0, 0); E.fx().clear(); if (G.W) G.W.hot = 0; if (S.loc === 'in_arena') G.pos.set(G.back[0], 0, G.back[1]); G.runH = G.runM = 0; cur = null
  if (!draw) { h.duels = { w: (h.duels?.w || 0) + won, l: (h.duels?.l || 0) + !won } } set({ battle: null, duel: { end: draw ? 'Ничья' : won ? 'Победа!' : 'Поражение', name: a.d.h[1 - a.role].name, why: { ko: won ? 'Соперник на песке.' : 'Вы на песке, но целы: на арене не умирают.', yield: won ? 'Соперник сдался.' : 'Вы сдались.', time: 'Время вышло, судьи посчитали здоровье.', gone: 'Соперник пропал со связи.', desync: 'Связь подвела, бой не засчитан.' }[why], rec: h.duels } }); commit()
  setTimeout(() => { if (G.du === last) out(null) }, 9000)
}

// ─── Манекен ───
export const TRIALS = [['normal', 'Обычный враг', 'Здоровье и броня как у врага вашего уровня'], ['elite', 'Вожак', 'Крепче, как лесные главари'], ['boss', 'Хозяин подземелья', 'Здоровье и броня как у босса']]
export function practice(kind) {
  const h = G.hero, base = R.makeMob({ normal: 'orc', elite: 'alpha', boss: 'ashlord' }[kind], h.lvl + (kind === 'boss' ? 1 : 0)), m = E.spawn('dummy', h.lvl, 11.8, 41.2); m.st = { ...base, kind: 'dummy', name: 'Манекен', dummy: 1, xp: 0, gold: 0 }; m.spot = { c: [10.1, 41.4], dx: 1.7, dz: -.2, dir: 2 }
  G.W.dummy.g.visible = false; G.dm = { kind, hp: h.hp, mp: h.mp, n: 0, hit: 0, crit: 0, sum: 0, best: 0, turns: 0, downs: 0, downT: 0, since: 0 }; h.mp = R.derive(h).mp; E.battle(m); bset({ dm: G.dm })
}
export async function afterHit(m, r, burn, isAtk) { // вместо хода врага
  const h = G.hero, q = G.dm, mob = m.st, s = G.bs, n = r.dmg + burn; if (isAtk) { stat(h, 'dummy'); q.n++; q.hit += r.ok; q.crit += r.crit } q.turns++; q.since++; q.sum += n; q.best = Math.max(q.best, r.dmg)
  let say; if (mob.hp <= 0) { q.downs++; q.downT += q.since; say = `Повержен за ${q.since} ход.`; q.since = 0; m.rig.play('sway', .8); E.pop(G.bm, 'повержен', 'crit'); await E.wait(700); mob.hp = mob.max; G.bs = { ...PK.opening(h, mob), cd: s.cd } }
  else { if (R.skipTurn(s)) say = 'Оглушённый враг пропустил бы ход'; s.weak = 0; s.open = 0; if (s.slow > 0) s.slow--; if (s.stealth > 0) s.stealth-- }
  h.mp = R.derive(h).mp; bset({ mob: { ...mob }, st: { ...G.bs }, dm: { ...q }, phase: 'player', ...(say && { say }) }); set({ hero: { ...h } })
}
export function enough() {
  const h = G.hero, q = G.dm, m = S.battle.ref, w = h.eq.weapon; h.hp = q.hp; h.mp = Math.min(q.mp, R.derive(h).mp); G.dm = null; E.scene().remove(m.g); G.mobs = G.mobs.filter(x => x !== m); G.W.dummy.g.visible = true
  if (q.turns) G.trials = [{ t: now(), kind: q.kind, name: w?.name || 'Без оружия', icon: w?.icon, rar: w?.rar || 0, per: Math.round(q.sum / q.turns), acc: q.n ? Math.round(q.hit / q.n * 100) : 0, crit: q.n ? Math.round(q.crit / q.n * 100) : 0, best: q.best, down: q.downs ? +(q.downT / q.downs).toFixed(1) : null, turns: q.turns }, ...(G.trials || [])].slice(0, 5)
  E.end(); set({ panel: { id: 'dummy' } })
}

// ─── Песчаная лестница: семь бойцов арены, от задиры до чемпиона ───
// На арене не грабят: проигравший встаёт с песка без потерь. Первая победа над бойцом даёт награду распорядителя.
export const PIT = [
  { kind: 'bandit', name: 'Песчаный Задира', d: -1, k: 1, say: 'Дерётся грязно, но недолго.' },
  { kind: 'orc', name: 'Бычья Шея', d: 0, k: 1.3, say: 'Орк, который ни разу не отступил. Ни разу не думал тоже.' },
  { kind: 'darkelf', name: 'Тень Южных ворот', d: 0, k: 1.6, say: 'Тёмная эльфийка. Бьёт из-за спины, даже стоя лицом.' },
  { kind: 'witch', name: 'Ведьма Пыльного круга', d: 1, k: 2, say: 'Проклинает толпу, толпа её обожает.' },
  { kind: 'vampire', name: 'Ночной фаворит', d: 1, k: 2.5, elite: 1, say: 'Выходит только после заката. На арене всегда закат.' },
  { kind: 'knight', name: 'Безымянный рыцарь', d: 2, k: 3, elite: 1, say: 'Забрало не поднимал двенадцать лет. Говорят, под ним Царь.' },
  { kind: 'frostgiant', name: 'Чемпион Ледник', d: 2, k: 4, elite: 1, soft: .55, say: 'Нынешний чемпион. Стоит на песке, и песок замерзает.' },
]
export const pitPrize = (h, i) => Math.round((40 + h.lvl * 18) * PIT[i].k)
export function pitFight(i) {
  const h = G.hero, P = PIT[i]; if (!P || i > (h.pit || 0) || S.battle) return
  const lvl = Math.max(1, h.lvl + P.d), base = R.makeMob(P.kind, lvl), m = E.spawn(P.kind, lvl, 1.75, 0)
  const again = i < (h.pit || 0); m.st = { ...base, name: P.name, pit: i + 1, boss: false, elite: !!P.elite && !again, gold: Math.round(base.gold * (again ? .5 : 1.5)), xp: Math.round(base.xp * (again ? .5 : 1)) }; if (P.soft) m.st.hp = m.st.max = Math.round(base.hp * P.soft)
  m.spot = { c: [0, 0], dx: 1.75, dz: 0, dir: 2 }; G.pos.set(-1.75, 0, 0); if (G.W) { G.W.hot = 1; G.W.cheer?.() } set({ panel: null }); sfx('crit'); E.battle(m)
}
export function pitWon(m, got) {
  const h = G.hero, i = m.st.pit - 1, first = (h.pit || 0) <= i
  if (first) { h.pit = i + 1; const g = pitPrize(h, i); h.gold += g; got.gold += g; got.title = i === PIT.length - 1 ? 'Вы новый чемпион Каменного Брода!' : `Песчаная лестница: ${m.st.name} повержен` }
  else got.title = `Реванш: ${m.st.name} снова на песке`
  h.pitWins = (h.pitWins || 0) + 1; if (G.W) { G.W.hot = 0; G.W.cheer?.() }
}

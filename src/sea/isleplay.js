// Жизнь на островах: припасы под ногами, клады, лампа маяка, спутник рядом, зубцы короны и что будет после.
import * as THREE from 'three'
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { G, E } from '../game/engine.js'
import * as X from '../game/expedition.js'
import * as TL from '../game/tales.js'
import * as R from '../game/rules.js'
import * as L from '../game/loot.js'
import * as PET from '../game/pet.js'
import * as ACT from '../game/acts.js'
import { ISLES, HOLD, RESPAWN, sea, stow, blame, note, count, idOf, onIsle, freshMap, supReady, TROPHY, HEADS } from './isledata.js'
import { B as HB } from './hires.js'
import { MATES, HAIL, joined, SEA_TALES, ISLE_FOLK } from './seatales.js'
import { CREW } from './crew.js'
import { mateTurn } from './bosses.js'
import { WONDERS } from './wonders.js'
export { onIsle, mateTurn }
const p = (x, z) => ({ x, z }), line = (say, who = '', o = {}) => ({ say, who, ...o }), say = (t, k = 'good') => toast(t, k)
export const nameOf = k => MATES[k]?.n || CREW[k]?.n || ISLE_FOLK[k]?.n || ''
// ─── Припасы ───
let last = 0
function supply(q) { const h = G.hero; if (!supReady(h, q.id) || S.battle || S.cine) return; const got = stow(h, { [q.k]: Math.round(q.n * (1 + HB(h, 'sup'))) }); if (!got.length) { if (Date.now() - last > 6e3) { last = Date.now(); say('Трюм полон. Корпус покрепче вместит больше', 'warn') } return } sea(h).sup[q.id] = Date.now() + RESPAWN; sfx('coin'); buzz('light'); E.hero().play('cheer', 1.6); G.W.emit?.(q.x, .8, q.z, [HOLD[q.k][1], '#ffffff'], 18, { v: 1.6, up: 3, g: 4, size: .1, life: .8 }); say(got.join(', ')); E.commit() }
// ─── Клад ───
async function dig() { const h = G.hero, id = G.W.isle; if (!sea(h).maps.includes(id) || S.battle || ACT.active()) return; if (navigator.webdriver && !location.search.includes('dig')) return dug(3); ACT.dig(G.W.dig, dug) }
export function dug(n) {
  const h = G.hero, s = sea(h), id = G.W.isle; s.maps = s.maps.filter(k => k !== id); (s.dug ||= []).push(id); count(h, 'dig'); const gold = 180 + h.lvl * 30 + n * 60, it = R.makeItem(h.lvl + 1, n === 3 ? 4 : 3, R.lootBase(h.cls)), got = { title: n === 3 ? 'Сундук подняли целым' : 'Сундук подняли. Крышка осталась в яме', gold, items: [], mats: [] }
  h.gold += gold; h.inv.length < R.BAG ? (h.inv.push(it), got.items.push(it)) : (h.gold += R.sellPrice(it)); L.add(h, 'pearl', 1 + n); got.mats.push(['pearl', 1 + n]); stow(h, { powder: 3 * n, iron: 3 * n }); note(h, `Выкопали клад: ${ISLES[id].n}. Кто-то закапывал его очень аккуратно`); sfx('level'); E.commit(true); set({ loot: got })
}
// ─── Лампа ───
function lens() { const h = G.hero; if (!TL.wants(h, 'c_yuna', 'lens')) return void say(sea(h).lit ? 'Лампа горит. Лестница тёплая' : 'Наверху темно. Без линзы там делать нечего', ''); if (navigator.webdriver && !location.search.includes('lens')) return void light(); ACT.beam(light) }
export async function light() { const h = G.hero; sea(h).lit = 1; for (const q of TL.bump(h, 'lens', 'lens')) say(q.msg); note(h, 'Зажгли маяк. Двадцать лет его никто не видел, а ждали все'); G.W.set.beam = 1; sfx('level'); E.commit(true); await X.scene([{ at: p(3, -4), d: 40, p: 20, h: 9, t: 1200, title: 'Маяк горит', sub: 'Теперь ближние острова видны на карте' }, line('Луч уходит в море, находит Рынок, находит кого-то на вёслах и идёт дальше.', '', { at: p(3, 4), d: 44, p: 24, h: 6, t: 3200 })]) }
// ─── Диво острова: раз в день ───
function wonder(id) {
  const h = G.hero, s = sea(h), q = WONDERS[id], day = new Date().toDateString(); if (!q || S.battle || S.cine) return; if (s.wond?.[id] === day) return void say('Сегодня уже было. Диво тоже устаёт, приходите завтра', '')
  const o = q[4], g = o.gold ? Math.round(o.gold * (1 + h.lvl * .05)) : 0; (s.wond ||= {})[id] = day; h.gold += g; const l = stow(h, o); if (o.heal) { const d = R.derive(h); h.hp = d.hp; h.mp = d.mp } if (o.map) { const m = freshMap(h); if (m) { s.maps.push(m); l.push(`карта клада: ${ISLES[m].n}`) } else { h.gold += 300; l.push('300 золота') } } if (o.spot) { let n = 0; for (const k in ISLES) if (Math.hypot(ISLES[k].x - ISLES[id].x, ISLES[k].z - ISLES[id].z) < 900 && !(s.spot ||= {})[k]) { s.spot[k] = 1; n++ } l.push(n ? `новых островов на карте: ${n}` : 'все острова вокруг вы уже знаете') } if (g) l.unshift(`${g} золота`)
  G.W.set0?.spin?.(); E.hero().play('cheer', 1.6); sfx('star'); buzz('good'); G.W.emit?.(G.pos.x, 1, G.pos.z, ['#ffe9a0', '#ffffff', '#8affe8'], 40, { v: 2.4, up: 4, g: 4, size: .12, life: 1.2 }); say(q[3] + (l.length ? '. ' + l.join(', ').replace(/^./, c => c.toUpperCase()) : '')); count(h, 'wonder'); if (!(s.wonds ||= {})[id]) { s.wonds[id] = 1; note(h, `${ISLES[id].n}. ${q[3]}`) } E.commit(true)
}
// ─── Первый шаг на берег и наблюдение ───
let busy = 0, seen = ''
export async function watch() {
  const h = G.hero, W = G.W, id = idOf(S.loc); if (!h || !W || !id || W.name !== S.loc) { seen = ''; return } if (!W.onSupply) { W.onSupply = supply; W.onDig = dig; W.onLens = lens; W.onWonder = wonder }
  if (busy || S.panel || S.battle || S.loot || S.cine || S.fade || S.dead || S.fish || !E.free()) return; const s = sea(h); if (seen === id) return; seen = id
  if (id === 'abyss') { if (!s.end && !s.sawKing) { s.sawKing = 1; busy = 1; await descend(); busy = 0 } return }
  if (!s.isles[id]) { s.isles[id] = 1; note(h, `Ступили на берег: ${ISLES[id].n}. ${ISLES[id].sub}`); busy = 1; const q = HAIL[id]; E.commit(); await X.scene([{ at: p(0, -2), d: ISLES[id].small ? 30 : 46, p: 34, t: 2200, title: ISLES[id].n, sub: ISLES[id].sub }, ...(q ? [line(q[1], nameOf(q[0]), { t: 1600, d: 22 })] : [])]); if (id === 'jail' && !h.seen?.includes('jail')) (h.seen ||= []).push('jail'); busy = 0 }
}
async function descend() { await X.scene([{ at: p(0, 6), d: 46, p: 26, h: 3, t: 0, title: 'Венец', sub: 'Город на дне' }, line('Воды нет. То есть она есть, но вас обходит. Вокруг вас пузырь, а в нём ваше дыхание.', '', { at: p(0, 24), d: 20, t: 2400 }), line('В окнах горит свет. Кто-то накрыл стол и ждёт сорок лет.', '', { at: p(-13, 14), d: 26, t: 2600 }), line('Не бойся. Здесь никто не боится.', 'Голос из-под воды', { at: p(0, -18), d: 34, p: 24, h: 3, t: 3400 })]) }
// ─── Победы, которые помнит море ───
const PRONG = { crabking: ['Зубец Уверенности', 'Он ни разу не усомнился. Поэтому и сидел сорок лет в кратере один'], siren: ['Зубец Покоя', 'Рядом с ним не бывает одиноко. И никого рядом тоже не бывает'], nobody: ['Зубец Забвения', 'Он забыл страх. Потом команду. Потом себя'] }
export function felled(m) {
  const h = G.hero, k = m.kind, s = h.sea; if (!s || !(onIsle(S.loc) || S.loc === 'sea_deck')) return []; const out = []
  if (PRONG[k] && !s.prong.includes(k)) { s.prong.push(k); trophy(k); out.push(...TL.bump(h, 'prong', k)); note(h, `${PRONG[k][0]}. ${PRONG[k][1]}`); setTimeout(() => void prong(k), 1500) }
  if (k === 'gnev') { s.fort = 1; note(h, 'Царский Палец сломан. Флаг над фортом теперь наш, но криво'); blame(h, 260) } if (k === 'jailer') blame(h, 120); if (k === 'marine') blame(h, 12)
  return out
}
async function prong(k) { for (let i = 0; i < 60 && (S.loot || S.battle || S.cine || S.fade); i++) await E.wait(250); if (!onIsle(S.loc)) return; const n = sea(G.hero).prong.length; await X.scene([line(`${PRONG[k][0]}. ${PRONG[k][1]}.`, '', { d: 13, t: 900, title: PRONG[k][0], sub: `Зубец короны: ${n} из 3` }), line(['Один вернулся. Хорошо. Остальные слышат.', 'Два. Ты почти собрал меня. Ты не устал?', 'Три. Приходи. Дверь на дне открыта, и свет горит.'][n - 1], 'Голос из-под воды', { d: 16, t: 800 }), ...(n === 3 ? [line('На севере, между рифом и отмелью, море закрутилось воронкой. Туда теперь смотрят все компасы.', '', { d: 24, t: 900 })] : [])]) }
export function trophy(k) { const s = sea(G.hero); if (TROPHY[k] && !s.tro.includes(k)) { s.tro.push(k); say(`Трофей на корабле: ${TROPHY[k][0].toLowerCase()}`, 'good') } }
// ─── Чем кончилась история ─── вызывается, когда история завершена в разговоре
export function finished(id) {
  const h = G.hero, t = TL.byId[id], s = sea(h); if (!t || t.loc !== 'sea') return; const c = TL.chose(h, id)
  if (t.join) { s.crew[t.join] = { h: 1 }; s.mate ||= t.join; note(h, `${MATES[t.join].n} теперь с нами. ${MATES[t.join].job[0].toUpperCase() + MATES[t.join].job.slice(1)}`); setTimeout(() => say(`${MATES[t.join].n} в команде. ${MATES[t.join].perk}`), 900); if (t.join === 'umka') s.kit.harpoon = 1 }
  if (id === 'c_soika' && c === 'all') { blame(h, 420); count(h, 'save', 2) } if (id === 's_fort') { s.bounty = Math.round(s.bounty / 2); say('Писарь посадил кляксу. Награда за вас стала вдвое меньше') } if (t.map) { const m = freshMap(h); if (m) { s.maps.push(m); say(`Карта клада: ${ISLES[m].n}`) } } if (id === 's_turtle') s.moss = 1; if (id === 'c_omut' && c === 'give') { h.gold += 600; say('Сундук Тётки Омут: 600 золота. И лёгкая пустота') }
  E.commit(true)
}
// ─── Спутник ходит следом и помогает ───
export function mate(scene, dt, W, battle) { const h = G.hero, k = h?.sea?.mate, on = k && joined(h, k) && (onIsle(S.loc) || S.loc === 'port') && !S.fade && !S.act; PET.follow(scene, 'mate', on ? ['mate_' + k, 0] : null, battle ? { x: G.bh[0], z: G.bh[1] } : G.pos, dt, W, { yaw: E.hero().yaw, hide: !!S.cine || !!S.swim || !!S.battle?.duel, ang: battle ? -1.25 : -.5, gap: battle ? 1.7 : 1.7, size: 1, ...(battle && { tight: 1, look: Math.atan2(G.bm[0] - G.bh[0], G.bm[1] - G.bh[1]) }) }) }
// ─── Конец главы ───
export async function endKing() {
  const h = G.hero, s = sea(h); if (s.end) return; busy = 1; for (let i = 0; i < 80 && (S.loot || S.battle || S.fade); i++) await E.wait(250)
  const at = p(0, -14); await X.scene([line('Он опускается на колено, как будто искал что-то на полу. Корона скатывается и ложится у ваших ног.', '', { at, d: 18, p: 30, t: 900 }), line('Меня звали Лев. Да? Лев. Я плыл её утопить. Поглубже. Вот, утопил.', 'Лев Первый', { at, d: 13, t: 900 }), line('Мне сорок лет не было страшно. И ничего другого тоже не было. Скажи, у меня был попугай?', 'Лев Первый', { at, d: 11, t: 900 }), line('Надень меня. Ты же устал. Я слышу.', 'Корона', { at, d: 9, p: 50, t: 1100 })]); busy = 0; set({ panel: { id: 'crown' } })
}
export async function crown(k) {
  const h = G.hero, s = sea(h), r = TL.choose(h, 'm_crown', k); if (!r) return; set({ panel: null }); s.end = k; s.endAt = Date.now(); s.mood = k; busy = 1; const at = p(0, -14); G.W.choir?.()
  if (k === 'wear') await X.scene([line('Она тёплая. Она как раз. Она всегда была как раз.', '', { at, d: 12, t: 900 }), line('Вы ждёте страха. Проверяете, как языком больной зуб. Его нет.', '', { at, d: 9, t: 1200 }), line('Хорошо. Теперь домой.', 'Корона, вашим голосом', { at, d: 15, t: 1000 })]); else if (k === 'break') { E.shake(1); sfx('crit'); G.W.emit?.(0, 1, -14, ['#ffd86a', '#8affe8', '#ffffff'], 120, { v: 7, up: 6, g: 4, size: .18, life: 1.6 }); await X.scene([line('Удар. Крик на весь город. Кричит она вашим голосом, это неприятно.', '', { at, d: 14, t: 700 }), line('Тихо. Господи, как тихо. А, нет. Вот. Боюсь. Боюсь! Смотри, руки дрожат!', 'Лев Первый', { at, d: 11, t: 900 })]) } else { G.W.set?.quiet?.(); await X.scene([line('Вы не кричите. Просто говорите, как говорят детям вечером: пора домой.', '', { at, d: 20, p: 30, t: 900 }), line('Они уходят по одному. В окнах гаснет свет: сначала верхние этажи, потом нижние.', '', { at: p(0, 4), d: 44, p: 26, h: 3, t: 3400 }), line('Кто-то на улице сказал «спокойной ночи». Сорок лет никто не говорил.', 'Лев Первый', { at, d: 12, t: 1200 })]) }
  X.giveShard('sea'); const it = R.makeItem(h.lvl + 2, 4, 'amulet'); it.name = { wear: 'Утонувшая корона', break: 'Осколок короны на шнурке', free: 'Ключ от города на дне' }[k]; it.made = 1; h.inv.length < R.BAG ? h.inv.push(it) : (h.gold += R.sellPrice(it)); note(h, { wear: 'Капитан вышел из воды в короне. Мы ничего не сказали. Суп он есть не стал', break: 'Капитан разбил корону. Море всю ночь извинялось', free: 'Окна на дне погасли. Мы стояли на палубе и молчали, пока не погасло последнее' }[k]); E.commit(true); sfx('level'); busy = 0
  await E.wait(400); set({ sea: null }); E.seaOut('after3')
}
export const TALE_IDS = SEA_TALES.map(t => t.id); void THREE; void HEADS

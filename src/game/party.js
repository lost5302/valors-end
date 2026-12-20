// Группа до четырёх игроков. Сервер для неё не нужен: каждый рассылает своё состояние pt, остальные его собирают.
//  pt: { id — номер группы, hp, mh, q: [поход, зерно, ярус], kd: номера убитых в этом походе, ev: последние победы }
//  pi: { to, id } — приглашение игроку рядом
// Что даёт: видно здоровье и место друзей, можно прыгнуть к другу, в бою друг рядом помогает, опыт за победы общий,
// в общем подземелье убитые враги и открытый выход одни на всех.
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import * as R from './rules.js'
import * as QB from './quests.js'
import * as TL from './tales.js'
import { G, E } from './engine.js'
import * as X from './expedition.js'
import { ME } from './arena.js'
import { cloud } from '../net/cloud.js'
export const MAX = 4
const KEY = 'valor:party', now = () => Date.now(), LIVE = 9000, KEEP = 12e4, newId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('')
let id = null, since = 0, mates = new Map(), wish = null, off = [], ev = [], evN = Date.now(), heard = new Map(), inv = null, helpN = 0
export const on = () => !!id
export const key = () => id
// можно ли играть вместе: без входа друг друга не видно
export const net = () => cloud.api.mode !== 'local' || !!window.__lan
const live = m => now() - m.at < LIVE
const show = () => { const l = [...mates.values()].map(m => ({ i: m.p.i, n: m.p.n, v: m.p.v, r: m.p.r, a: m.p.a, c: m.p.c, hp: m.p.pt.hp, mh: m.p.pt.mh, l: m.p.l, fl: m.p.pt.q?.[2] || 0, d: m.p.pt.q?.[0], b: m.p.b, prep: m.p.lb?.[0] || 0, on: live(m) })), j = JSON.stringify([id, l]); if (j !== show.j) { show.j = j; set({ party: id ? { id, list: l } : null }) } }
const keep = () => { try { id ? localStorage.setItem(KEY, JSON.stringify({ id, t: now() })) : localStorage.removeItem(KEY) } catch { } }
export function join(k, quiet) { if (!/^[a-z0-9]{6,24}$/.test(k || '') || id === k) return; if (id) leave(1); id = k; since = now(); mates.clear(); heard.clear(); ev = []; cloud.api.party?.(id); keep(); show(); if (!quiet) { sfx('key'); buzz('good') } }
export function create() { if (!net()) return need(); if (!id) { join(newId()); toast('Группа собрана. Позовите друзей', 'good') } return id }
export function leave(quiet) { if (!id) return; cloud.api.party?.(null); id = null; mates.clear(); keep(); show(); if (!quiet) { toast('Вы вышли из группы'); sfx('miss') } }
const need = () => { toast('Играть вместе можно после входа: «Герой» → «Войти»', 'warn'); return null }
// ссылка-приглашение: открыл и уже в группе
export function link() { if (!create()) return ''; const bot = cloud.api.bot; return bot ? `https://t.me/${bot}?startapp=party_${id}` : `${location.origin}${location.pathname}?party=${id}` }
export function webLink() { return create() ? `${location.origin}${location.pathname}?party=${id}` : '' }
export function invite(p) { if (!p?.i || !create()) return; inv = { to: p.i, id, t: now() }; sfx('key'); toast(`Приглашение отправлено: ${p.n}`) }
export function answer(yes) { const a = S.partyAsk; if (!a) return; off = [...off, a.id + a.from].slice(-20); set({ partyAsk: null }); if (yes) { join(a.id); toast(`Вы в группе с игроком ${a.n}`, 'good') } else sfx('miss') }
export const isMate = p => !!id && p?.pt?.id === id
export const size = () => [...mates.values()].filter(live).length
// приглашение из адреса страницы или из Telegram
export function boot() {
  const u = new URL(location.href), q = u.searchParams.get('party') || (window.Telegram?.WebApp?.initDataUnsafe?.start_param || '').match(/^party_([a-z0-9]{6,24})$/)?.[1]; let used; try { used = sessionStorage.getItem('valor:join') } catch { } if (q && q !== used) wish = q; // ссылка срабатывает один раз: после выхода из группы обновление игры не вернёт в неё
  if (u.searchParams.has('party')) { u.searchParams.delete('party'); history.replaceState(null, '', u) }
  if (!wish) try { const o = JSON.parse(localStorage.getItem(KEY)); if (o?.id && now() - o.t < 3 * 36e5) wish = o.id } catch { }
}
// моё состояние для рассылки
export function state() {
  const h = G.hero, o = {}; if (inv && now() - inv.t < 15000) o.pi = { to: inv.to, id: inv.id }; if (!id) return o
  ev = ev.filter(e => now() - e.t < 12000); o.pt = { id, hp: Math.max(0, h.hp), mh: R.derive(h).hp, ...(S.loc === 'dungeon' && G.run?.party && { q: [G.run.id, G.run.seed, G.run.floor], kd: G.run.kd || [] }), ...(ev.length && { ev: ev.map(e => e.v) }) }; return o
}
// пришли новости от игроков
export function hear(list) {
  if (S.screen !== 'game') return; const fresh = new Set()
  for (const p of list) {
    if (p.pi?.to === ME && !S.partyAsk && p.pi.id !== id && !off.includes(p.pi.id + p.i) && !S.battle && p.l === S.loc) { set({ partyAsk: { id: p.pi.id, from: p.i, n: p.n, v: p.v, r: p.r, a: p.a, t: now() } }); sfx('crit'); buzz('good') }
    if (!id || p.pt?.id !== id || !p.i || p.i === ME) continue; const o = mates.get(p.i); if (o && o.p.t0 === p.t0) continue; fresh.add(p.i)
    if (!o) { for (const [k, m] of mates) if (m.p.n === p.n && !live(m)) mates.delete(k); if (mates.size >= MAX - 1) { if (now() - since < 6000) { leave(1); toast('Эта группа уже полна: в ней четверо', 'warn'); return } continue } toast(`${p.n} в группе`, 'good', 'hands'); sfx('level') }
    mates.set(p.i, { p, at: now() }); news(p, !o)
  }
  if (id) show()
}
// победы друзей: общий опыт и задания, общие потери врагов
function news(p, first) {
  const same = p.l === S.loc && (S.loc !== 'dungeon' || p.rn && p.rn === X.runKey()), last = heard.get(p.i) ?? -1; let top = last
  if (same && S.loc === 'dungeon') for (const k of p.pt.kd || []) fell(k, p)
  for (const [n, kind, lvl, x, z] of p.pt.ev || []) {
    if (n <= last) continue; top = Math.max(top, n); if (first || !same || (S.loc !== 'dungeon' && Math.hypot(x - G.pos.x, z - G.pos.z) > 32)) continue
    const h = G.hero, M = R.MOBS[kind], l = Math.min(lvl, h.lvl + 2), mob = { ...R.makeMob(kind, l), dungeon: S.loc === 'dungeon' }, xp = Math.max(1, Math.round(mob.xp * .6)), gold = Math.round(mob.gold * .5), up = R.gainXp(h, xp); h.gold += gold
    const done = [...QB.onKill(h, mob, false, G.W.theme), ...TL.bump(h, 'kill:' + kind), ...(M.as && M.as !== kind ? TL.bump(h, 'kill:' + M.as) : [])]; E.note(done)
    let gift = ''; if (M.boss) { const it = R.makeItem(h.lvl, R.rnd(2, 3), R.lootBase(h.cls)); if (h.inv.length < R.BAG) { h.inv.push(it); gift = `, «${it.name}»` } if (!h.felled?.includes(kind)) { (h.felled ||= []).push(kind); gift += ', звезда' } }
    toast(`${p.n} победил: ${M.name}. Ваша доля: ${xp} опыта, ${gold} золота${gift}`, 'good'); if (up) { toast(`Новый уровень: ${h.lvl}!`, 'good', 'star'); sfx('level') } else sfx('coin'); E.commit()
  }
  heard.set(p.i, top)
}
// враг с номером k пал от руки друга
function fell(k, p) {
  const r = G.run; if (!r?.party || (r.kd ||= []).includes(k)) return; const m = G.mobs.find(q => q.k === k); if (m && S.battle?.ref === m) return; r.kd.push(k); if (!m || m.gone) return
  const q = m.g.position; G.W.emit?.(q.x, .6, q.z, ['#e8e0d0', '#a89db0'], 22, { v: 2, up: 2.6, size: .13, life: .9 }); E.drop(m)
  if (m.boss || m.lord) { if (!G.W.doorOpen) { G.W.openDoor(); } if (!S.dungeon.boss) { G.W.openExit(); set({ dungeon: { ...S.dungeon, key: true, door: true, boss: true } }); toast(G.W.delve && !S.dungeon.last ? `${p.n} открыл путь вниз` : `${p.n} победил хозяина. Выход открыт`, 'good') } }
}
// моя победа: запоминаю для друзей
export function won(m) { if (m.k !== undefined && G.run?.party) { const l = (G.run.kd ||= []); if (!l.includes(m.k)) l.push(m.k) } if (!id) return; const p = m.g.position; ev.push({ t: now(), v: [++evN, m.kind, m.lvl, Math.round(p.x), Math.round(p.z)] }); ev = ev.slice(-6) }
// друзья рядом бьют вместе с вами после вашего удара
export async function help(mob, shoot, hit) {
  if (!id) return; helpN = 0; for (const e of [...G.peers.values()]) {
    if (mob.hp <= 0 || helpN >= MAX - 1) break; const q = e.g.position; if (!isMate(e.p) || e.p.b || e.p.f || Math.hypot(q.x - G.bm[0], q.z - G.bm[1]) > 13) continue; helpN++
    const far = ['mage', 'priest', 'ranger'].includes(e.p.c), n = Math.max(1, Math.round((2 + Math.min(e.p.v, G.hero.lvl + 3) * .95) * (.75 + Math.random() * .5))), cols = { mage: ['#ff8a2e', '#ffd65a'], priest: ['#ffe9a0', '#ffffff'], ranger: ['#e8dcc0', '#ffffff'] }[e.p.c] || ['#dfe6ff', '#ffffff']
    e.rig.face(Math.atan2(G.bm[0] - q.x, G.bm[1] - q.z)); const a = e.rig.play({ mage: 'cast', priest: 'cast', ranger: 'bow' }[e.p.c] || 'throw', 1.25); await a.hit; sfx(far ? 'warp' : 'swing'); await shoot([q.x, q.z], G.bm, cols); mob.hp = Math.max(0, mob.hp - n); hit(n, `${e.p.n} помогает: ${n} урона`); await E.wait(260)
  }
}
// раз в полсекунды
export function watch() {
  if (wish && net()) { const w = wish; wish = null; try { sessionStorage.setItem('valor:join', w) } catch { } join(w, 1); toast('Вы в группе. Друзья появятся, когда зайдут в игру', 'good', 'hands') } else if (wish && now() - (watch.t ||= now()) > 9000 && !watch.said) { watch.said = 1; need() }
  if (S.partyAsk && now() - S.partyAsk.t > 20000) set({ partyAsk: null }); if (!id) return
  for (const [k, m] of mates) if (now() - m.at > KEEP) { mates.delete(k); toast(`${m.p.n} вышел из группы`) } show(); if (now() - (watch.k || 0) > 6e4) { watch.k = now(); keep() }
}
const OK = ['town', 'forest', 'field']
// прыгнуть к другу: в то же место или в его поход
export const reach = m => m.on && !S.battle && !S.fish && (m.l === 'dungeon' ? m.d && !(S.loc === 'dungeon' && mates.get(m.i)?.p.rn === X.runKey()) : S.loc !== 'dungeon' && (OK.includes(m.l) ? m.l !== 'field' || !!G.hero.field : m.l.startsWith('in_')))
export async function go(i) {
  const m = mates.get(i), p = m?.p; if (!p || S.battle || S.cine) return; set({ panel: null }); if (p.l === 'dungeon' && p.pt.q) { const [d, seed, fl] = p.pt.q; if (d !== 'forest' && !G.hero.field) return toast('Сначала дойдите до Поля Тысячи Знамён сами', 'warn'); return X.enter(d, 'torch', { seed, party: 1, floor: fl, kd: p.pt.kd }) }
  if (p.l.startsWith('in_')) return E.travel(p.l); const at = [p.x, p.z]; if (p.l === S.loc) return E.warp({ warp: at, force: 1 }); await E.travel(p.l, { at }); if (G.W.blocked(G.pos.x, G.pos.z)) E.place(...G.W.spawn)
}
// друг открыл сборы: подойти и открыть их у себя
export async function gather(i) { const p = mates.get(i)?.p, d = p?.lb?.[0]; if (!d) return; await go(i); if (S.loc === p.l) set({ panel: { id: 'prep', d } }) }

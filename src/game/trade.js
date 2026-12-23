// Обмен между игроками рядом. Каждый рассылает своё состояние tr: ask, yes, on (предложение), lock (твёрдое согласие), done, no.
// Вещи переходят, только когда оба подтвердили ОДНО И ТО ЖЕ предложение. Уровень вещи не может быть выше уровня того, кто её получает.
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import * as R from './rules.js'
import * as L from './loot.js'
import { stat } from './journal.js'
import { packIt, unItem } from './duel.js'
import { G, commit } from './engine.js'
import { ME } from './arena.js'
import { WEAPS } from './arms.js'
import { WEAR } from './wear.js'
import { cloud } from '../net/cloud.js'
// себе передавать нельзя: тот же аккаунт с другого устройства или тот же герой
const self = p => !!p && ((!!p.ac && p.ac === cloud.acct) || p.i === G.hero?.id)
export const MAX = 6
const now = () => Date.now(), peer = i => [...G.peers.values()].find(e => e.p.i === i)?.p, WEAP = WEAPS
const str = v => String(v ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, '').slice(0, 32), hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36) }
export const packT = i => [i.name.slice(0, 32), i.made ? 1 : 0, packIt(i)]
export function unpackT(a) {
  if (!Array.isArray(a) || !Array.isArray(a[2])) return null; const icon = a[2][0], slot = WEAP.includes(icon) ? 'weapon' : typeof icon === 'string' && Object.hasOwn(WEAR, icon) ? WEAR[icon].slot : ['armor', 'robe'].includes(icon) ? 'armor' : icon === 'amulet' || /^am_[a-z]+$/.test(icon) ? 'amulet' : 'cloak', it = unItem(a[2], slot); if (!it) return null
  for (const k of ['dmg', 'hit', 'ac', 'hp', 'mp']) if (!it[k]) delete it[k]; if (!Object.keys(it.st).length) delete it.st
  return { ...it, id: R.uid(), name: str(a[0]) || 'Вещь', ...(a[1] && { made: 1 }), price: Math.round((12 + it.lvl * 7) * [1, 2, 3.8, 7, 12][it.rar]) }
}
export const empty = () => ({ its: [], m: {}, g: 0 })
const wire = o => ({ its: o.its.map(packT), m: o.m, g: o.g })
export function read(o) { // чужое предложение проверяем целиком
  const r = empty(); if (!o || typeof o !== 'object') return r; if (Array.isArray(o.its)) r.its = o.its.slice(0, MAX).map(unpackT).filter(Boolean)
  for (const k in o.m && typeof o.m === 'object' ? o.m : {}) if (Object.hasOwn(L.MATS, k)) { const n = o.m[k] | 0; if (n > 0) r.m[k] = Math.min(999, n) } r.g = Math.max(0, Math.min(1e6, o.g | 0)); return r
}
// почему это предложение нельзя принять герою такого уровня
export const tooHigh = (o, lvl) => o.its.find(i => i.lvl > lvl) || Object.keys(o.m).map(k => L.MATS[k]).find(m => m.lvl > lvl)
let T = null, gone = 0
const sign = () => { const a = JSON.stringify(wire(T.mine)), b = T.raw; return hash(T.role ? b + a : a + b) }
const show = p => { Object.assign(T, p); set({ trade: { q: T.q, st: T.st, name: T.name, lvl: T.lvl, mine: T.mine, theirs: T.theirs, ok: !!T.ok, his: !!T.his, look: T.look } }) }
const say = k => { G.tr = { to: T.to, q: T.q, k, ...(k !== 'ask' && k !== 'yes' && k !== 'no' && { o: wire(T.mine), ok: T.ok || 0 }) } }
const drop = (msg, kind = 'warn') => { if (!T) return; say('no'); T = null; gone = now() + 5000; set({ trade: null }); if (msg) toast(msg, kind) }
export function offer(p) { if (T || S.duel || !p?.i) return; if (self(p)) return toast('Нельзя меняться с самим собой', 'warn'); T = { role: 0, st: 'ask', to: p.i, name: p.n, lvl: p.v, look: [p.r, p.a], q: R.uid().slice(-9), t: now() }; say('ask'); show({}); sfx('key') }
const open = () => { const p = peer(T.to); T.st = 'on'; T.mine = empty(); T.theirs = empty(); T.raw = JSON.stringify(wire(T.theirs)); T.ok = T.his = 0; T.lvl = p?.v || T.lvl; T.t = now(); G.keys.clear(); G.pad.x = G.pad.z = 0; say('on'); set({ panel: null }); show({}); sfx('door') }
let off = []
export function answer(yes) { if (T?.st !== 'asked') return; off = [...off, T.q].slice(-20); yes ? open() : drop() }
export const cancel = () => { if (T?.st === 'lock') return toast('Вы уже ударили по рукам, ждём второго', 'warn'); drop(T?.st === 'on' ? 'Обмен отменён' : '') }
// изменить своё предложение: старые согласия сгорают
export function change(f) { if (T?.st !== 'on') return; const m = structuredClone(T.mine); f(m); if (m.its.length > MAX) return toast(`Не больше ${MAX} вещей за раз`, 'warn'); T.mine = m; T.ok = 0; say('on'); show({}); sfx('coin') }
export function block() { // что мешает согласиться
  const h = G.hero, o = T?.theirs, m = T?.mine; if (!o) return ''; const a = tooHigh(o, h.lvl), b = tooHigh(m, T.lvl)
  if (a) return `«${a.name}» ${a.lvl}-го уровня вам ещё рано брать`; if (b) return `«${b.name}» ${b.lvl}-го уровня: у игрока ${T.name} пока ${T.lvl}-й`
  if (h.inv.length - m.its.length + o.its.length > R.BAG) return 'В рюкзаке не хватит места'; if (m.g > h.gold || Object.entries(m.m).some(([k, n]) => L.count(h, k) < n) || m.its.some(i => !h.inv.some(x => x.id === i.id))) return 'Этого у вас уже нет'
  if (!m.its.length && !o.its.length && !m.g && !o.g && !Object.keys(m.m).length && !Object.keys(o.m).length) return 'Положите что-нибудь на стол'; return ''
}
export function agree() { if (T?.st !== 'on' || block()) return; T.ok = T.ok ? 0 : sign(); say('on'); show({}); sfx('key'); settle() }
function settle(u) {
  if (T.st === 'on' && T.ok && T.his === T.ok) { if (block()) { T.ok = 0; say('on'); return show({}) } T.st = 'lock'; T.t = now(); say('lock'); show({}) }
  u ||= peer(T.to)?.tr; if (T.st === 'lock' && u && u.q === T.q && (u.k === 'lock' || u.k === 'done') && u.ok === T.ok) finish()
}
function finish() {
  const h = G.hero, m = T.mine, o = T.theirs, ids = new Set(m.its.map(i => i.id)); h.inv = h.inv.filter(i => !ids.has(i.id)); for (const k in m.m) L.add(h, k, -m.m[k]); h.gold += o.g - m.g; h.inv.push(...o.its); for (const k in o.m) L.add(h, k, o.m[k])
  stat(h, 'trade'); say('done'); const n = T.name; T = null; gone = now() + 12000; set({ trade: null }); commit(true); sfx('level'); buzz('good'); toast(`Обмен с игроком ${n} состоялся`, 'good', 'hands')
}
export function hear() {
  if (S.screen !== 'game') return
  if (T) {
    const u = peer(T.to)?.tr, mine = u && u.to === ME && u.q === T.q; if (mine) T.seen = now()
    if (T.st === 'ask') { if (mine && u.k === 'no') { T.st = 'x'; const n = T.name; T = null; G.tr = null; set({ trade: null }); toast(`${n} сейчас не меняется`, 'warn') } else if (mine && u.k === 'on') { open(); hear() } return }
    if (T.st === 'asked') { if (!mine || u.k === 'no') { T = null; set({ trade: null }) } return }
    if (!mine) return; if (u.k === 'no') { if (T.st === 'on') { T = null; G.tr = null; set({ trade: null }); toast('Второй игрок отказался от обмена', 'warn') } return }
    if (T.st === 'on') { const raw = JSON.stringify(u.o || {}); if (raw !== T.raw && u.o) { const had = T.ok; T.raw = raw; T.theirs = read(u.o); if (had) { T.ok = 0; say('on'); toast('Предложение изменилось, проверьте ещё раз', 'warn') } } const his = u.ok || 0; if (his !== T.his || T.shown !== T.raw) { T.his = his; T.shown = T.raw; show({}) } }
    settle(u)
  } else if (!S.battle && !S.duel && !S.dead && !S.loot) for (const e of G.peers.values()) { const u = e.p.tr; if (u?.k === 'ask' && !self(e.p) && u.to === ME && typeof u.q === 'string' && !off.includes(u.q)) { T = { role: 1, st: 'asked', to: e.p.i, name: e.p.n, lvl: e.p.v, look: [e.p.r, e.p.a], q: u.q, t: now(), seen: now() }; show({}); sfx('crit'); buzz('good'); break } }
}
export function watch() {
  if (gone && now() > gone) { gone = 0; if (!T) G.tr = null } if (!T) return; const p = peer(T.to), t = now() - T.t; if (p) T.at = now()
  if (T.st === 'ask' && t > 30000) return drop(`${T.name} не отвечает`); if (T.st === 'asked' && (t > 32000 || S.battle)) return drop()
  if (T.st === 'lock' && t > 30000) { T.st = 'on'; return drop('Связь прервалась, обмен не состоялся') } if (T.st !== 'lock' && now() - (T.at || T.t) > 12000) drop('Второй игрок ушёл')
}
export const leave = () => { if (T && T.st !== 'lock') drop() }

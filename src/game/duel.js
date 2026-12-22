// Поединок двух героев. Обе стороны считают бой сами одним и тем же генератором, по сети идут только названия приёмов.
import * as R from './rules.js'
import * as PK from './perks.js'
import { NODES } from './stars.js'
import { CLOAK } from './loot.js'
import { cleanLook } from './looks.js'
import { WEAPS } from './arms.js'
import { WEAR } from './wear.js'
const PLACES = ['weapon', 'armor', 'amulet', 'cloak', 'head', 'hands', 'legs']
export const IDS = [...NODES.keys()].sort()
const SK = Object.keys(R.STATS), num = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? Math.round(+v) : a)), str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, n)
export const packIt = i => i && [i.icon, i.rar, i.lvl, i.die || 0, i.dmg || 0, i.hit || 0, i.ac || 0, i.hp || 0, i.mp || 0, SK.map(k => i.st?.[k] || 0), i.bleed || 0]
// карточка бойца: всё, что нужно второй стороне для честного расчёта
export const pack = h => ({ n: h.name, r: h.race, c: h.cls, l: h.lvl, s: SK.map(k => h.st[k]), e: PLACES.map(s => packIt(h.eq[s]) || 0), p: PK.PERKS[h.cls].map(p => +PK.has(h, p.id)), t: (h.tree || []).map(id => IDS.indexOf(id).toString(36)).join('.'), a: h.look || 0 })
export function unItem(a, slot) {
  if (!Array.isArray(a)) return null; const [icon, rar, lvl, die, dmg, hit, ac, hp, mp, st, bleed] = a, ok = slot === 'weapon' ? WEAPS : slot === 'armor' ? ['armor', 'robe'] : slot === 'cloak' ? Object.keys(CLOAK) : slot === 'amulet' ? ['amulet'] : []; if (typeof icon !== 'string' || !(ok.includes(icon) || (slot === 'amulet' && /^am_[a-z]+$/.test(icon)) || (Object.hasOwn(WEAR, icon) && WEAR[icon].slot === slot))) return null
  const it = { slot, icon, rar: num(rar, 0, 4), lvl: num(lvl, 1, 100) }; if (slot === 'weapon') it.die = Array.isArray(die) ? [num(die[0], 1, 2), num(die[1], 4, 10)] : [1, 4]
  Object.assign(it, { dmg: num(dmg, 0, it.lvl + 8), hit: num(hit, 0, 4), ac: num(ac, 0, 9), hp: num(hp, 0, it.lvl * 2 + 16), mp: num(mp, 0, it.lvl + 20), st: {} }); if (bleed) it.bleed = Math.min(.35, Math.max(0, +bleed || 0)); if (Array.isArray(st)) SK.forEach((k, i) => { const v = num(st[i], 0, 3); if (v) it.st[k] = v }); return it
}
export function unpack(c) {
  if (!c || typeof c !== 'object' || !Object.hasOwn(R.RACES, c.r) || !Object.hasOwn(R.CLASSES, c.c) || !Array.isArray(c.s) || !Array.isArray(c.e)) return null
  const lvl = num(c.l, 1, 99), h = { v: 1, name: str(c.n, 16) || 'Без имени', race: c.r, cls: c.c, lvl, st: {}, eq: {}, perks: [], tree: [], felled: [], pots: { hp: 0, mp: 0 }, inv: [], look: cleanLook(c.a) }
  SK.forEach((k, i) => (h.st[k] = num(c.s[i], 1, 20 + lvl * 2))); PLACES.forEach((s, i) => (h.eq[s] = unItem(c.e[i], s)))
  if (Array.isArray(c.p)) PK.PERKS[c.c].forEach((p, i) => { if (c.p[i] && h.perks.length < 3) h.perks.push(p.id) })
  const max = 1 + (lvl - 1) * 2 + 12; h.tree = [...new Set(str(c.t, 900).split('.').map(x => IDS[parseInt(x, 36)]).filter(Boolean))].slice(0, max + 1)
  return h
}
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
const gen = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
// насколько мягче удары по герою, чем по чудовищу: у героев здоровья меньше
export const soft = lvl => Math.max(.3, .62 - Math.min(lvl, 20) * .0085)
export function makeDuel(a, b, seed) {
  const h = [a, b].map(x => { const q = structuredClone(x), d = R.derive(q); q.hp = d.hp; q.mp = d.mp; return q }), rng = gen(hash(seed)), ini = h.map(x => Math.floor(rng() * 20) + R.mod(R.derive(x).s.dex))
  return { h, st: h.map(x => PK.opening(x, null)), rng, turn: ini[0] >= ini[1] ? 0 : 1, n: 0, over: null }
}
export const view = (D, i) => { const x = D.h[i], d = R.derive(x), s = D.st[i]; return { kind: 'hero', name: x.name, lvl: x.lvl, hp: x.hp, max: d.hp, ac: d.ac + (s.guard || 0) + (s.stealth > 0 ? 6 : 0), run: 99, soft: soft(Math.round((x.lvl + D.h[1 - i].lvl) / 2)) } }
// что сторона i может сделать сейчас
export function options(D, i) {
  const me = D.h[i], foe = D.h[1 - i], s = D.st[i], q = D.st[1 - i], m = view(D, 1 - i), list = R.actions(me, m, s).filter(a => a.id !== 'run' && a.cat !== 'potion'), mal = (q.weak ? 4 : 0) + (q.slow > 0 ? 3 : 0) + (PK.has(foe, 'evade') ? 2 : 0) + (R.derive(foe).M.evade || 0) - (q.open ? 4 : 0)
  for (const a of list) if (a.mult) { a.bonus -= mal; a.chance = Math.max(5, Math.min(95, (21 - (a.dc - a.bonus)) * 5)) }
  return list
}
export const stamp = D => D.h.map(x => x.hp + ':' + x.mp).join('/')
// один ход. Возвращает всё, что нужно показать
export function step(D, id) {
  const i = D.turn, j = 1 - i, me = D.h[i], foe = D.h[j], s = D.st[i], q = D.st[j]; if (D.over) return null
  if (id === 'yield') { D.over = { win: j, why: 'yield' }; return { who: i, id } }
  return R.withRng(D.rng, () => {
    const a = options(D, i).find(x => x.id === id); if (!a || a.off) return null
    const roll = R.d20(), m = view(D, j), was = foe.hp, r = R.playerAct(me, m, a, roll, s); let ward = 0, saved = 0
    const hurt = n => { if (q.ward > 0) { const w = Math.min(q.ward, n); q.ward -= w; ward += w; n -= w } if (n >= foe.hp && PK.has(foe, 'second') && !q.saved) { q.saved = saved = 1; n = foe.hp - 1 } foe.hp = Math.max(0, foe.hp - n) }
    if (r.dmg) hurt(Math.min(r.dmg, was + (q.ward || 0))); let rip = 0; if (a.mult && !r.ok && PK.has(foe, 'riposte')) { rip = Math.max(1, Math.round((3 + foe.lvl * 1.3) * .5)); me.hp = Math.max(1, me.hp - rip) }
    // то, что висело на ходившем, слабеет
    q.weak = 0; q.open = 0; if (q.slow > 0) q.slow--; if (q.stealth > 0) q.stealth--; s.turn = (s.turn || 0) + 1
    let dot = 0; if (foe.hp > 0) { const v = { hp: foe.hp, soft: m.soft }; dot = R.burnTick(me, v, s); if (dot) foe.hp = v.hp }
    let skip = false; if (foe.hp <= 0) D.over = { win: i, why: 'ko' }; else { skip = R.skipTurn(s); if (!skip) D.turn = j }
    if (++D.n >= 120 && !D.over) { const k = D.h.map(x => x.hp / R.derive(x).hp); D.over = { win: k[0] >= k[1] ? 0 : 1, why: 'time' } }
    return { who: i, id, a, roll, r, ward, saved, rip, dot, skip }
  })
}

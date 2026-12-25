// Чистые правила игры: без DOM и Three.js, поэтому легко тестировать.
import { applyOrigin } from './origins.js'
import { SNAKE_MOBS, OILS } from './serpents.js'
import { landMods } from '../sea/hires.js'
import { RELICS, PROC_NAME } from './relics.js'
import { has, boost } from './perks.js'
import { thorns } from './beasts.js'
import { WEAR, START, pickWear } from './wear.js'
import { known, canUse, ARMS } from './skills.js'
import { mods, starSkill } from './stars.js'
import { FISH } from './fish.js'
import * as SM from './smithing.js'
import { ARMS_LIST, ARMSX, KINDS, kindOf, pickArm, pickArm3, pickArm4, modern } from './arms.js'
// в поединке кубики бросает общий генератор: так обе стороны видят одно и то же
let rand = Math.random
export const withRng = (f, go) => { const old = rand; rand = f; try { return go() } finally { rand = old } }
export const rnd = (a, b) => a + Math.floor(rand() * (b - a + 1))
export const pick = a => a[Math.floor(rand() * a.length)]
export const dice = (n, d) => { let s = 0; for (let i = 0; i < n; i++) s += rnd(1, d); return s }
export const d20 = () => rnd(1, 20)
export const mod = v => Math.floor((v - 10) / 2)
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10)

export const STATS = { str: 'Сила', dex: 'Ловкость', con: 'Выносливость', int: 'Интеллект', wis: 'Мудрость', cha: 'Харизма' }
export const STAT_HINT = { str: 'удар воина', dex: 'удар плута и следопыта, броня, побег, замки', con: 'здоровье', int: 'магия мага, мана', wis: 'магия жреца, мана', cha: 'цены в лавке' }

export const RACES = {
  human: { name: 'Человек', bonus: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }, text: 'Ко всем характеристикам +1. Упрямство заменяет дар.' },
  elf: { name: 'Эльф', bonus: { dex: 2, wis: 1, int: 1 }, text: 'Ловкость +2, Мудрость +1, Интеллект +1.' },
  dwarf: { name: 'Дварф', bonus: { con: 3, str: 1 }, text: 'Выносливость +3, Сила +1. Трудно свалить.' },
  orc: { name: 'Орк', bonus: { str: 3, con: 1 }, text: 'Сила +3, Выносливость +1. Бьёт первым.' },
  ash: { name: 'Зольный', bonus: { int: 2, cha: 2 }, text: 'Интеллект +2, Харизма +2. Рождён у погасшего костра.' },
}
export const CLASSES = {
  warrior: { name: 'Воин', main: 'str', base: { str: 15, dex: 11, con: 14, int: 8, wis: 10, cha: 10 }, hp: 30, hpl: 8, mp: 14, weapon: 'sword', text: 'Много здоровья, тяжёлая броня, оглушает.' },
  rogue: { name: 'Плут', main: 'dex', base: { str: 10, dex: 15, con: 12, int: 11, wis: 10, cha: 12 }, hp: 24, hpl: 7, mp: 16, weapon: 'dagger', text: 'Критует с 18, легко сбегает и вскрывает замки.' },
  mage: { name: 'Маг', main: 'int', base: { str: 8, dex: 12, con: 12, int: 15, wis: 12, cha: 10 }, hp: 31, hpl: 10, ac: 2, mp: 28, weapon: 'staff', text: 'Тонкая броня, самый сильный огонь.' },
  priest: { name: 'Жрец', main: 'wis', base: { str: 11, dex: 10, con: 13, int: 10, wis: 15, cha: 11 }, hp: 28, hpl: 8, mp: 26, weapon: 'staff', text: 'Лечится собственными ударами.' },
  ranger: { name: 'Следопыт', main: 'dex', base: { str: 11, dex: 15, con: 12, int: 10, wis: 13, cha: 9 }, hp: 25, hpl: 7, mp: 20, weapon: 'bow', text: 'Бьёт точно: проверки атаки легче на 1.', aim: 1 },
}

// ─── Предметы ───
export const RARITY = ['Обычный', 'Крепкий', 'Редкий', 'Эпический', 'Легендарный']
const ADJ = [['Старый', 'Ржавый', 'Потёртый'], ['Крепкий', 'Закалённый', 'Охотничий'], ['Рунный', 'Сумеречный', 'Лунный'], ['Кровавый', 'Пепельный', 'Призрачный']]
const END = { m: s => s, f: s => s.replace(/(ый|ий|ой)$/, 'ая'), p: s => s.replace(/чий$/, 'чьи').replace(/ий$/, 'ие').replace(/(ый|ой)$/, 'ые'), n: s => s.replace(/(ый|ой)$/, 'ое').replace(/кий$/, 'кое').replace(/чий$/, 'чье') }
const fem = s => s.replace(/чий$/, 'чья')
const BASE = {
  sword: ['weapon', 'меч', 'm', [1, 8]], axe: ['weapon', 'топор', 'm', [1, 10]], dagger: ['weapon', 'кинжал', 'm', [2, 4]], staff: ['weapon', 'посох', 'm', [1, 8]], mace: ['weapon', 'булава', 'f', [2, 4]], bow: ['weapon', 'лук', 'm', [1, 8]],
  robe: ['armor', 'мантия', 'f', 1], armor: ['armor', 'кираса', 'f', 3], amulet: ['amulet', 'амулет', 'm'], cloak: ['cloak', 'плащ', 'm'],
}
// плащи не падают с врагов, их только мастерят
export const BASES = Object.keys(BASE).filter(b => b !== 'cloak')
export const SLOT_OF = b => WEAR[b]?.slot || BASE[b][0]
// где сейчас герой: на первой земле падает одежда с рисунков автора
export const where = { land: 1 }
// сила земли: вещи и враги каждой следующей земли крепче, поэтому новая добыча всегда лучше старой
export const landPower = (l = where.land) => [1, 1, 1.1, 1.25, 1.45][l] || 1
// как называются вещи этого вида и редкости
const WADJ = [['Старый', 'Простой', 'Потёртый'], ['Крепкий', 'Ладный', 'Охотничий'], ['Рунный', 'Сумеречный', 'Лунный'], ['Кровавый', 'Пепельный', 'Призрачный']]
const cap = s => s[0].toUpperCase() + s.slice(1), bend = (adj, g) => g === 'f' ? END.f(fem(adj)) : END[g](adj)
export const namesOf = (b, rar) => { const [, noun, g] = BASE[b]; return ADJ[rar].map(a => `${g === 'f' ? END.f(fem(a)) : END[g](a)} ${noun}`) }
export const SLOTS = { weapon: 'Оружие', head: 'Голова', armor: 'Тело', cloak: 'Плечи', hands: 'Руки', legs: 'Ноги', amulet: 'Амулет' }
// вид вещи → случайная одежда с рисунка, если герой на первой земле
export const garb = (base, cls, rar = 0) => (where.land !== 2 ? ['armor', 'robe', 'amulet'] : ['armor', 'robe']).includes(base) ? pickWear(base, cls, rar, rand, where.land) : base
export function makeItem(lvl, rar, base, bossName) {
  base ||= pick(BASES); if (WEAR[base]) return makeWear(lvl, rar, base, bossName); const arm = ARMS_LIST[base] || ARMSX[base] ? base : KINDS.includes(base) ? (where.land === 4 ? pickArm4(base, rar, rand, where.have || []) : where.land === 3 ? pickArm3(base, rar, rand, where.have || []) : pickArm(base, rar, rand)) : null; if (arm) base = kindOf(arm)
  const [slot, noun, g, a] = BASE[base], it = { id: uid(), slot, icon: arm || base, rar, lvl }, T = arm && (ARMS_LIST[arm] || ARMSX[arm])
  const adj = rar < 4 ? pick((T ? WADJ : ADJ)[rar]) : null
  it.name = T ? (adj ? `${bend(adj, T.g)} ${T.name}` : `${cap(T.name)} ${bossName || 'Павшего короля'}`) : adj ? `${g === 'f' ? END.f(fem(adj)) : END[g](adj)} ${noun}` : `${noun[0].toUpperCase() + noun.slice(1)} ${bossName || 'Павшего короля'}`
  const P = landPower(), acCap = 9 + Math.max(0, where.land - 2)
  if (slot === 'weapon') { it.die = a; it.dmg = Math.round((lvl * .6 + rar * 1.3) * P); if (rar >= 2) it.hit = rar - 1 }
  if (slot === 'armor') { it.ac = Math.min(acCap, a + Math.floor(lvl / 4) + Math.ceil(rar * .75)); if (base === 'robe') it.mp = Math.round((4 + lvl + rar * 3) * P); else it.hp = Math.round((lvl * 1.5 + rar * 3) * P) }
  if (slot === 'cloak') { it.ac = 1 + Math.floor(lvl / 10) + (rar >= 3 ? 1 : 0); it.hp = Math.round((2 + lvl * .8 + rar * 2) * P) }
  if (slot === 'amulet') { it.hp = Math.round((3 + lvl * 1.2 + rar * 3) * P); it.mp = Math.round((2 + rar * 2) * P) }
  if (where.land > 1) it.land = where.land
  if (rar >= 1) { const s = pick(Object.keys(STATS)); it.st = { [s]: rar >= 3 ? rar - 1 : 1 }; if (rar === 4) { const t = pick(Object.keys(STATS).filter(k => k !== s)); it.st[t] = 2 } }
  it.price = Math.round((12 + lvl * 7) * [1, 2, 3.8, 7, 12][rar] * P)
  return it
}
function makeWear(lvl, rar, id, bossName) {
  const T = WEAR[id], s = T.slot, soft = !!T.soft, it = { id: uid(), slot: s, icon: id, rar, lvl }, small = ['head', 'hands', 'legs'].includes(s), L = Math.max(where.land, T.land || 1), P = landPower(L), acCap = 9 + Math.max(0, L - 2), pw = v => Math.round(v * P)
  it.name = rar < 4 ? `${bend(pick(WADJ[rar]), T.g)} ${T.name}` : `${cap(T.name)} ${bossName || 'Павшего короля'}`
  if (s === 'armor') { it.ac = Math.min(acCap, (soft ? 1 : 3) + Math.floor(lvl / 4) + Math.ceil(rar * .75)); if (soft) it.mp = pw(4 + lvl + rar * 3); else it.hp = pw(lvl * 1.5 + rar * 3) }
  if (s === 'cloak') { it.ac = 1 + Math.floor(lvl / 10) + (rar >= 3 ? 1 : 0); it.hp = pw(2 + lvl * .8 + rar * 2) }
  if (s === 'amulet') { it.hp = pw(3 + lvl * 1.2 + rar * 3); it.mp = pw(2 + rar * 2) }
  if (s === 'head') { if (T.by === 'w' || T.by === 's' || T.by === 'q' && T.c?.includes('w') || rar >= 3) it.ac = 1; if (soft) it.mp = pw(2 + lvl * .4 + rar * 1.5); else it.hp = pw((T.by === 'w' ? 1 : 2) + lvl * .4 + rar * 1.5) }
  if (s === 'hands') { if (rar >= 3) it.hit = 1; if (soft) it.mp = pw(1 + lvl * .3 + rar); else it.hp = pw(1 + lvl * .35 + rar) }
  if (s === 'legs') { it.ac = 1; it.hp = pw(1 + lvl * .25 + rar) }
  if (L > 1) it.land = L
  if (rar >= (small ? 2 : 1)) { const a = pick(Object.keys(STATS)); it.st = { [a]: small ? Math.max(1, rar - 2) : rar >= 3 ? rar - 1 : 1 }; if (rar === 4 && !small) { const b = pick(Object.keys(STATS).filter(k => k !== a)); it.st[b] = 2 } }
  it.price = Math.round((12 + lvl * 7) * [1, 2, 3.8, 7, 12][rar] * (small ? .7 : 1) * P); return it
}
// особые вещи: [имя, кубик, шанс кровотечения]
const UNIQUE = { katana: ['Катана «Последний лепесток»', [1, 10], .35] }
export function makeUnique(id, lvl, cls) {
  const RL = RELICS[id], main0 = CLASSES[cls]?.main || 'dex'; if (RL) return { id: uid(), slot: 'weapon', icon: id, rar: 4, lvl, name: RL.name, die: RL.die, dmg: Math.round((lvl * .65 + 6) * landPower(Math.max(where.land, RL.land || 2))), hit: 3, proc: RL.proc, lore: RL.lore, st: { [main0]: 3, con: 1 }, price: Math.round((12 + lvl * 7) * 18) }
  const [name, die, bleed] = UNIQUE[id], main = CLASSES[cls]?.main || 'dex'
  return { id: uid(), slot: 'weapon', icon: id, rar: 4, lvl, name, die, dmg: Math.round(lvl * .6 + 5), hit: 3, bleed, st: main === 'dex' ? { dex: 3 } : { [main]: 2, dex: 2 }, price: Math.round((12 + lvl * 7) * 15) }
}
export const rollRarity = (luck = 0) => { const r = rand() * 100 - luck; return r < 3 ? 3 : r < 16 ? 2 : r < 48 ? 1 : 0 }
export function itemLines(it) {
  const o = []
  if (it.die) o.push(`Урон ${it.die[0]}к${it.die[1]}${it.dmg ? '+' + it.dmg : ''}`)
  if (it.bleed) o.push(`Кровотечение ${Math.round(it.bleed * 100)}%`)
  for (const m of it.props || []) if (SM.MARKS[m.id]) o.push(`${SM.MARKS[m.id].n} ${'I'.repeat(m.t)}`)
  if (it.soul) o.push(`Душа: ${SM.SOUL_NAME[SM.soulLvl(it)].toLowerCase()} (${it.soul})${SM.soulLvl(it) ? `, урон +${SM.soulLvl(it) * SM.SOUL_DMG}%` : ''}`)
  if (it.up) o.push(`Перекована ${it.up} раз${[2, 3, 4].includes(it.up % 10) && ![12, 13, 14].includes(it.up % 100) ? 'а' : ''}`)
  if (it.land > 2) o.push(['', '', '', 'Сила Сада ×1,25', 'Сила Моря ×1,45'][it.land] || '')
  if (it.proc) o.push(`${PROC_NAME[it.proc[0]] || it.proc[0]} ${Math.round(it.proc[1] * 100)}%`)
  if (it.hit) o.push(`Попадание +${it.hit}`)
  if (it.ac) o.push(`Броня +${it.ac}`)
  if (it.hp) o.push(`Здоровье +${it.hp}`)
  if (it.mp) o.push(`Мана +${it.mp}`)
  for (const k in it.st || {}) o.push(`${STATS[k]} +${it.st[k]}`)
  return o
}

// ─── Герой ───
export const xpNeed = l => Math.round(45 * Math.pow(l, 1.55))
export const BAG = 40
export const avgHit = h => { const d = derive(h); return d.die[0] * (d.die[1] + 1) / 2 + d.flat }
// стартовое оружие: первое подходит классу, есть любимое оружие расы и запасной вариант
export const HOME = { human: 'warrior', elf: 'ranger', dwarf: 'warrior', orc: 'warrior', ash: 'mage' }
const FIRST = { warrior: ['w_wood', 'w_axe', 'w_pan', 'w_fork'], rogue: ['w_knife', 'w_sickle', 'w_rust', 'w_poker'], mage: ['w_crook', 'w_twig', 'w_candle', 'w_scroll'], priest: ['w_bells', 'w_censer', 'w_candles', 'w_orb'], ranger: ['w_bow', 'w_sling', 'w_stone'] }
export const startWeapons = (race, cls) => cls === 'warrior' && ['orc', 'dwarf'].includes(race) ? ['w_axe', 'w_wood', 'w_pan', 'w_fork'] : FIRST[cls]
// добыча чаще подходит классу героя
// Выпавшая вещь подбирается под героя: чего у него нет или что устарело, падает чаще;
// место, которое давно не выпадало, с каждой вещью становится вероятнее (h.dry — сколько вещей подряд его не было)
export const WEAR_SLOTS = ['armor', 'head', 'hands', 'legs', 'cloak', 'amulet']
const SLOT_W = { armor: 24, head: 18, hands: 16, legs: 18, cloak: 14, amulet: 14 }
export function needOf(h, s) { const have = [h.eq?.[s], ...(h.inv || []).filter(i => i.slot === s)].filter(Boolean); if (!have.length) return 3; const best = Math.max(...have.map(i => i.lvl || 1)); return best < h.lvl - 4 ? 1.8 : 1 }
export function wantSlot(h, rand_ = rand) {
  const dry = h.dry || {}, late = WEAR_SLOTS.filter(s => (dry[s] || 0) >= 14); if (late.length) return late[0]
  const w = WEAR_SLOTS.map(s => SLOT_W[s] * needOf(h, s) * (1 + (dry[s] || 0) / 5)); let r = rand_() * w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return WEAR_SLOTS[i]; return 'armor'
}
const markDry = (h, s) => { const d = (h.dry ||= {}); for (const k of WEAR_SLOTS) d[k] = k === s ? 0 : (d[k] || 0) + 1 }
// основа из таблицы врага → вещь для героя. gb — что вообще носит этот враг: если оружия для класса там нет, иногда даём своё
export function garbFor(base, h, gb = []) {
  const usable = b => BASE[b]?.[0] === 'weapon' && canUse(h.cls, b), wearish = ['armor', 'robe', 'amulet'].includes(base)
  if (wearish && !gb.some(usable) && rand() < .2) { const ws = BASES.filter(usable); if (ws.length) return pick(ws) }
  if (!wearish) return base
  const s = wantSlot(h); markDry(h, s)
  return pickWear(s === 'amulet' ? 'amulet' : 'armor', h.cls, 0, rand, where.land, s)
}
export const lootBase = cls => { for (let i = 0; i < 9; i++) { const b = pick(BASES); if (BASE[b][0] !== 'weapon' || canUse(cls, b) || rand() < .12) return garb(b, cls, 1) } return garb('amulet', cls, 1) }
export const weaponName = b => cap(ARMS_LIST[b]?.name || ARMSX[b]?.name || WEAR[b]?.name || BASE[b][1])
// старые сохранения: новый рисунок у каждой вещи, прежние имя и сила
const RENAME = { 'Костяной меч': 'Заточенная кость' }
// имя вещи из мастерской → её рисунок
export const RECIPE_ICON = {}
export function modernHero(h) {
  const made = n => RENAME[n] || (RECIPE_ICON[n] ? n : null)
  for (const i of [...h.inv, ...Object.values(h.eq)]) if (i) { const n = i.made && made(i.name); if (i.made && ['armor', 'robe'].includes(i.icon) && RECIPE_ICON[i.name]) i.icon = RECIPE_ICON[i.name]; if (n && KINDS.includes(i.icon)) { i.name = n; i.icon = RECIPE_ICON[n] } else modern(i, h.cls) }
  // одежда с рисунков: старый герой один раз получает стартовый набор вместо простой кирасы
  if (!h.garb) { h.garb = 1; const [b, hd] = START[h.cls][0], o = h.eq.armor; if (!o || (o.rar === 0 && !o.made && !WEAR[o.icon])) h.eq.armor = makeItem(o?.lvl || 1, 0, b); h.eq.head ||= makeItem(1, 0, hd) }
  const l = h.log?.items; if (!l) return h
  for (const n of Object.keys(l)) { // в летописи оружие записано по видам: сливаем старые строки
    const o = l[n]; if (!KINDS.includes(o[2])) continue; delete l[n]; const it = { name: n, icon: o[2] }, m = made(n); if (!m) modern(it, h.cls); const k = m || weaponName(it.icon), q = l[k]
    l[k] = [(q?.[0] || 0) + o[0], Math.max(q?.[1] || 0, o[1]), m ? RECIPE_ICON[m] : it.icon, Math.max(q?.[3] || 0, o[3])]
  }
  return h
}
export function newHero(name, race, cls, o = {}) {
  const C = CLASSES[cls], st = {}
  for (const k in STATS) st[k] = C.base[k] + (RACES[race].bonus[k] || 0)
  const w = makeItem(1, 0, o.weapon || startWeapons(race, cls)[0]), [wb, wh] = START[cls][o.wear | 0] || START[cls][0], a = makeItem(1, 0, wb), hd = makeItem(1, 0, wh)
  const h = { v: 1, id: uid(), rev: 0, savedAt: Date.now(), name, race, cls, lvl: 1, xp: 0, gold: 60, st, pts: 0, inv: [], eq: { weapon: w, armor: a, amulet: null, head: hd }, garb: 1, pots: { hp: 3, mp: 1 }, quests: {}, clan: null, kills: 0, bosses: 0, deaths: 0, created: Date.now(), perks: o.perk ? [o.perk] : [], look: o.look || null, intro: 0 }
  if (o.origin) applyOrigin(h, o.origin)
  const d = derive(h); h.hp = d.hp; h.mp = d.mp
  return h
}
// Временное усиление из городских домов: пирог, баня, гадалка, звезда. Одно за раз, идёт по настоящим часам.
export const buffOn = h => h.buff && h.buff.until > Date.now() ? h.buff : null
// хмель из таверны (fun.js): +сила, −ловкость и мудрость
const buzzOn = h => { const v = h.buzz?.v || 0; return v < .5 ? null : v < 1.6 ? { str: 1, wis: -1 } : v < 3 ? { str: 2, dex: -1, wis: -2 } : { str: 2, dex: -3, wis: -3 } }
const buffed = (h, M) => { const b = buffOn(h), z = buzzOn(h), c = landMods(h); if (!b && !z && !c) return M; const r = { ...M }; for (const k in b?.m || {}) r[k] = (r[k] || 0) + b.m[k]; for (const k in z || {}) r[k] = (r[k] || 0) + z[k]; for (const k in c || {}) r[k] = (r[k] || 0) + c[k]; return r }
export const giveBuff = (h, name, m, min = 30) => { h.buff = { name, m, until: Date.now() + min * 60000 } }
export function derive(h) {
  const C = CLASSES[h.cls], s = { ...h.st }, it = Object.values(h.eq).filter(Boolean), M = buffed(h, mods(h)), g = k => M[k] || 0
  for (const k in STATS) s[k] += g(k)
  for (const i of it) for (const k in i.st || {}) s[k] += i.st[k]
  const sum = k => it.reduce((a, i) => a + (i[k] || 0), 0), prof = 2 + Math.floor((h.lvl - 1) / 4), w = h.eq.weapon
  return {
    s, prof, M, crit: g('crit'),
    hp: Math.max(10, g('hp') + C.hp + (h.lvl - 1) * C.hpl + mod(s.con) * (1 + h.lvl) + sum('hp')),
    mp: C.mp + (h.lvl - 1) * 2 + Math.max(mod(s.int), mod(s.wis)) * 2 + sum('mp') + (has(h, 'spring') ? 10 : 0) + g('mp'),
    ac: 10 + sum('ac') + Math.max(-1, Math.min(5, mod(s.dex))) + (has(h, 'wall') ? 2 : 0) + (C.ac || 0) + g('ac'),
    hit: prof + mod(s[C.main]) + sum('hit') + (C.aim || 0) + (has(h, 'bless') ? 2 : 0) + (h.race === 'elf' ? 1 : 0) + g('hit'),
    die: w?.die || [1, 4], flat: mod(s[C.main]) + (w?.dmg || 0) + Math.floor(h.lvl * .7),
    disc: Math.max(0, Math.min(.3, mod(s.cha) * .04)),
  }
}
export const xpGain = (h, n) => h.race === 'human' ? Math.round(n * 1.1) : n
export function gainXp(h, n) {
  h.xp += xpGain(h, n); let up = 0
  while (h.xp >= xpNeed(h.lvl)) { h.xp -= xpNeed(h.lvl); h.lvl++; h.pts += 2; up++ }
  if (up) { const d = derive(h); h.hp = d.hp; h.mp = d.mp }
  return up
}
export const buyPrice = (h, p) => Math.max(1, Math.round(p * (1 - derive(h).disc)))
export const sellPrice = it => Math.max(2, Math.round(it.price * .25))
// ─── Лавки ─── в лавке нет простых вещей; чем выше уровень героя, тем лучше полки и тем дороже хорошее
// наценка по редкости: редкое и выше нужно копить, а не брать после пары врагов
export const MARK = [1.6, 2.2, 3, 4, 5.5]
export const shopPrice = (h, it) => buyPrice(h, Math.round(it.price * (MARK[it.rar] || 1)))
// какие редкости лежат на полках: n мест. Эпик с 7-го уровня, легенда с 12-го и не всегда
export function shopRars(lvl, n, rand = Math.random) {
  const o = []; for (let i = 0; i < n; i++) { const q = rand(); o.push(lvl >= 12 && q < .07 ? 4 : lvl >= 7 && q < .25 ? 3 : lvl >= 3 && q < .6 ? 2 : 1) } return o
}
// вещь лавки подтягивается к силе самой дальней земли, где герой уже был
export function tune(it, land) { const k = landPower(land) / landPower(it.land || 1); if (k <= 1.001) return it; if (it.dmg) it.dmg = Math.round(it.dmg * k); if (it.hp) it.hp = Math.round(it.hp * k); if (it.mp) it.mp = Math.round(it.mp * k); it.price = Math.round(it.price * k); it.land = land; return it }
export const POTION = { hp: { name: 'Зелье здоровья', icon: 'hpot', base: 18 }, mp: { name: 'Зелье маны', icon: 'mpot', base: 22 } }
export const potPrice = (h, k) => buyPrice(h, POTION[k].base + h.lvl * 3)

// ─── Враги ───
// fx — особый приём: poison яд, burn поджог, chill холод (−3 к вашему броску), leech выпивает здоровье, crush ломает оборону
export const MOBS = {
  slime: { name: 'Слизень', hp: .85, ac: -1, dmg: .75, xp: .8, size: .8 }, goblin: { name: 'Гоблин', hp: .9, ac: 1, dmg: .95, xp: 1, size: 1.75 }, wolf: { name: 'Волк', hp: 1, ac: 0, dmg: 1.05, xp: 1.05, size: 1.5 }, spider: { name: 'Паук', hp: .85, ac: 1, dmg: 1, xp: 1.05, size: 1.1 },
  orc: { name: 'Орк-рубака', hp: 1.15, ac: 1, dmg: 1.1, xp: 1.25, size: 2.5, as: 'orc' }, orcbow: { name: 'Орк-стрелок', hp: .85, ac: 1, dmg: 1.1, xp: 1.25, size: 2.3, ranged: '#e8dcc0', as: 'orc' }, orcsham: { name: 'Орк-огнеслов', hp: .9, ac: 0, dmg: .95, xp: 1.35, size: 2.3, ranged: '#ff8a2e', fx: 'burn', as: 'orc' },
  bigslime: { name: 'Слизень-обжора', hp: 1.5, ac: -2, dmg: .85, xp: 2.4, size: 1.7, elite: 1, as: 'slime', heavy: 'раздувается и готовится прыгнуть' }, alpha: { name: 'Седой вожак', hp: 1.7, ac: 1, dmg: 1.4, xp: 3, size: 2.3, elite: 1, as: 'wolf', heavy: 'припадает к земле' }, spinner: { name: 'Прядильщица', hp: 1.7, ac: 1, dmg: 1.2, xp: 3, size: 1.9, elite: 1, as: 'spider', fx: 'poison', heavy: 'поднимает передние лапы' }, warlord: { name: 'Воевода Гурт', hp: 2, ac: 2, dmg: 1.25, xp: 3.6, size: 3.6, elite: 1, as: 'orc', heavy: 'заносит двуручный меч' },
  dummy: { name: 'Манекен', hp: 1.4, ac: 1, dmg: 0, xp: 0, size: 2.3, dummy: 1 },
  skeleton: { name: 'Скелет', hp: 1, ac: 1, dmg: 1.05, xp: 1.1, size: 2.1 }, archer: { name: 'Костяной стрелок', hp: .8, ac: 2, dmg: 1.15, xp: 1.15, size: 2.2, ranged: '#d8cfb6' }, ghoul: { name: 'Упырь', hp: 1.2, ac: -1, dmg: .95, xp: 1.2, size: 2.2, fx: 'leech' }, bat: { name: 'Нетопырь', hp: .7, ac: 2, dmg: .9, xp: .95, size: 1.7, fx: 'leech' },
  weaver: { name: 'Ткач', hp: 1, ac: 1, dmg: 1, xp: 1.1, size: 1.2 }, venom: { name: 'Ядовитый паук', hp: .8, ac: 1, dmg: .8, xp: 1.15, size: 1.1, fx: 'poison' }, grub: { name: 'Личинка', hp: 1.25, ac: -2, dmg: .8, xp: .95, size: 1 }, cocoon: { name: 'Запелёнутый', hp: 1.1, ac: 0, dmg: 1.1, xp: 1.2, size: 2.2 },
  imp: { name: 'Бесёнок', hp: .75, ac: 2, dmg: .95, xp: 1, size: 1.8 }, ember: { name: 'Огневик', hp: .9, ac: 1, dmg: .9, xp: 1.2, size: 1.9, fx: 'burn', ranged: '#ff8a2e' }, hound: { name: 'Адский пёс', hp: 1.05, ac: 0, dmg: 1.1, xp: 1.15, size: 1.7 }, cultist: { name: 'Культист пепла', hp: .9, ac: 1, dmg: 1, xp: 1.2, size: 2.2, fx: 'burn', ranged: '#ffb04a' },
  frostbone: { name: 'Ледяной страж', hp: 1.05, ac: 2, dmg: 1, xp: 1.2, size: 2.4 }, frostwolf: { name: 'Снежный волк', hp: 1, ac: 1, dmg: 1.05, xp: 1.1, size: 1.6 }, shard: { name: 'Осколок', hp: .8, ac: 1, dmg: .9, xp: 1.15, size: 1.9, fx: 'chill', ranged: '#bfeaff' }, snowman: { name: 'Снежный дикарь', hp: 1.3, ac: -1, dmg: 1.1, xp: 1.2, size: 2.5 },
  drowned: { name: 'Утопленник', hp: 1.1, ac: 0, dmg: 1, xp: 1.15, size: 2.2 }, crab: { name: 'Панцирник', hp: 1, ac: 3, dmg: .95, xp: 1.15, size: 1.3 }, medusa: { name: 'Медуза', hp: .8, ac: 0, dmg: .85, xp: 1.15, size: 1.8, fx: 'poison', ranged: '#9fd8ff' }, deepslime: { name: 'Глубинный слизень', hp: 1.25, ac: -2, dmg: .9, xp: 1.05, size: .9, fx: 'chill' },
  sporeling: { name: 'Споровик', hp: .9, ac: 0, dmg: .9, xp: 1.05, size: 2, fx: 'poison' }, snapper: { name: 'Хищный цветок', hp: 1.1, ac: 0, dmg: 1.15, xp: 1.15, size: 1.6 }, moldslime: { name: 'Плесневик', hp: 1.1, ac: -2, dmg: .85, xp: 1, size: .9 }, shaman: { name: 'Гоблин-шаман', hp: .8, ac: 1, dmg: 1.1, xp: 1.2, size: 2.2, ranged: '#9fe05a' },
  kingbone: { name: 'Костяной король', of: 'Костяного короля', hp: 3.1, ac: 2, dmg: 1.2, xp: 5, size: 4.1, boss: 1, heavy: 'заносит меч над головой' }, broodqueen: { name: 'Матка выводка', of: 'Матки выводка', hp: 2.8, ac: 2, dmg: 1.1, xp: 5, size: 2.2, boss: 1, fx: 'poison', heavy: 'набирает яд в жвала' }, ashlord: { name: 'Владыка пепла', of: 'Владыки пепла', hp: 3.1, ac: 1, dmg: 1.15, xp: 5.2, size: 4.2, boss: 1, fx: 'burn', heavy: 'раскаляется добела' },
  frostgiant: { name: 'Морозный великан', of: 'Морозного великана', hp: 3.5, ac: 0, dmg: 1.2, xp: 5.2, size: 4, boss: 1, fx: 'chill', heavy: 'вмораживает ноги в пол и замахивается' }, abyss: { name: 'Жрец глубин', of: 'Жреца глубин', hp: 2.9, ac: 2, dmg: 1.15, xp: 5.1, size: 3.9, boss: 1, fx: 'leech', heavy: 'поднимает волну' }, oldroot: { name: 'Старый Корень', of: 'Старого Корня', hp: 3.6, ac: 0, dmg: 1.1, xp: 5.2, size: 4.1, boss: 1, fx: 'poison', heavy: 'выдирает корень из земли' },
  // Поле битвы
  bandit: { name: 'Разбойник', hp: 1, ac: 1, dmg: 1.05, xp: 1.2, size: 2.2, as: 'bandit' }, crossbow: { name: 'Разбойник-арбалетчик', hp: .85, ac: 1, dmg: 1.15, xp: 1.25, size: 2.2, ranged: '#e8dcc0', as: 'bandit' }, ataman: { name: 'Атаман Кривой Зуб', hp: 1.9, ac: 2, dmg: 1.25, xp: 3.6, size: 3.1, elite: 1, as: 'bandit', heavy: 'сплёвывает и берётся за топор двумя руками' },
  darkelf: { name: 'Тёмный эльф', hp: .95, ac: 3, dmg: 1.05, xp: 1.3, size: 2.3, fx: 'poison', as: 'darkelf' }, witch: { name: 'Тёмная чародейка', hp: .8, ac: 1, dmg: 1.1, xp: 1.35, size: 2.3, ranged: '#b06af0', fx: 'chill', as: 'darkelf' }, elflord: { name: 'Сильвар Бессонный', hp: 1.8, ac: 3, dmg: 1.25, xp: 3.8, size: 2.9, elite: 1, fx: 'poison', as: 'darkelf', heavy: 'шепчет, и тени встают за спиной' },
  vampire: { name: 'Вампир', hp: 1.1, ac: 1, dmg: 1, xp: 1.3, size: 2.3, fx: 'leech', as: 'vampire' }, vampiress: { name: 'Вампирша', hp: .9, ac: 2, dmg: 1.05, xp: 1.3, size: 2.2, fx: 'leech', as: 'vampire' }, countess: { name: 'Графиня Полночь', hp: 1.9, ac: 2, dmg: 1.2, xp: 3.8, size: 2.9, elite: 1, fx: 'leech', as: 'vampire', heavy: 'раскидывает руки, и воздух становится красным' },
  knight: { name: 'Рыцарь Царя', hp: 1.25, ac: 3, dmg: 1.05, xp: 1.4, size: 2.4, as: 'knight' }, herald: { name: 'Знаменосец Царя', hp: .95, ac: 2, dmg: .95, xp: 1.3, size: 2.4, as: 'knight' }, captain: { name: 'Капитан Гордей', hp: 2, ac: 4, dmg: 1.2, xp: 4, size: 3.2, elite: 1, as: 'knight', heavy: 'опускает забрало' },
  // Вороний замок
  mimic: { name: 'Сундук-обманка', hp: 1.2, ac: 1, dmg: 1.2, xp: 1.7, size: 1.3 }, baron: { name: 'Барон Корвин', of: 'Барона Корвина', hp: 3.3, ac: 3, dmg: 1.2, xp: 5.6, size: 4, boss: 1, fx: 'leech', heavy: 'распахивает плащ, и свечи гаснут' },
  // Провал: штольни, заводной город, усыпальница
  miner: { name: 'Одержимый рудокоп', hp: 1.1, ac: 0, dmg: 1.1, xp: 1.3, size: 2.2 }, kobold: { name: 'Кобольд', hp: .75, ac: 3, dmg: 1, xp: 1.2, size: 1.7 }, stonerat: { name: 'Каменная крыса', hp: .85, ac: 2, dmg: 1, xp: 1.15, size: 1.4 }, foreman: { name: 'Бригадир Кувалда', hp: 1.8, ac: 2, dmg: 1.2, xp: 3.6, size: 3.1, elite: 1, as: 'miner', heavy: 'поплёвывает на ладони' },
  automat: { name: 'Заводной страж', hp: 1.15, ac: 3, dmg: 1.05, xp: 1.4, size: 2.4 }, cogspider: { name: 'Часовой паук', hp: .8, ac: 2, dmg: 1.05, xp: 1.25, size: 1.2 }, golem: { name: 'Рунный голем', hp: 1.5, ac: 0, dmg: 1.15, xp: 1.5, size: 3 }, overseer: { name: 'Главный механизм', hp: 2, ac: 3, dmg: 1.15, xp: 3.9, size: 3.5, elite: 1, as: 'automat', fx: 'burn', heavy: 'выпускает пар и заводит пружину до упора' },
  drakeling: { name: 'Дракончик', hp: 1.05, ac: 2, dmg: 1.1, xp: 1.4, size: 1.6, fx: 'burn' }, chanter: { name: 'Певчий дракона', hp: .85, ac: 1, dmg: 1.1, xp: 1.4, size: 2.3, ranged: '#ffb04a', fx: 'burn' }, ashguard: { name: 'Пепельный страж', hp: 1.3, ac: 3, dmg: 1.05, xp: 1.45, size: 2.5 }, confessor: { name: 'Исповедник', hp: 1.9, ac: 2, dmg: 1.2, xp: 4, size: 3, elite: 1, as: 'chanter', fx: 'burn', ranged: '#ffe08a', heavy: 'начинает петь громче' },
  dragon: { name: 'Азарг, последний дракон', of: 'последнего дракона', hp: 3.8, ac: 3, dmg: 1.2, xp: 8, size: 4.4, boss: 1, fx: 'burn', heavy: 'набирает в грудь огня' },
}
Object.assign(MOBS, SNAKE_MOBS)
export const BOSSES = ['kingbone', 'broodqueen', 'ashlord', 'frostgiant', 'abyss', 'oldroot']
export const FX = { poison: 'отравление', burn: 'вы горите', chill: 'холод, −3 к броску' }
// Насколько враг крепче исходной формулы. Точки [уровень, здоровье, попадание, урон] подобраны расчётом test/balance_all.mjs:
// обычный враг держится 3–4 хода и заметно ранит, вожак требует зелья, босса побеждают в четырёх боях из пяти
export const TOUGH = {
  mob: [[1, 1.12, 0, 1.2], [3, 1.15, 1, 1.2], [5, 1.5, 2, 1.55], [10, 1.48, 3, 1.6], [14, 1.42, 3, 1.4], [20, 1.28, 3, 1.4], [30, 1.2, 3, 1.25], [36, 1.2, 3, 1.15]],
  elite: [[1, 1.12, 0, 1.25], [3, 1.05, 1, 1.15], [5, 1.45, 2, 1.55], [10, 1.4, 3, 1.45], [14, 1.3, 3, 1.4], [20, 1.12, 3, 1.43], [36, 1, 3, 1.45]],
  boss: [[1, 1.02, 0, 1.15], [3, .85, 1, .85], [5, 1, 1, .95], [6, 1.12, 2, 1.18], [8, 1, 3, 1.1], [10, 1.12, 3, 1.12], [14, 1.23, 3, 1.26], [20, 1.11, 3, 1.25], [36, 1.06, 3, 1.1]],
}
export function tough(m, lvl) {
  const L = TOUGH[m.boss ? 'boss' : m.elite ? 'elite' : 'mob']; let i = 1; while (i < L.length - 1 && L[i][0] < lvl) i++
  const a = L[i - 1], b = L[i], q = Math.max(0, Math.min(1, (lvl - a[0]) / (b[0] - a[0]))), f = n => a[n] + (b[n] - a[n]) * q
  return { hp: f(1), hit: Math.round(f(2)), dmg: f(3) }
}
export function makeMob(kind, lvl) {
  const m = MOBS[kind], grow = Math.min(1, (lvl - 1) / 9), T = tough(m, lvl), hp = Math.round((9 + lvl * 7.5 + lvl * lvl * .25) * m.hp * (1 + grow * (m.boss ? 1.15 : 1.3)) * T.hp) // звёзды делают героя сильнее, поэтому и враги крепчают
  const LP = landPower(), hpL = Math.round(hp * (1 + (LP - 1) * .9))
  return { kind, as: m.as, name: m.name, lvl, boss: !!m.boss, hp: hpL, max: hpL, ac: 10 + m.ac + Math.floor(lvl * .55), hit: 2 + Math.floor(lvl * .68) + (m.boss ? 1 : 0) + T.hit, dmg: [1, 4 + Math.floor(lvl * .9)], flat: Math.round(lvl * 1.15 * m.dmg * (1 + grow * (lvl > 4 ? .95 : .2)) * (1 + (LP - 1) * .6)), k: m.dmg * T.dmg, xp: Math.round((10 + lvl * 7) * m.xp), gold: Math.round(rnd(3, 7) * (1 + lvl * .45) * (m.boss ? 7 : m.elite ? 4 : 1) * LP), elite: !!m.elite, run: 10 + Math.floor(lvl / 2) + (m.boss ? 6 : m.elite ? 3 : 0) }
}

// ─── Действия в бою. У каждого своя сложность проверки (DC) ───
const school = a => a.need === 'bow' ? 'bow' : a.shot || a.far ? 'spell' : 'melee'
// во сколько раз приём этого героя сильнее из-за звёзд и состояний боя
function power(h, mob, a, st, d) {
  const g = k => (d.M[k] || 0) / 100, kind = h.cls === 'rogue' || h.cls === 'ranger' ? (a.need === 'bow' ? 'bow' : 'melee') : school(a), hurt = mob.hp < mob.max * .4
  let k = 1 + g('dmg') + g(kind) + (mob.boss || mob.elite ? g('boss') : 0) + (hurt ? g('low') : 0) + (st.struck ? 0 : g('first'))
  if (st.rage > 0) k += .35; if (st.stealth > 0) k += .7
  for (const f of a.fx || []) if (f.startsWith('exec') && hurt) k *= 1 + +f.slice(4) / 100
  return k * (st.mark > 0 ? 1.35 : 1) * boost(h, mob, st, d.hp) * (mob.soft || 1)
}
export function actions(h, mob, st = {}) {
  const d = derive(h), atk = dc => mob.ac - (st.sunder ? 3 : 0) + dc, bow = kindOf(h.eq.weapon?.icon) === 'bow', cheap = d.M.cost || 0, list = []
  for (const s of known(h, starSkill)) {
    if (s.need === '!bow' && bow) continue
    const a = { ...s, bonus: d.hit, dc: s.self ? 7 : atk(s.dc) }
    if (s.self) a.bonus = d.prof + mod(d.s[CLASSES[h.cls].main])
    if (a.mp) { if (has(h, 'echo')) { a.mp -= a.cat === 'power' ? 4 : 2; if (a.cat === 'power') a.bonus += 2 } a.mp = Math.max(1, a.mp - cheap) }
    if (a.mult) { a.crit = Math.max(15, Math.min(a.crit || 20, has(h, 'eagle') ? 18 : 20) - d.crit); a.avg = Math.max(1, Math.round((d.die[0] * (d.die[1] + 1) / 2 + d.flat) * a.mult * a.n * power(h, mob, a, st, d))) }
    if (st.cd?.[s.id] > 0) { a.wait = st.cd[s.id]; a.off = true } if (s.need === 'bow' && !bow) { a.why = 'нужен лук'; a.off = true }
    list.push(a)
  }
  list.push(
    { id: 'guard', tab: 'base', cat: 'guard', name: 'Оборона', note: 'броня +5 и мана +5', dc: 8, bonus: d.prof + Math.max(0, mod(d.s.con)), mp: 0 },
    { id: 'potion', tab: 'base', cat: 'potion', name: 'Выпить зелье', note: `осталось ${h.pots.hp}`, dc: 4, bonus: d.prof, mp: 0, off: !h.pots.hp },
    ...Object.keys(h.mats || {}).filter(k => k.startsWith('f_') && FISH[k.slice(2)] && h.mats[k] > 0).map(k => FISH[k.slice(2)]).sort((a, b) => b.heal - a.heal).slice(0, 5).map(f => ({ id: 'f_' + f.id, tab: 'food', cat: 'potion', fish: f, ico: 'f_' + f.id, name: f.name, note: `+${fishHeal(h, f)} здоровья${{ mp: ', мана', rage: ', ярость', ward: ', щит', clean: ', снимает яд и огонь' }[f.boon] || ''}. Осталось ${h.mats['f_' + f.id]}`, dc: 3, bonus: d.prof, mp: 0 })),
    { id: 'run', tab: 'base', cat: 'run', name: 'Побег', note: 'прочь из боя', dc: mob.run, bonus: d.prof + mod(d.s.dex) + (has(h, 'swift') ? 5 : 0), mp: 0 })
  const cold = st.chill > 0 ? 3 : 0
  for (const a of list) { a.bonus -= cold; a.chance = Math.max(5, Math.min(95, (21 - (a.dc - a.bonus)) * 5)); if (a.mp > h.mp) { a.off = true; a.why ||= 'мало маны' } }
  return list
}
export const passes = (roll, bonus, dc) => roll === 20 || (roll !== 1 && roll + bonus >= dc)
// каждое следующее зелье в одном бою действует слабее: запасом в сотню склянок босса не пересидеть
export const SIP = [1, .75, .55, .4]
export const sip = st => SIP[Math.min(st?.sips || 0, SIP.length - 1)]
export const potHeal = (h, st) => Math.round((Math.round(derive(h).hp * .45) + 4) * sip(st) * (has(h, 'mend') ? 1.5 : 1) * (1 + (derive(h).M.heal || 0) / 100))
export const fishHeal = (h, f) => Math.round(derive(h).hp * f.heal / 100 * (has(h, 'mend') ? 1.25 : 1)) + 3
export const foeBonus = (h, mob, st) => mob.hit + (st.open ? 4 : 0) - (st.weak ? 4 : 0) - (has(h, 'evade') ? 2 : 0) - (buffed(h, mods(h)).evade || 0) - (st.slow > 0 ? 3 : 0) - (st.stealth > 0 ? 7 : 0)
// Ход игрока: возвращает, что произошло. st — состояние боя: у героя guard, ward, rage, stealth; у врага weak, burn, venom, bleed, slow, stun, mark, sunder
export function playerAct(h, mob, a, roll, st) {
  const d = derive(h), critAt = a.crit || 20, crit = roll >= critAt, ok = crit || passes(roll, a.bonus, a.dc), r = { ok, crit: crit && (roll === 20 || !!a.mult), fumble: roll === 1, dmg: 0, parts: [], heal: 0, fx: [], text: '' }, mend = (has(h, 'mend') ? 1.5 : 1) * (1 + (d.M.heal || 0) / 100) * (mob.soft ? .65 : 1), cure = n => { n = Math.min(d.hp - h.hp, Math.round(n)); h.hp += n; r.heal += n; return n }
  h.mp -= a.mp; st.guard = 0; st.cd ||= {}; for (const k in st.cd) if (st.cd[k] > 0) st.cd[k]--; if (a.cd) st.cd[a.id] = a.cd
  if (a.mult) {
    if (ok) {
      const wfx = [], wk = mob.dummy && !h.eq.weapon ? 1 : SM.onStrike(h, mob, st, r, a, wfx, rand), n = r.crit ? 2 : 1, k = power(h, mob, a, st, d) * (r.crit ? 1 + (d.M.critd || 0) / 100 : 1) * wk
      for (let i = 0; i < (a.n || 1); i++) { const p = Math.max(1, Math.round((dice(d.die[0] * n, d.die[1]) + d.flat) * a.mult * k)); r.parts.push(p); r.dmg += p }
      if (r.echo) { const p = Math.max(1, Math.round(r.parts[0] * .6)); r.parts.push(p); r.dmg += p }
      const ol = a.cat === 'hit' && h.oil?.n > 0 && !mob.soft ? OILS[h.oil.id] : null; if (ol) { if (ol.k && (!ol.vs || (ol.vs === 'big' ? mob.boss || mob.elite : ol.vs.includes(mob.kind)))) { r.parts = r.parts.map(p => Math.round(p * ol.k)) } if (ol.twin && rand() < ol.twin) r.parts.push(Math.max(1, Math.round(r.parts[0] * .6))); r.dmg = r.parts.reduce((x, y) => x + y, 0) }
      mob.hp = Math.max(0, mob.hp - r.dmg); st.struck = 1; st.stealth = 0
      r.text = `${a.name}: ${r.dmg} урона${r.crit ? ', критический удар' : ''}`
      const fx = [...(a.fx || [])], oil = a.cat === 'hit' && h.oil?.n > 0 && !mob.soft ? OILS[h.oil.id] : null; if (oil?.any && rand() < oil.p) fx.push(pick(['venom', 'burn', 'chill', 'sunder'])); else if (oil?.fx && (r.crit || rand() < oil.p)) fx.push(oil.fx); const cut = h.eq.weapon?.bleed, alive = mob.hp > 0; if (cut && (r.crit || rand() < cut)) fx.push('bleed'); const pr = h.eq.weapon?.proc; if (pr && a.cat === 'hit' && (r.crit || rand() < pr[1]) && !fx.includes(pr[0])) fx.push(pr[0]); for (const f of wfx) if (!fx.includes(f)) fx.push(f); if (has(h, 'venom') && rand() < .4) fx.push('venom'); if (d.M.stun && !fx.some(f => f.startsWith('stun')) && a.cat !== 'hit') fx.push('stun' + d.M.stun)
      for (const f of fx) {
        if (f === 'drain') { const g = cure(Math.ceil(r.dmg / 2 * mend)); if (g) r.text += `, +${g} здоровья` } else if (f.startsWith('mana')) { const g = Math.min(+f.slice(4), d.mp - h.mp); h.mp += g; r.mana = g }
        if (!alive) continue
        if (f === 'weak') { st.weak = 1; r.fx.push('ослаблен') } if (f === 'burn') { st.burn = has(h, 'pyro') ? 4 : 3; r.fx.push('горит') } if (f === 'venom') { st.venom = a.fx?.includes('venom') ? 4 : 3; r.fx.push('отравлен') }
        if (f === 'bleed' || f === 'bleed2') { st.bleed = f === 'bleed2' ? 4 : 3; r.bled = 1; r.fx.push('истекает кровью') } if (f === 'chill') { st.slow = 2; r.fx.push('скован') } if (f === 'mark') { st.mark = Math.max(st.mark || 0, 3); r.fx.push('помечен') } if (f === 'sunder') { st.sunder = 1; r.fx.push('броня треснула') }
        // оглушить дважды подряд нельзя, боссов оглушить вдвое труднее
        if (f.startsWith('stun') && !st.dazed && rand() * 100 < (+f.slice(4) + (a.fx?.includes(f) ? d.M.stun || 0 : 0)) * (mob.boss || mob.elite || mob.soft ? .5 : 1)) { st.stun = 1; r.stun = 1; r.fx.push('оглушён') }
      }
      if (r.fx.length) r.text += `. Враг ${r.fx.join(', ')}`
    } else r.text = `${a.name}: мимо`
  } else if (a.self) {
    const s = a.self, k = r.crit ? 1.5 : ok ? 1 : .5; r.text = ok ? a.name : `${a.name}: вышло вполсилы`
    if (s.ward) { st.ward = Math.round((5 + h.lvl * 3) * s.ward * k * (mob.soft ? .7 : 1)); r.text += `. Щит ${st.ward}` } if (s.guard) st.guard = ok ? s.guard : 0
    if (s.rage) st.rage = ok ? s.rage + 1 : 2; if (s.stealth) st.stealth = ok ? s.stealth : 1; if (s.mark) st.mark = ok ? s.mark + 1 : 2
    if (s.clean) { st.poison = st.fire = st.chill = 0 } if (s.heal) { const g = cure(d.hp * s.heal * k * mend); r.text += `: +${g} здоровья` }
  } else if (a.id === 'guard') {
    if (ok) { st.guard = r.crit ? 8 : 5; h.mp = Math.min(d.mp, h.mp + 5); r.text = `Оборона: броня +${st.guard}` } else r.text = 'Оборона не удалась'
  } else if (a.id === 'potion') {
    h.pots.hp--; const full = potHeal(h, st); st.sips = (st.sips || 0) + 1; cure(full * (r.crit ? 1.5 : ok ? 1 : .4))
    r.text = ok ? `Зелье: +${r.heal} здоровья` : `Половина зелья на полу: +${r.heal} здоровья`
  } else if (a.fish) {
    const f = a.fish, k = 'f_' + f.id; if (!(--h.mats[k] > 0)) delete h.mats[k]; cure(fishHeal(h, f) * (r.crit ? 1.5 : ok ? 1 : .6)); r.text = `${f.name}: +${r.heal} здоровья`
    if (f.boon === 'mp') h.mp = Math.min(d.mp, h.mp + Math.round(d.mp * .3)); if (f.boon === 'rage') st.rage = 4; if (f.boon === 'ward') { st.ward = Math.max(st.ward || 0, 6 + h.lvl * 3); r.text += `, щит ${st.ward}` } if (f.boon === 'clean') st.poison = st.fire = st.chill = 0
  } else if (a.id === 'run') { r.fled = ok; r.text = ok ? 'Побег удался' : 'Сбежать не вышло' }
  if (r.fumble) { st.open = 1; if (a.id !== 'run') r.text += '. Вы открылись: врагу +4 к броску' }
  if (st.rage > 0) st.rage--; if (st.mark > 0 && !a.fx?.includes('mark')) st.mark--
  h.mp = Math.min(d.mp, h.mp + 1 + (has(h, 'spring') ? 3 : 0) + (d.M.mpr || 0)); let rg = (has(h, 'aura') ? 1 + Math.ceil(h.lvl * .5) : 0) + (d.M.regen || 0) * (1 + Math.floor(h.lvl / 5)); if (mob.soft) rg = Math.floor(rg * .4); if (rg && mob.hp > 0) { r.aura = Math.min(d.hp - h.hp, rg); h.hp += r.aura }
  return r
}
// оглушённый враг пропускает ход
export function skipTurn(st) { if (!st.stun) { st.dazed = 0; return false } st.stun = 0; st.dazed = 1; st.heavy = 0; st.open = 0; st.weak = 0; return true }
export function enemyAct(h, mob, roll, st) {
  const d = derive(h), heavy = st.heavy, ac = d.ac + st.guard, bonus = foeBonus(h, mob, st), crit = roll === 20, ok = passes(roll, bonus, ac), r = { ok, crit, fumble: roll === 1, dmg: 0, dc: ac, bonus, text: '' }
  if (ok) { r.dmg = Math.max(1, Math.round((dice(mob.dmg[0] * (crit ? 2 : 1), mob.dmg[1]) + mob.flat) * mob.k * (heavy ? 1.7 : 1) * (st.weak ? .7 : 1)) - (h.race === 'dwarf' ? 1 : 0)); if (st.ward > 0) { r.ward = Math.min(st.ward, r.dmg); st.ward -= r.ward; r.dmg -= r.ward } if (r.dmg >= h.hp && has(h, 'second') && !st.saved) { st.saved = r.saved = 1; r.dmg = h.hp - 1 } h.hp = Math.max(0, h.hp - r.dmg); r.text = `${mob.name}: ${heavy ? 'сокрушительный удар, ' : ''}${r.dmg} урона${crit ? ', крит' : ''}${r.ward ? `, щит поглотил ${r.ward}` : ''}${r.saved ? '. Второе дыхание!' : ''}` }
  else { r.text = `${mob.name}: промах`; if (has(h, 'riposte')) { r.rip = 3 + Math.round(h.lvl * 1.3); mob.hp = Math.max(0, mob.hp - r.rip); r.text += `. Ответный удар: ${r.rip}` } }
  if (ok && r.dmg && !mob.dummy && !mob.soft) { const th = Math.min(mob.hp, thorns(h, avgHit(h))); if (th) { r.rip = th; r.thorn = 1; mob.hp -= th; r.text += `. Ёж колет в ответ: ${th}` } }
  // особый приём срабатывает примерно через раз
  const fx = MOBS[mob.kind].fx; if (ok && fx && !(fx === 'burn' && h.race === 'ash') && (crit || rand() < .5)) { if (fx === 'leech') { const n = Math.min(mob.max - mob.hp, Math.ceil(r.dmg * .6)); mob.hp += n; r.leech = n; if (n) r.text += `, выпивает ${n} здоровья` } else { st[fx === 'burn' ? 'fire' : fx] = fx === 'chill' ? 2 : 3; r.fx = fx; r.text += `. ${{ poison: 'Вас отравили', burn: 'Плащ загорелся', chill: 'Холод сковал руки' }[fx]}` } }
  st.open = 0; st.weak = 0; st.heavy = 0; if (st.slow > 0) st.slow--; if (st.stealth > 0) st.stealth--; st.turn = (st.turn || 0) + 1
  if ((mob.boss || mob.elite) && st.turn % 3 === 2) { st.heavy = 1; r.text += `. ${mob.name} ${MOBS[mob.kind].heavy}!` }
  return r
}
// яд, огонь и холод на герое: вызывается в начале его хода
export function heroTick(h, st) { let dmg = 0; if (st.chill > 0) st.chill--; for (const k of ['poison', 'fire']) if (st[k] > 0) { st[k]--; dmg += Math.max(1, Math.round(1 + h.lvl * .55)) } h.hp = Math.max(1, h.hp - dmg); return dmg }
export const burnTick = (h, mob, st) => {
  const dot = 1 + (mods(h).dot || 0) / 100; let n = 0
  if (st.burn) { st.burn--; n += Math.max(1, Math.round((2 + h.lvl * .9) * (has(h, 'pyro') ? 2 : 1) * dot)) } if (st.bleed) { st.bleed--; n += Math.max(2, Math.round((2 + h.lvl) * dot)) } if (st.venom) { st.venom--; n += Math.max(1, Math.round((2 + h.lvl * .9) * dot)) }
  if (mob.soft && n) n = Math.max(1, Math.round(n * mob.soft * 1.3)); mob.hp = Math.max(0, mob.hp - n); return n
}

// Какую версию героя считать верной при встрече двух копий
export function newer(a, b) {
  if (!a || !b) return a || b
  if (a.id !== b.id) return null
  return a.rev !== b.rev ? (a.rev > b.rev ? a : b) : (a.savedAt >= b.savedAt ? a : b)
}
export function validHero(h) { return !!(h && h.v === 1 && typeof h.name === 'string' && RACES[h.race] && CLASSES[h.cls] && h.st && h.eq && Array.isArray(h.inv) && h.pots && h.quests) }

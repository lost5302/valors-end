import { RELICS } from './relics.js'
import { ARMS3 } from './arms3_list.js'
import { ARMS4 } from './arms4_list.js'
// оружие третьей и четвёртой земли вместе: для поиска по номеру
const ARMSX = { ...ARMS3, ...ARMS4 }
// Каталог оружия первой земли: вид (по нему считается урон и кто может носить), название, род, откуда чаще: 0 простое, 1 обычное, 2 хорошее
const A = (kind, name, g, q = 1, mag = 0) => ({ kind, name, g, q, mag }), M = (name, g, q = 1) => A('staff', name, g, q, 1)
export const ARMS_LIST = {
  w_branch: A('sword', 'ветка', 'f', 0), w_wood: A('sword', 'деревянный меч', 'm', 0), w_rust: A('sword', 'ржавый меч', 'm', 0), w_knife: A('dagger', 'нож', 'm'), w_stone: A('dagger', 'каменный нож', 'm', 0), w_short: A('sword', 'короткий меч', 'm', 2),
  w_sickle: A('dagger', 'серп', 'm'), w_axe: A('axe', 'топор', 'm', 2), w_hammer: A('mace', 'молот', 'm', 2), w_fork: A('axe', 'вилы', 'p'), w_club: A('mace', 'дубина с гвоздями', 'f'), w_sling: A('bow', 'рогатка', 'f', 0),
  w_bow: A('bow', 'лук', 'm', 2), w_spear: A('axe', 'копьё', 'n'), w_shovel: A('axe', 'лопата', 'f', 0), w_hoe: A('axe', 'мотыга', 'f', 0), w_pick: A('axe', 'кирка', 'f'), w_pin: A('mace', 'скалка', 'f', 0),
  w_pan: A('mace', 'сковорода', 'f'), w_torch: A('mace', 'факел', 'm'), w_bone: A('sword', 'кость', 'f', 0), w_broom: A('mace', 'метла', 'f', 0), w_oar: A('mace', 'весло', 'n', 0), w_orb: A('mace', 'жезл с бусиной', 'm', 2),
  w_rod: A('sword', 'боевая удочка', 'f'), w_poker: A('sword', 'кочерга', 'f'), w_cleaver: A('dagger', 'тесак', 'm', 2), w_flail: A('mace', 'цеп', 'm'), w_saw: A('sword', 'пила', 'f'), w_warmer: A('mace', 'грелка на ручке', 'f'),
  w_crook: M('посох с клевером', 'm', 0), w_quartz: M('кварцевый посох', 'm', 2), w_root: M('посох из корня', 'm'), w_candles: M('посох-подсвечник', 'm'), w_lantern: M('посох с фонарём', 'm'), w_skull: M('посох с черепом', 'm', 2),
  w_slime: M('посох со слизнем', 'm'), w_web: M('паутинный посох', 'm'), w_shroom: M('грибной посох', 'm'), w_bells: M('посох с колокольцами', 'm'), w_feathers: M('перьевой посох', 'm'), w_antler: M('посох с рогами', 'm', 2),
  w_rings: M('посох с кольцами', 'm'), w_geode: M('аметистовый посох', 'm', 2), w_twig: M('волшебная палочка', 'f', 0), w_hand: M('костяная рука', 'f', 2), w_quill: M('перо', 'n', 0), w_coil: M('жезл со спиралью', 'm'),
  w_tuner: M('камертон', 'm', 0), w_thorn: M('терновая палочка', 'f'), w_book: M('гримуар', 'm', 2), w_scroll: M('свиток', 'm', 0), w_ball: M('хрустальный шар', 'm', 2), w_candle: M('свеча', 'f', 0),
  w_rune: M('камень с руной', 'm'), w_flask: M('колба', 'f', 0), w_doll: M('соломенная кукла', 'f'), w_mirror: M('зеркало', 'n'), w_censer: M('кадило', 'n', 2), w_kris: M('волнистый клинок', 'm', 2),
}
export const KINDS = ['sword', 'axe', 'dagger', 'staff', 'mace', 'bow']
// главный рисунок вида: значки умений, вывески, оружие старых записей
export const FACE = { sword: 'w_short', axe: 'w_axe', dagger: 'w_knife', staff: 'w_crook', mace: 'w_hammer', bow: 'w_bow' }
// какого вида это оружие; у катаны и прочего вид совпадает с названием
export const kindOf = icon => ARMS_LIST[icon]?.kind || ARMSX[icon]?.kind || RELICS[icon]?.kind || icon
export const isArm = icon => Object.hasOwn(ARMS_LIST, icon) || Object.hasOwn(ARMSX, icon) || Object.hasOwn(RELICS, icon) || KINDS.includes(icon) || icon === 'katana'
const byKind = Object.fromEntries(KINDS.map(k => [k, Object.keys(ARMS_LIST).filter(i => ARMS_LIST[i].kind === k)]))
const ODDS = [[5, 2, .6, .5, 1], [2.5, 3, 1.5, 1, 1], [.6, 2, 3.5, 4, 2]]
// случайный предмет нужного вида: чем реже вещь, тем чаще попадаются красивые
export function pickArm(kind, rar, rand) { const l = byKind[kind], w = l.map(i => ODDS[ARMS_LIST[i].q][rar]); let r = rand() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) < 0) return l[i]; return l[l.length - 1] }
// вещи из старых сохранений получают новый рисунок, а имя и силу сохраняют
const OLD = { sword: ['w_short', 'w_rust', 'w_wood'], axe: ['w_axe', 'w_pick'], dagger: ['w_knife', 'w_cleaver', 'w_stone'], mace: ['w_hammer', 'w_club', 'w_orb', 'w_flail'], bow: ['w_bow'], staff: Object.keys(ARMS_LIST).filter(i => i.startsWith('w_') && ARMS_LIST[i].mag && /посох/.test(ARMS_LIST[i].name)) }
export function modern(it, cls) {
  if (!it || !KINDS.includes(it.icon)) return false; if (/ржав/i.test(it.name) && it.icon === 'sword') { it.icon = 'w_rust'; return true }
  let n = 0; for (const c of String(it.id || it.name)) n = (n * 31 + c.charCodeAt(0)) >>> 0; const l = OLD[it.icon]; it.icon = cls === 'mage' && it.icon === 'dagger' ? 'w_kris' : l[n % l.length]; return true
}
export const WEAPS = [...Object.keys(ARMS_LIST), 'katana', ...Object.keys(RELICS)]

// ─── Оружие Сада Сброшенных Кож: по 50 видов на род. Выпадает вид, которого у героя ещё нет, пока такие остаются ───
export { ARMS3, ARMS4, ARMSX }
const byKind4 = Object.fromEntries(KINDS.map(k => [k, Object.keys(ARMS4).filter(i => ARMS4[i].kind === k)]))
// море: чего у героя ещё нет, то и попадается чаще
export function pickArm4(kind, rar, rand, have = []) { const all = byKind4[kind], fresh = all.filter(i => !have.includes(i)), l = fresh.length ? fresh : all, w = l.map(i => ODDS[ARMS4[i].q][rar]); let r = rand() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) < 0) return l[i]; return l.at(-1) }
const byKind3 = Object.fromEntries(KINDS.map(k => [k, Object.keys(ARMS3).filter(i => ARMS3[i].kind === k)]))
export function pickArm3(kind, rar, rand, have = []) { const all = byKind3[kind], fresh = all.filter(i => !have.includes(i)), l = fresh.length ? fresh : all, w = l.map(i => ODDS[ARMS3[i].q][rar]); let r = rand() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) < 0) return l[i]; return l[l.length - 1] }

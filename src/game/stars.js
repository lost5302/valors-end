// Звёздное небо прокачки: одна сеть на всех. Каждый класс начинает в своём созвездии, но может дойти до чужих.
// Умения чужого класса закрыты навсегда, остальные звёзды доступны всем.
import { byId as SK } from './skills.js'
export const MOD = { str: ['Сила', 1], dex: ['Ловкость', 1], con: ['Выносливость', 1], int: ['Интеллект', 1], wis: ['Мудрость', 1], cha: ['Харизма', 1], hp: ['Здоровье', 4], mp: ['Мана', 3], ac: ['Броня', 1], hit: ['Попадание', 1], dmg: ['Весь урон', 2, '%'], melee: ['Урон в ближнем бою', 3, '%'], spell: ['Урон чарами', 3, '%'], bow: ['Урон выстрелами', 3, '%'], critd: ['Урон критов', 7, '%'], crit: ['Порог крита', -1], heal: ['Лечение', 6, '%'], mpr: ['Мана каждый ход', 1], regen: ['Здоровье каждый ход', 1], ward: ['Щит в начале боя', 4], evade: ['Врагам труднее попасть на', 1], dot: ['Урон ядом, огнём и кровью', 8, '%'], stun: ['Шанс оглушить', 5, '%'], gold: ['Золото с врагов', 8, '%'], boss: ['Урон по боссам и вожакам', 5, '%'], low: ['Урон по раненым врагам', 6, '%'], first: ['Первый удар в бою', 10, '%'], cost: ['Приёмы дешевле на', 1] }
export const modText = m => Object.entries(m).map(([k, v]) => { const [n, , u = ''] = MOD[k]; return k === 'evade' ? `Врагам ${v > 0 ? 'труднее' : 'легче'} попасть на ${Math.abs(v)}` : k === 'cost' ? `Приёмы дешевле на ${v} ${v > 1 ? 'маны' : 'ману'}` : k === 'crit' ? `Крит выпадает с ${20 - v} вместо 20` : `${n} ${v > 0 ? '+' : '−'}${Math.abs(v)}${u}` })
const N = (x, y, name, mods, o) => ({ x, y, name, mods, kind: 'big', ...o }), AB = (x, y, id) => ({ x, y, kind: 'art', id }), KEY = (x, y, name, mods, text) => ({ x, y, name, mods, text, kind: 'key' })
const m = (l) => l.flatMap(p => [p, p.map(([x, y]) => [-x, y])])
// lines — линии созвездия (точки становятся звёздами), art — толстый силуэт рисунка за звёздами
const SIGNS = {
  warrior: { title: 'Клинок', col: '#ff9a6a', small: ['str', 'hp', 'melee', 'con', 'critd', 'str', 'melee', 'ward'], side: [[50, 68], [-56, 66]],
    lines: [[[0, 0], [0, 12], [0, 24], [0, 36]], ...m([[[0, 36], [14, 38], [28, 36], [42, 40]], [[0, 36], [9, 50], [10, 64], [10, 78], [8, 92], [0, 108]], [[10, 64], [0, 70]]]), [[42, 40], [52, 52], [50, 68], [38, 78], [28, 68], [26, 54], [28, 36]], [[-42, 40], [-54, 50], [-56, 66], [-44, 74], [-30, 54], [-28, 36]]],
    art: [[[0, 0], [0, 36]], [[-42, 40], [0, 36], [42, 40]], [[0, 36], [-9, 50], [-10, 80], [0, 108], [10, 80], [9, 50], [0, 36]], [[26, 40], [52, 50], [50, 68], [38, 78], [28, 68], [26, 40]]],
    big: [N(0, 36, 'Крепкая хватка', { melee: 6, hit: 1 }), N(42, 40, 'Плечо к плечу', { ac: 1, hp: 10 }), N(-42, 40, 'Горячая кровь', { str: 2, critd: 12 }), N(0, 70, 'Закалённая сталь', { melee: 10 }), N(50, 68, 'Щит деда', { ac: 1, ward: 12 }), N(-44, 74, 'Добивающий', { low: 18, str: 1 }), N(28, 68, 'Несгибаемый', { con: 2, hp: 14 }), N(0, 108, 'Остриё доблести', { melee: 12, boss: 12 })],
    leaf: [[[0, 24], AB(16, 22, 'feint')], [[52, 52], AB(66, 48, 'bash')], [[-54, 50], AB(-69, 45, 'cry')], [[38, 78], AB(41, 94, 'iron')], [[10, 78], AB(25, 90, 'quake')], [[-8, 92], AB(-25, 99, 'whirl')], [[0, 108], KEY(0, 125, 'Титан', { melee: 35, evade: -3 }, 'Бьёте как таран, но уворачиваться некогда.')]] },
  ranger: { title: 'Лук', col: '#8fe08a', small: ['dex', 'bow', 'critd', 'dex', 'hp', 'bow', 'first', 'gold'], side: [[46, 90], [-46, 90]],
    lines: [[[0, 0], [0, 12], [0, 24], [0, 40], [0, 56], [0, 74], [0, 90], [0, 106]], ...m([[[0, 24], [17, 26], [34, 28], [50, 30]], [[50, 30], [44, 46], [30, 60], [12, 70], [0, 74]], [[30, 60], [38, 76], [46, 90], [28, 100], [10, 96], [0, 106]]])],
    art: [[[-50, 30], [-44, 46], [-30, 60], [0, 74], [30, 60], [44, 46], [50, 30]], [[-50, 30], [0, 24], [50, 30]], [[0, 0], [0, 106]], [[-10, 94], [0, 108], [10, 94]]],
    big: [N(0, 24, 'Ровное дыхание', { bow: 6, hit: 1 }), N(50, 30, 'Тугая тетива', { bow: 10 }), N(-50, 30, 'Лёгкий шаг', { evade: 1, dex: 1 }), N(0, 56, 'Глаз филина', { critd: 18 }), N(0, 74, 'Меткость предков', { crit: 1 }), N(30, 60, 'Охота на крупное', { boss: 14 }), N(-30, 60, 'Ядовитые травы', { dot: 25 }), N(46, 90, 'Первая стрела', { first: 30 }), N(-46, 90, 'Дитя леса', { dex: 2, regen: 1 }), N(0, 106, 'Сердце охотника', { bow: 14, critd: 14 })],
    leaf: [[[0, 12], AB(14, 8, 'quick')], [[0, 12], AB(-14, 8, 'legs')], [[-50, 30], AB(-64, 22, 'venomarrow')], [[50, 30], AB(64, 22, 'firearrow')], [[-46, 90], AB(-60, 98, 'camo')], [[46, 90], AB(60, 98, 'hunt')], [[28, 100], AB(34, 115, 'rain')], [[0, 106], KEY(0, 124, 'Одна стрела', { first: 110, bow: -10 }, 'Первый выстрел решает всё. Остальные слабее.')]] },
  rogue: { title: 'Змея и кинжалы', col: '#c98aff', small: ['dex', 'critd', 'melee', 'dot', 'dex', 'hp', 'low', 'gold'], side: [[46, 84], [-30, 72]],
    lines: [[[0, 0], [0, 12], [10, 22], [20, 32], [14, 44], [0, 50], [-14, 56], [-20, 68], [-12, 80], [0, 86], [14, 92], [20, 104], [8, 114]], [[0, 12], [-16, 20], [-30, 30], [-30, 42], [-30, 58], [-30, 72], [-30, 88]], [[-44, 46], [-30, 42], [-18, 44]], [[-30, 72], [-20, 68]], [[20, 32], [34, 36], [46, 30]], [[34, 36], [46, 43], [38, 52], [42, 68], [46, 84], [34, 96], [20, 104]]],
    art: [[[0, 0], [0, 12], [20, 32], [14, 44], [-14, 56], [-20, 68], [-12, 80], [14, 92], [20, 104], [8, 114]], [[-30, 24], [-30, 90]], [[-44, 44], [-18, 44]], [[46, 30], [38, 52], [46, 86]]],
    big: [N(20, 32, 'Ловкие пальцы', { gold: 25, dex: 1 }), N(-30, 42, 'Острая заточка', { melee: 8, hit: 1 }), N(0, 50, 'Змеиная кровь', { dot: 25 }), N(46, 43, 'Тень на стене', { evade: 1, first: 15 }), N(-20, 68, 'Холодный расчёт', { crit: 1 }), N(-30, 88, 'Удар милосердия', { low: 22 }), N(46, 84, 'Танцор', { evade: 1, dex: 1 }), N(0, 86, 'Двойное жало', { critd: 24 }), N(20, 104, 'Охотник за головами', { boss: 14, gold: 15 }), N(8, 114, 'Глаз змеи', { critd: 18, melee: 8 })],
    leaf: [[[10, 22], AB(24, 17, 'sand')], [[46, 30], AB(60, 26, 'throw')], [[-44, 46], AB(-59, 49, 'viper')], [[-30, 88], AB(-34, 104, 'vanish')], [[46, 84], AB(61, 90, 'rupture')], [[8, 114], AB(-7, 121, 'death')], [[20, 104], KEY(36, 114, 'Стеклянный клинок', { crit: 2, critd: 25, hp: -22 }, 'Криты сыплются один за другим, но здоровья меньше.')]] },
  priest: { title: 'Солнце', col: '#ffe08a', small: ['wis', 'heal', 'hp', 'spell', 'wis', 'ward', 'mp', 'melee'], side: [[57, 62], [-57, 62]],
    lines: [[[0, 0], [0, 12], [0, 24], [0, 36]], [[0, 36], [18, 44], [26, 62], [18, 80], [0, 88], [-18, 80], [-26, 62], [-18, 44], [0, 36]], [[0, 36], [0, 49], [0, 62], [0, 75], [0, 88], [0, 104]], [[-26, 62], [-13, 62], [0, 62], [13, 62], [26, 62]], ...m([[[18, 44], [32, 36], [45, 28]], [[26, 62], [42, 62], [57, 62]], [[18, 80], [31, 90], [43, 100]]])],
    art: [[[0, 0], [0, 36]], [[0, 36], [18, 44], [26, 62], [18, 80], [0, 88], [-18, 80], [-26, 62], [-18, 44], [0, 36]], [[18, 44], [45, 28]], [[-18, 44], [-45, 28]], [[26, 62], [57, 62]], [[-26, 62], [-57, 62]], [[18, 80], [43, 100]], [[-18, 80], [-43, 100]], [[0, 88], [0, 110]]],
    big: [N(0, 36, 'Утренняя молитва', { heal: 15, wis: 1 }), N(45, 28, 'Твёрдая рука', { melee: 8, hit: 1 }), N(-45, 28, 'Милосердие', { heal: 25 }), N(0, 62, 'Сердце солнца', { spell: 10, regen: 1 }), N(57, 62, 'Оплот', { ac: 1, ward: 14 }), N(-57, 62, 'Покой', { mpr: 1, mp: 6 }), N(43, 100, 'Жаркий полдень', { dot: 25, spell: 6 }), N(-43, 100, 'Суд праведных', { boss: 14, stun: 5 }), N(0, 88, 'Свет без тени', { wis: 2, spell: 6 }), N(0, 104, 'Благодать', { hp: 16, heal: 12 })],
    leaf: [[[32, 36], AB(38, 47, 'heavy')], [[-32, 36], AB(-38, 47, 'heal')], [[-57, 62], AB(-62, 47, 'piety')], [[57, 62], AB(62, 47, 'faith')], [[43, 100], AB(55, 109, 'sunfire')], [[-43, 100], AB(-55, 109, 'judge')], [[0, 104], KEY(0, 121, 'Мученик', { heal: 70, regen: 3, dmg: -15 }, 'Вас почти невозможно добить, но бьёте вы мягче.')]] },
  mage: { title: 'Пламя', col: '#7fc8ff', small: ['int', 'mp', 'spell', 'int', 'dot', 'spell', 'ward', 'critd'], side: [[50, 76], [-50, 76]],
    lines: [[[0, 0], [0, 12], [0, 24], [0, 36]], ...m([[[0, 36], [16, 44], [26, 58], [26, 74], [14, 88], [0, 104]], [[0, 36], [8, 54], [4, 68], [0, 80]], [[26, 58], [42, 52], [54, 62], [50, 76], [38, 74], [42, 52]]]), [[0, 80], [0, 104]]],
    art: [[[0, 0], [0, 36]], [[0, 36], [16, 44], [26, 58], [26, 74], [14, 88], [0, 108], [-14, 88], [-26, 74], [-26, 58], [-16, 44], [0, 36]], [[0, 40], [8, 54], [0, 82], [-8, 54], [0, 40]], [[42, 52], [54, 62], [50, 76], [38, 74], [42, 52]], [[-42, 52], [-54, 62], [-50, 76], [-38, 74], [-42, 52]]],
    big: [N(0, 36, 'Чистый разум', { spell: 6, mp: 6 }), N(26, 58, 'Знак холода', { spell: 8, ward: 8 }), N(-26, 58, 'Знак огня', { dot: 28 }), N(0, 80, 'Вечный огонь', { spell: 12 }), N(50, 76, 'Глубокий вдох', { mpr: 1, mp: 6 }), N(-50, 76, 'Нить судьбы', { crit: 1 }), N(14, 88, 'Экономные жесты', { cost: 1 }), N(-14, 88, 'Мощь слова', { int: 2, critd: 12 }), N(54, 62, 'Снежная шуба', { ac: 1, hp: 8 }), N(-54, 62, 'Предвидение', { evade: 1, hit: 1 }), N(0, 104, 'Архимаг', { spell: 14, boss: 10 })],
    leaf: [[[0, 24], AB(15, 21, 'arc')], [[-54, 62], AB(-68, 58, 'missile')], [[54, 62], AB(68, 58, 'icearmor')], [[-50, 76], AB(-61, 88, 'cage')], [[50, 76], AB(61, 88, 'siphon')], [[14, 88], AB(28, 99, 'storm')], [[0, 104], KEY(0, 121, 'Кровавая магия', { spell: 22, cost: 2, hp: -18 }, 'Чары берут силу из крови: дешевле и злее.')]] },
}
export const ORDER = ['warrior', 'ranger', 'rogue', 'priest', 'mage']
const U = 6.4, R0 = 330, nodes = new Map(), edges = new Map()
const K = (x, y) => Math.round(x) + ',' + Math.round(y)
export const angle = i => (-90 + i * 72) * Math.PI / 180
const place = (i, x, y) => { const a = angle(i), r = R0 + y * U, s = x * U; return [Math.cos(a) * r - Math.sin(a) * s, Math.sin(a) * r + Math.cos(a) * s] }
const link = (a, b) => { const k = a < b ? a + '|' + b : b + '|' + a; if (a !== b) edges.set(k, [a, b]) }
const add = (id, x, y, o) => { if (!nodes.has(id)) nodes.set(id, { id, x, y, ...o }); return id }
const small = (k, n = 1) => ({ kind: 'small', name: 'Малая звезда', mods: { [k]: MOD[k][1] * n } })
export const ART = []
ORDER.forEach((c, i) => {
  const S = SIGNS[c], at = (x, y) => place(i, x, y), id = (x, y) => c[0] + c[1] + K(x, y), big = new Map(S.big.map(b => [K(b.x, b.y), b])); let n = 0
  const pt = ([x, y]) => { const q = id(x, y); if (nodes.has(q)) return q; const b = big.get(K(x, y)), P = at(x, y); return add(q, P[0], P[1], { cls: c, ...(x === 0 && y === 0 ? { kind: 'start', name: S.title, mods: {} } : b ? { kind: 'big', name: b.name, mods: b.mods } : small(S.small[n++ % S.small.length])) }) }
  for (const l of S.lines) for (let j = 0; j < l.length; j++) { const q = pt(l[j]); if (j) link(pt(l[j - 1]), q) }
  for (const [from, o] of S.leaf) { const P = at(o.x, o.y), q = o.kind === 'art' ? 'a:' + c + ':' + o.id : 'k:' + c; add(q, P[0], P[1], o.kind === 'art' ? { kind: 'art', cls: c, skill: o.id, name: SK[c][o.id].name, mods: {} } : { kind: 'key', cls: c, name: o.name, mods: o.mods, text: o.text }); link(id(...from), q) }
  ART.push({ cls: c, col: S.col, title: S.title, lines: S.art.map(l => l.map(([x, y]) => at(x, y))), label: at(0, 141) })
})
// мосты между созвездиями
const BRIDGE = [['Вольный стрелок', { dmg: 8, hit: 1 }], ['Лесной разбойник', { evade: 1, critd: 12 }], ['Искупление', { heal: 12, dmg: 6 }], ['Звездочёт', { mpr: 1, spell: 8 }], ['Боевой маг', { dmg: 8, ward: 8 }]], MIX = ['hp', 'dmg', 'con', 'critd', 'mp', 'dmg']
ORDER.forEach((c, i) => {
  const d = ORDER[(i + 1) % 5], A = SIGNS[c].side[0], B = SIGNS[d].side[1], a = place(i, ...A), b = place((i + 1) % 5, ...B), ra = Math.hypot(...a), rb = Math.hypot(...b), ta = Math.atan2(a[1], a[0]); let tb = Math.atan2(b[1], b[0]); while (tb < ta) tb += Math.PI * 2
  let prev = c[0] + c[1] + K(...A); for (let j = 1; j < 6; j++) { const k = j / 6, t = ta + (tb - ta) * k, r = ra + (rb - ra) * k + Math.sin(k * Math.PI) * 46, q = `b${i}${j}`; add(q, Math.cos(t) * r, Math.sin(t) * r, j === 3 ? { kind: 'big', name: BRIDGE[i][0], mods: BRIDGE[i][1] } : small(MIX[(i * 2 + j) % 6])); link(prev, q); prev = q } link(prev, d[0] + d[1] + K(...B))
})
// внутреннее кольцо и Пустой трон
const RING = ['hp', 'dmg', 'mp', 'con', 'dmg', 'ac', 'hp', 'critd', 'mp', 'con', 'dmg', 'hp', 'gold', 'dmg', 'mp']
for (let i = 0; i < 15; i++) { const t = (-90 + i * 24) * Math.PI / 180; add('r' + i, Math.cos(t) * 178, Math.sin(t) * 178, i % 3 === 1 ? { kind: 'big', name: ['Скиталец', 'Везунчик', 'Выносливый', 'Мудрец дорог', 'Крепкий орешек'][(i - 1) / 3], mods: [{ dmg: 6, hp: 6 }, { gold: 30, critd: 8 }, { hp: 16 }, { mp: 8, mpr: 1 }, { ac: 1 }][(i - 1) / 3] } : RING[i] === 'ac' ? small('ward', 2) : small(RING[i])) } for (let i = 0; i < 15; i++) link('r' + i, 'r' + (i + 1) % 15)
ORDER.forEach((c, i) => { const t = angle(i); add('i' + i, Math.cos(t) * 254, Math.sin(t) * 254, small('hp')); link('i' + i, c[0] + c[1] + '0,0'); link('i' + i, 'r' + i * 3); add('c' + i, Math.cos(t) * 92, Math.sin(t) * 92, small('dmg')); link('c' + i, 'r' + i * 3); link('c' + i, 'throne') })
add('throne', 0, 0, { kind: 'key', name: 'Пустой трон', mods: { dmg: 12, hp: 15, mp: 8, hit: 1 }, text: 'Он ждёт того, кто дойдёт.' })
export const NODES = nodes, EDGES = [...edges.values()], NEAR = new Map([...nodes.keys()].map(k => [k, []]))
for (const [a, b] of EDGES) { NEAR.get(a).push(b); NEAR.get(b).push(a) }
export const home = cls => cls[0] + cls[1] + '0,0'
export const starSkill = id => { const n = nodes.get(id); return n?.kind === 'art' ? n.cls + ':' + n.skill : null }
// ─── Очки: одно сразу, по два за уровень, по одному за каждого впервые побеждённого босса и вожака ───
export const total = h => 1 + (h.lvl - 1) * 2 + (h.felled?.length || 0)
export const spent = h => (h.tree || []).filter(id => nodes.has(id)).length
export const left = h => Math.max(0, total(h) - spent(h))
export const lit = (h, id) => id === home(h.cls) || !!h.tree?.includes(id)
export const foreign = (h, n) => n.kind === 'art' && n.cls !== h.cls
export const open = (h, id) => { const n = nodes.get(id); return !!n && !lit(h, id) && n.kind !== 'start' && !foreign(h, n) && NEAR.get(id).some(q => lit(h, q)) }
export function light(h, id) { if (!left(h) || !open(h, id)) return false; (h.tree ||= []).push(id); return true }
export const resetCost = h => 20 + h.lvl * 15
// кратчайший путь до звезды: сколько ещё очков нужно
export function path(h, id) { const n = nodes.get(id); if (!n || lit(h, id) || foreign(h, n) || n.kind === 'start') return []; const prev = new Map([[id, null]]), q = [id]; for (const k of q) for (const x of NEAR.get(k)) { if (prev.has(x)) continue; const N2 = nodes.get(x); if (lit(h, x)) { const r = []; for (let y = k; y !== null; y = prev.get(y)) r.push(y); return r } if (foreign(h, N2) || N2.kind === 'start') continue; prev.set(x, k); q.push(x) } return [] }
const cache = new WeakMap()
export function mods(h) { const t = h.tree || [], c = cache.get(h); if (c && c.n === t.length && c.l === t[t.length - 1]) return c.m; const r = {}; for (const id of t) for (const [k, v] of Object.entries(nodes.get(id)?.mods || {})) r[k] = (r[k] || 0) + v; cache.set(h, { n: t.length, l: t[t.length - 1], m: r }); return r }

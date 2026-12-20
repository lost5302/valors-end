// Своя деревня: земля, дома, украшения, тропинки, армия и вылазки. Чистая логика без экрана, всё хранится в hero.vil
import * as R from './rules.js'
import { LOOT } from './loot.js'
export const NEED = { lvl: 20, bosses: 10, gold: 30000 }
export const HX = 22, HZ = 17 // половины участка в метрах
const I = (id, tab, name, cost, w, d, o) => ({ id, tab, name, cost, w, d, ...o })
export const TABS = { home: 'Дома', army: 'Войско', green: 'Природа', deco: 'Украшения', path: 'Тропинки' }
export const ITEMS = [
  I('hut', 'home', 'Мазанка', 800, 4, 4, { beds: 2 }), I('izba', 'home', 'Изба', 1400, 5, 4, { beds: 3 }), I('orchut', 'home', 'Орочий шатёр', 1900, 5, 5, { beds: 4 }), I('stone', 'home', 'Каменный дом', 2600, 6, 5, { beds: 5 }), I('frame', 'home', 'Фахверковый дом', 3300, 5, 5, { beds: 6 }),
  I('elf', 'home', 'Эльфийский дом', 4200, 5, 5, { beds: 7, hall: 2 }), I('dwarf', 'home', 'Дварфийский чертог', 4800, 6, 5, { beds: 8, hall: 2 }), I('tower', 'home', 'Сторожевая башня', 5500, 4, 4, { beds: 9, hall: 2 }), I('manor', 'home', 'Усадьба купца', 9000, 9, 6, { beds: 14, hall: 3 }),
  I('barracks', 'army', 'Казарма', 2000, 8, 6, { one: 1, note: 'Ополченцы и копейщики, отправка на вылазки' }), I('range', 'army', 'Стрельбище', 2500, 8, 4, { one: 1, note: 'Учит лучников' }), I('forge', 'army', 'Кузница', 3000, 7, 5, { one: 1, note: 'Делает всю армию сильнее' }), I('infirm', 'army', 'Лазарет', 2500, 6, 5, { one: 1, note: 'Раненые встают в строй втрое быстрее' }), I('stable', 'army', 'Конюшня', 4500, 8, 5, { one: 1, hall: 2, note: 'Учит всадников: они увозят больше добычи' }), I('magetower', 'army', 'Башня чародея', 7000, 5, 5, { one: 1, hall: 2, note: 'Учит боевых магов' }),
  I('pine', 'green', 'Ель', 60, 1, 1), I('oak', 'green', 'Дуб', 90, 1, 1), I('birch', 'green', 'Берёза', 80, 1, 1), I('apple', 'green', 'Яблоня', 140, 1, 1), I('sakura', 'green', 'Сакура', 400, 1, 1), I('bush', 'green', 'Куст с ягодами', 40, 1, 1), I('bedred', 'green', 'Алая клумба', 120, 2, 2), I('bedblue', 'green', 'Синяя клумба', 120, 2, 2), I('bedmix', 'green', 'Пёстрая клумба', 150, 2, 2), I('rock', 'green', 'Валун', 30, 1, 1), I('pond', 'green', 'Пруд с кувшинками', 900, 4, 3), I('hay', 'green', 'Стог сена', 70, 2, 2),
  I('lamp', 'deco', 'Фонарь', 150, 1, 1), I('torch', 'deco', 'Факел', 80, 1, 1), I('campfire', 'deco', 'Костёр', 120, 1, 1), I('bench', 'deco', 'Скамья', 100, 2, 1), I('fence', 'deco', 'Плетень', 40, 2, 1), I('wall', 'deco', 'Каменная стена', 120, 2, 1), I('arch', 'deco', 'Цветочная арка', 1500, 4, 1, { walk: 1 }), I('well', 'deco', 'Колодец', 500, 2, 2), I('stall', 'deco', 'Торговый прилавок', 450, 3, 2), I('cart', 'deco', 'Телега с урожаем', 350, 3, 2), I('barrel', 'deco', 'Бочка', 30, 1, 1), I('scare', 'deco', 'Пугало', 90, 1, 1), I('flag', 'deco', 'Алое знамя', 250, 1, 1), I('flagb', 'deco', 'Синее знамя', 250, 1, 1), I('fountain', 'deco', 'Фонтан', 2500, 4, 4), I('statue', 'deco', 'Статуя героя', 5000, 2, 2, { hall: 2 }), I('obelisk', 'deco', 'Рунный обелиск', 8000, 2, 2, { hall: 3 }),
]
export const PATHS = [{ id: 'dirt', name: 'Утоптанная земля', cost: 2 }, { id: 'gravel', name: 'Галька', cost: 4 }, { id: 'plank', name: 'Доски', cost: 6 }, { id: 'stone', name: 'Брусчатка', cost: 8 }, { id: 'brick', name: 'Красный кирпич', cost: 10 }, { id: 'flower', name: 'Цветочная тропа', cost: 12 }, { id: 'moon', name: 'Лунный камень', cost: 25 }]
export const item = id => BY[id]
const BY = Object.fromEntries(ITEMS.map(i => [i.id, i])); BY.hall = I('hall', 'hall', 'Ратуша', 0, 10, 6)
export const HALL = [null, { cap: 45, beds: 6, teams: 1 }, { cap: 90, beds: 12, teams: 2, cost: 8000 }, { cap: 140, beds: 20, teams: 3, cost: 22000 }]

// ─── Армия ───
export const UNITS = {
  militia: { name: 'Ополченец', many: 'ополченцы', cost: 40, time: 60, pw: 1, need: 'barracks', cls: 'warrior', w: 'mace' }, spear: { name: 'Копейщик', many: 'копейщики', cost: 100, time: 120, pw: 2, need: 'barracks', cls: 'warrior', w: 'spear' }, archer: { name: 'Лучник', many: 'лучники', cost: 170, time: 180, pw: 3, need: 'range', cls: 'ranger', w: 'bow' },
  rider: { name: 'Всадник', many: 'всадники', cost: 340, time: 360, pw: 5, need: 'stable', cls: 'warrior', w: 'axe', carry: 1 }, knight: { name: 'Рыцарь', many: 'рыцари', cost: 600, time: 600, pw: 8, need: 'forge', hall: 2, cls: 'warrior', w: 'sword' }, mage: { name: 'Боевой маг', many: 'боевые маги', cost: 800, time: 720, pw: 10, need: 'magetower', cls: 'mage', w: 'staff' },
}
// need — сила, при которой вылазка проходит ровно
export const RAIDS = [
  { id: 'slime', name: 'Слизневая заводь', min: 10, need: 5, gold: 150, it: .25, luck: 0, ico: 'slime', text: 'Тихо, мокро, иногда блестит' }, { id: 'goblin', name: 'Гоблинский обоз', min: 30, need: 16, gold: 480, it: .5, luck: 4, ico: 'goblin', text: 'Телеги скрипят, охрана спит' }, { id: 'spider', name: 'Паучий грот', min: 60, need: 40, gold: 1000, it: .9, luck: 8, ico: 'spider', text: 'Под паутиной лежат те, кто не дошёл. И их вещи' },
  { id: 'orc', name: 'Орочья застава', min: 120, need: 90, gold: 2200, it: 1.3, luck: 12, ico: 'orc', text: 'Сборщики дани Царя. Вернём награбленное' }, { id: 'temple', name: 'Затонувший храм', min: 240, need: 190, gold: 4400, it: 1.9, luck: 18, ico: 'drowned', text: 'Алтарь под водой, золото под алтарём' }, { id: 'dragon', name: 'Драконьи холмы', min: 480, need: 380, gold: 9000, it: 2.6, luck: 26, ico: 'hound', text: 'Дракона никто не видел. Костры видели' }, { id: 'tsar', name: 'Казна Царя Еревана', min: 720, need: 700, gold: 17000, it: 3.4, luck: 36, ico: 'warlord', text: 'Обоз с данью идёт в столицу раз в полдня' },
]
export const raidBy = id => RAIDS.find(r => r.id === id)
const HEAL = 30 * 60e3, sum = o => Object.values(o).reduce((a, b) => a + b, 0)
export const FORGE = 10, forgeCost = n => Math.round(600 * Math.pow(n + 1, 1.5) / 50) * 50
export const gen = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

export const ready = h => ({ lvl: h.lvl >= NEED.lvl, bosses: h.bosses >= NEED.bosses, gold: h.gold >= NEED.gold })
const snapAll = v => { v.b = v.b.map(([id, x, z, r]) => [id, ...snap(id, r, x, z), r]); return v }
export const blank = name => snapAll({ n: name, hall: 1, b: [['hall', 0, -11, 0], ['hut', -9, -4, 0], ['barracks', 9, -5, 0], ['lamp', -2.5, 3.5, 0], ['lamp', 2.5, 3.5, 0], ['pine', -18.5, -13.5, 0], ['oak', 17.5, -12.5, 0], ['birch', -17.5, 10.5, 0], ['bush', 12.5, 11.5, 0]], p: street(), u: { militia: 3 }, q: [], hurt: [], raids: [], forge: 0, clan: true, inv: [], log: [], rev: 1 })
function street() { const p = {}; for (let z = -8; z < 17; z++) for (const x of [-1, 0]) p[x + ',' + z] = 0; for (let x = -10; x < 10; x++) p[x + ',-1'] = 0; return p }
export function found(h, name) { const r = ready(h); if (!r.lvl || !r.bosses || !r.gold || h.vil) return false; h.gold -= NEED.gold; h.vil = blank(name); return true }

// ─── Стройка ───
export const size = (id, rot) => { const i = BY[id]; return rot % 2 ? [i.d, i.w] : [i.w, i.d] }
// центр встаёт на сетку: чётные размеры — на линию, нечётные — в середину клетки
export const snap = (id, rot, x, z) => { const [w, d] = size(id, rot), f = (v, n) => n % 2 ? Math.floor(v) + .5 : Math.round(v); return [f(x, w), f(z, d)] }
const hit = (a, b) => { const [w, d] = size(a[0], a[3]), [w2, d2] = size(b[0], b[3]); return Math.abs(a[1] - b[1]) < (w + w2) / 2 - .05 && Math.abs(a[2] - b[2]) < (d + d2) / 2 - .05 }
export function fit(v, id, x, z, rot) {
  const i = BY[id], [w, d] = size(id, rot), me = [id, x, z, rot]
  if (Math.abs(x) + w / 2 > HX || Math.abs(z) + d / 2 > HZ) return 'За краем участка'
  if (Math.abs(x) < w / 2 + 1.5 && z + d / 2 > 13) return 'Здесь въезд в деревню'
  if (v.b.some(b => hit(me, b))) return 'Место занято'
  if (i.one && v.b.some(b => b[0] === id)) return 'Такая постройка уже есть'
  if ((i.hall || 1) > v.hall) return `Нужна ратуша ${i.hall} уровня`
  if (v.b.length - 1 >= HALL[v.hall].cap) return 'Участок заполнен. Улучшите ратушу'
  return ''
}
export const has = (v, id) => v.b.some(b => b[0] === id)
export const beds = v => HALL[v.hall].beds + v.b.reduce((a, b) => a + (BY[b[0]].beds || 0), 0)
const away = v => v.raids.reduce((a, r) => a + sum(r.u), 0), bench = v => v.hurt.reduce((a, q) => a + q.n, 0), learning = v => v.q.reduce((a, q) => a + q.n, 0)
export const troops = v => ({ home: sum(v.u), away: away(v), hurt: bench(v), learn: learning(v), all: sum(v.u) + away(v) + bench(v) + learning(v), max: beds(v) })
export const boost = f => 1 + f * .1
export const might = (u, f) => Math.round(Object.entries(u).reduce((a, [k, n]) => a + UNITS[k].pw * n, 0) * boost(f))
// speed > 1 ускоряет время на пробном участке
export function train(v, k, n, now, speed = 1) {
  const U = UNITS[k], t = troops(v); if (!U || n < 1 || !has(v, U.need) || (U.hall || 1) > v.hall || t.all + n > t.max) return false
  const start = Math.max(now, ...v.q.map(q => q.end)); v.q.push({ u: k, n, start, end: start + n * U.time * 1e3 / speed }); return true
}
export function tick(v, now) {
  const done = []; let ch = false
  for (const key of ['q', 'hurt']) v[key] = v[key].filter(q => { if (q.end > now) { if (key === 'q' && q.start < now) { const one = (q.end - q.start) / q.n, k = Math.min(q.n - 1, Math.floor((now - q.start) / one)); if (k > 0) { v.u[q.u] = (v.u[q.u] || 0) + k; q.n -= k; q.start += k * one; ch = true } } return true } v.u[q.u] = (v.u[q.u] || 0) + q.n; done.push([key, q.u, q.n]); ch = true; return false })
  for (const r of v.raids) if (r.end <= now && !r.told) { r.told = 1; done.push(['raid', r.id]); ch = true }
  return { ch, done }
}
export function send(v, id, u, now, speed = 1) {
  const Q = raidBy(id), team = {}; for (const k in u) if (u[k] > 0) team[k] = Math.min(u[k], v.u[k] || 0)
  if (!Q || !sum(team) || v.raids.length >= HALL[v.hall].teams || might(team, v.forge) < Q.need * .3) return false
  for (const k in team) { v.u[k] -= team[k]; if (!v.u[k]) delete v.u[k] }
  v.raids.push({ id, u: team, f: v.forge, start: now, end: now + Q.min * 60e3 / speed, seed: Math.floor(Math.random() * 2 ** 31) }); return true
}
const riders = u => Math.min(.3, Object.entries(u).reduce((a, [k, n]) => a + (UNITS[k].carry || 0) * n, 0) * .03)
const gain = (Q, s, u) => Q.gold * s * (1 + riders(u))
// чего ждать от отряда: золото от и до, доля раненых
export function forecast(Q, u, f) { const r = Math.min(1.5, might(u, f) / Q.need); return { ratio: r, gold: [gain(Q, r * .55, u), gain(Q, r * 1.35, u)].map(x => Math.round(x / 10) * 10), hurt: Math.round(Math.max(.02, .42 - .3 * r) * 100), items: Q.it * r } }
// исход решают сила отряда, его размер и кубик d20, брошенный ещё при отправке
export function outcome(r, lvl) {
  const Q = raidBy(r.id), q = gen(r.seed), d = 1 + Math.floor(q() * 20), p = Math.min(1.5, might(r.u, r.f) / Q.need), s = p * (d === 1 ? .2 : d === 20 ? 1.9 : .55 + d * .04), hurt = {}
  const gold = Math.round(gain(Q, s, r.u) * (.9 + q() * .2)), n = Math.floor(Q.it * s + q()), items = R.withRng(q, () => Array.from({ length: Math.min(6, n) }, () => R.makeItem(Math.max(1, lvl + (q() < .3 ? 1 : 0)), q() * 100 < (Q.luck - 15) * .12 ? 4 : R.rollRarity(Q.luck * .6 + (d - 10) * .8))))
  const bad = Math.max(.02, .42 - .3 * p + (d < 6 ? .15 : 0)); for (const k in r.u) { let m = 0; for (let i = 0; i < r.u[k]; i++) if (q() < bad) m++; if (m) hurt[k] = m }
  const mats = LOOT[Q.ico].m.slice(0, 2).map(([id], i) => [id, Math.round((2 + Q.it * 3) * s * (i ? .5 : 1) * (.7 + q() * .6))]).filter(x => x[1] > 0)
  return { d, gold, items, hurt, mats, pots: q() < .5 ? 1 : 0, mood: d === 1 ? 'Засада! Отряд еле ушёл' : d === 20 ? 'Небывалая удача!' : s >= 1 ? 'Вылазка удалась' : s >= .6 ? 'Вернулись с добычей' : 'Почти с пустыми руками' }
}
export function claim(v, i, lvl, now, speed = 1) {
  const r = v.raids[i]; if (!r || r.end > now) return null; const o = outcome(r, lvl); v.raids.splice(i, 1)
  for (const k in r.u) { const bad = o.hurt[k] || 0; if (r.u[k] - bad) v.u[k] = (v.u[k] || 0) + r.u[k] - bad; if (bad) v.hurt.push({ u: k, n: bad, end: now + HEAL / (has(v, 'infirm') ? 3 : 1) / speed }) }
  v.log = [{ id: r.id, d: o.d, g: o.gold }, ...(v.log || [])].slice(0, 5); return { ...o, raid: raidBy(r.id) }
}

// ─── Гости: чужая деревня приходит по сети, поэтому всё проверяем ───
export const share = v => ({ n: v.n, hall: v.hall, b: v.b, p: Object.entries(v.p).map(([k, t]) => k + ',' + t).join(';'), u: v.u })
export function clean(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.b)) return null; const ok = n => Number.isFinite(n), v = { ...blank(''), n: String(d.n || 'Деревня').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, 20), hall: [1, 2, 3].includes(d.hall) ? d.hall : 1, b: [], p: {}, u: {} }
  for (const b of d.b.slice(0, 150)) if (Array.isArray(b) && Object.hasOwn(BY, b[0]) && ok(b[1]) && ok(b[2]) && Math.abs(b[1]) <= HX && Math.abs(b[2]) <= HZ) v.b.push([b[0], b[1], b[2], (b[3] | 0) & 3])
  for (const s of String(d.p || '').slice(0, 20000).split(';')) { const [x, z, t] = s.split(',').map(Number); if (Number.isInteger(x) && Number.isInteger(z) && PATHS[t] && Math.abs(x) <= HX && Math.abs(z) <= HZ) v.p[x + ',' + z] = t }
  for (const k in UNITS) { const n = d.u?.[k] | 0; if (n > 0) v.u[k] = Math.min(300, n) } return v
}
// образец: деревня, в которой уже всё есть
export function sample() {
  const v = blank('Пробный участок'); v.hall = 3; v.u = { militia: 4, spear: 5, archer: 5, rider: 3, knight: 3, mage: 2 }
  v.b = [['hall', 0, -11, 0], ['elf', -8.5, -11.5, 0], ['frame', 8.5, -11.5, 0], ['magetower', 15.5, -12.5, 0], ['dwarf', -16, -11.5, 0], ['barracks', 8, -3, 0], ['izba', -7.5, -4, 0], ['stone', -15, -3.5, 0], ['range', 17, -3, 0], ['manor', -13.5, 6, 0], ['forge', 8.5, 6.5, 0], ['stable', 17, 6.5, 0], ['infirm', 16, 13.5, 0], ['fountain', 0, 3, 0], ['statue', 5, 12, 0], ['arch', 0, 15.5, 0], ['stall', -5.5, 12, 0], ['cart', -9.5, 13, 0], ['sakura', -4.5, -.5, 0], ['sakura', 3.5, -.5, 0], ['oak', -20.5, 12.5, 0], ['birch', -18.5, 14.5, 0], ['apple', 3.5, 8.5, 0], ['apple', -4.5, 8.5, 0], ['pond', -16, 13.5, 0], ['bedred', -3, -5, 0], ['bedmix', 3, -5, 0], ['bench', -4, 5.5, 0], ['lamp', -2.5, 9.5, 0], ['lamp', 2.5, 9.5, 0], ['lamp', -2.5, -2.5, 0], ['lamp', 2.5, -2.5, 0], ['campfire', 10.5, 12.5, 0], ['flag', 12.5, 1.5, 0], ['flagb', 3.5, 14.5, 0], ['hay', 12, 10, 0], ['obelisk', -5, -15, 0], ['well', 4, -15, 0]].filter(b => b)
  v.p = {}; const put = (x0, x1, z0, z1, t) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) v.p[x + ',' + z] = t }; put(-1, 0, -8, 16, 3); put(-3, 2, 0, 5, 4); put(-18, 18, 0, 0, 3); put(-13, 14, 9, 9, 1); put(-9, -8, -9, -7, 5); put(8, 9, -9, -7, 2); put(15, 15, -10, -6, 6); return snapAll(v)
}

// ═══ Кузнечное дело: любимое оружие растёт вместе с героем ═══
// Перековка подтягивает оружие к уровню героя (сила текущей земли, горн решает закалку),
// возвышение поднимает редкость, клейма дают свойства (кровь, яд, огонь, эхо, казнь…),
// разбор даёт материалы и снимает клейма и душу, чтобы перенести их на другое оружие.
// Душа оружия копит убитых врагов и растёт сама: свой титул, сила и, со временем, своё имя.
import { landPower, where, STATS } from './rules.js'
// склад материалов тот же, что в loot.js (свой код, чтобы не было круга импортов)
const count = (h, id) => h.mats?.[id] || 0, add = (h, id, n) => { h.mats ||= {}; const v = Math.max(0, Math.min(9999, count(h, id) + n)); if (v) h.mats[id] = v; else delete h.mats[id] }

// ─── Мастера: у каждого свои клейма ───
export const MASTERS = {
  town: { who: 'Харда', place: 'Оружейная лавка', land: 1, line: '«Хорошее железо помнит руку. Принеси — сделаю, чтобы и тебя запомнило»', marks: ['bleed', 'venom', 'weak', 'sunder'] },
  field: { who: 'Онуфрий', place: 'Походная наковальня', land: 2, line: '«На войне меч не меняют. Его чинят, точат и ругают. Давай свой»', marks: ['mark', 'exec', 'greed', 'stun'] },
  garden: { who: 'Жерр', place: 'Оружейная «Клык»', land: 3, line: '«Змей сбрасывает кожу и остаётся собой. Клинок тоже может»', marks: ['burn', 'chill', 'drain', 'fang'] },
  port: { who: 'Гурий', place: 'Якорная кузня', land: 4, line: '«Меч как якорь: держит, пока держишь ты. Подтянем до моря»', marks: ['echo', 'keen', 'brine', 'board'] },
}
// ─── Клейма: имя, что делает, сила по ступеням I–III ───
// fx — эффект из боя (rules.playerAct), sp — особое правило этого файла
export const MARKS = {
  bleed: { n: 'Кровопуск', d: 'Враг истекает кровью три хода', fx: 'bleed', p: [.2, .28, .36], c: '#c8383a' },
  venom: { n: 'Гадючий яд', d: 'Яд жжёт врага три хода', fx: 'venom', p: [.2, .28, .36], c: '#6ab83a' },
  weak: { n: 'Тяжёлая рука', d: 'Следующий удар врага слабее на треть', fx: 'weak', p: [.22, .3, .38], c: '#a08a6a' },
  sunder: { n: 'Раскол', d: 'Броня врага трескается: по нему легче попасть', fx: 'sunder', p: [.18, .25, .32], c: '#8a9aa8' },
  mark: { n: 'Метка охотника', d: 'Враг помечен: ваши удары по нему сильнее', fx: 'mark', p: [.22, .3, .38], c: '#e0a040' },
  exec: { n: 'Казнь', d: 'Урон по врагу, у которого меньше трети здоровья', sp: 'exec', p: [.25, .4, .55], pct: 1, c: '#7a1a2a' },
  greed: { n: 'Жадный клинок', d: 'Больше золота с поверженных', sp: 'greed', p: [.2, .35, .5], pct: 1, c: '#e8c040' },
  stun: { n: 'Глухой удар', d: 'Может оглушить: враг пропустит ход', fx: 'stun', p: [.14, .2, .26], c: '#c0b090' },
  burn: { n: 'Пламя', d: 'Враг горит три хода', fx: 'burn', p: [.2, .28, .36], c: '#ff7a2a' },
  chill: { n: 'Иней', d: 'Враг скован холодом и слабее бьёт', fx: 'chill', p: [.2, .28, .36], c: '#8ad0ff' },
  drain: { n: 'Пиявка', d: 'Половина урона возвращается здоровьем', fx: 'drain', p: [.1, .15, .2], c: '#b02a5a' },
  fang: { n: 'Змеиный зуб', d: 'Глубокий яд: дольше и чаще обычного', fx: 'venom', p: [.3, .4, .5], c: '#3ad08a' },
  echo: { n: 'Эхо волны', d: 'Удар повторяется вторым, слабее', sp: 'echo', p: [.15, .22, .3], c: '#4ac0e0' },
  keen: { n: 'Солёная острота', d: 'Критический удар ещё сильнее', sp: 'keen', p: [.25, .4, .55], pct: 1, c: '#e8f4ff' },
  brine: { n: 'Морская рана', d: 'Сильное кровотечение на четыре хода', fx: 'bleed2', p: [.16, .23, .3], c: '#2a7a9a' },
  board: { n: 'Абордаж', d: 'Первый удар в бою намного сильнее', sp: 'board', p: [.4, .6, .8], pct: 1, c: '#d0603a' },
}
export const markText = (id, t) => { const M = MARKS[id]; return `${M.n} ${'I'.repeat(t)}: ${M.d.toLowerCase()}, ${M.pct ? '+' : ''}${Math.round(M.p[t - 1] * 100)}%${M.pct ? '' : ' шанс'}` }

// ─── Душа оружия ───
export const SOUL_AT = [0, 10, 30, 75, 150, 300, 600, 1000]
export const SOUL_NAME = ['Спящая', 'Пробуждённая', 'Знающая кровь', 'Голодная', 'Помнящая', 'Именная', 'Легендарная', 'Бессмертная']
export const soulLvl = it => { const k = it?.soul || 0; let l = 0; while (l + 1 < SOUL_AT.length && k >= SOUL_AT[l + 1]) l++; return l }
export const SOUL_DMG = 3 // процентов урона за ступень души
// мест под клейма: по редкости, и ещё одно, когда душа «Помнящая»
export const slots = it => [1, 1, 2, 2, 3][it.rar || 0] + (soulLvl(it) >= 4 ? 1 : 0)

// ─── Бой: что клейма и душа делают с ударом (зовётся из rules.playerAct) ───
// k — множитель урона, fx — список эффектов удара
export function onStrike(h, mob, st, r, a, fx, rand = Math.random) {
  const w = h.eq?.weapon; if (!w) return 1; let k = 1 + soulLvl(w) * SOUL_DMG / 100
  for (const m of w.props || []) { const M = MARKS[m.id]; if (!M) continue; const p = M.p[m.t - 1] || M.p[0]
    if (M.fx && a.cat === 'hit') { if (M.fx === 'stun') { if (rand() < p) fx.push('stun100') } else if ((r.crit || rand() < p) && !fx.includes(M.fx)) fx.push(M.fx) }
    if (M.sp === 'exec' && mob.max && mob.hp / mob.max < .34) k *= 1 + p
    if (M.sp === 'keen' && r.crit) k *= 1 + p
    if (M.sp === 'board' && !st.wfirst) k *= 1 + p
    if (M.sp === 'echo' && a.cat === 'hit' && rand() < p) r.echo = 1 }
  st.wfirst = 1; return k
}
export const goldK = h => { let k = 1; for (const m of h.eq?.weapon?.props || []) if (m.id === 'greed') k *= 1 + MARKS.greed.p[m.t - 1]; return k }

// ─── Победа: душа оружия запоминает врага ───
export function felled(h, mob) {
  const w = h.eq?.weapon; if (!w || mob.dummy) return null; const was = soulLvl(w); w.soul = (w.soul || 0) + (mob.boss ? 10 : mob.elite ? 4 : 1); const now = soulLvl(w)
  return now > was ? now : null
}

// ─── Цены ───
const RK = [1, 1.6, 2.6, 4, 6]
const P = () => landPower(where.land)
export const SCRAP = 'scrap', STEEL = 'starsteel', SHARD = 'soulshard'
// новая сила оружия на уровне lvl: та же формула, по которой оружие падает, только с силой текущей земли
export function powerAt(it, lvl) {
  const L = Math.max(where.land, 1), p = landPower(L)
  if (it.relic || (it.rar === 4 && it.proc)) return Math.round((lvl * .65 + 6) * landPower(Math.max(L, 2)))
  if (it.rar === 4 && !it.die?.length) return it.dmg
  return Math.round((lvl * .6 + (it.rar || 0) * 1.3 + (it.rar === 4 ? 3.7 : 0)) * p) + (it.tmp || 0)
}
export const reforgeCost = (it, lvl) => ({ gold: Math.round((20 + lvl * 9) * RK[it.rar || 0] * P()), mats: [[SCRAP, 2 + Math.floor(lvl / 6)], ...((it.rar || 0) >= 3 ? [[STEEL, 1]] : [])] })
export const ascendCost = it => ({ gold: Math.round((80 + it.lvl * 20) * ((it.rar || 0) + 1) * P()), mats: [[SCRAP, 4 + (it.rar || 0) * 2], [STEEL, (it.rar || 0) + 1]] })
export const markCost = (it, t) => ({ gold: Math.round((40 + it.lvl * 8) * t * P()), mats: [[SCRAP, 2 * t], ...(t >= 2 ? [[STEEL, t - 1]] : [])] })
export const canPay = (h, c) => h.gold >= c.gold && c.mats.every(([id, n]) => count(h, id) >= n)
export const pay = (h, c) => { if (!canPay(h, c)) return false; h.gold -= c.gold; for (const [id, n] of c.mats) add(h, id, -n); return true }

// ─── Действия ───
// перековка: уровень оружия = уровень героя, сила по формуле земли; stars (0–3) из горна дают закалку
export function reforge(h, it, stars) {
  const old = it.dmg || 0; it.lvl = h.lvl; it.tmp = Math.max(it.tmp || 0, stars); it.dmg = Math.max(old, powerAt(it, h.lvl)); if (where.land > 1) it.land = where.land
  if (stars === 3 && !it.master) { it.master = 1; it.hit = (it.hit || 0) + 1 }
  it.up = (it.up || 0) + 1; it.price = Math.round((12 + it.lvl * 7) * [1, 2, 3.8, 7, 12][it.rar || 0] * P()); return it.dmg - old
}
// возвышение: редкость на ступень выше (до эпической), +попадание и характеристика
export function ascend(h, it, stars) {
  if ((it.rar || 0) >= 3) return false; it.rar = (it.rar || 0) + 1; if (it.rar >= 2) it.hit = Math.max(it.hit || 0, it.rar - 1) + (it.master ? 1 : 0)
  it.st ||= {}; const keys = Object.keys(STATS), s = Object.keys(it.st)[0] || keys[(Math.random() * keys.length) | 0]; it.st[s] = (it.st[s] || 0) + (it.rar >= 3 ? 2 : 1)
  it.tmp = Math.max(it.tmp || 0, stars); it.dmg = Math.max(it.dmg || 0, powerAt(it, it.lvl)); it.up = (it.up || 0) + 1; it.price = Math.round((12 + it.lvl * 7) * [1, 2, 3.8, 7, 12][it.rar] * P()); return true
}
// клеймо: честный d20 у наковальни. 1 — не легло, 18–19 — на ступень сильнее, 20 — сразу третья
export function brand(it, id, roll, t0 = 1) {
  it.props ||= []; const have = it.props.find(m => m.id === id)
  if (roll === 1) return { ok: false }
  let t = have ? Math.min(3, have.t + 1) : t0; if (roll >= 18) t = Math.min(3, t + 1); if (roll === 20) t = 3
  if (have) have.t = Math.max(have.t, t); else it.props.push({ id, t }); return { ok: true, t: have ? have.t : t }
}
export const unbrand = (it, id) => { it.props = (it.props || []).filter(m => m.id !== id); if (!it.props.length) delete it.props }
// разбор: материалы по уровню и редкости, клейма и душа остаются у героя
export function salvage(h, it) {
  const out = [[SCRAP, 1 + Math.floor(it.lvl / 4) + (it.rar || 0) * 2]], st = Math.max(0, (it.rar || 0) - 1) + (it.up ? 1 : 0) + (it.rar === 4 ? 2 : 0); if (st) out.push([STEEL, st])
  const sh = Math.floor((it.soul || 0) / 10); if (sh) out.push([SHARD, sh])
  for (const [id, n] of out) add(h, id, n)
  for (const m of it.props || []) (h.sigils ||= []).push({ id: m.id, t: m.t })
  h.inv = h.inv.filter(x => x !== it); return out
}
// снятое клеймо ставится на другое оружие без кубика: металл уже помнит знак
export function setSigil(h, it, i) { const s = h.sigils?.[i]; if (!s) return false; it.props ||= []; const have = it.props.find(m => m.id === s.id); if (have) have.t = Math.max(have.t, s.t); else { if (it.props.length >= slots(it)) return false; it.props.push({ id: s.id, t: s.t }) } h.sigils.splice(i, 1); return true }
// осколки души вливаются в другое оружие: каждый — восемь врагов из десяти
export function pourSoul(h, it, n) { n = Math.min(n, count(h, SHARD)); if (n <= 0) return 0; add(h, SHARD, -n); it.soul = (it.soul || 0) + n * 8; return n }
// имя оружию дают, когда душа «Знающая кровь» и выше
export const NAME_AT = 2
export function rename(it, name) { name = String(name || '').replace(/[<>"]/g, '').trim().slice(0, 28); if (!name || soulLvl(it) < NAME_AT) return false; it.nick = name; return true }
export const shown = it => it.nick ? `«${it.nick}»` : it.name

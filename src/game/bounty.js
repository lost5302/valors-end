// Охота за головами: у каждого героя растёт награда за голову, доска розыска в каждом городе показывает самых опасных,
// охотник берёт заказ, находит цель и предъявляет розыск. У цели 15 секунд: принять бой, откупиться или бежать на броске.
//  h.wanted = { x: прибавка от охоты, c: когда поймали (на два часа снят с доски), d: отбился от охотников, esc: сбежал }
//  h.hunter = { w: поймано, l: проиграно, day: [дата, сколько заказов], cd: { hid: до какого времени нельзя } }
//  h.hunt   = { hid, name, lvl, cls, race, b: награда, r: плата охотнику, until }

const now = () => Date.now()
// охота за головами идёт там же, где ходят: в городах, лесу, поле, Саду, порту и на островах
export const HUNT_OK = l => typeof l === 'string' && !l.startsWith('in_') && !l.startsWith('vil_') && l !== 'dungeon' && l !== 'sea' && l !== 'sea_deck'
export const IMMUNE = 2 * 3600e3, LIFE = 3600e3, PER_DAY = 3, ONLINE = 3 * 60e3, MIN_LVL = 5
// сколько стоит голова: уровень, хозяева подземелий, вожаки, победы на арене, отбитые охотники, потопленные корабли
export function bountyOf(st = {}, lvl = 1) {
  const n = v => (Number.isFinite(+v) ? +v : 0), du = st.du || {}, w = st.w || {}
  const raw = lvl * 2000 + n(st.b) * 15000 + n(st.el) * 3000 + n(st.k) * 120 + n(du.w) * 25000 + n(w.d) * 60000 + n(st.sk) * 8000 + n(w.x)
  return Math.max(0, nice(raw))
}
// круглые числа, как на настоящих плакатах
export const nice = v => { if (v < 1e4) return Math.round(v / 100) * 100; if (v < 1e5) return Math.round(v / 1000) * 1000; if (v < 1e6) return Math.round(v / 5000) * 5000; return Math.round(v / 50000) * 50000 }
export const fmt = v => Math.round(v).toLocaleString('ru-RU').replace(/,/g, ' ')
// прозвища по размеру награды
export const TITLES = [[0, 'Мелкая сошка'], [30000, 'Головорез'], [100000, 'Сорвиголова'], [300000, 'Гроза дорог'], [700000, 'Сверхновая'], [1500000, 'Царская цель'], [4000000, 'Ужас Четырёх земель']]
export const titleOf = b => TITLES.filter(t => b >= t[0]).at(-1)[1]
// плата охотнику из казны розыска: сотая часть головы, но в разумных пределах
export const rewardOf = b => Math.max(300, Math.min(25000, Math.round(b / 80 / 50) * 50))
// за добычу слабее себя платят меньше
// потолок по уровню охотника: награда не больше примерно получаса обычной охоты на мобов
export const capOf = h => 300 + (h.lvl || 1) * 250
export const payFor = (h, r) => Math.round(Math.min(capOf(h), rewardOf(r.b) * Math.min(1, (r.lvl / Math.max(1, h.lvl)) ** 2)) / 10) * 10
export const feeOf = b => Math.round(rewardOf(b) * .05)
export const statsOf = h => ({ k: h.kills, b: h.bosses, du: h.duels, w: h.wanted, el: h.log?.ev?.eliteWins, sk: h.log?.ev?.sunk })
export const mine = h => bountyOf(statsOf(h), h.lvl)
export const immune = w => !!w?.c && now() - w.c < IMMUNE

// доска: берём с сервера не чаще раза в 40 секунд
let cache = { t: 0, list: [] }, busy = null
export async function board(force) {
  if (!force && now() - cache.t < 40e3) return cache.list
  if (busy) return busy
  busy = (async () => { try { const { cloud } = await import('../net/cloud.js'), raw = (await (globalThis.__wanted || cloud.api.wanted)?.()) || []; cache = { t: now(), list: raw.filter(r => r && r.hid && r.name).map(r => ({ ...r, b: bountyOf(r.st, r.lvl), on: r.seen && now() - new Date(r.seen).getTime() < ONLINE, safe: immune(r.st?.w) || r.lvl < MIN_LVL })).sort((a, b) => b.b - a.b) } } catch (e) { console.warn('wanted', e) } busy = null; return cache.list })()
  return busy
}
export const cached = () => cache.list

// заказ
const today = () => new Date().toISOString().slice(0, 10)
export function left(h) { const d = h.hunter?.day; return PER_DAY - (d?.[0] === today() ? d[1] : 0) }
export function canTake(h, r, mates = []) {
  if (!r || r.hid === h.id) return 'Это вы сами'
  if (h.lvl < MIN_LVL) return `Охотникам за головами нужен ${MIN_LVL}-й уровень`
  if (r.lvl < MIN_LVL) return 'Новичков не разыскивают'
  if (r.lvl < h.lvl - 8) return 'Кодекс охотников: не трогать тех, кто намного слабее'
  if (r.safe) return 'Его недавно поймали: два часа он вне розыска'
  if (mates.includes(r.name)) return 'Он в вашей группе'
  if ((h.hunter?.cd?.[r.hid] || 0) > now()) return 'На этого вы уже охотились, подождите'
  if (h.hunt && h.hunt.until > now()) return 'У вас уже есть заказ'
  if (left(h) <= 0) return 'На сегодня заказы кончились'
  if ((h.gold || 0) < feeOf(r.b)) return 'Не хватает золота на задаток'
  return null
}
export function take(h, r) {
  const f = feeOf(r.b); h.gold -= f; const H = (h.hunter ||= {}); const d = H.day?.[0] === today() ? H.day[1] : 0; H.day = [today(), d + 1]
  h.hunt = { hid: r.hid, name: r.name, lvl: r.lvl, cls: r.cls, race: r.race, b: r.b, r: payFor(h, r), until: now() + LIFE, loc: r.loc }
  return f
}
export const active = h => (h?.hunt && h.hunt.until > now() ? h.hunt : null)
export function drop(h) { h.hunt = null }
const cool = (h, hid, ms) => { const H = (h.hunter ||= {}); H.cd = Object.fromEntries(Object.entries(H.cd || {}).filter(([, t]) => t > now())); H.cd[hid] = now() + ms }
// охотник поймал цель
export function caught(h) { const q = h.hunt; if (!q) return 0; (h.hunter ||= {}).w = (h.hunter.w || 0) + 1; h.gold += q.r; cool(h, q.hid, 20 * 3600e3); h.hunt = null; return q.r }
// охотник проиграл
export function failed(h) { const q = h.hunt; if (!q) return; (h.hunter ||= {}).l = (h.hunter.l || 0) + 1; cool(h, q.hid, IMMUNE); h.hunt = null }
// цель откупилась: охотник получает откуп, заказ закрыт
export function paid(h, n) { const q = h.hunt; if (!q) return 0; const g = Math.max(0, Math.min(q.r, n | 0)); h.gold += g; cool(h, q.hid, IMMUNE); h.hunt = null; return g }
// цель сбежала: заказ остаётся, но десять минут к ней не подойти
export function slipped(h) { const q = h.hunt; if (q) cool(h, q.hid, 10 * 60e3) }
// сторона цели
export const ransomOf = h => Math.round(rewardOf(mine(h)) * .5)
export function gotCaught(h) { const w = (h.wanted ||= {}), b = mine(h); w.x = (w.x || 0) - Math.round(b * .1); w.c = now(); w.lost = (w.lost || 0) + 1 }
export function defended(h) { const w = (h.wanted ||= {}), b = mine(h); w.d = (w.d || 0) + 1; w.x = (w.x || 0) + Math.round(b * .15) }
export function escaped(h) { const w = (h.wanted ||= {}); w.esc = (w.esc || 0) + 1 }
export function boughtOff(h, n) { h.gold = Math.max(0, h.gold - n); const w = (h.wanted ||= {}); w.paid = (w.paid || 0) + 1 }
// побег: d20 + ловкость против 13; ловкий вор уходит чаще
export const escapeDC = 13
export const escapeBonus = h => Math.floor(((h.st?.dex || 10) - 10) / 2) + (h.cls === 'rogue' ? 3 : 0)

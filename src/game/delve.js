// Подземелья второй земли. Вороний замок построен вручную и всегда один и тот же, меняется только добыча.
// Провал — три яруса: у каждого свой вид, жильцы и ловушки, планировка каждый раз новая, внизу дракон.
import { N, at, generate, flood } from './dungeon.js'
const rng = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const F = (name, hint, o) => ({ name, hint, ...o })
export const DEEP = {
  castle: F('Вороний замок', 'Свечи горят сами. Хозяин вас ждал', { style: 'rooms', fire: 1, mobs: ['knight', 'vampire'], boss: 'baron', floor: ['#4c4654', '#56505f', '#423d4a', '#615a6a'], gap: '#282330', bossFloor: ['#4a2433', '#54293a', '#3f1e2b', '#603042'], wall: ['#6a6676', '#767284', '#5c5868', '#827e92'], wallGap: '#2f2b3a', top: '#3a3546', hemi: ['#b0a4cc', '#3a2c3a', 1.4], sky: '#0c0913', torch: '#ffb04a', aura: '#ffd9a8', pool: null, dust: ['#d8cfe4', '#ffd9a8'], drift: -.04, map: '#9d96ac', sigil: [4, 1, 2], leaf: ['#3a2430', '#c8203a'] }),
  mine: F('Провал. Штольни', 'Кирки стучат в такт. Никто их не держит', { style: 'wide', fire: 1, mobs: ['miner', 'kobold', 'stonerat'], boss: 'foreman', floor: ['#4a3c32', '#55463a', '#3f332a', '#614f42'], gap: '#231a14', bossFloor: ['#2f4a56', '#375562', '#28404a', '#40616f'], wall: ['#5e4c3e', '#6b5747', '#504034', '#786250'], wallGap: '#2a2018', top: '#3c3026', hemi: ['#c4a888', '#2f2a34', 1.25], sky: '#0b0807', torch: '#ffa03a', aura: '#ffd0a0', pool: null, dust: ['#c8b8a0', '#6ad0ff'], drift: -.03, map: '#a38a70', sigil: [6, 2, 1], leaf: ['#6a4f34', '#8a8f9c'] }),
  clock: F('Провал. Город часов', 'Тик. Так. Здесь никто не опаздывает уже двести лет', { style: 'halls', mobs: ['automat', 'cogspider', 'golem'], boss: 'overseer', floor: ['#6a543c', '#765e44', '#5c4832', '#83694e'], gap: '#2b2018', bossFloor: ['#4a5a56', '#546762', '#3f4e4a', '#60756f'], wall: ['#7c654a', '#8a7256', '#6b563e', '#987f62'], wallGap: '#33271c', top: '#4a3a2a', hemi: ['#d0b890', '#2c3438', 1.2], sky: '#0b0a08', torch: '#8affd0', aura: '#d8ffe9', pool: ['#2a2026', '#4a3a34', '#181216'], poolLight: '#ffb060', dust: ['#ffe0a0', '#8affd0'], drift: .1, map: '#b89a70', sigil: [12, 5, 3], leaf: ['#a8703a', '#8affd0'] }),
  dragon: F('Провал. Колыбель дракона', 'Камень под ногами тёплый. Он дышит', { style: 'cave', fire: 1, mobs: ['chanter', 'ashguard', 'drakeling'], boss: 'dragon', floor: ['#3c2c30', '#463439', '#322529', '#523d43'], gap: '#190f12', bossFloor: ['#5a2c1e', '#683423', '#4a2419', '#773d2a'], wall: ['#4a383c', '#564246', '#3e2e32', '#624b50'], wallGap: '#1c1114', top: '#2c2024', hemi: ['#dca084', '#42201c', 1.2], sky: '#0e0605', torch: '#ff8a3a', aura: '#ffc08a', pool: ['#ff6a1e', '#ffc24a', '#b82a14'], poolLight: '#ff6a20', dust: ['#ff9a3a', '#ffe08a'], drift: .6, map: '#a87466', sigil: [7, 3, 3], leaf: ['#3a2226', '#ffb04a'] }),
}
export const DELVES = {
  castle: { id: 'castle', name: 'Вороний замок', art: 'castle', floors: ['castle'], min: 7, rec: 8, foes: ['knight', 'herald', 'bandit', 'crossbow', 'darkelf', 'witch', 'vampire', 'vampiress'], rare: ['mimic'], boss: 'baron', prize: ['w_short', 'ravenring', 'bloodvial', 'amulet'],
    story: 'Барон Корвин учил детей грамоте, пока Царь не подарил ему вечность и одну книгу. С тех пор он читает. Гостей приглашает к ужину и никого не отпускает.', tips: ['Залы всегда на своих местах: запомните дорогу, и в следующий раз пройдёте быстрее.', 'Сундуки Барон наполняет заново каждый раз.', 'Один из сундуков может вас съесть.'] },
  deep: { id: 'deep', name: 'Провал', art: 'deep', floors: ['mine', 'clock', 'dragon'], min: 8, rec: 10, foes: ['miner', 'kobold', 'stonerat', 'automat', 'cogspider', 'golem', 'chanter', 'ashguard', 'drakeling'], rare: ['foreman', 'overseer', 'confessor', 'mimic'], boss: 'dragon', prize: ['dragontear', 'scale', 'cog', 'runestone'],
    story: 'Царь восемь лет копает под полем, ищет меч. Рудокопы докопались до чужого города, а под городом кто-то спит. Иногда он поёт во сне, и люди уходят на голос.', tips: ['Три яруса, и каждый труднее прежнего. Лестница вниз за запертой дверью.', 'На каждом ярусе может встретиться старший. А может и нет.', 'Выйти наверх можно с любого яруса через вход.'] },
}
// что взять с собой: одно на весь поход
export const KITS = {
  torch: { name: 'Факел следопыта', ico: 'w_torch', text: 'Ловушки подсвечены, урон от них вдвое меньше' }, ration: { name: 'Сухой паёк', ico: 'meat', text: 'В начале каждого яруса восстанавливает здоровье и ману' }, rope: { name: 'Верёвка с узлами', ico: 'boot', text: 'Если вы падёте, вас вытянут к входу, и золото останется при вас' },
}
export const THEME = id => DEEP[id]

const R = (x, y, w, h, kind) => ({ x, y, w, h, kind, cx: x + (w >> 1), cy: y + (h >> 1) })
function castle() {
  const g = new Uint8Array(N * N), fill = (x, y, w, h, v = 1) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j * N + i] = v }
  const rooms = [R(19, 39, 9, 5, 'gate'), R(15, 28, 17, 8, 'yard'), R(3, 30, 9, 6, 'kitchen'), R(35, 30, 8, 6, 'barracks'), R(16, 16, 15, 9, 'hall'), R(3, 18, 10, 8, 'library'), R(34, 18, 9, 7, 'armory'), R(3, 6, 10, 8, 'chapel'), R(34, 5, 9, 8, 'crypt'), R(14, 41, 3, 3, 'cat')]
  for (const r of rooms) fill(r.x, r.y, r.w, r.h)
  fill(22, 36, 3, 3); fill(12, 32, 3, 2); fill(32, 32, 3, 2); fill(22, 25, 3, 3); fill(13, 20, 3, 2); fill(31, 20, 3, 2); fill(7, 14, 2, 4); fill(38, 13, 2, 5) // переходы
  fill(13, 9, 5, 2); fill(16, 9, 2, 5); fill(16, 13, 3, 2); fill(18, 13, 1, 3) // галерея от часовни к залу: там огонь
  const boss = { x: 19, y: 3, w: 9, h: 7, boss: true, cx: 23, cy: 6, kind: 'throne' }; fill(19, 3, 9, 7, 3); const door = { x: 23, y: 10 }, porch = { x: 23, y: 11 }; g[door.y * N + door.x] = 2; fill(23, 11, 1, 1); fill(22, 12, 3, 4)
  const s = (kind, x, y, o) => ({ kind, x, y, ...o }), tr = (type, x, y, ph = 0) => ({ type, x, y, ph })
  return {
    g, rooms, boss, door, porch, start: { x: 23, y: 42 }, key: { x: 38, y: 7 }, spiral: 1,
    mobs: [s('knight', 18, 30), s('crossbow', 29, 33), s('bandit', 5, 34), s('bandit', 10, 31), s('knight', 37, 32), s('herald', 41, 34), s('vampire', 18, 18), s('vampiress', 28, 22), s('knight', 23, 17), s('darkelf', 5, 20), s('witch', 11, 24), s('crossbow', 36, 20), s('bandit', 41, 23), s('vampire', 5, 8), s('vampiress', 10, 11), s('vampire', 36, 11), s('knight', 40, 10, { guard: 1 })],
    chests: [{ x: 4, y: 31 }, { x: 42, y: 31 }, { x: 35, y: 21, mimic: 1 }, { x: 42, y: 19 }, { x: 12, y: 7 }, { x: 35, y: 6 }, { x: 14, y: 43 }],
    traps: [tr('spike', 22, 26, 0), tr('spike', 23, 26, .6), tr('spike', 24, 26, 1.2), tr('spike', 14, 20, 0), tr('spike', 14, 21, 1.3), tr('spike', 32, 20, .4), tr('spike', 32, 21, 1.7), tr('flame', 14, 9, 0), tr('flame', 14, 10, 0), tr('flame', 16, 11, 1.5), tr('flame', 17, 11, 1.5), tr('spike', 38, 15, 0), tr('spike', 39, 15, 1.3)],
    npcs: [['frol', 20, 41, 2], ['matrena', 7, 31, 0], ['librarian', 10, 19, 0], ['bard', 42, 12, 3]],
    looks: [{ id: 'tome', x: 6, y: 22 }, { id: 'shelf', x: 12, y: 18 }, { id: 'cat', x: 15, y: 42 }, { id: 'altar', x: 8, y: 7 }],
  }
}
// раскидать по случайному ярусу ловушки, встречных, алтарь, вагонетку
function floor(themeId, rand) {
  const Q = DEEP[themeId]; let D; for (let t = 0; t < 20; t++) { D = generate(rand, Q.style, !!Q.pool); if (D) break }
  const { g, rooms } = D, ri = (a, b) => a + Math.floor(rand() * (b - a + 1)), k = p => p.y * N + p.x, d0 = flood(g, D.start), inRoom = (x, y) => rooms.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h), far = (x, y, list, q) => list.every(p => Math.hypot(p.x - x, p.y - y) > q)
  const keyR = rooms.find(r => r.key), free = rooms.filter(r => !r.start && !r.key).sort((a, b) => d0[a.cy * N + a.cx] - d0[b.cy * N + b.cx]), used = [D.start, D.key, D.porch, ...D.chests], wide = (x, y) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (at(g, x + i, y + j) !== 1) return false; return true }, // вокруг пусто, проход не перегородить
    put = (r, loose) => { for (let t = 0; t < 120; t++) { const x = ri(r.x, r.x + r.w - 1), y = ri(r.y, r.y + r.h - 1); if (g[y * N + x] === 1 && (loose || wide(x, y)) && far(x, y, used, 1.5)) { used.push({ x, y }); return { x, y } } } return null }
  D.npcs = []; D.looks = []; D.traps = []
  const some = (l, f) => { for (const r of l) { const p = r && f(r); if (p) return p } }, npc = (id, i) => { const l = [free[i], ...free], p = some(l, q => put(q)), q = p || some(l, r => put(r, 1)); if (q) D.npcs.push([id, q.x, q.y, 0, p ? 0 : 1]) }, look = (id, i) => { const p = some([free[i], ...[...free].reverse()], q => put(q)); if (p) D.looks.push({ id, ...p }) }
  if (themeId === 'mine') npc('yegor', 0); if (themeId === 'clock') { npc('sprocket', 0); npc('zhmykh', 2); look('dispenser', 1) } if (themeId === 'dragon') npc('defector', 0)
  look('altar', 3)
  // ловушки в ходах: поперёк всего прохода
  const pass = []; for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) if (g[y * N + x] === 1 && !inRoom(x, y) && d0[y * N + x] > 5) { const h = at(g, x - 1, y) && at(g, x + 1, y), v = at(g, x, y - 1) && at(g, x, y + 1); if (h || v) pass.push({ x, y, h: !!h }) }
  const kinds = { mine: ['rock', 'spike'], clock: ['steam', 'spike'], dragon: ['flame', 'spike'] }[themeId], spots = []
  for (let t = 0; t < 300 && spots.length < 8 && pass.length; t++) { const p = pass[ri(0, pass.length - 1)]; if (!far(p.x, p.y, spots, 5) || !far(p.x, p.y, used, 2.5)) continue; spots.push(p); const type = kinds[spots.length % 2], ph = rand() * 2; for (const o of [-1, 0, 1]) { const x = p.x + (p.h ? 0 : o), y = p.y + (p.h ? o : 0); if (at(g, x, y) === 1 && !inRoom(x, y)) D.traps.push({ type, x, y, ph: ph + (type === 'spike' ? o * .25 : 0) }) } }
  // рельсы: от начала к дальней комнате
  if (themeId === 'mine') { const R2 = [...free].sort((a, b) => d0[b.cy * N + b.cx] - d0[a.cy * N + a.cx])[ri(0, 1)], path = []; let c = R2.cy * N + R2.cx; if (g[c] === 1 && d0[c] > 12) { while (d0[c] > 0) { path.push(c); c = [c + 1, c - 1, c + N, c - N].find(q => d0[q] === d0[c] - 1) } path.push(c); D.cart = path.reverse().map(q => ({ x: q % N, y: (q / N) | 0 })).slice(1); D.traps = D.traps.filter(q => !D.cart.some(p => p.x === q.x && p.y === q.y) || rand() < 2) } }
  if (D.chests.length > 1 && rand() < .55) D.chests[ri(0, D.chests.length - 1)].mimic = 1
  // старший яруса появляется не всегда
  D.mini = rand() < { mine: .5, clock: .5, dragon: .55 }[themeId] ? { mine: 'foreman', clock: 'overseer', dragon: 'confessor' }[themeId] : null
  D.mobs = D.mobs.filter(m => far(m.x, m.y, D.npcs.map(q => ({ x: q[1], y: q[2] })), 3)); for (const m of D.mobs) m.kind = Q.mobs[ri(0, Q.mobs.length - 1)]
  if (themeId === 'dragon' && D.mini) D.mobs.find(m => m.guard).kind = 'confessor'
  return D
}
export function plan(id, floorNo, seed) { const t = DELVES[id].floors[floorNo - 1]; return { theme: t, D: id === 'castle' ? castle() : floor(t, rng(seed * 7 + floorNo * 1013)), seed: seed * 31 + floorNo } }

// ─── Ловушки: время работы. on — бьёт, warn — предупреждает ───
const CYCLE = { spike: [2.8, 1, .5], flame: [3.4, 1.3, .6], steam: [3.2, 1.1, .7], rock: [3.6, .3, 1] } // период, сколько бьёт, за сколько предупреждает
export function trapState(tr, t) { const [T, on, warn] = CYCLE[tr.type], k = ((t + tr.ph * T / 2.8) % T + T) % T; return k < on ? 'on' : k > T - warn ? 'warn' : 'off' }
export const trapPhase = (tr, t) => { const [T, on, warn] = CYCLE[tr.type], k = ((t + tr.ph * T / 2.8) % T + T) % T; return k < on ? 1 + k / on : k > T - warn ? (k - T + warn) / warn : 0 }

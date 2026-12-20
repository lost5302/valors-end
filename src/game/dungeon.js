// Генератор подземелий. 0 — камень, 1 — пол, 2 — дверь босса, 3 — пол комнаты босса, 4 — озеро (лава, вода): видно, но не пройти.
// Форма: rooms — комнаты и узкие ходы, wide — широкие ходы, halls — большие залы, cave — неровные пещеры.
export const N = 46
export function generate(rand = Math.random, style = 'rooms', pools = false) {
  for (let t = 0; t < 60; t++) { const d = attempt(rand, style, pools); if (d && verify(d)) return d }
  throw new Error('dungeon generation failed')
}
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
export const at = (g, x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : g[y * N + x])
function attempt(rand, style, pools) {
  const ri = (a, b) => a + Math.floor(rand() * (b - a + 1)), g = new Uint8Array(N * N), res = new Uint8Array(N * N)
  // 1. Сначала — комната босса. Вокруг неё резерв, куда не пустят ни комнаты, ни коридоры.
  const bw = 9, bh = 7, boss = { x: ri(3, N - bw - 3), y: ri(3, N - bh - 10), w: bw, h: bh, boss: true }
  boss.cx = boss.x + (bw >> 1); boss.cy = boss.y + (bh >> 1)
  for (let y = boss.y - 2; y < boss.y + bh + 2; y++) for (let x = boss.x - 2; x < boss.x + bw + 2; x++) res[y * N + x] = 1
  for (let y = boss.y; y < boss.y + bh; y++) for (let x = boss.x; x < boss.x + bw; x++) g[y * N + x] = 3
  const door = { x: boss.cx, y: boss.y + bh }, porch = { x: door.x, y: door.y + 1 }
  g[door.y * N + door.x] = 2; res[porch.y * N + porch.x] = 0
  // 2. Обычные комнаты
  const rooms = [], halls = style === 'halls', cave = style === 'cave', want = halls ? ri(9, 11) : ri(11, 15)
  for (let t = 0; t < 400 && rooms.length < want; t++) {
    const w = halls ? ri(6, 10) : ri(4, 8), h = halls ? ri(5, 8) : ri(4, 7), x = ri(2, N - w - 2), y = ri(2, N - h - 2)
    let ok = true
    for (let j = y - 2; j < y + h + 2 && ok; j++) for (let i = x - 2; i < x + w + 2; i++) if (at(g, i, j) || (i >= 0 && j >= 0 && i < N && j < N && res[j * N + i])) { ok = false; break }
    if (!ok) continue
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      // у пещер рваные края: углы скруглены, кое-где камень
      if (cave) { const u = (i - x - (w - 1) / 2) / (w / 2), v = (j - y - (h - 1) / 2) / (h / 2); if (u * u + v * v > .95 + rand() * .45) continue }
      g[j * N + i] = 1
    }
    rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) })
  }
  if (rooms.length < (halls ? 7 : 9)) return null
  // 3. Коридоры: остовное дерево + несколько петель, путь в обход резерва
  const noise = Float32Array.from({ length: N * N }, () => rand() * 1.6)
  const dig = (a, b) => {
    const dist = new Float64Array(N * N).fill(1e9), prev = new Int32Array(N * N).fill(-1), q = [[0, a.y * N + a.x]], end = b.y * N + b.x
    dist[q[0][1]] = 0
    while (q.length) {
      let m = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[m][0]) m = i
      const [d, c] = q[m]; q[m] = q[q.length - 1]; q.pop()
      if (d > dist[c]) continue
      if (c === end) break
      const x = c % N, y = (c / N) | 0
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, k = ny * N + nx
        if (nx < 2 || ny < 2 || nx > N - 3 || ny > N - 3 || res[k] || g[k] > 1) continue
        const nd = d + (g[k] ? .6 : 1.4 + noise[k])
        if (nd < dist[k]) { dist[k] = nd; prev[k] = c; q.push([nd, k]) }
      }
    }
    if (dist[end] > 1e8) return false
    for (let c = end; c !== -1; c = prev[c]) if (!g[c]) g[c] = 1
    return true
  }
  const C = r => ({ x: r.cx, y: r.cy }), D = (a, b) => Math.hypot(a.cx - b.cx, a.cy - b.cy), inT = [rooms[0]], out = rooms.slice(1)
  while (out.length) {
    let best = [1e9]
    for (const a of inT) out.forEach((b, i) => { const d = D(a, b); if (d < best[0]) best = [d, a, b, i] })
    if (!dig(C(best[1]), C(best[2]))) return null
    inT.push(best[2]); out.splice(best[3], 1)
  }
  for (let i = 0; i < 3; i++) { const a = rooms[ri(0, rooms.length - 1)], b = rooms[ri(0, rooms.length - 1)]; if (a !== b) dig(C(a), C(b)) }
  const near = [...rooms].sort((a, b) => Math.hypot(a.cx - porch.x, a.cy - porch.y) - Math.hypot(b.cx - porch.x, b.cy - porch.y))[0]
  if (!dig(C(near), porch)) return null
  if (style === 'wide' || halls) for (const k of [...g.keys()].filter(k => g[k] === 1)) { const x = k % N, y = (k / N) | 0; for (const q of [k + 1, k + N]) if (!g[q] && !res[q] && x < N - 4 && y < N - 4 && !res[q + 1] && !res[q + N]) g[q] = 1 }
  // 4. Старт далеко от двери; ключ в одной из самых дальних от старта комнат
  const fromDoor = flood(g, porch), start = [...rooms].sort((a, b) => fromDoor[b.cy * N + b.cx] - fromDoor[a.cy * N + a.cx])[ri(0, 2)]
  const fs = flood(g, C(start)), far = rooms.filter(r => r !== start).sort((a, b) => fs[b.cy * N + b.cx] - fs[a.cy * N + a.cx])
  const keyRoom = far[ri(0, 2)], others = rooms.filter(r => r !== start && r !== keyRoom)
  start.start = true; keyRoom.key = true
  const spot = r => { for (let t = 0; t < 40; t++) { const x = ri(r.x, r.x + r.w - 1), y = ri(r.y, r.y + r.h - 1); if (g[y * N + x] === 1) return { x, y } } return C(r) }
  const mobs = [], chests = []
  for (const r of others) { const n = r.w * r.h > 34 ? ri(1, 2) : ri(0, 3) ? 1 : 0; for (let i = 0; i < n; i++) mobs.push(spot(r)) }
  mobs.push({ ...spot(keyRoom), guard: true })
  // клетку можно занять, только если все остальные остаются достижимы
  const total = () => flood(g, C(start)).filter(v => v >= 0).length, canBlock = (k, v) => { const t = total(), was = g[k]; g[k] = v; const ok = total() === t - 1; g[k] = was; return ok }, busy = new Set([C(start), C(keyRoom), porch, ...mobs].map(p => p.y * N + p.x)), taken = k => busy.has(k) || busy.has(k + 1) || busy.has(k - 1) || busy.has(k + N) || busy.has(k - N)
  const cr = [...others].sort(() => rand() - .5).slice(0, ri(2, 4))
  for (const r of cr) for (let t = 0; t < 60; t++) {
    const p = spot(r), k = p.y * N + p.x; if (at(g, p.x, p.y - 1) || taken(k) || g[k] !== 1 || !canBlock(k, 0)) continue
    chests.push(p); busy.add(k); g[k] = 5; break
  }
  // озёра посреди комнат
  if (pools) for (const r of rooms) if (r !== start && r.w * r.h >= 24 && rand() < .75) {
    let c = spot(r); for (let n = ri(3, 7), t = 0; n > 0 && t < 40; t++) { const k = c.y * N + c.x; if (g[k] === 1 && !taken(k) && canBlock(k, 4)) { g[k] = 4; n-- } const [dx, dy] = DIRS[ri(0, 3)], x = c.x + dx, y = c.y + dy; if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) c = { x, y } }
  }
  for (const c of chests) g[c.y * N + c.x] = 1
  return { g, rooms, boss, door, porch, start: C(start), key: { x: keyRoom.cx, y: keyRoom.cy }, mobs, chests }
}
// Расстояния от точки; дверь (2) непроходима, пока open=false
export function flood(g, from, open = false) {
  const d = new Int32Array(N * N).fill(-1), q = [from.y * N + from.x]; d[q[0]] = 0
  for (let i = 0; i < q.length; i++) { const c = q[i], x = c % N, y = (c / N) | 0; for (const [dx, dy] of DIRS) { const v = at(g, x + dx, y + dy), k = (y + dy) * N + x + dx; if (v && v !== 4 && v !== 5 && (v !== 2 || open) && d[k] < 0) { d[k] = d[c] + 1; q.push(k) } } }
  return d
}
// Гарантии: ключ достижим без двери; босс недостижим без двери и достижим с ней; дверь ровно одна
export function verify(d) {
  const { g } = d, shut = flood(g, d.start), open = flood(g, d.start, true), k = p => p.y * N + p.x
  if (shut[k(d.key)] < 0 || shut[k(d.porch)] < 0 || open[d.boss.cy * N + d.boss.cx] < 0) return false
  for (let i = 0; i < N * N; i++) { if (g[i] === 3 && shut[i] >= 0) return false; if (g[i] && g[i] !== 4 && open[i] < 0) return false }
  for (let y = d.boss.y - 1; y <= d.boss.y + d.boss.h; y++) for (let x = d.boss.x - 1; x <= d.boss.x + d.boss.w; x++) {
    const edge = y < d.boss.y || x < d.boss.x || y === d.boss.y + d.boss.h || x === d.boss.x + d.boss.w
    if (edge && at(g, x, y) && !(x === d.door.x && y === d.door.y)) return false
  }
  return [...d.mobs, ...d.chests].every(m => shut[k(m)] >= 0)
}

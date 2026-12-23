// Мастерская кубика: каждый собирает свой d20 — форма, украшение, материал, цвета, цифры, бросок, след, двадцатка, единица, свечение.
// h.dice — что выбрано, h.diceOwn — что куплено. Простое бесплатно, особое за золото. Модуль общий для боя и для предпросмотра.
import * as THREE from 'three'

// ─── Каталог ───  [id, название, цена, описание]
const L = a => a.map(([id, name, price, about = '']) => ({ id, name, price, about }))
export const PARTS = {
  shape: { name: 'Форма', list: L([['classic', 'Классический', 0, 'Ровный двадцатигранник'], ['crystal', 'Кристалл', 300, 'Вытянутый, как кристалл из пещеры'], ['gem', 'Самоцвет', 300, 'Приплюснутый, как огранённый камень'], ['twist', 'Витой', 800, 'Грани закручены спиралью'], ['shard', 'Осколок', 800, 'Рваный, будто отколот от скалы'], ['star', 'Звезда', 1400, 'Углы вытянуты лучами']]) },
  decor: { name: 'Украшение', list: L([['none', 'Без украшения', 0], ['cage', 'Клетка', 700, 'Светящиеся рёбра вокруг'], ['ring', 'Кольцо', 900, 'Кольцо кружит вокруг кубика'], ['spikes', 'Шипы', 1200, 'Шипы на каждом углу'], ['horns', 'Рога', 1500, 'Два загнутых рога'], ['moons', 'Спутники', 1800, 'Три луны на орбите'], ['crown', 'Корона', 3000, 'Над кубиком парит корона']]) },
  mat: { name: 'Материал', list: L([['paint', 'Краска', 0, 'Матовая краска'], ['polish', 'Лак', 200, 'Блестит на свету'], ['wood', 'Дерево', 400, 'Резной, с годовыми кольцами'], ['bone', 'Кость', 500, 'Старая кость с крапинами'], ['metal', 'Металл', 600, 'Тяжёлый, с бликом'], ['marble', 'Мрамор', 700, 'Камень с прожилками'], ['glass', 'Стекло', 1500, 'Прозрачный, внутри светится сердце'], ['night', 'Звёздная ночь', 2500, 'Внутри мерцают звёзды'], ['lava', 'Лава', 3500, 'По трещинам течёт огонь'], ['ice', 'Ледяная Присяга', 4000, 'Как реликвия: лёд, руны и сияние']]) },
  font: { name: 'Цифры', list: L([['plain', 'Простые', 0], ['serif', 'Книжные', 150, 'С засечками'], ['roman', 'Римские', 400, 'I, V, X'], ['runes', 'Руны', 900, 'Руна и маленькая цифра']]) },
  anim: { name: 'Бросок', list: L([['tumble', 'Кувырок', 0, 'Катится через стол'], ['drop', 'С неба', 500, 'Падает сверху и подпрыгивает'], ['top', 'Волчок', 500, 'Крутится на месте'], ['arc', 'Через голову', 700, 'Летит высокой дугой'], ['spiral', 'Вихрь', 1500, 'Влетает по спирали'], ['blink', 'Телепорт', 1500, 'Исчезает и появляется'], ['slam', 'Удар', 2500, 'Взлетает и бьёт о стол']]) },
  trail: { name: 'След', list: L([['none', 'Без следа', 0], ['sparks', 'Искры', 300], ['smoke', 'Дым', 600], ['fire', 'Пламя', 900], ['frost', 'Иней', 900], ['stars', 'Звёзды', 1200], ['petals', 'Лепестки', 1200], ['blood', 'Кровь', 1500], ['shadow', 'Тени', 2000]]) },
  crit: { name: 'Двадцатка', list: L([['gold', 'Золото', 0, 'Кубик становится золотым'], ['sun', 'Солнце', 1500, 'Взрыв лучей'], ['firework', 'Салют', 2000, 'Разноцветные огни'], ['lightning', 'Молния', 2500, 'Бьёт молния'], ['crown', 'Венец', 3000, 'Над кубиком загорается венец'], ['dragon', 'Пламя дракона', 4000, 'Кольцо огня']]) },
  fumble: { name: 'Единица', list: L([['crack', 'Трещина', 0, 'Кубик краснеет'], ['smoke', 'Чад', 600, 'Чёрный дым'], ['skull', 'Череп', 1500, 'Зелёные духи'], ['shatter', 'Осколки', 2500, 'Кубик разлетается и собирается']]) },
  aura: { name: 'Свечение', list: L([['none', 'Без свечения', 0], ['soft', 'Мягкое', 800, 'Ровный ореол'], ['pulse', 'Пульс', 1200, 'Ореол дышит'], ['flame', 'Огонёк', 1800, 'Над кубиком пляшет огонь']]) },
}
export const SLOTS = Object.keys(PARTS)
export const COLORS = ['#8f2f35', '#c23b3b', '#e0703a', '#e0a53c', '#f0d878', '#6aa04a', '#2f7a5a', '#3aa0a0', '#3a6ac2', '#5a3aa0', '#a04ac2', '#e070b0', '#fbeeda', '#c8c0b0', '#6a6474', '#1c1820']
export const DEF = { shape: 'classic', decor: 'none', mat: 'paint', font: 'plain', anim: 'tumble', trail: 'none', crit: 'gold', fumble: 'crack', aura: 'none', body: '#8f2f35', ink: '#fbeeda', edge: '#5d1a22', glow: '#ffd86a' }
export const FOE = { ...DEF, body: '#3a3446', ink: '#e8dff0', edge: '#211c2b' }
// готовые наборы: выбирают всё сразу
export const SETS = [
  { name: 'Ледяная Присяга', l: { shape: 'crystal', decor: 'cage', mat: 'ice', font: 'runes', anim: 'spiral', trail: 'frost', crit: 'sun', fumble: 'shatter', aura: 'pulse', body: '#bfe8ff', ink: '#1a2a40', edge: '#5ab0e8', glow: '#9fe0ff' } },
  { name: 'Драконья кость', l: { shape: 'shard', decor: 'horns', mat: 'bone', font: 'runes', anim: 'slam', trail: 'fire', crit: 'dragon', fumble: 'smoke', aura: 'flame', body: '#e8dcc0', ink: '#5a1a10', edge: '#8a3a20', glow: '#ff7a3a' } },
  { name: 'Пиратский дублон', l: { shape: 'gem', decor: 'ring', mat: 'metal', font: 'roman', anim: 'arc', trail: 'sparks', crit: 'firework', fumble: 'smoke', aura: 'soft', body: '#e0a53c', ink: '#3a1d10', edge: '#8a5a1a', glow: '#ffe08a' } },
  { name: 'Змеиный глаз', l: { shape: 'twist', decor: 'spikes', mat: 'marble', font: 'serif', anim: 'top', trail: 'petals', crit: 'lightning', fumble: 'skull', aura: 'pulse', body: '#2f7a5a', ink: '#f0d878', edge: '#1a3a2a', glow: '#8aff9a' } },
  { name: 'Звёздная ночь', l: { shape: 'star', decor: 'moons', mat: 'night', font: 'serif', anim: 'blink', trail: 'stars', crit: 'firework', fumble: 'shatter', aura: 'soft', body: '#1c1a3a', ink: '#f0e8ff', edge: '#6a5ac2', glow: '#c8b0ff' } },
  { name: 'Кровавая луна', l: { shape: 'shard', decor: 'crown', mat: 'lava', font: 'plain', anim: 'slam', trail: 'blood', crit: 'crown', fumble: 'skull', aura: 'flame', body: '#2a0c10', ink: '#ffd0a0', edge: '#ff3a20', glow: '#ff5a2a' } },
]
export const part = (slot, id) => PARTS[slot]?.list.find(p => p.id === id)
const HEX = /^#[0-9a-f]{6}$/i
// вид кубика героя без мусора: чужое и непокупное заменяется простым
export function look(h) {
  const d = h?.dice || {}, o = { ...DEF }
  for (const s of SLOTS) if (part(s, d[s]) && owns(h, s, d[s])) o[s] = d[s]
  for (const c of ['body', 'ink', 'edge', 'glow']) if (HEX.test(d[c] || '')) o[c] = d[c]
  return o
}
// то же для чужого кубика, пришедшего по сети: проверяем только, что такие детали есть
export function clean(d) { if (!d || typeof d !== 'object') return null; const o = { ...DEF }; for (const s of SLOTS) if (part(s, d[s])) o[s] = d[s]; for (const c of ['body', 'ink', 'edge', 'glow']) if (HEX.test(d[c] || '')) o[c] = d[c]; return o }
export const owns = (h, s, id) => !part(s, id)?.price || !!h?.diceOwn?.includes(s + ':' + id)
export function buy(h, s, id) { const p = part(s, id); if (!p || owns(h, s, id) || (h.gold || 0) < p.price) return false; h.gold -= p.price; (h.diceOwn ||= []).push(s + ':' + id); return true }
export function pick(h, s, v) { h.dice = { ...look(h), ...(h.dice || {}), [s]: v } }
// короткая строка для сети: детали и цвета через черту
export const pack = l => [...SLOTS.map(s => l[s]), l.body, l.ink, l.edge, l.glow].join('|')
export function unpack(t) { if (typeof t !== 'string' || t.length > 200) return null; const a = t.split('|'), o = {}; SLOTS.forEach((s, i) => (o[s] = a[i])); ['body', 'ink', 'edge', 'glow'].forEach((c, i) => (o[c] = a[SLOTS.length + i])); return clean(o) }
export const keyOf = l => SLOTS.map(s => l[s]).join('|') + '|' + [l.body, l.ink, l.edge, l.glow].join('')

// ─── Рисунок граней ───
const CELL = 64, ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX']
const rnd = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') }
function pattern(g, mat, l, W, H, glowOnly) {
  const r = rnd(7)
  if (mat === 'wood') { for (let y = 0; y < H; y += 2) { g.fillStyle = mix(l.body, '#000000', .12 + .12 * Math.sin(y * .23 + Math.sin(y * .05) * 3)); g.fillRect(0, y, W, 1) } }
  if (mat === 'marble') { g.strokeStyle = mix(l.body, '#ffffff', .45); g.lineWidth = 1.2; for (let i = 0; i < 26; i++) { g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .5) * 40; y += r() * 22; g.lineTo(x, y) } g.stroke() } }
  if (mat === 'bone') for (let i = 0; i < 500; i++) { g.fillStyle = mix(l.body, '#5a4a30', .2 + r() * .3); g.fillRect(r() * W, r() * H, 1 + r() * 2, 1) }
  if (mat === 'metal') { const gr = g.createLinearGradient(0, 0, W, H); for (let i = 0; i <= 10; i++) gr.addColorStop(i / 10, i % 2 ? mix(l.body, '#ffffff', .35) : mix(l.body, '#000000', .25)); g.fillStyle = gr; g.globalAlpha = .55; g.fillRect(0, 0, W, H); g.globalAlpha = 1 }
  if (mat === 'night') for (let i = 0; i < 260; i++) { g.fillStyle = i % 9 ? '#ffffff' : l.glow; const s = r() < .1 ? 2 : 1; g.globalAlpha = glowOnly ? 1 : .5 + r() * .5; g.fillRect(r() * W, r() * H, s, s) }
  if (mat === 'lava') { g.strokeStyle = glowOnly ? l.glow : mix(l.glow, '#ffffff', .2); g.lineWidth = 2; for (let i = 0; i < 40; i++) { g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - .5) * 30; y += (r() - .5) * 30; g.lineTo(x, y) } g.stroke() } }
  if (mat === 'ice') { for (let i = 0; i < 120; i++) { g.fillStyle = '#ffffff'; g.globalAlpha = .25 + r() * .5; g.fillRect(r() * W, r() * H, 1, 1 + r() * 3) } g.globalAlpha = 1 }
  g.globalAlpha = 1
}
function rune(g, n, x, y, ink) { g.strokeStyle = ink; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x, y + 10); const b = n.toString(2).padStart(5, '0'); for (let i = 0; i < 5; i++) if (b[i] === '1') { const yy = y - 13 + i * 5, s = i % 2 ? 1 : -1; g.moveTo(x, yy); g.lineTo(x + s * 8, yy + 5) } g.stroke() }
function atlas(l, mode = 'base') {
  const W = CELL * 5, H = CELL * 4, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')
  const glowOnly = mode === 'glow'; g.fillStyle = glowOnly ? '#000000' : l.body; g.fillRect(0, 0, W, H)
  if (glowOnly) { if (['night', 'lava'].includes(l.mat)) pattern(g, l.mat, l, W, H, true) } else pattern(g, l.mat, l, W, H)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  for (let i = 0; i < 20; i++) {
    const x = (i % 5) * CELL + 32, y = ((i / 5) | 0) * CELL + 32, R = 31, n = i + 1
    if (!glowOnly) { g.beginPath(); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k * Math.PI * 2) / 3; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R) } g.closePath(); g.strokeStyle = l.edge; g.lineWidth = 3; g.stroke() }
    const ink = glowOnly ? (l.mat === 'ice' || l.mat === 'glass' ? l.glow : '#000000') : l.ink
    if (glowOnly && ink === '#000000') continue
    if (l.font === 'runes') { rune(g, n, x, y, ink); g.fillStyle = ink; g.font = '700 11px Handjet, sans-serif'; g.fillText(n, x, y + 17) }
    else { g.fillStyle = ink; g.font = l.font === 'serif' ? '700 25px Georgia, "Times New Roman", serif' : l.font === 'roman' ? `700 ${ROMAN[i].length > 3 ? 15 : 20}px Georgia, serif` : '700 27px Handjet, sans-serif'; g.fillText(l.font === 'roman' ? ROMAN[i] : n, x, y + 2); if ((n === 6 || n === 9) && l.font !== 'roman') g.fillRect(x - 6, y + 13, 12, 2) }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}

// ─── Форма ───
const SH = {
  classic: v => v,
  crystal: v => v.set(v.x * .82, v.y * 1.38, v.z * .82),
  gem: v => v.set(v.x * 1.16, v.y * .72, v.z * 1.16),
  twist: v => { const a = v.y * .55, c = Math.cos(a), s = Math.sin(a); return v.set(v.x * c - v.z * s, v.y, v.x * s + v.z * c) },
  shard: v => { const k = 1 + .18 * Math.sin(v.x * 7.1 + v.y * 3.3) * Math.cos(v.z * 5.7 - v.y * 2.1); return v.multiplyScalar(k).set(v.x, v.y * 1.08, v.z) },
  star: v => v.multiplyScalar(1.28),
}
function geometry(shape) {
  const geo = new THREE.IcosahedronGeometry(1, 0), pos = geo.attributes.position, uv = geo.attributes.uv, faces = []
  for (let f = 0; f < 20; f++) {
    const v = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(pos, f * 3 + k)), c = v[0].clone().add(v[1]).add(v[2]).divideScalar(3), n = c.clone().normalize(), up = v[0].clone().sub(c).normalize(), right = up.clone().cross(n)
    faces.push({ n, up, right, v, c, num: 0 })
  }
  let k = 1; for (const f of faces) if (!f.num) { f.num = k; faces.find(o => o.n.dot(f.n) < -.99).num = 21 - k; k++ }
  const mx = [1, 13, 5, 9, 3, 15, 7, 17, 10, 2]; faces.forEach(f => { f.num = f.num <= 10 ? mx[f.num - 1] : 21 - mx[20 - f.num] })
  faces.forEach((f, i) => f.v.forEach((v, j) => { const d = v.clone().sub(f.c), r = f.v[0].distanceTo(f.c), x = (d.dot(f.right) / r) * 31, y = (d.dot(f.up) / r) * 31, cx = ((f.num - 1) % 5) * CELL + 32, cy = (((f.num - 1) / 5) | 0) * CELL + 32; uv.setXY(i * 3 + j, (cx + x) / (CELL * 5), 1 - (cy - y) / (CELL * 4)) }))
  if (shape === 'star') { // звезда: центр каждой грани утоплен — углы торчат лучами
    const tri = []; for (let f = 0; f < 20; f++) { const P = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(pos, f * 3 + k).multiplyScalar(1.3)), U = [0, 1, 2].map(k => new THREE.Vector2().fromBufferAttribute(uv, f * 3 + k)), c = faces[f].c.clone().multiplyScalar(.82), uc = U[0].clone().add(U[1]).add(U[2]).divideScalar(3); for (let k = 0; k < 3; k++) tri.push([P[k], P[(k + 1) % 3], c, U[k], U[(k + 1) % 3], uc]) }
    const p2 = new Float32Array(tri.length * 9), u2 = new Float32Array(tri.length * 6); tri.forEach((t, i) => { for (let k = 0; k < 3; k++) { p2.set(t[k].toArray(), i * 9 + k * 3); u2.set(t[3 + k].toArray(), i * 6 + k * 2) } })
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(p2, 3)); g2.setAttribute('uv', new THREE.BufferAttribute(u2, 2)); g2.computeVertexNormals(); return { geo: g2, faces }
  }
  const v = new THREE.Vector3(); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); SH[shape](v); pos.setXYZ(i, v.x, v.y, v.z) }
  // после искажения грань смотрит иначе: кубик ложится по новой нормали грани
  faces.forEach((f, i) => { const P = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(pos, i * 3 + k)), n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize(), c = P[0].clone().add(P[1]).add(P[2]).divideScalar(3), up = P[0].clone().sub(c).projectOnPlane(n).normalize(); f.n = n; f.up = up; f.right = up.clone().cross(n) })
  geo.computeVertexNormals(); return { geo, faces }
}
function material(l, map, glow) {
  const shiny = { polish: [40, '#5a5a5a'], metal: [60, '#8a7a5a'], glass: [70, '#7a7a7a'], ice: [50, '#6a7a8a'], night: [30, '#4a4a6a'], lava: [12, '#5a3020'], marble: [24, '#4a4a4a'] }[l.mat] // блик мягкий: на плоских гранях яркий блик заливает грань белым
  const o = { map, flatShading: true }
  if (['night', 'lava', 'ice', 'glass'].includes(l.mat)) Object.assign(o, { emissive: new THREE.Color(l.mat === 'night' || l.mat === 'lava' ? '#ffffff' : l.glow), emissiveMap: glow, emissiveIntensity: l.mat === 'lava' ? 1.4 : .9 })
  if (l.mat === 'glass') Object.assign(o, { transparent: true, opacity: .62 })
  if (l.mat === 'ice') Object.assign(o, { transparent: true, opacity: .9 })
  return shiny ? new THREE.MeshPhongMaterial({ ...o, shininess: shiny[0], specular: new THREE.Color(shiny[1]) }) : new THREE.MeshLambertMaterial(o)
}

// ─── Частицы над кубиком (своя сцена, без земли) ───
class Puff {
  constructor(scene, n = 260, add = true) { this.p = Array.from({ length: n }, () => ({ life: 0 })); this.i = 0; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: add ? 1 : .8, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false }), n); this.m.frustumCulled = false; this.m.renderOrder = 5; this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); scene.add(this.m); for (let i = 0; i < n; i++) { this.o.scale.setScalar(0); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix) } }
  emit(x, y, z, cols, n, o = {}) { const { v = 2, up = 0, g = 0, size = .08, life = .6, spread = .15, drag = 0, add = true } = o; for (let k = 0; k < n; k++) { const i = (this.i = (this.i + 1) % this.p.length), a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = v * (.3 + Math.random() * .7); Object.assign(this.p[i], { x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread, z: z + (Math.random() - .5) * spread, vx: Math.sin(b) * Math.cos(a) * s, vy: Math.cos(b) * s + up, vz: Math.sin(b) * Math.sin(a) * s * .4, g, life: life * (.6 + Math.random() * .6), L: life, size: size * (.6 + Math.random() * .8), drag, col: cols[(Math.random() * cols.length) | 0], spin: Math.random() * 6 }) } }
  update(dt) { const o = this.o; let any = false; this.p.forEach((p, i) => { if (p.life <= 0 && !p.on) return; p.life -= dt; p.on = p.life > 0; any = true; p.vy -= p.g * dt; const d = 1 - p.drag * dt; p.vx *= d; p.vy *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.spin += dt * 5; o.position.set(p.x, p.y, p.z); o.rotation.set(p.spin, p.spin * .7, 0); o.scale.setScalar(p.on ? p.size * Math.min(1, p.life / (p.L * .5)) : 0); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.c.set(p.col); this.m.setColorAt(i, this.c) }); if (any) { this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true } }
}
const TRAIL = {
  sparks: [['#ffe08a', '#ffffff', '#ffb040'], { v: 1.2, g: 3, size: .06, life: .4 }, 2],
  smoke: [['#6a6474', '#4a4450', '#8a8494'], { v: .3, up: .6, size: .16, life: .8, drag: 1 }, 1],
  fire: [['#ff7a2a', '#ffd04a', '#ff3a1a'], { v: .5, up: 1.4, size: .12, life: .5, drag: 1 }, 3],
  frost: [['#bfe8ff', '#ffffff', '#7ac8ff'], { v: .5, g: 1, size: .07, life: .7 }, 2],
  stars: [['#ffffff', '#ffe8a0', '#c8b0ff'], { v: .4, size: .07, life: .9 }, 2],
  petals: [['#ff9ab8', '#ffd0e0', '#e070b0'], { v: .5, g: 1.2, size: .09, life: 1 }, 1],
  blood: [['#c01a1a', '#7a0a0a', '#ff3a3a'], { v: .7, g: 4, size: .08, life: .6 }, 2],
  shadow: [['#3a2a4a', '#1a1024', '#5a3a7a'], { v: .3, up: .3, size: .2, life: .9, drag: 1.5, add: false }, 2],
}

// ─── Сам кубик: собирается по виду, умеет бросаться и показывать двадцатку и единицу ───
export function makeDie(l = DEF) {
  const { geo, faces } = geometry(l.shape), base = atlas(l), glowT = ['night', 'lava', 'ice', 'glass'].includes(l.mat) ? atlas(l, 'glow') : null
  const skins = { me: base, gold: atlas({ ...l, mat: 'metal', body: '#e0a53c', ink: '#3a1d10', edge: '#fff2b0' }), bad: atlas({ ...l, mat: 'paint', body: '#1c1218', ink: '#ff5a4a', edge: '#ff3b30' }), bolt: atlas({ ...l, mat: 'polish', body: '#e8f4ff', ink: '#2a4aa0', edge: '#7ab0ff' }), dragon: atlas({ ...l, mat: 'lava', body: '#ff6a1a', ink: '#2a0a04', edge: '#ffd04a', glow: '#ffd04a' }), smoke: atlas({ ...l, mat: 'paint', body: '#3a3a40', ink: '#a8a0a8', edge: '#1a1a20' }), skull: atlas({ ...l, mat: 'paint', body: '#14201a', ink: '#8aff9a', edge: '#3a8a4a' }) }
  const mat = material(l, base, glowT), mesh = new THREE.Mesh(geo, mat), g = new THREE.Group(); g.add(mesh); mesh.renderOrder = 2
  const G = l.glow, extra = [], spin = []
  const glowM = (o = .9) => new THREE.MeshBasicMaterial({ color: G, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })
  // сердце стеклянного кубика
  if (l.mat === 'glass') { const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 1), glowM(.85)); mesh.add(core); spin.push(t => { core.scale.setScalar(1 + .12 * Math.sin(t * 4)); core.rotation.y = t }) }
  if (l.mat === 'lava') spin.push(t => { mat.emissiveIntensity = 1.1 + .5 * Math.sin(t * 3.1) })
  if (l.mat === 'night') spin.push(t => { mat.emissiveIntensity = .7 + .35 * Math.sin(t * 5.3) ** 2 })
  // украшения
  const ico = new THREE.IcosahedronGeometry(1, 0), verts = []; { const p = ico.attributes.position, seen = new Set(); for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = v.toArray().map(x => x.toFixed(3)).join(); if (!seen.has(k)) { seen.add(k); SH[l.shape === 'star' ? 'star' : l.shape](v); verts.push(v) } } }
  if (l.decor === 'cage') { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 1), new THREE.LineBasicMaterial({ color: G, transparent: true, opacity: .95, blending: THREE.AdditiveBlending })); e.scale.setScalar(1.06); mesh.add(e); spin.push(t => { e.material.opacity = .6 + .4 * Math.sin(t * 4) ** 2 }) }
  if (l.decor === 'spikes') { const cg = new THREE.ConeGeometry(.15, .55, 6), cm = new THREE.MeshPhongMaterial({ color: l.edge, flatShading: true, shininess: 60 }); for (const v of verts) { const c = new THREE.Mesh(cg, cm); c.position.copy(v.clone().multiplyScalar(1.12)); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); mesh.add(c) } }
  if (l.decor === 'horns') { const cm = new THREE.MeshPhongMaterial({ color: mix(l.ink, '#e8dcc0', .5), flatShading: true, shininess: 40 }); for (const s of [-1, 1]) { const h = new THREE.Group(); for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.2 - i * .035, .23 - i * .035, .28, 7), cm); c.position.set(s * i * i * .028, i * .19, 0); c.rotation.z = -s * i * .22; h.add(c) } h.position.set(s * .42, .66, 0); h.rotation.z = -s * .3; g.add(h); extra.push(h) } }
  if (l.decor === 'ring') { const r = new THREE.Mesh(new THREE.TorusGeometry(1.55, .06, 6, 40), new THREE.MeshPhongMaterial({ color: l.edge, emissive: new THREE.Color(G), emissiveIntensity: .5, shininess: 80 })); g.add(r); extra.push(r); spin.push(t => { r.rotation.x = 1.2 + Math.sin(t * .9) * .3; r.rotation.y = t * 1.6 }) }
  if (l.decor === 'moons') { const ms = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.17, 1), new THREE.MeshPhongMaterial({ color: mix(G, '#ffffff', .4), emissive: new THREE.Color(G), emissiveIntensity: .6, flatShading: true })); g.add(m); extra.push(m); return m }); spin.push(t => ms.forEach((m, i) => { const a = t * (1.4 + i * .3) + i * 2.1, R = 1.6 + i * .15; m.position.set(Math.cos(a) * R, Math.sin(a * 1.3) * .5, Math.sin(a) * R * .6) })) }
  if (l.decor === 'crown') { const cr = crown(G); cr.position.y = 1.3; g.add(cr); extra.push(cr); spin.push(t => { cr.rotation.y = t * 1.2; cr.position.y = 1.3 + Math.sin(t * 2) * .08 }) }
  // свечение
  let aura = null; if (l.aura === 'soft' || l.aura === 'pulse') { aura = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: G, transparent: true, opacity: .32, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })); aura.scale.setScalar(1.1); mesh.add(aura); spin.push(t => { if (l.aura === 'pulse') { aura.material.opacity = .15 + .3 * Math.sin(t * 3) ** 2; aura.scale.setScalar(1.08 + .06 * Math.sin(t * 3)) } }) }
  // венец для двадцатки: прячется, пока не выпало 20
  const halo = crown('#ffd86a'); halo.visible = false; halo.scale.setScalar(1.15); g.add(halo)
  const target = num => { const f = faces.find(q => q.num === num), m = new THREE.Matrix4().makeBasis(f.right, f.up, f.n); return new THREE.Quaternion().setFromRotationMatrix(m).invert() }
  let puff = null, fly = 0; const E0 = mat.emissive ? mat.emissive.clone() : null
  const D = {
    g, mesh, skins, faces, target, look: l, key: keyOf(l),
    attach(scene) { scene.add(g); const a = new Puff(scene, 260), n = new Puff(scene, 120, false); puff = { m: a.m, n, emit: (x, y, z, c, k, o = {}) => (o.add === false ? n : a).emit(x, y, z, c, k, o), update: dt => { a.update(dt); n.update(dt) } }; return D },
    skin(k) { mat.map = skins[k] || base; if (k === 'me') { mat.emissiveMap = glowT; if (E0) mat.emissive.copy(E0) } else { mat.emissiveMap = null; mat.emissive?.set(k === 'dragon' ? '#ff6a1a' : '#000000') } mat.needsUpdate = true },
    reset() { D.skin('me'); halo.visible = false; mesh.visible = true; mesh.scale.setScalar(1); shards.forEach(s => (s.visible = false)) },
    // бросок: где кубик в доле q от 0 до 1; side — с какой стороны прилетает
    move(a, q, aspect, portrait) {
      const e = 1 - (1 - q) ** 3, y0 = portrait ? 1.25 : 1.05, X = a.side * 3.2 * aspect, an = l.anim
      let ang = (1 - e) * a.spin, x = a.side * (1 - e) * 3.2 * aspect, y = y0 + Math.abs(Math.cos(q * Math.PI * 2.5)) * (1 - q) ** 1.4 * 1.7, sc = 1
      if (an === 'drop') { x = 0; y = y0 + (1 - Math.min(1, q * 1.6)) ** 2 * 5 + Math.abs(Math.sin(Math.min(1, q * 1.6) * Math.PI * 3)) * (1 - q) * 1.2 }
      if (an === 'top') { x = 0; y = y0 - (1 - e) * 1.2; ang = (1 - e) * a.spin * 2.4; sc = .3 + .7 * Math.min(1, q * 3) }
      if (an === 'arc') { x = X * (1 - e); y = y0 + Math.sin(e * Math.PI) * 3 }
      if (an === 'spiral') { const R = (1 - e) * 3.6 * aspect, t = e * 9; x = Math.cos(t) * R; y = y0 + Math.sin(t) * R * .45; sc = .4 + .6 * e }
      if (an === 'blink') { const st = Math.min(3, Math.floor(q * 4)), P = [[-.8, .9], [.9, .1], [-.3, -.5], [0, 0]][st]; x = P[0] * 2.4 * aspect * (st < 3 ? 1 : 0); y = y0 + P[1] * 1.4 * (st < 3 ? 1 : 0); const f = q * 4 % 1; sc = st < 3 ? Math.sin(f * Math.PI) : Math.min(1, f * 3); if (st < 3 && f < .08 && !a['b' + st]) { a['b' + st] = 1; D.burst(x, y, [l.glow, '#ffffff'], 16, { v: 2.5, size: .07, life: .35 }) } }
      if (an === 'slam') { if (q < .55) { const k = q / .55; x = X * (1 - k) * .6; y = y0 + Math.sin(k * Math.PI / 2) * 3.2 } else { const k = (q - .55) / .45; x = 0; y = y0 + 3.2 * Math.max(0, 1 - k * 3) ** 2; if (k > .33 && !a.hit) { a.hit = 1; a.slam = 1; D.burst(0, y0 - .8, ['#ffffff', l.glow, '#c8c0b0'], 30, { v: 4, size: .09, life: .5, g: 6 }) } } }
      const free = new THREE.Quaternion().setFromAxisAngle(a.ax, ang); g.position.set(x, y, 0); mesh.quaternion.copy(free.multiply(a.to)); g.scale.setScalar(Math.max(.001, sc) * a.s)
      fly = q < .92 ? 1 : 0
    },
    burst(x, y, cols, n, o) { puff?.emit(x, y, .5, cols, n, o) },
    // двадцатка и единица
    land(isC, isF) {
      const x = g.position.x, y = g.position.y, s = g.scale.x
      if (isC) { const c = l.crit
        if (c === 'gold') { D.skin('gold'); D.burst(x, y, ['#ffe08a', '#ffffff'], 26, { v: 3, size: .08 * s / .6, life: .6 }) }
        if (c === 'sun') { D.skin('gold'); for (let i = 0; i < 3; i++) setTimeout(() => D.burst(x, y, ['#fff6c0', '#ffd04a', '#ffffff'], 40, { v: 5 + i, size: .07, life: .7, drag: 1.5 }), i * 140) }
        if (c === 'firework') { for (let i = 0; i < 5; i++) setTimeout(() => D.burst(x + (Math.random() - .5) * 3, y + .5 + Math.random() * 1.6, [['#ff5a5a', '#ffe08a'], ['#5ac8ff', '#ffffff'], ['#8aff9a', '#f0d878'], ['#e070ff', '#ffd0f0']][i % 4], 30, { v: 3, g: 2, size: .07, life: .9 }), i * 160) }
        if (c === 'lightning') { D.skin('bolt'); bolt(x, y); setTimeout(() => bolt(x, y), 220); D.burst(x, y, ['#bfe0ff', '#ffffff'], 30, { v: 4, size: .06, life: .4 }) }
        if (c === 'crown') { D.skin('gold'); halo.visible = true; halo.position.set(0, 1.35, 0); D.burst(x, y + 1.2, ['#ffd86a', '#ffffff'], 30, { v: 2, up: 1, size: .07, life: .8 }) }
        if (c === 'dragon') { D.skin('dragon'); for (let i = 0; i < 4; i++) setTimeout(() => { for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; puff?.emit(x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, .5, ['#ff5a1a', '#ffd04a', '#ff3a1a'], 1, { v: .4, up: 1.2, size: .14, life: .6, drag: 1 }) } }, i * 120) }
      }
      if (isF) { const f = l.fumble
        if (f === 'crack') D.skin('bad')
        if (f === 'smoke') { D.skin('smoke'); for (let i = 0; i < 4; i++) setTimeout(() => D.burst(x, y, ['#2a2a30', '#4a4450', '#6a6474'], 14, { v: .6, up: .8, size: .22, life: 1.1, drag: 1.2, add: false }), i * 150) }
        if (f === 'skull') { D.skin('skull'); for (let i = 0; i < 3; i++) setTimeout(() => D.burst(x, y, ['#8aff9a', '#3a8a4a', '#c8ffd0'], 14, { v: .8, up: 1.2, size: .1, life: 1, drag: 1 }), i * 200) }
        if (f === 'shatter') { D.skin('bad'); mesh.visible = false; shatter(x, y, s); setTimeout(() => { mesh.visible = true }, 650) }
      }
    },
    update(dt, t) { for (const f of spin) f(t); if (fly && l.trail !== 'none') { const T = TRAIL[l.trail], q = g.position; if (Math.random() < dt * 60 * T[2] / 2) puff?.emit(q.x, q.y, .3, T[0], T[2], T[1]) } if (l.aura === 'flame' && g.visible && Math.random() < dt * 30) puff?.emit(g.position.x + (Math.random() - .5) * .5 * g.scale.x, g.position.y + .55 * g.scale.x, .4, [l.glow, '#ffd04a', '#ffffff'], 1, { v: .2, up: 1.2, size: .07, life: .5 }); shards.forEach(s => { if (!s.visible) return; s.userData.t += dt; const k = s.userData.t; s.position.addScaledVector(s.userData.v, dt); s.userData.v.multiplyScalar(1 - dt * 2.2); if (k > .35) s.position.lerp(s.userData.home, Math.min(1, dt * 9)); s.rotation.x += dt * 8; if (k > .65) s.visible = false }); halo.rotation.y = t * 1.5; puff?.update(dt) },
    dispose() { g.parent?.remove(g); if (puff) { puff.m.parent?.remove(puff.m); puff.n.m.parent?.remove(puff.n.m) } geo.dispose(); Object.values(skins).forEach(x => x.dispose()); glowT?.dispose() },
  }
  // осколки для единицы
  const shards = []; { const sg = new THREE.TetrahedronGeometry(.28), sm = new THREE.MeshLambertMaterial({ color: l.body, flatShading: true }); for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(sg, sm); s.visible = false; s.userData = { t: 0, v: new THREE.Vector3(), home: new THREE.Vector3() }; g.add(s); shards.push(s) } }
  function shatter() { shards.forEach(s => { s.visible = true; s.userData.t = 0; s.position.set(0, 0, 0); s.userData.v.set((Math.random() - .5) * 9, (Math.random() - .3) * 9, (Math.random() - .5) * 4); s.userData.home.set(0, 0, 0) }) }
  function bolt(x, y) { if (!g.parent) return; const pts = [new THREE.Vector3(x + (Math.random() - .5) * 2, y + 5, .4)]; for (let i = 1; i <= 7; i++) pts.push(new THREE.Vector3(x + (Math.random() - .5) * .9 * (1 - i / 8), y + 5 - i * (5 / 7), .4)); const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#e8f4ff', transparent: true, blending: THREE.AdditiveBlending })); g.parent.add(ln); let k = 0; const fade = () => { k++; ln.material.opacity = 1 - k / 10; if (k < 10) requestAnimationFrame(fade); else { ln.parent?.remove(ln); ln.geometry.dispose() } }; fade() }
  return D
}
function crown(c) {
  const g = new THREE.Group(), m = new THREE.MeshPhongMaterial({ color: '#e8b040', emissive: new THREE.Color(c), emissiveIntensity: .45, shininess: 90, flatShading: true })
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.46, .5, .18, 10, 1, true), m); band.material.side = THREE.DoubleSide; g.add(band)
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, s = new THREE.Mesh(new THREE.ConeGeometry(.09, .3, 4), m); s.position.set(Math.cos(a) * .47, .22, Math.sin(a) * .47); g.add(s); const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.05), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ff3a4a' : '#5ac8ff' })); gem.position.set(Math.cos(a) * .5, 0, Math.sin(a) * .5); g.add(gem) }
  return g
}

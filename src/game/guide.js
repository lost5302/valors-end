// Проводник: светлячок летит впереди героя к цели дела, на земле загораются огоньки по настоящей дороге, а над целью стоит столб света.
import * as THREE from 'three'
import { S } from '../store.js'
import * as TK from './tasks.js'
import { glow } from './world.js'
const { min, max, abs, hypot, sin, cos, atan2, PI } = Math
export const els = { arrow: null, dist: null, where: null } // стрелка и шаги на карточке: пишем прямо в разметку, без перерисовки
const N = 26; let G = null, scene = null, root = null, dots = null, fly = null, beam = null, ring = null, tail = [], O = new THREE.Object3D(), C = new THREE.Color()
let aim = null, path = null, job = null, W0 = null, cell = null, tk = null, tAim = 0, tDom = 0, from = [0, 0], F = { x: 0, y: 1.6, z: 0, on: 0 }, k = 0, seek = 0
export const on = h => !h?.noGuide
export const target = () => aim
export function init(g, sc) {
  G = g; scene = sc; root = new THREE.Group(); root.visible = false; scene.add(root)
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-PI / 2); dots = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: glow('#ffffff', 1).material.map, color: '#ffffff', transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), N); dots.frustumCulled = false; for (let i = 0; i < N; i++) dots.setColorAt(i, C.set('#ffb830')); root.add(dots)
  fly = new THREE.Group(); const a = glow('#ffe08a', 1.5, .8), b = glow('#ffffff', .5, 1), l = new THREE.PointLight('#ffc860', 0, 6, 1.6); fly.add(a, b, l); fly.userData = { a, b, l }; root.add(fly); for (let i = 0; i < 7; i++) { const q = glow('#ffcf6a', .5 - i * .05, .5 - i * .06); tail.push({ q, x: 0, y: 0, z: 0 }); root.add(q) }
  const bg = new THREE.CylinderGeometry(.55, .8, 9, 20, 1, true); bg.translate(0, 4.5, 0)
  beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Color('#ffd070') } }, vertexShader: 'varying vec2 v;varying float r;void main(){v=uv;vec3 n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);r=abs(dot(n,normalize(p.xyz)));gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 v;varying float r;uniform float t,k;uniform vec3 c;void main(){float a=pow(1.-v.y,2.2)*smoothstep(0.,.9,r)*(.8+.2*sin(t*2.+v.y*9.));gl_FragColor=vec4(c*a*k*1.5,min(1.,a*k*1.3));}' })); beam.frustumCulled = false; root.add(beam)
  const rg = new THREE.RingGeometry(.62, .78, 32); rg.rotateX(-PI / 2); ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); root.add(ring)
}
// ─── Дорога ─── клетка — метр; считаем понемногу за кадр, чтобы телефон не замечал
const R = .34, key = (x, z) => x + z * 4096, openAt = (x, z) => { const q = key(x, z); let v = cell.get(q); if (v === undefined) { v = G.W.blocked(x, z, R) ? 0 : 1; cell.set(q, v) } return v }
function near(x, z) { x = Math.round(x); z = Math.round(z); if (openAt(x, z)) return [x, z]; for (let r = 1; r < 6; r++) for (let i = -r; i <= r; i++) for (const [a, b] of [[i, -r], [i, r], [-r, i], [r, i]]) if (openAt(x + a, z + b)) return [x + a, z + b]; return null }
function* walk(a, b) {
  const s = near(...a), e = near(...b); if (!s || !e) return null; const g = new Map([[key(...s), 0]]), came = new Map(), H = [], h = (x, z) => { const i = abs(x - e[0]), j = abs(z - e[1]); return max(i, j) + min(i, j) * .414 }
  const push = q => { H.push(q); let i = H.length - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break;[H[p], H[i]] = [H[i], H[p]]; i = p } }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break;[H[c], H[i]] = [H[i], H[c]]; i = c } } return t }
  push([h(...s), ...s]); let n = 0, best = s, bh = h(...s)
  while (H.length && n < 26000) { const [, x, z] = pop(), k0 = key(x, z), g0 = g.get(k0); if (x === e[0] && z === e[1]) { best = e; break } const hh = h(x, z); if (hh < bh) { bh = hh; best = [x, z] } if (++n % 60 === 0) yield
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { if (!i && !j) continue; const X = x + i, Z = z + j; if (!openAt(X, Z) || i && j && (!openAt(X, z) || !openAt(x, Z))) continue; const c = g0 + (i && j ? 1.414 : 1), q = key(X, Z); if (c < (g.get(q) ?? 1e9)) { g.set(q, c); came.set(q, [x, z]); push([c + h(X, Z), X, Z]) } } }
  if (best !== e && bh > 5) return null; const P = []; for (let q = best; q; q = came.get(key(...q))) P.push(q); P.reverse(); for (let r = 0; r < 2; r++) for (let i = 1; i < P.length - 1; i++) P[i] = [(P[i - 1][0] + P[i][0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + P[i][1] * 2 + P[i + 1][1]) / 4]; if (best === e) P.push(b); else P.short = 1; return P
}
export function route(a, b) { const j = walk(a, b); for (; ;) { const r = j.next(); if (r.done) return r.value } }
const along = (P, i, d) => { for (; i < P.length - 1; i++) { const l = hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (d <= l) { const q = l ? d / l : 0; return [P[i][0] + (P[i + 1][0] - P[i][0]) * q, P[i][1] + (P[i + 1][1] - P[i][1]) * q, i] } d -= l } return [...P.at(-1), P.length - 1] }
export function reset() { path = null; job = null; aim = null; tAim = 0; cell = new Map(); F.on = 0 }
export function tick(dt, T) {
  if (!root) return; const h = G.hero, W = G.W; if (root.parent !== scene) scene.add(root); const ok = !!h && !!W && S.screen === 'game' && !S.battle && !S.cine && !S.dead && !S.build && !S.swim && !S.fish && !G.sea && S.loc !== 'dungeon' && S.loc !== 'sea_deck' && !S.loc.startsWith('vil_') && S.loc !== 'in_arena'
  if (W !== W0) { W0 = W; reset() } if (!ok) { root.visible = false; if (!h || !W) return }
  if (ok && (tAim -= dt) < 0) { tAim = .5; const l = TK.list(h, S.loc), x = l[0] || null; if (x?.id !== tk?.id || x?.key !== tk?.key) { path = null; job = null } tk = x; const a = x && TK.aim(h, W, S.loc, x, G.pos, G.mobs); if (!a) { aim = null; path = null; job = null } else { const mv = !aim || hypot(a.x - aim.x, a.z - aim.z) > 2.5; aim = a; if (mv) { path = null; job = null } } }
  const px = G.pos.x, pz = G.pos.z, d = aim ? hypot(aim.x - px, aim.z - pz) : 0
  if ((tDom -= dt) < 0) { tDom = .1; const a = els.arrow, e = els.dist, w = els.where; let q = aim; if (aim && path?.length > 2 && on(h)) { const p = along(path, seek, 5); q = { x: p[0], z: p[1] } } if (a) { a.style.opacity = aim ? 1 : .25; if (q && d > 1.6) a.style.transform = `rotate(${atan2(q.x - px, -(q.z - pz))}rad)` } const t = !aim ? '' : d < 2.2 ? 'рядом' : Math.round(d) + ' м'; if (e && e.textContent !== t) e.textContent = t; const s = aim ? (aim.door && aim.far ? 'Путь: ' + aim.t : aim.t) : ''; if (w && w.textContent !== s) w.textContent = s }
  if (!ok || !aim || !on(h)) { k = max(0, k - dt * 3); if (!k) { root.visible = false; F.on = 0; return } } else k = min(1, k + dt * 2)
  if (!aim) { root.visible = false; return } root.visible = true
  // дорога: заново, если свернул в сторону
  if (!path && !job && on(h) && ok) { from = [px, pz]; job = walk(from, [aim.x, aim.z]) } if (job) { const t0 = performance.now(); while (performance.now() - t0 < 2.5) { const r = job.next(); if (r.done) { path = r.value || [[px, pz], [aim.x, aim.z]]; path.blind = !r.value; job = null; seek = 0; break } } }
  let show = 0; if (path) { let bd = 1e9; for (let i = max(0, seek - 4); i < min(path.length, seek + 26); i++) { const q = hypot(path[i][0] - px, path[i][1] - pz); if (q < bd) { bd = q; seek = i } } if (bd > 4.5 && ok) { path = null; job = null } }
  if (path && d > 1.8) { const L = path; for (let i = 0; i < N; i++) { const s0 = .9 + i * .72 - (T * .9 % .72), p = along(L, seek, s0), end = hypot(p[0] - aim.x, p[1] - aim.z) < .9, w = max(0, sin(T * 3.2 - i * .55)), f = min(1, s0 - .4) * (1 - i / N) * k * (path.blind ? 0 : 1) * (end ? 0 : 1); O.position.set(p[0], .05, p[1]); O.scale.setScalar(max(.001, (.5 + w * .5) * f)); O.updateMatrix(); dots.setMatrixAt(i, O.matrix) } dots.instanceMatrix.needsUpdate = true; show = 1 } dots.visible = !!show
  // светлячок держится впереди и ждёт, если герой отстал
  { const lead = min(4.2, max(1.2, d - .6)), p = path && d > 2 ? along(path, seek, lead) : [aim.x, aim.z], hx = p[0] + sin(T * 2.3) * .28, hz = p[1] + cos(T * 1.9) * .28, hy = (d < 2.4 ? 2.5 : 1.35) + sin(T * 3.1) * .16; if (!F.on) { F.on = 1; F.x = px; F.z = pz; F.y = 1.2 } const q = min(1, dt * 3.4); F.x += (hx - F.x) * q; F.y += (hy - F.y) * q; F.z += (hz - F.z) * q; if (hypot(F.x - px, F.z - pz) > 14) { F.x = px; F.z = pz } fly.position.set(F.x, F.y, F.z); const u = fly.userData, b = .75 + sin(T * 9) * .15; u.a.material.opacity = b * k; u.b.material.opacity = k; u.l.intensity = 2.4 * b * k; let X = F.x, Y = F.y, Z = F.z; tail.forEach((t, i) => { const m = min(1, dt * (11 - i)); t.x += (X - t.x) * m; t.y += (Y - t.y) * m; t.z += (Z - t.z) * m; t.q.position.set(t.x, t.y, t.z); t.q.material.opacity = (.5 - i * .06) * k; X = t.x; Y = t.y; Z = t.z }) }
  const nb = max(0, min(1, (34 - d) / 8)) * max(.25, min(1, (d - 1) / 3)) * k; beam.visible = ring.visible = nb > .01; beam.position.set(aim.x, 0, aim.z); beam.material.uniforms.t.value = T; beam.material.uniforms.k.value = nb; const col = tk?.full ? '#7ff0c0' : tk?.ev.startsWith('kill:') && !aim.door ? '#ff9a6a' : '#ffd070'; beam.material.uniforms.c.value.set(col); ring.material.color.set(col); ring.position.set(aim.x, .06, aim.z); ring.scale.setScalar(1 + sin(T * 2.6) * .12); ring.material.opacity = .7 * nb
}

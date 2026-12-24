// Объёмные пиксельные модели. Каждая деталь собрана из кубиков-«пикселей», детали соединены суставами.
import { pose as stylePose } from '../style/motion.js'
import * as THREE from 'three'
import { TOON, TOON_HEAD, DETAIL, LIT } from './detail.js'
import { ART } from './uniques.js'
import { SIG } from './relics.js'
import { FACE, kindOf } from './arms.js'
import { WEAR, OLD_BODY } from './wear.js'
import { CLOAK } from './loot.js'
import * as W3 from './wear3d.js'
import * as HEAD from './head.js'
import { head } from './head.js'
import { RACE_LOOK, CLASS_TINT, RARITY_COLOR, icon } from './sprites.js'

const U = .092 // сторона одного «пикселя» в метрах
const C = new THREE.Color(), hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export const shade = (hex, k) => '#' + C.set(hex).multiplyScalar(k).getHexString()
const DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
const QUAD = [[[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]]
// Собрать геометрию: рисуются только наружные грани, у каждого кубика чуть свой оттенок
// inn: [x, z, верх] — ось полой вещи; грани, обращённые к телу, не строим, их не видно
export function vox(draw, u = U, noise = .1, inn = null) {
  const m = new Map(), glowing = new Set(), key = (x, y, z) => x + ',' + y + ',' + z
  const b = (x, y, z, w, h, d, c, glow) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) { const q = key(x + i, y + j, z + k); if (c === null) m.delete(q); else { m.set(q, c); glow ? glowing.add(q) : glowing.delete(q) } } }
  draw(b)
  const pos = [], nor = [], col = [], idx = [], em = []
  for (const [k, c] of m) {
    const [x, y, z] = k.split(',').map(Number), g = glowing.has(k), n = g ? 1 : 1 - noise / 2 + hash(x, y, z) * noise; C.set(c)
    DIR.forEach((d, i) => { if (inn && y < inn[2] && ((d[0] && d[0] * (x + .5 - inn[0]) < 0) || (d[2] && d[2] * (z + .5 - inn[1]) < 0))) return; if (m.has(key(x + d[0], y + d[1], z + d[2]))) return; const s = pos.length / 3; for (const q of QUAD[i]) { pos.push((x + q[0]) * u, (y + q[1]) * u, (z + q[2]) * u); nor.push(...d); col.push(C.r * n, C.g * n, C.b * n); em.push(g ? 1 : 0) } idx.push(s, s + 1, s + 2, s, s + 2, s + 3) })
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(em, 1)); g.setIndex(idx); g.userData.keep = true
  return g
}
// то же для мелких кубиков: соседние грани одного цвета сливаются в одну, поэтому голова не тяжелее прежней
export function voxFine(draw, u) {
  const m = new Map(), K = (x, y, z) => x + 64 + (y + 64) * 128 + (z + 64) * 16384, pal = [], ids = new Map(), id = (c, g) => { const k = g ? c + '*' : c; let i = ids.get(k); if (!i) { pal.push([c, g ? 1 : 0]); ids.set(k, i = pal.length) } return i }
  draw((x, y, z, w, h, d, c, g) => { x = Math.round(x); y = Math.round(y); z = Math.round(z); const q = c === null ? 0 : id(c, g); for (let k = 0; k < d; k++) for (let j = 0; j < h; j++) { let p = K(x, y + j, z + k); for (let i = 0; i < w; i++, p++) q ? m.set(p, q) : m.delete(p) } })
  const pos = [], nor = [], col = [], em = [], idx = [], ST = [1, 128, 16384], S = [0, 1, 2, 3, 4, 5].map(() => new Map())
  for (const [p, q] of m) for (let i = 0; i < 6; i++) { const a = i >> 1; if (m.has(p + (i & 1 ? -ST[a] : ST[a]))) continue; const c = [(p & 127), (p >> 7) & 127, p >> 14], s = c[a], [A, B] = a === 0 ? [2, 1] : a === 1 ? [0, 2] : [0, 1]; let pl = S[i].get(s); if (!pl) S[i].set(s, pl = new Map()); pl.set(c[A] + c[B] * 128, q) }
  S.forEach((pls, i) => { const a = i >> 1, [A, B] = a === 0 ? [2, 1] : a === 1 ? [0, 2] : [0, 1]; for (const [s, pl] of pls) for (const [k, q] of pl) { if (!pl.has(k)) continue; let w = 1, h = 1; while (pl.get(k + w) === q && (k + w) >> 7 === k >> 7) w++; grow: for (; ;) { for (let n = 0; n < w; n++) if (pl.get(k + n + h * 128) !== q) break grow; h++ } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) pl.delete(k + x + y * 128)
    const [c, g] = pal[q - 1], o = [0, 0, 0], sz = [1, 1, 1]; o[a] = s - 64; o[A] = (k & 127) - 64; o[B] = (k >> 7) - 64; sz[A] = w; sz[B] = h; C.set(c); const v = pos.length / 3; for (const t of QUAD[i]) { pos.push((o[0] + t[0] * sz[0]) * u, (o[1] + t[1] * sz[1]) * u, (o[2] + t[2] * sz[2]) * u); nor.push(...DIR[i]); col.push(C.r, C.g, C.b); em.push(g) } idx.push(v, v + 1, v + 2, v, v + 2, v + 3) } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(em, 1)); g.setIndex(idx); g.userData.keep = true; return g
}
// Постройки из брусков: у каждого бруска фаска по краю (грань ловит свет, шов темнеет) и HD-фактура по цвету — камень, доски, кирпич, листва
const BEV_CF = `float bE = 1.; vec2 bG = vec2(0.);
 { vec2 qa = vBev.xy, qb = vBev.zw - vBev.xy; float ex = min(qa.x, qb.x), ey = min(qa.y, qb.y); bE = min(ex, ey); float bw = clamp(min(vBev.z, vBev.w) * .22, .012, .07);
   float s = 1. - smoothstep(0., bw, bE); if (ex < ey) bG.x = s * (qa.x < qb.x ? -1. : 1.); else bG.y = s * (qa.y < qb.y ? -1. : 1.);
   diffuseColor.rgb *= mix(1., .62, (1. - smoothstep(0., bw * .35, bE)) * (1. - vGlow)); }
 if (uHD > .01) { vec3 bc = diffuseColor.rgb; float mx = max(bc.r, max(bc.g, bc.b)), mn = min(bc.r, min(bc.g, bc.b)), sat = (mx - mn) / (mx + .02);
   float g = smoothstep(.0, .07, bc.g - max(bc.r, bc.b) * .9), w = smoothstep(.04, .16, bc.r - bc.b) * (1. - g), rr = smoothstep(.1, .28, bc.r - bc.g) * smoothstep(.15, .35, sat);
   vec3 an = abs(normalize(vWN)); float L = g > .5 ? 7. : w > .5 && rr < .5 ? 6. : 8.; vec2 p = an.y > .6 ? vWP.xz * .5 : (an.x > an.z ? vWP.zy : vWP.xy) * .66;
   vec3 t = texture(uHT, vec3(p, L)).rgb; vec3 dm = vec3(t.r * 2.) * (1. + (t.b - .5) * vec3(-.22, .3, -.26)); diffuseColor.rgb *= mix(vec3(1.), dm, uHD * .75 * (1. - vGlow)); }`
const BEV_NM = `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 st0 = dFdx(vBev.xy), st1 = dFdy(vBev.xy); vec3 N0 = normal, q1p = cross(q1, N0), q0p = cross(N0, q0);
  vec3 Tt = q1p * st0.x + q0p * st1.x, Bt = q1p * st0.y + q0p * st1.y; float d2 = max(dot(Tt, Tt), dot(Bt, Bt)), sc = d2 == 0. ? 0. : inversesqrt(d2);
  normal = normalize(N0 + (Tt * sc * bG.x + Bt * sc * bG.y) * .75); }`
// Материал с цветами вершин: часть цвета светится сама, чтобы герои читались в темноте
export function voxMat(self = .2, bev = false) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); if (bev) m.defines = { BEV: 1 }; m.userData.flash = { value: new THREE.Color(0, 0, 0) }; m.userData.self = { value: self }
  m.onBeforeCompile = s => { s.uniforms.uFlash = m.userData.flash; s.uniforms.uSelf = m.userData.self; s.uniforms.uToon = DETAIL.uToon; s.uniforms.uShT = DETAIL.uShT; s.uniforms.uHiT = DETAIL.uHiT; s.uniforms.uLit = DETAIL.uLit; s.uniforms.uHD = DETAIL.uHD; s.uniforms.uHT = DETAIL.uHT; s.fragmentShader = TOON_HEAD + s.fragmentShader.replace('#include <opaque_fragment>', LIT('.18 + vGlow * .3', .55) + TOON); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow;varying float vGlow;varying vec3 vO;\n#ifdef BEV\nattribute vec4 aBev;varying vec4 vBev;varying vec3 vWP,vWN;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=aGlow;vO=position;\n#ifdef BEV\nvBev=aBev;vWP=(modelMatrix*vec4(position,1.)).xyz;vWN=mat3(modelMatrix)*normal;\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFlash;uniform float uSelf;varying float vGlow;varying vec3 vO;\n#ifdef BEV\nvarying vec4 vBev;varying vec3 vWP,vWN;uniform float uHD;uniform highp sampler2DArray uHT;\n#endif\nfloat hO(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}').replace('#include <color_fragment>', '#include <color_fragment>\n#ifndef BEV\n{vec3 q=floor(vO*31.+.01),q2=floor(vO*11.+.01);float n=hO(q)*.2+hO(q2)*.16;diffuseColor.rgb*=mix(.84+n,1.,vGlow);}\n#else\n' + BEV_CF + '\n#endif').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifdef BEV\n' + BEV_NM + '\n#endif').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(uSelf+vGlow*.75)+uFlash;') }
  m.customProgramCacheKey = () => bev ? 'voxb' : 'vox'; return m
}
// ткань с рисунком: цвет берётся с картинки, вершины дают тень в складках; вспышка общая с телом
const texs = {}
function clothMat(key, sheet, flash, side) {
  const t = (texs[key] ||= (() => { const q = new THREE.CanvasTexture(sheet().c); q.magFilter = q.minFilter = THREE.NearestFilter; q.generateMipmaps = false; q.colorSpace = THREE.SRGBColorSpace; return q })()), m = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, alphaTest: .5, side: side ? THREE.DoubleSide : THREE.FrontSide })
  m.userData.flash = flash; m.onBeforeCompile = s => { s.uniforms.uFlash = flash; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFlash;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.16+uFlash;') }; m.customProgramCacheKey = () => 'cloth'; return m
}
const geo = {}, G = (k, f) => (geo[k] ||= f())
export const sharedMat = voxMat(.14)
// Пиксельная иконка, выдавленная в объём: оружие в руках, ключ, зелья на полках
export function iconGeo(id, rar = 0, u = .06, grip) {
  return G(`i${id}${rar}${u}${grip || ''}`, () => {
    let c = icon(id, rar), N = c.width > 16 ? 32 : 16; if (c.width > 32) { const q = document.createElement('canvas'); q.width = q.height = 32; const g = q.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, 32, 32); c = q } const d = c.getContext('2d').getImageData(0, 0, N, N).data, v = u * 16 / N // крупные рисунки берём целиком
    const g = vox(b => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; if (d[i + 3] > 90 && d[i] + d[i + 1] + d[i + 2] > 75) b(x, N - 1 - y, 0, 1, 1, N / 16, '#' + ((1 << 24) | (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).slice(1)) } }, v, .06)
    g.translate(-8 * u, -8 * u, -u / 2); return g
  })
}
// Рисунок оружия в объёме: край тоньше, середина толще, поэтому древки круглые, а шары выпуклые
export function armGeo(id) {
  return G('arm' + id, () => { const A = ART[id], on = (x, y) => (A.rows[y]?.[x] || '.') !== '.', cap = Math.max(Math.abs(A.d), A.h > 90 ? 9 : 0) // крупные рисунки Сада и моря тоже объёмные: клинок с гранью посередине
    const near = (x, y) => { let r = 1; for (; r < cap; r++) for (let i = -r; i <= r; i++) if (!on(x + i, y - r + Math.abs(i)) || !on(x + i, y + r - Math.abs(i))) return r; return r }
    return vox(b => A.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; const run = (r.slice(0, x).match(/[^.]*$/)[0] + r.slice(x).match(/^[^.]*/)[0]).length, d = A.d < 0 && run > 6 ? cap : Math.min(A.d < 0 ? 4 : cap, near(x, y) * 2); b(x - A.grip[0], A.grip[1] - y, -(d >> 1), 1, 1, Math.max(1, d), A.pal[c], A.gl.includes(c)) })), 1, .05) })
}
export function iconMesh(id, rar, s = .9) { id = FACE[id] || id; const A = ART[id]
  if (A?.arm) { const g = G('ai' + id + s, () => { const q = armGeo(id).clone(), z = s / (A.up ? Math.max(A.w, A.h) : (A.w + A.h) * .72); q.translate(A.grip[0] - A.w / 2, A.h / 2 - A.grip[1], 0); if (!A.up) q.rotateZ(-Math.PI / 4); q.scale(z, z, z); q.userData.keep = true; return q }), m = new THREE.Mesh(g, sharedMat); m.castShadow = true; return m } const m = new THREE.Mesh(iconGeo(id, rar, s / 16), sharedMat); m.castShadow = true; return m }

// ─── Человекоподобные ───
// приглушить краску: меньше яркости и цвета, ткань выглядит ношеной
const mute = (c, s = .62, v = .82) => { C.set(c); const h = {}; C.getHSL(h); return '#' + C.setHSL(h.h, h.s * s, h.l * v).getHexString() }

// ─── Лицо, причёски, украшения и бороды из редактора внешности ───
const EW = '#cfc3b2', mixc = (a, b2, k) => { const A = new THREE.Color(a), B = new THREE.Color(b2); return '#' + A.lerp(B, k).getHexString() }
function face(b, L, sk, sd, hr, hd, t) {
  const es = L.es | 0, br = L.br | 0, no = L.no | 0, mo = L.mo | 0, mk = L.mk | 0, eg = L.glowEyes, bc = shade(hr, .55), lip = L.fem ? '#94504e' : shade(sk, .5)
  if (es === 1) { b(-3, 3, 3, 2, 1, 1, shade(sk, .78)); b(1, 3, 3, 2, 1, 1, shade(sk, .78)); b(-2, 3, 3, 1, 1, 1, shade(L.eye, .7)); b(1, 3, 3, 1, 1, 1, shade(L.eye, .7)) }
  else if (es === 2) { b(-3, 2, 3, 2, 1, 1, EW); b(1, 2, 3, 2, 1, 1, EW); b(-2, 2, 3, 1, 2, 1, shade(L.eye, .8)); b(1, 2, 3, 1, 2, 1, shade(L.eye, .8)); b(-2, 3, 3, 1, 1, 1, '#ffffff'); b(1, 3, 3, 1, 1, 1, '#ffffff') }
  else if (es === 3) { b(-3, 3, 3, 1, 1, 1, shade(sk, .7)); b(2, 3, 3, 1, 1, 1, shade(sk, .7)); b(-4, 4, 3, 1, 1, 1, shade(sk, .56)); b(3, 4, 3, 1, 1, 1, shade(sk, .56)) }
  else if (es === 4 && !eg) { b(-3, 3, 3, 2, 1, 1, L.eye, 1); b(1, 3, 3, 2, 1, 1, L.eye, 1) }
  if (br) { b(-3, 4, 3, 2, 1, 1, sk); b(1, 4, 3, 2, 1, 1, sk)
    if (br === 1) { b(-4, 4, 3, 3, 1, 1, bc); b(1, 4, 3, 3, 1, 1, bc); b(-3, 5, 3, 2, 1, 1, bc); b(1, 5, 3, 2, 1, 1, bc) }
    else if (br === 2) { b(-3, 4, 3, 1, 1, 1, bc); b(2, 4, 3, 1, 1, 1, bc) }
    else if (br === 3) { b(-2, 4, 3, 1, 1, 1, bc); b(1, 4, 3, 1, 1, 1, bc); b(-3, 5, 3, 1, 1, 1, bc); b(2, 5, 3, 1, 1, 1, bc) }
    else if (br === 4) { b(-3, 5, 3, 2, 1, 1, bc); b(1, 5, 3, 2, 1, 1, bc) }
    else if (br === 5) { b(-3, 4, 3, 2, 1, 1, bc); b(1, 4, 3, 1, 1, 1, bc); b(2, 4, 3, 1, 1, 1, shade(sk, 1.2)) } }
  if (no) { b(-1, 2, 4, 2, 1, 1, null)
    if (no === 1) { b(-1, 2, 4, 2, 2, 1, sd); b(-1, 2, 5, 2, 1, 1, shade(sd, .9)) } else if (no === 2) { b(0, 2, 4, 1, 1, 1, sd) } else if (no === 3) { b(-1, 2, 4, 2, 2, 1, sd); b(-1, 3, 5, 1, 1, 1, sd) } else if (no === 4) { b(-1, 2, 4, 2, 1, 1, shade(sk, 1.05)); b(-1, 2, 5, 1, 1, 1, sd) } }
  if (mo) { b(-1, 1, 3, 2, 1, 1, sk)
    if (mo === 1) { b(-1, 1, 3, 2, 1, 1, lip); b(-2, 2, 3, 1, 1, 1, lip); b(1, 2, 3, 1, 1, 1, lip) }
    else if (mo === 2) { b(-1, 1, 3, 2, 1, 1, lip); b(1, 2, 3, 1, 1, 1, lip) }
    else if (mo === 3) { b(-1, 1, 3, 2, 1, 1, lip); b(-2, 0, 3, 1, 1, 1, lip); b(1, 0, 3, 1, 1, 1, lip) }
    else if (mo === 4) b(-1, 0, 3, 2, 2, 1, '#3a1a1e')
    else if (mo === 5) { b(-1, 1, 3, 2, 1, 1, '#3a1a1e'); b(-1, 0, 3, 1, 1, 1, '#f4ecd2'); b(0, 0, 3, 1, 1, 1, '#f4ecd2') }
    else if (mo === 6) { b(-2, 1, 3, 4, 1, 1, L.fem ? '#c0505a' : shade(sk, .55)); b(-1, 0, 3, 2, 1, 1, L.fem ? '#a8404a' : shade(sk, .6)) } }
  if (mk === 5) b(2, 1, 3, 1, 1, 1, '#3a2420')
  else if (mk === 6 || mk === 13) { b(-4, 2, 3, 1, 1, 1, '#e08a8a'); b(3, 2, 3, 1, 1, 1, '#e08a8a'); if (mk === 13) for (const [x, y] of [[-3, 2], [-2, 1], [2, 2], [1, 1]]) b(x, y, 3, 1, 1, 1, shade(sk, .72)) }
  else if (mk === 7) { b(-2, 1, 4, 1, 6, 1, '#c07a70'); b(-3, 2, 4, 1, 1, 1, '#c07a70') }
  else if (mk === 9) { for (const x of [-4, -2, 1, 3]) b(x, 1, 3, 1, 2, 1, '#8a1a1e'); b(-1, 5, 3, 2, 1, 1, '#8a1a1e') }
  else if (mk === 10) { b(-4, 3, 3, 1, 2, 1, '#5a2a6a'); b(3, 3, 3, 1, 2, 1, '#5a2a6a'); b(-3, 4, 3, 2, 1, 1, '#7a3a8a'); b(1, 4, 3, 2, 1, 1, '#7a3a8a') }
  else if (mk === 11) { b(-4, 1, 3, 2, 1, 1, '#2a4a8a'); b(-4, 0, 3, 1, 1, 1, '#2a4a8a'); b(-3, 2, 3, 1, 1, 1, '#2a4a8a') }
  else if (mk === 12) { b(1, 3, 3, 3, 3, 1, shade(sk, 1.2)); b(2, 4, 3, 1, 1, 1, shade(sk, .8)) }
}
function hair2(b, L, sk, hr, hl, hd, t) {
  const s = L.hs, H = (x, y, z) => hash(x, y, z) > .62 ? hl : hash(x, z, y) > .7 ? hd : hr
  if (s === 'undercut') { b(-5, 2, -5, 1, 4, 7, shade(hr, .45)); b(4, 2, -5, 1, 4, 7, shade(hr, .4)); b(-4, 1, -5, 8, 4, 1, shade(hr, .45)); b(-4, 9, -4, 8, 2, 8, hr); b(-4, 11, -2, 6, 1, 6, hl); b(-4, 8, 4, 7, 2, 2, hr) }
  else if (s === 'spiky') for (const [x, z, h] of [[-4, -3, 3], [-1, -4, 4], [2, -3, 3], [-3, 0, 4], [0, -1, 5], [2, 1, 3], [-2, 2, 3], [1, 3, 2], [-5, -1, 2], [4, -1, 2]]) b(x, 9, z, 2, h, 2, H(x, h, z))
  else if (s === 'topknot') { b(-5, 2, -5, 1, 4, 7, null); b(4, 2, -5, 1, 4, 7, null); b(-1, 9, -2, 2, 3, 2, hr); b(-2, 12, -3, 4, 2, 4, hr); b(-1, 14, -2, 2, 1, 2, hl); b(-2, 11, -3, 4, 1, 4, t) }
  else if (s === 'twintails') for (const x of [-8, 6]) { b(x, 6, -2, 2, 3, 3, hr); for (let i = 0; i < 7; i++) b(x + (x < 0 ? -1 : 1) * (i > 2), 4 - i * 2, -2 + (i % 2), 2, 2, 2, i % 2 ? hl : hr); b(x, 7, -2, 2, 1, 3, t) }
  else if (s === 'pixie') { b(-5, 2, -5, 1, 2, 7, null); b(4, 2, -5, 1, 2, 7, null); b(-4, 5, 4, 5, 2, 1, hr); b(-4, 4, 4, 2, 1, 1, hr); b(-3, 10, -3, 6, 1, 5, hl) }
  else if (s === 'dreads') for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28, x = Math.round(Math.cos(a) * 5.4) - 1, z = Math.round(Math.sin(a) * 5) - 1; if (z > 2 && Math.abs(x) < 4) continue; const len = 6 + (hash(i, 1, 3) * 6 | 0); b(x, 7 - len, z, 2, len, 2, i % 3 ? hr : hd); b(x, 7 - len, z, 2, 1, 2, t) }
  else if (s === 'wavy') { b(-5, -7, -6, 10, 13, 2, hr); b(-6, -6, -4, 1, 12, 5, hr); b(5, -6, -4, 1, 12, 5, hd); for (const x of [-4, -1, 2]) b(x, -6, -7, 1, 11, 1, hl); for (let x = -5; x < 5; x += 2) b(x, -9 + ((x + 5) >> 1) % 2, -6, 2, 2, 2, (x + 5) % 4 ? hr : hl); b(-5, 2, 2, 1, 6, 2, hr); b(4, 2, 2, 1, 6, 2, hd); b(-6, -8, -2, 1, 2, 3, hl); b(5, -8, -2, 1, 2, 3, hd) }
  else if (s === 'side') { b(-5, 3, 4, 5, 4, 1, hr); b(-5, 2, 4, 2, 2, 1, hr); b(-4, 6, 4, 4, 1, 1, hl); b(0, 8, 4, 1, 1, 1, sk) }
  else if (s === 'buzz') { b(-5, 2, -5, 1, 4, 7, null); b(4, 2, -5, 1, 4, 7, null); b(-4, 1, -5, 8, 5, 1, null); b(-5, 6, -5, 10, 4, 10, null); b(-5, 6, 4, 10, 2, 1, null); b(-4, 6, -4, 8, 2, 8, sk); b(-4, 8, -4, 8, 1, 8, shade(hr, .7)); b(-4, 6, -4, 1, 2, 8, shade(hr, .7)); b(3, 6, -4, 1, 2, 8, shade(hr, .6)); b(-4, 6, -4, 8, 2, 1, shade(hr, .7)); b(-3, 7, 3, 6, 1, 1, shade(hr, .7)) }
  else if (s === 'halfup') { b(-5, -4, -5, 10, 6, 2, hr); b(-5, -3, -3, 1, 5, 3, hr); b(4, -3, -3, 1, 5, 3, hd); b(-2, 7, -7, 4, 3, 2, hr); b(-1, 8, -8, 2, 2, 1, hl); b(-2, 6, -7, 4, 1, 2, t) }
  else if (s === 'crown') { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28, x = Math.round(Math.cos(a) * 4.3 - .5), z = Math.round(Math.sin(a) * 4.3 - .5); b(x, 8, z, 1, 2, 1, i % 2 ? hl : hr) } }
  else if (s === 'afro') for (let i = 0; i < 90; i++) { const x = -8 + (hash(i, 1, 9) * 15 | 0), y = 2 + (hash(i, 2, 9) * 11 | 0), z = -8 + (hash(i, 3, 9) * 13 | 0); if ((x + .5) ** 2 / 64 + (y - 7) ** 2 / 36 + (z + .5) ** 2 / 64 > 1) continue; if (z > 2 && y < 8 && Math.abs(x + .5) < 5) continue; b(x, y, z, 2, 2, 2, H(x, y, z)) }
  else if (s === 'bangs') { b(-4, 4, 4, 8, 3, 1, hr); b(-4, 4, 4, 1, 1, 1, hd); b(3, 4, 4, 1, 1, 1, hd); for (const x of [-3, 0, 2]) b(x, 5, 4, 1, 1, 1, hl) }
  else if (s === 'mullet') { b(-5, 2, -5, 1, 4, 5, null); b(4, 2, -5, 1, 4, 5, null); b(-4, -4, -6, 8, 8, 2, hr); b(-3, -5, -6, 6, 1, 2, hd); b(-1, -3, -7, 2, 6, 1, hl) }
  else if (s === 'plait') { for (let i = 0; i < 8; i++) b(-1 + (i % 2 ? 1 : -1) * 0, 4 - i * 2, -7, 2, 2, 2, i % 2 ? hl : hr); b(-1, -12, -7, 2, 1, 2, t); b(-1, -13, -7, 2, 1, 2, hr) }
  else if (s === 'wild') { for (let i = 0; i < 40; i++) { const x = -8 + (hash(i, 4, 8) * 15 | 0), y = -6 + (hash(i, 5, 8) * 16 | 0), z = -8 + (hash(i, 6, 8) * 9 | 0); if (z > 0 && y < 8) continue; if (Math.abs(x + .5) < 5 && z > -5 && y < 9) continue; b(x, y, z, 2, 2, 2, H(x, y, z)) } b(-5, 6, 4, 10, 2, 1, hr) }
}
function acc(b, L, hr, t) {
  const a = L.ac, G1 = '#e0b44c', S1 = '#d8dce8'
  if (a === 1) { b(-5, 6, -5, 10, 1, 10, t); b(-4, 6, -4, 8, 1, 8, null); b(-6, 4, -6, 1, 3, 1, t) }
  else if (a === 2) { b(-7, 6, -1, 2, 2, 2, '#ff8ac8'); b(-7, 7, 0, 1, 1, 1, '#ffe07a', 1); b(-7, 5, -1, 1, 1, 1, '#3f8a5c') }
  else if (a === 3) { b(4, 7, -3, 1, 6, 1, '#efe8dc'); b(5, 9, -3, 1, 4, 1, '#c8b8a0'); b(4, 13, -3, 1, 1, 1, '#8a3a2a') }
  else if (a === 4) for (const x of [-6, 5]) { b(x, 3, 0, 1, 1, 1, G1, 1); b(x, 1, -1, 1, 2, 1, G1, 1); b(x, 1, 1, 1, 2, 1, G1, 1); b(x, 0, 0, 1, 1, 1, G1, 1); b(x, 1, 0, 1, 1, 1, '#ff5a6a', 1) }
  else if (a === 5) { b(-5, 8, -5, 10, 1, 10, G1); b(-4, 8, -4, 8, 1, 8, null); b(-1, 8, 4, 2, 2, 1, '#e8484a', 1) }
  else if (a === 6) { const f = '#2a2430'; b(-4, 2, 4, 3, 1, 1, f); b(-4, 4, 4, 3, 1, 1, f); b(1, 2, 4, 3, 1, 1, f); b(1, 4, 4, 3, 1, 1, f); b(-4, 3, 4, 1, 1, 1, f); b(-2, 3, 4, 1, 1, 1, f); b(1, 3, 4, 1, 1, 1, f); b(3, 3, 4, 1, 1, 1, f); b(-1, 3, 4, 2, 1, 1, f) }
  else if (a === 7) for (const x of [-4, 2]) { b(x, 8, -1, 2, 2, 2, '#e8dcc0'); b(x + (x < 0 ? -1 : 1), 10, -1, 1, 2, 1, '#f4ecd8') }
  else if (a === 8) for (let i = 0; i < 16; i++) { const q = i / 16 * 6.28, x = Math.round(Math.cos(q) * 5) - 1, z = Math.round(Math.sin(q) * 5) - 1; b(x, 8, z, 1, 1, 1, i % 4 ? '#3f8a4c' : '#ff9ac8') }
  else if (a === 9) { b(-4, 8, 3, 8, 1, 1, S1); b(-1, 9, 4, 2, 2, 1, S1); b(-1, 9, 5, 2, 1, 1, '#6ad0ff', 1); b(-4, 8, -4, 1, 1, 7, S1); b(3, 8, -4, 1, 1, 7, S1) }
  else if (a === 10) { b(-5, 7, -5, 10, 3, 10, t); b(-4, 7, -4, 8, 3, 8, null); b(-5, 9, -5, 10, 1, 10, t); b(-4, 10, -4, 8, 1, 8, t); b(-1, 3, -7, 2, 5, 1, t); for (const x of [-4, -1, 2]) b(x, 8, 4, 1, 1, 1, '#f0e8dc') }
}
function beard2(b, L, sk, hr, hl, hd) {
  const d = L.bd
  if (d === 4) { const a = mixc(sk, hr, .62), c = mixc(sk, hr, .4); for (let x = -4; x < 4; x++) for (let y = 0; y < 2; y++) { if (y === 1 && (x === -1 || x === 0)) continue; b(x, y, 3, 1, 1, 1, (x + y) & 1 ? a : c) } for (const x of [-4, 3]) b(x, 2, 3, 1, 1, 1, c); b(-1, 2, 3, 2, 1, 1, a); for (const x of [-4, 3]) b(x, 0, -2, 1, 3, 5, c) }
  else if (d === 5) { b(-5, 0, -1, 1, 5, 3, hr); b(4, 0, -1, 1, 5, 3, hd); b(-4, -1, 2, 1, 2, 2, hr); b(3, -1, 2, 1, 2, 2, hd) }
  else if (d === 6) { b(-3, 1, 4, 6, 1, 1, hr); b(-1, -3, 3, 2, 4, 2, hr); b(-1, -4, 4, 1, 1, 1, hl) }
  else if (d === 7) { b(-4, -2, 3, 8, 3, 2, hr); b(-4, 0, 1, 1, 3, 3, hr); b(3, 0, 1, 1, 3, 3, hd); b(-3, -10, 3, 6, 8, 2, hr); b(-2, -12, 3, 4, 2, 2, hd); b(-1, -9, 5, 2, 8, 1, hl); b(-3, 1, 4, 6, 1, 1, hr) }
  else if (d === 8) { b(-4, -2, 3, 8, 3, 2, hr); b(-3, 1, 4, 6, 1, 1, hr); for (const x of [-3, 1]) { b(x, -6, 3, 2, 4, 2, hr); b(x, -7, 3, 2, 1, 2, hl) } }
  else if (d === 9) { b(-3, 1, 4, 6, 1, 1, hr); b(-3, -2, 4, 1, 3, 1, hr); b(2, -2, 4, 1, 3, 1, hd) }
}
// клыки, капюшоны, рога, короны и шлемы: рисунок один и для людей, и для чудищ
function gearHead(b, L, sk, sd, hr, t) {
    if (L.tusks) { b(-3, 0, 4, 1, 2, 1, '#f4ecd2'); b(2, 0, 4, 1, 2, 1, '#f4ecd2'); b(-4, -1, 3, 8, 1, 1, sd) }
    if (L.hat === 1 || L.hat === 3) { b(-10, 8, -10, 20, 8, 20, null); b(-10, 5, -10, 20, 3, 6, null); for (const x of [-10, 4]) b(x, 6, -6, 6, 2, 16, null); b(-5, 6, 4, 10, 2, 3, null); b(-4, 6, 3, 8, 2, 1, shade(sk, .8)); if (L.hat === 3) { b(-10, -9, -10, 20, 17, 6, null); for (const x of [-10, 4]) b(x, -9, -5, 6, 17, 14, null); b(-4, 0, -4, 8, 8, 1, sk) } } else if (L.hat === 2) { b(-12, -9, -10, 24, 26, 22, null); b(-4, 0, -4, 8, 8, 7, '#140c12') }
    if (L.horns && L.hat !== 2) for (const s of [-1, 1]) { const x = s < 0 ? -6 : 4, h = L.hornCol || '#4a3540'; b(x, 7, -2, 2, 2, 2, h); b(s < 0 ? -7 : 5, 9, -2, 2, 2, 2, shade(h, 1.3)); b(s < 0 ? -7 : 6, 11, -1, 1, L.horns > 1 ? 4 : 2, 1, shade(h, 1.6)) }
    if (L.crown) { b(-5, 8, -5, 10, 2, 10, L.crown); b(-4, 8, -4, 8, 2, 8, null); for (const x of [-5, -2, 1, 4]) { b(x, 10, 4, 1, 2, 1, L.crown); b(x, 10, -5, 1, 2, 1, L.crown) } for (const z of [-2, 1]) { b(-5, 10, z, 1, 2, 1, L.crown); b(4, 10, z, 1, 2, 1, L.crown) } b(-1, 9, 5, 2, 1, 1, '#e8484a', 1) }
    if (L.cap) { b(-7, 7, -7, 14, 2, 14, L.cap); b(-6, 9, -6, 12, 2, 12, L.cap); b(-4, 11, -4, 8, 1, 8, L.cap); for (const [x, z] of [[-6, -3], [3, 4], [-2, 5], [4, -5], [-3, -6]]) b(x, 8, z, 2, 2, 2, '#f3e8d0') ; b(-2, 12, -2, 2, 1, 2, '#f3e8d0') }
    if (L.leaves) for (let i = 0; i < 26; i++) { const x = -7 + (hash(i, 1, 1) * 12 | 0), z = -7 + (hash(i, 2, 1) * 12 | 0), y = 7 + (hash(i, 3, 1) * 4 | 0); b(x, y, z, 3, 2, 3, shade(L.leaves, .7 + hash(i, 4, 1) * .7)) }
    if (L.fin) { b(-1, 7, -5, 2, 4, 7, L.fin); b(-1, 11, -4, 2, 1, 4, L.fin); b(-6, 2, -2, 2, 3, 2, L.fin); b(4, 2, -2, 2, 3, 2, L.fin) }
    if (L.helm) { b(-5, 5, -5, 10, 4, 10, L.helm); b(-4, 5, -4, 8, 3, 8, sk); b(-4, 9, -4, 8, 1, 8, shade(L.helm, 1.2)); b(-1, 2, 4, 2, 4, 1, L.helm); b(-5, 1, -5, 1, 5, 8, L.helm); b(4, 1, -5, 1, 5, 8, L.helm); b(-1, 10, -4, 2, 2, 8, t) }
    if (L.ice) for (const [x, z, h] of [[-4, 0, 3], [-1, -2, 5], [2, 1, 4], [0, 2, 2], [-3, -4, 2]]) b(x, 8, z, 2, h, 2, L.ice, 1)
}
function humanParts(L, o) {
  if (!o.vivid) L = { ...L, tint: mute(L.tint || '#b5412f'), cloak: mute(L.cloak || '#2c2536', .7, .95), hair: mute(L.hair, .72, .86), skin: L.nf ? mute(L.skin, .94, .96) : mute(L.skin, .8, .93), ...(L.pants && { pants: mute(L.pants) }) }
  const t = L.tint, ck = L.cloak, cl = shade(ck, 1.5), cd = shade(ck, .62), sk = L.skin, sd = shade(sk, .72), hr = L.hair, hl = L.hl ? (o.vivid ? L.hl : mute(L.hl, .8, .95)) : shade(hr, 1.7), hd = shade(hr, .6), boot = '#4a3229', P = {}
  P.leg = vox(b => { b(-1, -5, -1, 3, 5, 3, L.pants || '#3b3038'); b(-1, -5, -1, 3, 2, 3, boot); b(-1, -5, 2, 3, 1, 1, boot); b(-1, -4, -1, 3, 1, 3, shade(boot, 1.3)) })
  P.torso = vox(b => {
    b(-4, 0, -2, 8, 7, 4, ck); b(-4, 0, -2, 1, 7, 4, cl); b(3, 0, -2, 1, 7, 4, cd); b(-2, 0, 2, 4, 6, 1, t); b(-2, 0, 2, 1, 6, 1, shade(t, 1.2)); b(1, 0, 2, 1, 6, 1, shade(t, .75)); b(-3, 1, 2, 6, 1, 1, '#1f1519'); b(-1, 1, 3, 2, 1, 1, '#b08d4a')
    b(-4, -2, -2, 2, 2, 4, ck); b(2, -2, -2, 2, 2, 4, cd); b(-2, -2, -2, 4, 2, 1, cd); if (L.bones) { b(-3, 0, -1, 6, 7, 3, null); b(-1, 0, -1, 2, 7, 1, sk); for (const y of [1, 3, 5]) b(-3, y, -1, 6, 1, 3, sk); b(-3, 6, -1, 6, 1, 3, sk); b(-3, 0, -2, 6, 1, 4, shade(sk, .7)) }
    if (L.plate) { b(-4, 2, 2, 8, 5, 1, L.plate); b(-3, 3, 3, 6, 3, 1, shade(L.plate, 1.15)); b(-1, 2, 3, 2, 5, 1, L.trim); b(-4, 1, -2, 8, 1, 5, L.trim); b(-1, 1, 3, 2, 1, 1, '#b08d4a') }
    if (L.robe) { b(-3, -3, 2, 6, 10, 1, L.robe); b(-3, -3, 2, 6, 1, 1, L.trim); b(-1, -2, 3, 2, 8, 1, L.trim); b(-4, 1, -2, 8, 1, 5, shade(L.robe, .7)) }
    if (!L.bare) { b(-5, 6, -3, 10, 1, 6, cl); b(-3, 7, -3, 6, 1, 5, cl); b(-4, 7, -3, 1, 1, 5, cl); b(3, 7, -3, 1, 1, 5, ck); b(-1, 6, 3, 2, 1, 1, '#b08d4a') }
    if (L.gem) { b(-1, 4, 4, 2, 2, 1, L.gem, 1); b(-2, 6, 3, 4, 1, 1, '#b08d4a') }
  })
  if (L.wear || L.fem) { const t0 = P.torso; P.torso = vox(b => {
    const w = L.wear | 0, lth = shade(ck, 1.25)
    b(-4, 0, -2, 8, 7, 4, ck); b(3, 0, -2, 1, 7, 4, cd); b(-4, 0, -2, 1, 7, 4, cl)
    if (w === 1) { b(-4, 0, 2, 8, 7, 1, lth); b(-1, 0, 2, 2, 7, 1, '#e8dcc6'); for (const y of [2, 4]) { b(-2, y, 3, 1, 1, 1, '#b08d4a'); b(1, y, 3, 1, 1, 1, '#b08d4a') } b(-5, 5, -2, 2, 2, 4, lth); b(3, 5, -2, 2, 2, 4, shade(lth, .8)); b(-4, -1, -2, 8, 1, 5, '#3a261c'); b(-1, -1, 3, 2, 1, 1, '#b08d4a'); b(2, -2, 2, 2, 2, 2, '#7a4a2c') }
    else if (w === 2) { b(-4, 0, 2, 3, 7, 1, ck); b(1, 0, 2, 3, 7, 1, cd); b(-1, 0, 2, 2, 7, 1, t); b(-2, 0, 3, 1, 7, 1, '#b08d4a'); b(1, 0, 3, 1, 7, 1, '#b08d4a'); for (let y = 1; y < 5; y++) { b(-4 - (y > 2), -y, -3, 3 + (y > 2), 1, 6, y === 4 ? t : ck); b(1, -y, -3, 3 + (y > 2), 1, 6, y === 4 ? t : cd); b(-1, -y, -3, 2, 1, 1, cd) } b(-4, 1, -2, 8, 1, 5, '#2a1a16'); b(-1, 1, 3, 2, 1, 1, '#b08d4a') }
    else if (w === 3) { b(-3, 0, 2, 6, 7, 1, shade(ck, 1.15)); b(-1, 0, 3, 2, 7, 1, t); for (let y = 0; y < 5; y++) { const q = 4 + (y >> 1); b(-q, -y, -2 - (y >> 1), q * 2, 1, 5 + (y >> 1) * 2, y === 4 ? t : y % 2 ? ck : shade(ck, 1.1)) } b(-1, -4, 3, 2, 5, 2, t); b(-4, 2, -2, 8, 1, 5, shade(t, .7)); b(-1, 2, 3, 2, 1, 1, '#b08d4a') }
    else if (w === 4) { b(-4, 0, 2, 8, 6, 1, shade(ck, 1.12)); b(-4, -2, -2, 8, 2, 5, ck); b(-4, -2, -2, 8, 1, 5, t); b(-4, 1, -2, 8, 1, 5, '#5a3a24'); b(0, 1, 3, 2, 1, 1, '#b08d4a'); b(-5, 6, -3, 10, 2, 7, t); b(1, 2, 3, 2, 5, 1, t); b(1, 1, 3, 2, 1, 1, shade(t, .7)); b(-4, 8, -3, 8, 1, 6, shade(t, 1.2)) }
    else { b(-2, 0, 2, 4, 6, 1, t); b(-2, 0, 2, 1, 6, 1, shade(t, 1.2)); b(1, 0, 2, 1, 6, 1, shade(t, .75)); b(-3, 1, 2, 6, 1, 1, '#1f1519'); b(-1, 1, 3, 2, 1, 1, '#b08d4a'); b(-4, -2, -2, 2, 2, 4, ck); b(2, -2, -2, 2, 2, 4, cd) }
    if (L.fem && w !== 4) { b(-4, 2, -2, 1, 2, 5, null); b(3, 2, -2, 1, 2, 5, null); b(-3, 4, w === 3 || w === 1 ? 3 : 2, 6, 1, 1, w === 2 ? t : shade(ck, 1.3)) }
    if (L.plate) { b(-4, 2, 2, 8, 5, 1, L.plate); b(-3, 3, 3, 6, 3, 1, shade(L.plate, 1.15)); b(-1, 2, 3, 2, 5, 1, L.trim); b(-4, 1, -2, 8, 1, 5, L.trim); b(-1, 1, 3, 2, 1, 1, '#b08d4a') }
    if (L.robe) { b(-3, -3, 2, 6, 10, 1, L.robe); b(-3, -3, 2, 6, 1, 1, L.trim); b(-1, -2, 3, 2, 8, 1, L.trim); b(-4, 1, -2, 8, 1, 5, shade(L.robe, .7)) }
    if (w < 1) { b(-5, 6, -3, 10, 1, 6, cl); b(-3, 7, -3, 6, 1, 5, cl); b(-4, 7, -3, 1, 1, 5, cl); b(3, 7, -3, 1, 1, 5, ck); b(-1, 6, 3, 2, 1, 1, '#b08d4a') } else if (w !== 4) { b(-3, 7, -3, 6, 1, 1, cl); b(-4, 6, -3, 8, 1, 2, cl) }
    if (L.gem) { b(-1, 4, 4, 2, 2, 1, L.gem, 1); b(-2, 6, 3, 4, 1, 1, '#b08d4a') }
  }); t0.dispose() }
  P.arm = vox(b => { b(-1, -6, -1, 2, 6, 3, L.bones ? sk : ck); b(-1, -1, -1, 2, 1, 3, L.bones ? sk : cl); b(-1, -5, -1, 2, 1, 3, L.bones ? sd : t); b(-1, -7, -1, 2, 2, 3, L.glove || sk); if (L.plate) { b(-2, -2, -2, 4, 3, 5, L.plate); b(-2, -2, -2, 4, 1, 5, L.trim); b(-1, -5, -1, 2, 2, 4, shade(L.plate, .85)) } else if (L.robe) b(-2, -5, -1, 4, 2, 3, L.robe); else if (L.wear === 4) { b(-1, -5, -1, 2, 2, 3, sk); b(-1, -6, -1, 2, 1, 3, '#7a4a2c') } else if (L.wear === 3) { b(-2, -5, -1, 4, 2, 3, ck); b(-2, -5, -1, 4, 1, 3, t) } else if (L.wear === 1) b(-1, -7, -1, 2, 2, 3, '#5a3a28') })
  if (L.nf) P.head = voxFine(b => { const big = (x, y, z, w, h, d, c, g) => b(x * 2, y * 2, z * 2, w * 2, h * 2, d * 2, c, g)
    head(b, big, L, { sk, hr, hl: L.hl ? hl : HEAD.mix(shade(hr, 1.5), '#c8b8a0', .12), hd: shade(hr, .68), t, fem: L.fem }, q => {
      if (L.hood) { q(-5, 0, -5, 10, 9, 10, L.hood); q(-4, 0, -4, 8, 8, 10, null); q(-4, 0, -4, 8, 7, 6, '#140c12'); q(-3, 3, 1, 2, 1, 1, L.eye, 1); q(1, 3, 1, 2, 1, 1, L.eye, 1); q(-3, 9, -4, 6, 1, 7, shade(L.hood, .8)); q(-1, 10, -4, 2, 1, 4, shade(L.hood, .7)) }
      if (L.ac) acc(q, L, hr, t); gearHead(q, L, sk, sd, hr, t)
    }) }, U / 2)
  else P.head = vox(b => {
    b(-4, 0, -4, 8, 8, 8, sk); b(-4, 0, -4, 8, 1, 8, sd); b(3, 0, -4, 1, 7, 8, sd)
    const eg = L.glowEyes; if (L.bones) { b(-3, 3, 3, 2, 2, 1, '#1a1018'); b(1, 3, 3, 2, 2, 1, '#1a1018'); b(-2, 3, 3, 1, 1, 1, L.eye, 1); b(1, 3, 3, 1, 1, 1, L.eye, 1); b(-3, 0, 3, 6, 1, 1, '#1a1018'); for (const x of [-2, 0, 2]) b(x, 0, 3, 1, 1, 1, sk); b(0, 2, 3, 1, 1, 1, '#1a1018') }
    else { const so = shade(sk, .56); b(-3, 4, 3, 2, 1, 1, so); b(1, 4, 3, 2, 1, 1, so); b(-3, 3, 3, 2, 1, 1, eg ? L.eye : '#cfc3b2', eg); b(1, 3, 3, 2, 1, 1, eg ? L.eye : '#cfc3b2', eg); if (!eg) { b(-2, 3, 3, 1, 1, 1, shade(L.eye, .8)); b(1, 3, 3, 1, 1, 1, shade(L.eye, .8)) } b(-4, 1, 3, 1, 2, 1, shade(sk, .84)); b(3, 1, 3, 1, 2, 1, shade(sk, .7)); b(-3, 2, 3, 1, 1, 1, shade(sk, .88)); b(2, 2, 3, 1, 1, 1, shade(sk, .82)); b(-3, 5, 4, 2, 1, 1, hd); b(1, 5, 4, 2, 1, 1, hd); b(-1, 2, 4, 2, 1, 1, sd); b(-1, 1, 3, 2, 1, 1, L.fem ? '#94504e' : shade(sk, .5)); if (L.fem) { b(-3, 5, 4, 2, 1, 1, null); b(1, 5, 4, 2, 1, 1, null); b(-3, 5, 3, 2, 1, 1, shade(hr, .5)); b(1, 5, 3, 2, 1, 1, shade(hr, .5)); b(-4, 4, 3, 1, 1, 1, '#1f1519'); b(3, 4, 3, 1, 1, 1, '#1f1519'); b(-4, 2, 3, 2, 1, 1, shade(sk, .9)); b(2, 2, 3, 2, 1, 1, shade(sk, .9)) } if (L.mk === 1) { b(2, 1, 4, 1, 5, 1, '#f0c0b0'); b(3, 1, 4, 1, 1, 1, '#f0c0b0') } else if (L.mk === 2) for (const [x, y] of [[-3, 2], [-2, 1], [2, 2], [1, 1], [3, 1], [-4, 1]]) b(x, y, 3, 1, 1, 1, shade(sk, .72)); else if (L.mk === 3) { b(-4, 2, 3, 2, 1, 1, t); b(2, 2, 3, 2, 1, 1, t); b(-4, 1, 3, 1, 1, 1, t); b(3, 1, 3, 1, 1, 1, t); b(-1, 5, 3, 2, 3, 1, t) } else if (L.mk === 4) { b(1, 3, 4, 2, 2, 1, '#17111a'); b(-4, 5, 4, 8, 1, 1, '#17111a'); b(3, 4, 4, 1, 1, 1, '#17111a') }
      face(b, L, sk, sd, hr, hd, t) }
    if (L.hood) { b(-5, 0, -5, 10, 9, 10, L.hood); b(-4, 0, -4, 8, 8, 10, null); b(-4, 0, -4, 8, 7, 6, '#140c12'); b(-3, 3, 1, 2, 1, 1, L.eye, 1); b(1, 3, 1, 2, 1, 1, L.eye, 1); b(-3, 9, -4, 6, 1, 7, shade(L.hood, .8)); b(-1, 10, -4, 2, 1, 4, shade(L.hood, .7)) }
    if (L.ears) { b(-6, 2, -1, 2, 3, 1, sk); b(-7, 4, -1, 1, 2, 1, sk); b(4, 2, -1, 2, 3, 1, sd); b(6, 4, -1, 1, 2, 1, sd) }
    if (L.mohawk) { b(-1, 8, -4, 2, 3, 8, hr); b(-1, 10, -2, 2, 1, 4, hl); b(-1, 3, -5, 2, 5, 1, hr) }
    else if (!L.bald && !L.hood && !L.bones) {
      b(-5, 6, -5, 10, 3, 9, hr); b(-5, 2, -5, 1, 4, 7, hr); b(4, 2, -5, 1, 4, 7, hd); b(-4, 1, -5, 8, 5, 1, hr); b(-4, 9, -4, 8, 1, 7, hr); b(-3, 9, -2, 3, 1, 3, hl); b(-5, 6, 4, 10, 2, 1, hr); b(-2, 7, 4, 3, 1, 1, hl)
      if (L.messy) for (const [x, y, z, w, h, d] of [[-6, 6, -3, 1, 2, 2], [5, 7, -1, 1, 2, 2], [-4, 10, -3, 2, 2, 2], [0, 10, -4, 2, 2, 2], [2, 10, 0, 2, 1, 2], [-2, 10, 1, 2, 2, 2], [-5, 9, 1, 2, 2, 2], [3, 9, 2, 2, 1, 2], [-6, 4, -5, 1, 2, 2], [5, 4, -4, 1, 2, 2], [-3, 5, 4, 2, 1, 1], [1, 5, 4, 1, 1, 1], [3, 5, 4, 1, 1, 1], [-2, 2, -6, 3, 3, 1], [2, 5, -6, 2, 2, 1]]) b(x, y, z, w, h, d, hash(x, y, z) > .65 ? hl : hr)
      if (L.long) { b(-5, -4, -5, 10, 6, 2, hr); b(-5, -3, -3, 1, 5, 3, hr); b(4, -3, -3, 1, 5, 3, hd); b(-3, -5, -5, 6, 1, 2, hr); b(-1, -2, -6, 2, 6, 1, hl) }
    }
    if (L.hs && L.ears && !L.tusks) for (const s of [-1, 1]) { const x = (a, w) => s < 0 ? -a - w : a, e = s < 0 ? sk : sd; b(x(5, 2), 2, -2, 2, 3, 2, e); b(x(7, 2), 3, -3, 2, 3, 2, e); b(x(9, 1), 5, -3, 1, 2, 1, e); b(x(6, 1), 3, 0, 1, 1, 1, sd) }
    if (L.hs && !L.bald && !L.mohawk && !L.hood) { const h2 = L.hs
      if (h2 === 'short') { b(-5, 2, -5, 1, 2, 7, null); b(4, 2, -5, 1, 2, 7, null); b(-4, 2, -4, 8, 1, 1, sk); b(-5, 6, 4, 4, 1, 1, null); b(-4, 10, -2, 8, 1, 5, hl) }
      if (h2 === 'messy') for (const [x, y, z, w, h, d] of [[-6, 6, -3, 1, 2, 2], [5, 7, -1, 1, 2, 2], [-4, 10, -3, 2, 2, 2], [0, 10, -4, 2, 2, 2], [2, 10, 0, 2, 1, 2], [-2, 10, 1, 2, 2, 2], [-5, 9, 1, 2, 2, 2], [3, 9, 2, 2, 1, 2], [-6, 4, -5, 1, 2, 2], [5, 4, -4, 1, 2, 2], [-3, 5, 4, 2, 1, 1], [1, 5, 4, 1, 1, 1], [-2, 2, -6, 3, 3, 1], [2, 5, -6, 2, 2, 1]]) b(x, y, z, w, h, d, hash(x, y, z) > .65 ? hl : hr)
      if (h2 === 'long') { b(-5, -5, -5, 10, 7, 2, hr); b(-5, -4, -3, 1, 6, 4, hr); b(4, -4, -3, 1, 6, 4, hd); b(-4, -6, -5, 8, 1, 2, hr); b(-1, -4, -6, 2, 8, 1, hl); b(-5, 4, 2, 1, 4, 2, hr); b(4, 4, 2, 1, 4, 2, hd) }
      if (h2 === 'bob') { b(-5, -1, -5, 10, 3, 2, hr); b(-5, -1, -3, 1, 4, 7, hr); b(4, -1, -3, 1, 4, 7, hd); b(-5, 0, 3, 1, 6, 2, hr); b(4, 0, 3, 1, 6, 2, hd); b(-4, 6, 4, 8, 1, 1, hl) }
      if (h2 === 'pony') { b(-2, 5, -7, 4, 4, 2, hr); b(-1, 6, -8, 2, 2, 1, t); b(-2, -2, -8, 4, 8, 2, hr); b(-1, -5, -8, 2, 3, 2, hd); b(-1, -1, -9, 1, 6, 1, hl); b(-5, 2, 3, 1, 4, 1, hr); b(4, 2, 3, 1, 4, 1, hd) }
      if (h2 === 'braids') for (const s of [-6, 4]) { for (let i = 0; i < 5; i++) b(s, 2 - i * 2, 1, 2, 2, 2, i % 2 ? hl : hr); b(s, -8, 1, 2, 1, 2, t); b(s, -9, 1, 2, 1, 2, hr) }
      if (h2 === 'bun') { b(-2, 10, -5, 4, 3, 4, hr); b(-3, 11, -4, 6, 1, 2, hl); b(-2, 9, -5, 4, 1, 4, t) }
      if (h2 === 'curls') for (let i = 0; i < 44; i++) { const x = -7 + (hash(i, 5, 2) * 13 | 0), z = -7 + (hash(i, 6, 2) * 11 | 0), y = 1 + (hash(i, 7, 2) * 9 | 0); if (z > 1 && y < 7) continue; if (Math.abs(x) < 4 && Math.abs(z) < 4 && y < 8) continue; b(x, y, z, 2, 2, 2, hash(i, 8, 2) > .6 ? hl : hash(i, 9, 2) > .6 ? hd : hr) }
    }
    if (L.hs && !L.bald && !L.mohawk && !L.hood && !L.bones) hair2(b, L, sk, hr, hl, hd, t)
    if (L.ac && !L.bones) acc(b, L, hr, t)
    if (L.mk === 8 && !L.hood && !L.bones) b(-1, 6, 4, 2, 2, 1, '#7affe0', 1)
    if (L.bd > 3) beard2(b, L, sk, hr, hl, hd)
    if (L.bd && L.bd < 4) { if (L.bd !== 2) { b(-3, 1, 4, 6, 1, 1, hr); b(-1, 2, 5, 2, 1, 1, sd) } if (L.bd === 2) { b(-2, -1, 3, 4, 2, 2, hr); b(-1, -3, 4, 2, 2, 1, hl) } if (L.bd === 3) { b(-4, -2, 3, 8, 3, 2, hr); b(-4, 0, 1, 1, 3, 3, hr); b(3, 0, 1, 1, 3, 3, hd); b(-3, -5, 3, 6, 3, 2, hr); b(-1, -5, 5, 2, 4, 1, hl); b(-1, 0, 4, 2, 1, 1, '#7a3a34'); if (L.cloak) b(-1, -5, 5, 2, 1, 1, '#b08d4a') } }
    if (L.beard) { b(-4, -2, 3, 8, 4, 2, hr); b(-3, -5, 3, 6, 3, 2, hr); b(-2, -6, 3, 4, 1, 1, hr); b(-1, -4, 5, 2, 4, 1, hl); b(-1, 1, 5, 2, 1, 1, sd); b(-1, -5, 5, 2, 1, 1, '#b08d4a') }
    gearHead(b, L, sk, sd, hr, t)
  })
  if (L.under) { P.torso.dispose(); P.torso = vox(b => { b(-3, -2, -2, 6, 9, 3, L.armc === 'skin' ? sk : L.armc); b(-3, -2, -2, 6, 2, 3, L.under); b(-2, 6, -2, 4, 2, 3, sd); if (L.gem) { b(-1, 4, 3, 2, 2, 1, L.gem, 1) } }); P.arm.dispose(); P.arm = vox(b => { const u = L.armc === 'skin' ? sk : L.armc; b(-1, -6, -1, 2, 6, 3, u); if (u !== sk) b(-1, -5, -1, 2, 1, 3, shade(u, .8)); b(-1, -7, -1, 2, 2, 3, sk) }) }
  if (L.cape || !L.nocape) P.cloak = vox(b => { const ck = L.cape || L.cloak, cl = shade(ck, 1.5), cd = shade(ck, .62); if (L.cape) { b(-5, -2, -1, 10, 2, 4, cl); b(-5, -1, 1, 2, 1, 4, ck); b(3, -1, 1, 2, 1, 4, cd) } for (let y = 0; y < 11; y++) { const w = 4 + Math.floor(y * .22); b(-w, -y - 1, -1, w * 2, 1, 1, y > 9 ? t : y % 4 === 3 ? cd : ck); if (y > 3) { b(-w, -y - 1, 0, 1, 1, 1, cl); b(w - 1, -y - 1, 0, 1, 1, 1, cd) } } b(-4, -1, -1, 8, 1, 2, cl) })
  return P
}

// ─── Предметы в руках ───
const W = '#7a5233', M = '#c3ccd3', D = '#6b7680'
const PROPS = {
  flag: b => { b(0, -10, 0, 1, 34, 1, W); b(0, 24, 0, 1, 2, 1, '#e0b44c'); for (let x = 1; x < 10; x++) b(0, 12 + (x >> 2), x, 1, 11 - (x >> 2), 1, x > 8 ? '#e0b44c' : '#a82a3a'); b(1, 16, 4, 1, 4, 2, '#e0b44c'); b(1, 17, 3, 1, 2, 4, '#e0b44c') }, shield: b => { b(-1, -4, -3, 1, 9, 7, '#8a92a4'); b(-1, -5, -2, 1, 1, 5, '#8a92a4'); b(-2, -3, -2, 1, 7, 5, '#a82a3a'); b(-3, -2, 0, 1, 5, 1, '#e0b44c'); b(-3, 0, -1, 1, 1, 3, '#e0b44c') }, crutch: b => { b(0, -6, 0, 1, 13, 1, W); b(-1, 7, 0, 3, 1, 1, W) }, map: b => { b(-3, 0, 0, 6, 5, 1, '#e8d8b0'); b(-2, 1, 1, 2, 1, 1, '#a82a3a'); b(0, 3, 1, 2, 1, 1, '#5a3a24') },
  hammer: b => { b(0, -2, 0, 1, 8, 1, W); b(-2, 5, -1, 5, 3, 3, D) }, broom: b => { b(0, -9, 0, 1, 18, 1, W); b(-2, -13, -1, 5, 4, 3, '#c9a24f') }, rod: b => { for (let i = 0; i < 20; i++) b(0, i - 2, i >> 3, 1, 1, 1, '#8a6a42') },
  lute: b => { b(-3, -4, 0, 6, 6, 2, '#b5713a'); b(-2, -5, 0, 4, 8, 2, '#c98548'); b(-1, -2, 2, 2, 2, 1, '#2a1a14'); b(0, 3, 0, 1, 8, 1, '#5a3a24'); b(-1, 10, 0, 3, 2, 1, '#5a3a24') },
  book: b => { b(-3, 0, -1, 6, 1, 5, '#7a2f2b'); b(-3, 1, -1, 6, 1, 4, '#f3ead2'); b(0, 1, -1, 1, 1, 4, '#b9ae98') }, quill: b => { b(0, 0, 0, 1, 4, 1, '#f3ead2'); b(0, 4, -1, 1, 3, 1, '#dfe8ee') }, cup: b => { b(-1, 0, -1, 3, 3, 3, '#a06a3a'); b(-1, 3, -1, 3, 1, 3, '#f6ead0'); b(2, 1, 0, 1, 1, 1, '#5a3a24') },
  spear: b => { b(0, -10, 0, 1, 24, 1, W); b(-1, 13, 0, 3, 3, 1, M); b(0, 16, 0, 1, 2, 1, '#eef2f4') }, pole: b => { b(0, -4, 0, 1, 22, 1, W); b(-1, 17, -1, 3, 3, 3, '#ffcf85', 1) }, tray: b => { b(-5, 0, -3, 10, 1, 8, W); for (const [x, z] of [[-4, -2], [0, -2], [-4, 2], [0, 2]]) { b(x, 1, z, 3, 2, 2, '#c98a45'); b(x, 2, z, 3, 1, 1, '#e8b56c') } },
  bag: b => { b(-2, -4, -2, 4, 5, 3, '#6a4a2c'); b(-2, -1, 1, 4, 2, 1, '#8a643c'); b(-1, 1, -1, 1, 3, 1, '#4a3322') }, orb: b => { b(-2, -2, -2, 5, 5, 5, '#e27fb0', 1); b(-1, -1, -3, 3, 3, 7, '#f7b8d8', 1); b(-3, -1, -1, 7, 3, 3, '#f7b8d8', 1) }, flask: b => { b(-1, 0, -1, 3, 3, 3, '#7fe09a', 1); b(0, 3, 0, 1, 2, 1, '#dfe8ee') }, rag: b => b(-2, 0, -1, 4, 1, 3, '#e9dfc8'),
  ladle: b => { b(0, -8, 0, 1, 12, 1, W); b(-1, -10, -1, 3, 2, 3, D) }, needle: b => { b(-3, -2, 0, 6, 5, 1, '#4f86a8'); b(1, 1, 1, 1, 1, 3, M) }, turnip: b => { b(-1, 0, -1, 3, 3, 3, '#d9a6c8'); b(0, 3, 0, 1, 2, 1, '#6fa04a') }, barrel: b => { b(-4, 0, -4, 8, 9, 8, '#7a5233'); b(-5, 2, -3, 10, 5, 6, '#8a6040'); b(-3, 2, -5, 6, 5, 10, '#8a6040'); b(-4, 1, -4, 8, 1, 8, '#4a4650'); b(-4, 7, -4, 8, 1, 8, '#4a4650') }, stone: b => { b(-1, 0, -1, 3, 2, 3, '#8f8894') }, mark: b => { b(-1, 3, -1, 3, 6, 3, '#ffd04a', 1); b(-1, 0, -1, 3, 2, 3, '#ffd04a', 1) }, markq: b => { b(-2, 7, 0, 5, 2, 2, '#7ff0c0', 1); b(2, 4, 0, 2, 4, 2, '#7ff0c0', 1); b(0, 3, 0, 3, 2, 2, '#7ff0c0', 1); b(-3, 6, 0, 2, 2, 2, '#7ff0c0', 1); b(0, 0, 0, 2, 2, 2, '#7ff0c0', 1) }, bottle: b => { b(-1, 0, -1, 3, 5, 3, '#4fb98a', 1); b(0, 5, 0, 1, 2, 1, '#4fb98a', 1); b(0, 7, 0, 1, 1, 1, '#c98a4a'); b(0, 1, 2, 1, 3, 1, '#f3ead2') }, honeybloom: b => { b(0, 0, 0, 1, 6, 1, '#6a9a48'); b(-2, 6, -2, 5, 2, 5, '#ffcf4a', 1); b(-1, 8, -1, 3, 1, 3, '#fff2b0', 1); b(1, 2, 0, 2, 1, 1, '#8fc05a') }, token: b => { b(-2, 0, -2, 5, 1, 4, '#b87333', 1); b(-1, 1, -1, 3, 1, 2, '#d89a5a', 1); b(-3, 0, 2, 7, 1, 1, '#5a4a3a'); b(3, 0, -3, 1, 1, 6, '#5a4a3a') }, wolfgrass: b => { b(-1, 0, -1, 3, 1, 3, '#5a3a2a'); b(-2, 1, 0, 1, 5, 1, '#6a8a3a'); b(0, 1, -1, 1, 6, 1, '#5a7a3a'); b(2, 1, 1, 1, 5, 1, '#6a8a3a'); b(-2, 6, -1, 2, 2, 2, '#b85aff', 1); b(0, 7, -2, 2, 2, 2, '#d08aff', 1); b(1, 6, 0, 2, 2, 2, '#b85aff', 1); b(-3, 0, 2, 2, 1, 1, '#8a2a2a') }, blueshroom: b => { b(0, 0, 0, 2, 4, 2, '#e8f4ff'); b(-2, 4, -2, 6, 2, 6, '#4f9aff', 1); b(-1, 6, -1, 4, 1, 4, '#a8d8ff', 1) }, cards: b => { b(-2, 0, 0, 2, 3, 1, '#f3ead2'); b(0, 0, 0, 2, 3, 1, '#cf5a6a'); b(2, 0, 0, 2, 3, 1, '#f3ead2') },
  pick: b => { b(0, -2, 0, 1, 9, 1, W); b(-3, 6, 0, 7, 1, 1, D); b(-4, 5, 0, 1, 1, 1, D); b(4, 5, 0, 1, 1, 1, D) }, trident: b => { b(0, -8, 0, 1, 20, 1, '#8a7a4a'); b(-2, 12, 0, 5, 1, 1, '#d8c27a'); for (const x of [-2, 0, 2]) b(x, 13, 0, 1, 4, 1, '#f0e0a0') }, club: b => { b(0, -2, 0, 1, 4, 1, W); b(-1, 2, -1, 3, 7, 3, '#6a4a30'); b(-2, 5, 0, 5, 2, 1, '#cfc6ad') }, scythe: b => { b(0, -8, 0, 1, 20, 1, '#4a3a3a'); b(-7, 11, 0, 8, 1, 1, M); b(-8, 9, 0, 3, 2, 1, M) }, iceblade: b => { b(0, -2, 0, 1, 3, 1, '#4a6a8a'); b(-1, 1, 0, 3, 1, 1, '#a8d8f0'); b(0, 2, 0, 1, 12, 1, '#d8f4ff', 1); b(-1, 3, 0, 1, 8, 1, '#8fd0f0', 1) }, greatsword: b => { b(0, -3, 0, 1, 5, 1, '#5a2a2a'); b(-3, 2, 0, 7, 1, 1, '#e0b44c'); b(-1, 3, 0, 3, 15, 1, '#b9c3cc'); b(0, 3, 0, 1, 17, 1, '#eef4f8') }, lavamace: b => { b(0, -3, 0, 1, 11, 1, '#3a2a30'); b(-2, 8, -2, 5, 5, 5, '#5a3a3a'); b(-3, 10, -1, 7, 1, 3, '#ff8a2e', 1); b(-1, 10, -3, 3, 1, 7, '#ff8a2e', 1) }, staffrot: b => { b(0, -8, 0, 1, 19, 1, '#5a4a30'); b(-1, 11, -1, 3, 3, 3, '#9fe05a', 1) },
}
// чем размахивают чудовища и жители
const ARM_PROP = { hammer: 'w_hammer', broom: 'w_broom', spear: 'w_spear', pick: 'w_pick', club: 'w_club', trident: 'w_fork', staffrot: 'w_skull', greatsword: 'w_rust', lavamace: 'w_torch', iceblade: 'w_quartz' }
export const prop = name => ARM_PROP[name] || /^[ws]_/.test(name) ? (() => { const m = weaponMesh(ARM_PROP[name] || name); if (name === 'broom') m.rotation.x = Math.PI; return m })() : new THREE.Mesh(G('p' + name, () => vox(PROPS[name], name === 'barrel' ? .085 : .07)), sharedMat)
const WEAPON = { warrior: 'sword', rogue: 'dagger', mage: 'staff', priest: 'staff', ranger: 'bow' }
// древковое и посохи держат почти прямо, остальное наклоняют вперёд
const UPRIGHT = new Set('w_fork w_spear w_shovel w_hoe w_broom w_oar w_orb w_book w_scroll'.split(' ')), leanOf = id => id === 'w_censer' ? .1 : ART[id]?.up || id === 'w_bow' ? .4 : kindOf(id) === 'staff' || UPRIGHT.has(id) ? .72 : 1.15
export function weaponMesh(id, rar = 1) { // лезвием вверх, рукоять в ладони
  id = FACE[id] || id; if (ART[id]) rar = 0
  const g = G('w' + id + rar, () => { const A = ART[id]; if (A?.arm) { const q = armGeo(id === 'w_censer' ? 'w_censer_held' : id).clone(), z = A.k ? A.k : id === 'w_censer' ? .021 : A.up ? .027 : kindOf(id) === 'dagger' || id === 'w_bow' ? .029 : .032; q.scale(z, z, z); q.rotateY(leanOf(id) === 1.15 ? -Math.PI / 2 : id === 'w_bow' ? -1.2 : -.6); q.userData.keep = true; return q } if (A) { const u = .0185, q = vox(b => A.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') { const thick = y > 72 && x > 33 && x < 46; b(x - A.grip[0], A.grip[1] - y, thick ? -2 : -1, 1, 1, thick ? 4 : 2, A.pal[c]) } })), u, .04); q.rotateY(-Math.PI / 2); q.userData.keep = true; return q } const q = iconGeo(id, rar, .085).clone(); if (id === 'bow') q.rotateZ(-.5), q.translate(.1, 0, 0); else { q.rotateZ(Math.PI / 4); q.translate(0, id === 'staff' ? .32 : .5, 0) } q.rotateY(Math.PI / 2); q.userData.keep = true; return q })
  const m = new THREE.Mesh(g, sharedMat); m.castShadow = true; if (ART[id]?.arm) alive(m, id); return m
}

// Оружие живёт в руке, как Ледяная Присяга: светящийся ореол дышит, вокруг клинка кружат осколки.
// Всё двигается само при каждой отрисовке, поэтому работает и в мире, и в окне героя.
const SHARD = new THREE.OctahedronGeometry(1, 0), glowCol = id => { const A = ART[id]; return A.tint || SIG[id]?.aura?.c?.[0] || '#bfe8ff' }
function alive(m, id) {
  const g = m.geometry; g.computeBoundingBox(); const bb = g.boundingBox, c = bb.getCenter(new THREE.Vector3()), z = bb.getSize(new THREE.Vector3()), H = Math.max(z.x, z.y, z.z), col = new THREE.Color(glowCol(id)), lt = col.clone().lerp(new THREE.Color('#ffffff'), .55)
  // ореол: та же модель изнутри наружу, чуть больше и светится сквозь края
  const hm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .35, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false }), halo = new THREE.Mesh(g, hm), e = H * .03, K = new THREE.Vector3(1 + 2 * e / Math.max(z.x, .01), 1 + 2 * e / Math.max(z.y, .01), 1 + 2 * e / Math.max(z.z, .01))
  const place = q => { halo.scale.set(1 + (K.x - 1) * q, 1 + (K.y - 1) * q, 1 + (K.z - 1) * q); halo.position.set(c.x * (1 - halo.scale.x), c.y * (1 - halo.scale.y), c.z * (1 - halo.scale.z)) }; place(1); halo.renderOrder = 2; m.add(halo)
  const sm = new THREE.MeshBasicMaterial({ color: lt, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false }), shards = []
  const axis = z.y >= z.x && z.y >= z.z ? 'y' : z.x >= z.z ? 'x' : 'z', lo = bb.min[axis], len = bb.max[axis] - lo, R = Math.max(.1, Math.min(z.x, z.z) * .5 + H * .16)
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(SHARD, sm); s.scale.set(H * .03, H * .062, H * .03); s.userData.o = [i / 5 * 6.283, .4 + i * .13, i % 2 ? 1 : -1]; s.renderOrder = 3; shards.push(s); m.add(s) }
  const seed = Math.random() * 10
  halo.onBeforeRender = () => {
    const t = performance.now() / 1000 + seed, p = .5 + .5 * Math.sin(t * 2.6)
    hm.opacity = .2 + .34 * p; place(.8 + .4 * p); sm.opacity = .6 + .4 * Math.sin(t * 5.3) ** 2
    for (const s of shards) { const [a, h, dir] = s.userData.o, A = a + t * 1.4 * dir, along = lo + len * (h + .06 * Math.sin(t * 1.7 + a)), u = Math.cos(A) * R, v = Math.sin(A) * R
      if (axis === 'y') s.position.set(c.x + u, along, c.z + v); else if (axis === 'x') s.position.set(along, c.y + u, c.z + v); else s.position.set(c.x + u, c.y + v, along)
      s.rotation.set(t * 2 + a, t * 3, 0) }
  }
}

// ─── Скелет и анимации ───
const PI = Math.PI, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), seg = (k, a, b) => clamp((k - a) / (b - a), 0, 1), bump = (k, a, b) => sin(clamp((k - a) / (b - a), 0, 1) * PI)
const J = ['body', 'torso', 'head', 'aL', 'aR', 'lL', 'lR', 'cloak']
const E = (k, a, b) => ease(seg(k, a, b))
const rest = () => { const p = {}; for (const j of J) p[j] = { x: 0, y: 0, z: 0 }; p.up = 0; p.fwd = 0; p.side = 0; p.sq = 1; p.sc = 1; p.pv = 0; p.ex = null; return p }
// Занятия: что делают руки и тело, пока персонаж стоит
const DO = {
  hammer(p, t) { const k = (t * 1.5) % 1, s = k < .55 ? ease(k / .55) : 1 - ease((k - .55) / .12 > 1 ? 1 : (k - .55) / .12); p.aR.x = -.5 - s * 1.9; p.torso.x = .42 - s * .25; p.aL.x = -.7; p.up = -.16; p.lL.x = -.5; p.lR.x = .5 },
  anvil(p, t) { const k = (t * 1.4) % 1, s = k < .6 ? ease(k / .6) : 1 - ease(clamp((k - .6) / .12, 0, 1)); p.aR.x = -.75 - s * 1.7; p.torso.x = .28 - s * .22; p.aL.x = -1.05; p.aL.z = -.3 },
  sweep(p, t) { const s = sin(t * 3.2); p.aR.x = -.95; p.aL.x = -1.15; p.aR.y = s * .4; p.aL.y = s * .4; p.torso.y = s * .4; p.torso.x = .22; p.body.y = s * .1 },
  fish(p, t) { const j = bump((t * .16) % 1, .8, .95); p.aR.x = -1.15 - j * .9; p.aL.x = -.95 - j * .6; p.aL.z = -.4; p.torso.x = -.05 - j * .25; p.head.x = .18 },
  lute(p, t) { p.aL.x = -1.2; p.aL.z = .5; p.aR.x = -.85; p.aR.z = -.55 + sin(t * 13) * .12; p.torso.z = sin(t * 2.2) * .1; p.head.z = sin(t * 2.2) * .16; p.lR.x = -.12 * Math.abs(sin(t * 4.4)); p.up = Math.abs(sin(t * 4.4)) * .03 },
  write(p, t) { p.aL.x = -1.25; p.aL.z = -.3; p.aR.x = -1.2 + sin(t * 9) * .07; p.aR.z = .35 + sin(t * 2.5) * .22; p.head.x = .42; if ((t % 5) > 4) p.head.x = -.12 },
  sew(p, t) { const s = (t * 1.1) % 1; p.aL.x = -1.25; p.aL.z = -.25; p.aR.x = -1.15 - bump(s, .3, .9) * .75; p.aR.z = .15 - bump(s, .3, .9) * .5; p.head.x = .35 },
  stir(p, t) { p.aR.x = -1.2 + sin(t * 2.6) * .22; p.aR.z = cos(t * 2.6) * .35; p.aL.x = -.9; p.torso.x = .18; p.torso.y = cos(t * 2.6) * .14; p.head.x = .3 },
  shake(p, t) { p.aR.x = -1.7 + sin(t * 16) * .2; p.aL.x = -1.2; p.head.x = -.15; p.body.z = sin(t * 8) * .03 },
  wipe(p, t) { p.aR.x = -1.15; p.aR.z = sin(t * 4) * .45; p.torso.y = sin(t * 4) * .14; p.torso.x = .2; p.aL.x = -.7; p.head.x = .2 },
  drink(p, t) { const k = (t * .2) % 1, d = bump(k, .5, .85); p.aR.x = -1.05 - d * 1.15; p.aR.z = d * .4; p.head.x = -d * .4; p.torso.x = -d * .1 },
  train(p, t) { const k = (t * .75) % 1; slash(p, k, t % 2.67 > 1.33 ? 1 : -1) },
  lamp(p, t) { p.aR.x = -2.55 + sin(t * 2.5) * .1; p.aL.x = -2; p.head.x = -.5; p.torso.x = -.1 },
  sing(p, t) { p.aL.x = -1 + sin(t * 1.6) * .35; p.aL.z = .7; p.aR.x = -1 - sin(t * 1.6) * .35; p.aR.z = -.7; p.head.x = -.25 + sin(t * 3.2) * .08; p.body.y = sin(t * .8) * .35; p.torso.z = sin(t * 1.6) * .08 },
  hop(p, t) { const k = Math.abs(sin(t * 5)); p.up = k * .32; p.aL.z = .5 + k * 1.3; p.aR.z = -.5 - k * 1.3; p.lL.x = k * .5; p.lR.x = -k * .3; p.body.y = t * 2.2 % (PI * 2) },
  cough(p, t) { const k = (t * .33) % 1, c = k > .6 ? Math.abs(sin(t * 15)) : 0; p.aR.x = k > .55 ? -2 : -.2; p.aR.z = k > .55 ? .5 : 0; p.torso.x = .12 + c * .3; p.head.x = .1 + c * .25 },
  guard(p, t) { p.aR.x = -.35; p.aR.z = -.12; const k = (t * .11) % 1; if (k > .86) { p.aL.x = -2.5; p.aL.z = -.45 } else p.head.y = sin(t * .55) * .75; p.head.x = -.04 },
  magic(p, t) { p.aL.x = -1.35 + sin(t * 1.8) * .15; p.aR.x = -1.35 - sin(t * 1.8) * .15; p.aL.z = -.12; p.aR.z = .12; p.head.x = .22; p.torso.z = sin(t * .9) * .05 },
  juggle(p, t) { p.aL.x = -1.1 - Math.max(0, sin(t * 7)) * .6; p.aR.x = -1.1 - Math.max(0, -sin(t * 7)) * .6; p.head.x = -.35 },
  carry(p, t) { p.aL.x = p.aR.x = -2.95; p.aL.z = -.15; p.aR.z = .15; p.torso.x = .04; p.torso.z = sin(t * 1.5) * .03 },
  tray(p) { p.aL.x = p.aR.x = -1.35; p.aL.z = -.15; p.aR.z = .15 },
  dig(p, t) { const s = .5 + .5 * sin(t * 4); p.torso.x = .75; p.aR.x = -1 - s * .6; p.aL.x = -1 - (1 - s) * .6; p.up = -.2; p.lL.x = -.7; p.lR.x = .4; p.head.x = -.3 },
  wave(p, t) { p.aR.x = -2.75; p.aR.z = -.35 + sin(t * 9) * .4; p.head.z = .08 },
  think(p, t) { p.aR.x = -2.05; p.aR.z = .5; p.aL.x = -.75; p.aL.z = -.55; p.head.x = .12 + sin(t) * .06; p.head.y = sin(t * .5) * .35 },
  cross(p, t) { p.aL.x = p.aR.x = -1.15; p.aL.z = -.75; p.aR.z = .75; p.torso.z = sin(t * .8) * .04; p.head.y = sin(t * .4) * .5 },
  sit(p, t) { p.up = -.14; p.lL.x = p.lR.x = -1.5; p.lL.z = .12; p.lR.z = -.12; p.torso.x = sin(t * .9) * .04 },
}
function slash(p, k, s = 1) { const w = ease(seg(k, 0, .42)), h = ease(seg(k, .42, .58)), b = ease(seg(k, .66, 1)); p.aR.x = -2.75 * w + (2.75 - .25) * h; p.aR.x *= 1 - b; p.aR.z = s * .5 * w * (1 - h); p.torso.y = s * (.65 * w - 1.25 * h) * (1 - b); p.torso.x = (-.18 * w + .55 * h) * (1 - b); p.aL.x = (.5 * w - 1 * h) * (1 - b); p.lL.x = -.55 * h * (1 - b); p.lR.x = .5 * h * (1 - b) }
// Разовые действия: k идёт от 0 до 1
const ACT = {
  slash: (p, k) => slash(p, k), chop(p, k) { slash(p, k); p.up = bump(k, .1, .52) * .75; p.lL.x -= bump(k, .1, .5) * .7; p.lR.x -= bump(k, .1, .5) * .4; p.aL.x = p.aR.x },
  stab(p, k) { const w = ease(seg(k, 0, .35)), h = ease(seg(k, .35, .46)), b = ease(seg(k, .6, 1)), q = (1 - b); p.aR.x = (.7 * w - 2.25 * h) * q; p.aL.x = (-.9 * w + 1.5 * h) * q; p.torso.y = (.75 * w - 1.35 * h) * q; p.torso.x = .42 * h * q; p.lL.x = -.8 * h * q; p.lR.x = .6 * h * q },
  flurry(p, k) { const n = k * 4 % 1, h = sin(n * PI), e = k > .95 ? 0 : 1; p.body.y = k * PI * 4; p.aR.x = -1.6 * e; p.aL.x = -1.6 * e; p.aR.z = -1 * h; p.aL.z = 1 * h; p.up = bump(k, 0, 1) * .25; p.lL.x = .4 * h; p.lR.x = -.4 * h },
  cast(p, k) { const w = ease(seg(k, 0, .45)), h = ease(seg(k, .45, .56)), q = 1 - ease(seg(k, .72, 1)); p.aR.x = (-2.75 * w + 1.35 * h) * q; p.aL.x = (-.6 * w - .9 * h) * q; p.torso.x = (-.2 * w + .5 * h) * q; p.up = .12 * w * q; p.lR.x = .4 * h * q },
  meteor(p, k) { const w = ease(seg(k, 0, .25)), h = ease(seg(k, .62, .72)), q = 1 - ease(seg(k, .85, 1)); p.aR.x = (-3 * w + 1.9 * h) * q; p.aL.x = (-3 * w + 1.9 * h) * q; p.up = (.55 * w - .55 * h) * q; p.head.x = (-.5 * w + .6 * h) * q; p.torso.x = .45 * h * q; p.aL.z = .35 * w * q; p.aR.z = -.35 * w * q },
  bow(p, k) { const w = ease(seg(k, 0, .25)), d = ease(seg(k, .25, .5)), r = seg(k, .52, .56), q = 1 - ease(seg(k, .75, 1)); p.body.y = -1.1 * w * q; p.aR.x = -1.55 * w * q; p.aR.z = -1.05 * w * q; p.aL.x = (-1.5 * w + .1 * d) * q; p.aL.z = (-.9 * w + .9 * d + .7 * r) * q; p.head.y = 1 * w * q; p.torso.z = .1 * d * q },
  hit(p, k) { const s = bump(k, 0, .9); p.torso.x = -.5 * s; p.head.x = -.45 * s; p.aL.z = .9 * s; p.aR.z = -.9 * s; p.fwd = -.42 * s; p.lL.x = -.4 * s; p.lR.x = .3 * s },
  // Уклонения. o — насколько ушёл в сторону: быстро туда, пауза, шаг обратно. d — в какую сторону
  sidestep(p, k, d) { const o = E(k, 0, .28) * (1 - E(k, .62, 1)), h = bump(k, 0, .28) + bump(k, .62, .98) * .7; p.side = .9 * o * d; p.up = .13 * h - .06 * o; p.body.y = .45 * o * d; p.torso.z = -.28 * o * d; p.torso.x = .12 * o; p.head.y = -.4 * o * d; p.lL.z = .3 * h; p.lR.z = -.3 * h; p.lL.x = -.25 * o; p.lR.x = .3 * o; p.aL.z = .55 * o; p.aR.z = -.55 * o; p.aL.x = -.5 * o },
  duck(p, k) { const o = E(k, 0, .25) * (1 - E(k, .6, .95)); p.up = -.2 * o; p.lL.x = -1.15 * o; p.lR.x = .95 * o; p.torso.x = .85 * o; p.head.x = -.45 * o; p.aL.x = -.9 * o; p.aR.x = .7 * o; p.sq = 1 - .12 * o; p.fwd = -.12 * o },
  lean(p, k) { const o = E(k, 0, .26) * (1 - E(k, .58, .95)), w = sin(k * 34) * .12 * o; p.torso.x = -1.05 * o; p.head.x = .35 * o; p.body.x = -.3 * o; p.lL.x = .35 * o; p.lR.x = .35 * o; p.up = -.04 * o; p.aL.x = .5 * o + w; p.aR.x = .5 * o - w; p.aL.z = 1.25 * o; p.aR.z = -1.25 * o },
  roll(p, k) { const t = E(k, .06, .52), o = bump(k, .02, .56) ** .5, ret = E(k, .66, 1); p.pv = .55; p.body.x = -PI * 2 * t; p.fwd = -1.5 * E(k, .04, .52) * (1 - ret); p.up = .12 * bump(k, 0, .2) - .16 * o; p.torso.x = 1.05 * o; p.head.x = .6 * o; p.lL.x = p.lR.x = -1.75 * o; p.aL.x = p.aR.x = -1.3 * o; const q = bump(k, .66, 1); p.lL.x += sin(k * 40) * .7 * q; p.lR.x -= sin(k * 40) * .7 * q; if (k > .52) { p.lL.x -= .5 * bump(k, .5, .7); p.torso.x += .35 * bump(k, .5, .72) } },
  backflip(p, k) { const t = E(k, .1, .56), o = bump(k, .12, .56), c = bump(k, 0, .16), land = bump(k, .54, .72), ret = E(k, .72, 1); p.pv = .95; p.body.x = -PI * 2 * t; p.up = 1.25 * o - .14 * c - .14 * land; p.fwd = -1.35 * E(k, .08, .56) * (1 - ret); p.lL.x = -.9 * o - .5 * land; p.lR.x = -1.2 * o + .3 * land; p.torso.x = .35 * o + .4 * land + .3 * c; p.aL.x = p.aR.x = -2.7 * bump(k, .05, .45) + .5 * land; const q = bump(k, .72, 1); p.lL.x += sin(k * 40) * .7 * q; p.lR.x -= sin(k * 40) * .7 * q },
  blink(p, k, d) { const a = E(k, .02, .2), b = E(k, .3, .48), c = E(k, .74, .86), e = E(k, .88, 1); p.sc = 1 - a + b - c + e; p.sc = clamp(p.sc, .02, 1); p.side = k > .25 && k < .87 ? 1.1 * d : 0; p.fwd = k > .25 && k < .87 ? -.5 : 0; p.body.y = k * PI * 4 * (p.sc < .95 ? 1 : 0); p.aR.x = -1.2 * bump(k, .3, .8) },
  // Атаки врагов и критические приёмы
  ambush(p, k) { const j = bump(k, .08, .4), n = seg(k, .36, .84) * 3, h = sin((n % 1) * PI), r = 1 - E(k, .86, 1), on = k > .36 && k < .84, l = Math.floor(n) % 2; p.up = .85 * j + (on ? .18 : 0); p.fwd = .28 * E(k, .1, .38) * r; p.torso.x = (.55 * E(k, .25, .4)) * r; p.lL.x = p.lR.x = -.9 * j; p.aR.x = (-2.5 * E(k, .05, .3) + (on && !l ? 1.4 * h : 0)) * r; p.aL.x = (-2.3 * E(k, .05, .3) + (on && l ? 1.4 * h : 0)) * r; p.torso.y = on ? (l ? -.45 : .45) * h : 0 },
  leapchop(p, k) { const w = E(k, .08, .34), h = E(k, .5, .57), r = 1 - E(k, .78, 1), j = bump(k, .14, .56); p.up = 1.55 * j - .12 * bump(k, 0, .16) - .16 * h * r; p.fwd = .25 * w * r; p.aR.x = p.aL.x = (-2.95 * w + 2.5 * h) * r; p.aL.z = .35 * w * r; p.aR.z = -.1 * w * r; p.torso.x = (-.4 * w + 1.25 * h) * r; p.lL.x = (-1.1 * w + .3 * h) * r; p.lR.x = (.7 * w - .2 * h) * r; p.head.x = (.3 * w - .5 * h) * r },
  spin(p, k) { const w = E(k, 0, .2), t = E(k, .18, .74), r = 1 - E(k, .8, 1); p.body.y = .7 * w * (1 - t) - PI * 4 * t; p.aR.z = -1.45 * w * r; p.aR.x = -.25 * w * r; p.aL.z = 1.2 * w * r; p.torso.x = .22 * w * r; p.up = .12 * bump(k, .18, .74) - .06 * w * r; p.lL.z = .28 * w * r; p.lR.z = -.28 * w * r; p.cloak.x = .9 * bump(k, .15, .85) },
  volley(p, k) { const w = E(k, 0, .14), q = 1 - E(k, .84, 1), c = seg(k, .12, .84) * 3 % 1, d = E(c, 0, .6) * (c < .7 ? 1 : 0); p.body.y = -1.1 * w * q; p.aR.x = -1.6 * w * q; p.aR.z = -1.05 * w * q; p.aL.x = -1.5 * w * q; p.aL.z = (-.9 + 1 * d) * w * q; p.head.y = w * q; p.torso.z = .12 * d * q; p.lL.x = -.4 * w * q; p.lR.x = .4 * w * q; p.up = -.05 * w * q },
  claws(p, k) { const a = E(k, 0, .3), h = E(k, .3, .46), g = E(k, .46, .58), h2 = E(k, .6, .72), r = 1 - E(k, .8, 1); p.aR.x = (-2.7 * a + 2.2 * h) * r; p.aR.z = (-.5 * a + 1 * h) * r; p.aL.x = (-.4 * a - 2.2 * g + 2 * h2) * r; p.aL.z = (.4 * g - .9 * h2) * r; p.torso.y = (.5 * a - 1 * h + 1 * h2) * r; p.torso.x = .5 * a * r; p.fwd = .3 * h * r; p.lL.x = -.5 * h * r; p.lR.x = .5 * h * r; p.head.x = -.35 * a * r },
  grab(p, k) { const w = E(k, 0, .25), h = E(k, .28, .42), r = 1 - E(k, .84, 1), n = sin(k * 46) * .12 * h * r; p.aL.x = p.aR.x = (.6 * w - 2.1 * h) * r; p.aL.z = (.8 * w - 1.15 * h) * r; p.aR.z = (-.8 * w + 1.15 * h) * r; p.torso.x = (-.25 * w + .75 * h) * r + n * .5; p.head.x = (-.4 * w + .7 * h) * r + n; p.fwd = .42 * h * r; p.lL.x = -.6 * h * r; p.lR.x = .5 * h * r },
  headbutt(p, k) { const w = E(k, 0, .34), h = E(k, .36, .48), r = 1 - E(k, .66, 1); p.torso.x = (-.55 * w + 1.55 * h) * r; p.head.x = (-.4 * w + .75 * h) * r; p.aL.x = p.aR.x = (-.4 * w + 1.4 * h) * r; p.up = .35 * bump(k, .28, .54); p.fwd = (-.15 * w + .5 * h) * r; p.lL.x = -.7 * h * r; p.lR.x = .5 * h * r },
  thrust(p, k) { const w = E(k, 0, .36), h = E(k, .38, .48), r = 1 - E(k, .68, 1); p.aR.x = (.85 * w - 2.45 * h) * r; p.aL.x = (-.5 * w - .5 * h) * r; p.torso.y = (.8 * w - 1.4 * h) * r; p.torso.x = (-.1 * w + .5 * h) * r; p.fwd = (-.3 * w + .8 * h) * r; p.up = -.1 * h * r; p.lL.x = (.2 * w - 1.05 * h) * r; p.lR.x = (-.2 * w + .95 * h) * r },
  slam(p, k) { const w = E(k, 0, .42), h = E(k, .5, .58), r = 1 - E(k, .78, 1); p.aL.x = p.aR.x = (-3.05 * w + 2.3 * h) * r; p.aL.z = .25 * w * r; p.aR.z = -.25 * w * r; p.torso.x = (-.42 * w + 1.4 * h) * r; p.head.x = (-.2 * w - .4 * h) * r; p.sq = 1 + (.08 * w - .16 * h) * r; p.up = .22 * bump(k, .36, .58); p.lL.x = -.5 * h * r; p.lR.x = .45 * h * r; p.body.z = k > .25 && k < .5 ? sin(k * 120) * .015 : 0 },
  summon(p, k) { const w = E(k, 0, .32), h = E(k, .56, .64), r = 1 - E(k, .84, 1), t = k * 60; p.up = (.6 * w - .6 * h) * r + (w && !h ? sin(k * 22) * .05 : 0); p.aL.x = p.aR.x = (-2.7 * w + 1.5 * h) * r; p.aL.z = (.75 * w - .5 * h) * r; p.aR.z = (-.75 * w + .5 * h) * r; p.head.x = (-.55 * w + .8 * h) * r; p.torso.x = (-.25 * w + .7 * h) * r; p.lL.x = .25 * w * (1 - h); p.lR.x = .1 * w * (1 - h); p.body.z = w * (1 - h) * sin(t) * .012 },
  doubleslash(p, k) { if (k < .5) slash(p, k * 1.5, 1); else { const q = (k - .5) * 2, w = E(q, 0, .3), h = E(q, .3, .5), r = 1 - E(q, .68, 1); p.aR.x = (-1.5 * w + .3 * h) * r; p.aR.z = (.95 * w - 2.3 * h) * r; p.torso.y = (-.9 * w + 1.9 * h) * r; p.torso.x = .28 * w * r; p.fwd = .2 * h * r; p.lL.x = .45 * h * r; p.lR.x = -.5 * h * r; p.aL.x = -.6 * w * r } },
  iai(p, k) { const w = E(k, 0, .2), h = E(k, .42, .46), r = 1 - E(k, .84, 1); p.up = -.14 * w * r; p.torso.x = (.5 * w - .15 * h) * r; p.torso.y = (.95 * w - 1.9 * h) * r; p.aR.x = (-.75 * w - .8 * h) * r; p.aR.z = (1.05 * w - 2.4 * h) * r; p.aL.x = -.7 * w * r; p.aL.z = -.45 * w * r; p.lL.x = (-.85 * w) * r; p.lR.x = .8 * w * r; p.head.y = -.6 * w * (1 - h); p.cloak.x = .25 + .9 * h * r },
  bash(p, k) { const w = E(k, 0, .34), h = E(k, .36, .46), r = 1 - E(k, .66, 1); p.torso.y = (-.6 * w + 1.5 * h) * r; p.torso.x = (.15 * w + .55 * h) * r; p.aL.x = (-.5 * w - .4 * h) * r; p.aL.z = (-.3 * w - .5 * h) * r; p.aR.x = .5 * w * r; p.head.y = (.4 * w - 1 * h) * r; p.fwd = (-.35 * w + 1.05 * h) * r; p.up = .12 * bump(k, .3, .5); p.lL.x = (.4 * w - 1.2 * h) * r; p.lR.x = (-.3 * w + 1.1 * h) * r },
  throw(p, k) { const w = E(k, 0, .36), h = E(k, .4, .5), r = 1 - E(k, .7, 1); p.aR.x = (-2.9 * w + 2.2 * h) * r; p.aR.z = -.5 * w * (1 - h) * r; p.torso.y = (.7 * w - 1.3 * h) * r; p.torso.x = (-.2 * w + .6 * h) * r; p.aL.x = (-1.2 * w + 1.5 * h) * r; p.lL.x = (-.5 * w - .3 * h) * r; p.lR.x = .5 * w * r },
  aim(p, k) { const w = E(k, 0, .16), d = E(k, .16, .52), s = k > .6 ? E(k, .6, .63) : 0, q = 1 - E(k, .82, 1), t = sin(k * 70) * .015 * d * (1 - s); p.body.y = -1.1 * w * q; p.up = -.17 * w * q; p.lL.x = -1 * w * q; p.lR.x = .9 * w * q; p.aR.x = (-1.6 * w + t) * q; p.aR.z = -1.05 * w * q; p.aL.x = -1.5 * w * q; p.aL.z = (-.9 * w + 1.15 * d + .5 * s) * q; p.head.y = w * q; p.head.z = .18 * d * q; p.torso.z = (.12 * d - .2 * s) * q },
  skyshot(p, k) { const w = E(k, 0, .2), d = E(k, .2, .48), s = E(k, .5, .54), q = 1 - E(k, .78, 1); p.body.y = -.9 * w * q; p.torso.x = -.45 * d * q; p.aR.x = (-1.5 * w - .75 * d) * q; p.aR.z = -.9 * w * q; p.aL.x = (-1.4 * w - .6 * d) * q; p.aL.z = (-.9 * w + 1 * d + .5 * s) * q; p.head.x = -.5 * d * q; p.lL.x = -.4 * w * q; p.lR.x = .4 * w * q },
  pray(p, k) { const w = E(k, 0, .26), h = E(k, .48, .6), r = 1 - E(k, .84, 1); p.up = (-.28 * w + .28 * h) * r; p.lL.x = (-1.35 * w + 1.35 * h) * r; p.lR.x = (1.25 * w - 1.25 * h) * r; p.aL.x = p.aR.x = (-1.35 * w - 1.6 * h) * r; p.aL.z = (-.35 * w + .85 * h) * r; p.aR.z = (.35 * w - .85 * h) * r; p.head.x = (.55 * w - 1 * h) * r; p.torso.x = (.25 * w - .4 * h) * r },
  brace(p, k) { const w = E(k, 0, .2), h = E(k, .36, .44), r = 1 - E(k, .8, 1); p.aL.x = p.aR.x = (-2.2 * w + .9 * h) * r; p.aL.z = -.7 * w * r; p.aR.z = .7 * w * r; p.up = (.16 * w - .34 * h) * r; p.lL.x = -.75 * h * r; p.lR.x = .75 * h * r; p.torso.x = (-.15 * w + .4 * h) * r; p.sq = 1 - .06 * h * r },
  fade(p, k) { const a = E(k, .1, .5), b = E(k, .62, .92); p.aL.x = p.aR.x = -1.6 * bump(k, 0, .7); p.aL.z = -.8 * bump(k, 0, .7); p.aR.z = .8 * bump(k, 0, .7); p.up = -.2 * bump(k, .05, .95); p.lL.x = -1 * bump(k, .05, .95); p.lR.x = .9 * bump(k, .05, .95); p.torso.x = .6 * bump(k, .05, .95); p.sc = 1 - .75 * a + .75 * b; p.body.y = PI * 2 * E(k, .1, .9) },
  warcry(p, k) { const w = E(k, 0, .28), h = E(k, .34, .44), r = 1 - E(k, .84, 1), n = h * r * sin(k * 90) * .03; p.torso.x = (.45 * w - .95 * h) * r + n; p.head.x = (.4 * w - 1 * h) * r; p.aL.x = p.aR.x = (-.9 * w + .5 * h) * r; p.aL.z = (-.5 * w + 2.1 * h) * r; p.aR.z = (.5 * w - 2.1 * h) * r; p.up = .2 * bump(k, .3, .5); p.lL.z = .25 * h * r; p.lR.z = -.25 * h * r },
  whirl(p, k) { const w = E(k, 0, .12), t = seg(k, .1, .84), r = 1 - E(k, .86, 1); p.body.y = -PI * 6 * t; p.aR.z = -1.5 * w * r; p.aL.z = 1.5 * w * r; p.torso.x = .18 * w * r; p.up = .28 * bump(k, .1, .5) + .28 * bump(k, .46, .86); p.lL.z = .35 * w * r; p.lR.z = -.35 * w * r; p.cloak.x = 1.1 * w * r },
  zapcast(p, k) { const w = E(k, 0, .3), h = E(k, .36, .42), r = 1 - E(k, .68, 1); p.aL.x = p.aR.x = (-.4 * w - 1.25 * h) * r; p.aL.z = (.7 * w - .85 * h) * r; p.aR.z = (-.7 * w + .85 * h) * r; p.torso.x = (-.3 * w + .65 * h) * r; p.fwd = (-.15 * w + .2 * h) * r; p.lL.x = -.45 * h * r; p.lR.x = .45 * h * r; p.body.z = h * r * sin(k * 130) * .025 },
  volleycast(p, k) { const w = E(k, 0, .18), r = 1 - E(k, .84, 1), n = seg(k, .2, .84) * 3, h = k > .2 && k < .84 ? sin((n % 1) * PI) : 0, l = Math.floor(n) % 2; p.aR.x = (-1.2 * w - (l ? 0 : .7 * h)) * r; p.aL.x = (-1.2 * w - (l ? .7 * h : 0)) * r; p.torso.y = (l ? -.4 : .4) * h * r; p.torso.x = .15 * w * r; p.up = .1 * w * r },
  puff(p, k) { const w = E(k, 0, .4), h = E(k, .44, .52), r = 1 - E(k, .7, 1); p.sq = 1 + (-.32 * w + .58 * h) * r; p.torso.x = (.6 * w - .95 * h) * r; p.aL.z = (-.4 * w + 2 * h) * r; p.aR.z = (.4 * w - 2 * h) * r; p.head.x = (.4 * w - .8 * h) * r; p.up = .25 * bump(k, .42, .7); p.body.z = k < .44 ? sin(k * 90) * .04 * w : 0 },
  // отбросило критическим ударом: падает на спину и встаёт
  knock(p, k) { const f = E(k, 0, .3), g = E(k, .56, .96), o = f * (1 - g); p.pv = .25; p.body.x = -1.35 * o; p.fwd = -1.05 * o; p.up = .5 * bump(k, 0, .3) + .08 * bump(k, .3, .42) + .06 * o; p.aL.z = 1.5 * o; p.aR.z = -1.5 * o; p.lL.x = -.8 * o + .4 * bump(k, .56, .9); p.lR.x = -.35 * o; p.head.x = .35 * o },
  kneel(p, k) { const a = E(k, 0, .32), b = E(k, .5, .88); p.up = -.3 * a + .24 * b; p.lL.x = (-1.4 * a) * (1 - b); p.lR.x = 1.3 * a * (1 - b); p.torso.x = .45 * a * (1 - b); p.head.x = .55 * a * (1 - b); p.aR.x = -.8 * a * (1 - b); p.body.x = 1.5 * b; p.fwd = .25 * b; p.aL.z = .9 * b; p.aR.z = -.9 * b },
  crumble(p, k) { const s = E(k, .12, .8); p.sq = 1 - .86 * s; p.sc = 1 - .45 * E(k, .5, 1); p.torso.z = sin(k * 30) * .25 * (1 - s); p.head.z = .9 * s; p.aL.z = 1.6 * s; p.aR.z = -1.6 * s; p.lL.z = .9 * s; p.lR.z = -.9 * s; p.body.y = .8 * s },
  block(p, k) { const s = bump(k, 0, 1) ** .5; p.aR.x = -1.75 * s; p.aR.z = .75 * s; p.aL.x = -1.6 * s; p.aL.z = -.5 * s; p.torso.x = .2 * s; p.up = -.1 * s; p.fwd = -.22 * bump(k, .3, .8); p.lL.x = -.45 * s; p.lR.x = .45 * s },
  drink: (p, k) => { const d = bump(k, .05, .95) ** .5; p.aL.x = -2.35 * d; p.aL.z = -.35 * d; p.head.x = -.45 * d; p.torso.x = -.16 * d },
  roar(p, k) { const s = bump(k, 0, 1) ** .6; p.torso.x = -.35 * s; p.head.x = -.5 * s; p.aL.z = 1.4 * s; p.aR.z = -1.4 * s; p.aL.x = p.aR.x = -.6 * s; p.body.z = sin(k * 60) * .05 * s },
  cheer(p, k) { const s = bump(k, 0, 1) ** .5; p.aR.x = -3 * s; p.aL.x = -2.8 * s; p.up = Math.abs(sin(k * PI * 3)) * .3; p.head.x = -.25 * s },
  flee(p, k) { p.body.y = PI * ease(seg(k, 0, .3)); p.aL.x = -2.6; p.aR.x = -2.6; p.lL.x = sin(k * 30) * .9; p.lR.x = -sin(k * 30) * .9; p.fwd = -1.8 * ease(seg(k, .25, 1)) },
  die(p, k) { const s = ease(seg(k, 0, .7)), j = bump(k, .6, .85) * .06; p.body.x = -1.5 * s; p.up = -.02 + .15 * s + j; p.aL.z = 1.3 * s; p.aR.z = -1.2 * s; p.lL.x = -.3 * s; p.head.x = -.3 * s; p.fwd = -.3 * s },
}
// Прыжки и укусы для нечеловеческих существ
const BEAST = {
  bite(p, k) { const w = E(k, 0, .32), h = E(k, .34, .44), r = 1 - E(k, .66, 1), n = k > .44 && k < .66 ? sin(k * 60) * .3 : 0; p.fwd = (-.35 * w + .85 * h) * r; p.up = .28 * bump(k, .3, .52); p.sq = 1 - .14 * w * (1 - h); p.head.x = (-.75 * w + 1.05 * h) * r; p.head.z = n * r; p.body.x = (.12 * w - .02 * h) * r; p.ex = { q0: { x: -.9 * h * r }, q1: { x: -.9 * h * r }, q2: { x: .7 * h * r }, q3: { x: .7 * h * r } } },
  pounce(p, k) { const w = E(k, .04, .28), r = 1 - E(k, .8, .98), a = E(k, .3, .42), c = E(k, .5, .63), o = w * r; p.body.x = -.95 * o; p.up = .34 * o + .22 * bump(k, .06, .3); p.fwd = .42 * E(k, .2, .42) * r; p.head.x = (.75 - .3 * bump(k, .3, .7)) * o; p.torso.y = (.4 * w - .8 * a + .8 * c) * r; p.ex = { q0: { x: (-1.9 * w + 1.9 * a) * r, z: .35 * o }, q1: { x: (-1.5 * w - .4 * a + 1.9 * c) * r, z: -.35 * o }, q2: { x: .75 * o }, q3: { x: .75 * o } } },
  fangs(p, k) { const w = E(k, 0, .34), h = E(k, .38, .48), r = 1 - E(k, .7, 1); p.body.x = (-.62 * w + .9 * h) * r; p.up = (.3 * w - .24 * h) * r; p.fwd = (-.12 * w + .5 * h) * r; p.head.x = (-.4 * w + .6 * h) * r; const z = (1.5 * w - 1.7 * h) * r; p.ex = { s0: { z }, s1: { z }, s2: { z: z * .5 }, s3: { z: z * .5 } } },
  leap(p, k) { const w = E(k, 0, .18), j = bump(k, .16, .52), h = E(k, .5, .55), b = E(k, .64, .94), z = .9 * j; p.sq = 1 - .25 * w * (1 - E(k, .18, .3)) - .2 * h * (1 - E(k, .56, .7)); p.up = 1.6 * j + .75 * bump(k, .64, .94); p.fwd = .95 * E(k, .18, .5) * (1 - b); p.body.x = (-.45 * bump(k, .15, .36) + .5 * bump(k, .36, .6)); p.ex = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map(i => ['s' + i, { z }])) },
  webshot(p, k) { const t = E(k, .06, .32), b = E(k, .72, .98), o = t * (1 - b), h = bump(k, .44, .6); p.body.y = PI * t + PI * b; p.body.x = .42 * o; p.up = .16 * o + .16 * bump(k, .06, .32); p.sq = 1 - .22 * h; p.fwd = -.2 * h },
  slap(p, k) { const w = E(k, 0, .36), h = E(k, .4, .5), r = 1 - E(k, .62, 1); p.sq = 1 + (.34 * w - .5 * h) * r; p.body.x = (-.4 * w + 1.15 * h) * r; p.fwd = (-.15 * w + .4 * h) * r; p.body.z = sin(k * 26) * .08 * E(k, .55, .7) * (1 - E(k, .8, 1)) },
  crush(p, k) { const w = E(k, 0, .2), j = bump(k, .2, .55), h = E(k, .53, .57), g = E(k, .6, .74), b = E(k, .74, .98); p.sq = 1 - .4 * w * (1 - E(k, .2, .28)) + .28 * bump(k, .22, .5) - .55 * h * (1 - g) + sin(k * 40) * .06 * g * (1 - b); p.up = 2.3 * j + .6 * bump(k, .74, .98); p.fwd = .95 * E(k, .22, .52) * (1 - b) },
  engulf(p, k) { const w = E(k, 0, .16), j = bump(k, .16, .42), h = E(k, .4, .44), b = E(k, .8, .98), on = h * (1 - E(k, .76, .82)); p.sq = 1 - .4 * w * (1 - E(k, .16, .24)) - .22 * on + sin(k * 62) * .12 * on; p.up = 1.9 * j + .7 * bump(k, .8, .98); p.fwd = 1.1 * E(k, .18, .4) * (1 - b); p.body.y = sin(k * 20) * .3 * on },
  dive(p, k) { const w = E(k, 0, .32), h = E(k, .32, .48), b = E(k, .54, .95); p.up = .75 * w - 1.25 * h + .5 * b; p.fwd = -.5 * w + 1.5 * h - 1 * b; p.body.x = (-.5 * w + 1.2 * h) * (1 - b) - .4 * bump(k, .54, .9) },
  swirl(p, k) { const o = E(k, .05, .2) * (1 - E(k, .85, 1)), a = PI * 4 * seg(k, .08, .9); p.fwd = (1 - cos(a)) * .95 * o; p.side = sin(a) * .95 * o; p.up = .25 * sin(a * 1.5) * o; p.body.y = -a * .5; p.body.z = -.6 * o },
  pinch(p, k) { const w = E(k, 0, .34), h = E(k, .36, .46), r = 1 - E(k, .66, 1); p.fwd = (-.2 * w + .55 * h) * r; p.body.x = (-.25 * w + .3 * h) * r; p.up = .14 * bump(k, .28, .5); p.sq = 1 - .1 * h * r; p.ex = { c1: { y: (-.9 * w + 1.2 * h) * r, x: -.5 * w * r }, c2: { y: (.9 * w - 1.2 * h) * r, x: -.5 * w * r } } },
  spincrab(p, k) { const w = E(k, 0, .16), t = E(k, .14, .8), r = 1 - E(k, .8, 1); p.body.y = PI * 6 * t; p.up = .22 * bump(k, .14, .8); p.fwd = .5 * bump(k, .2, .9); p.ex = { c1: { y: -1.2 * w * r }, c2: { y: 1.2 * w * r } } },
  chomp(p, k) { const w = E(k, 0, .36), h = E(k, .4, .48), r = 1 - E(k, .66, 1); p.torso.x = (-.75 * w + 1.75 * h) * r; p.head.x = (-.6 * w + .35 * h) * r; p.sq = 1 + (.12 * w - .1 * h) * r; p.ex = { jw: { x: (1.1 * w - 1.1 * h) * r } } },
  whip(p, k) { const w = E(k, 0, .22), t = E(k, .2, .62), h = E(k, .6, .68), r = 1 - E(k, .82, 1); p.body.y = -PI * 2 * t; p.torso.x = (.7 * w * (1 - h) + 1.1 * h) * r; p.torso.z = .5 * bump(k, .15, .6); p.head.x = (-.7 * bump(k, .4, .66) + .3 * h) * r; p.ex = { jw: { x: 1.2 * bump(k, .42, .68) } } },
  burst(p, k) { const w = E(k, 0, .4), h = E(k, .44, .52), r = 1 - E(k, .62, 1); p.sc = 1 + (-.28 * w + .6 * h) * r; p.fwd = (-.25 * w + .4 * h) * r; p.body.z = sin(k * 70) * .06 * w * (1 - h) },
  orbit(p, k) { const o = E(k, 0, .2) * (1 - E(k, .82, 1)); p.body.y = PI * 8 * ease(seg(k, 0, 1)); p.up = .75 * o; p.sc = 1 + .22 * o + sin(k * 40) * .05 * o },
  zap(p, k) { const w = E(k, 0, .4), h = E(k, .44, .5), r = 1 - E(k, .62, 1); p.sq = 1 + (.24 * w - .42 * h) * r; p.up = (.35 * w - .2 * h) * r; p.body.x = (-.35 * w + .6 * h) * r },
  discharge(p, k) { const o = E(k, 0, .25) * (1 - E(k, .84, 1)); p.up = .7 * o; p.sc = 1 + .25 * o; p.sq = 1 + sin(k * 85) * .13 * o; p.body.z = sin(k * 70) * .12 * o },
  curl(p, k) { const t = E(k, .12, .52), b = E(k, .62, .98); p.pv = .4; p.body.x = PI * 4 * t - PI * 2 * b; p.fwd = -.5 * E(k, 0, .14) * (1 - t) + 1.15 * t * (1 - b); p.up = .25 * bump(k, .12, .52) + .5 * bump(k, .52, .72); p.ex = { b1: { x: -.5 * bump(k, .1, .9) }, b2: { x: -.9 * bump(k, .1, .9) }, b3: { x: -1.3 * bump(k, .1, .9) } } },
  hit(p, k) { const s = bump(k, 0, .9); p.fwd = -.45 * s; p.body.x = -.35 * s; p.sq = 1 - .25 * s; p.body.z = sin(k * 25) * .12 * s },
  knock(p, k) { const f = E(k, 0, .34), g = E(k, .6, .98), o = f * (1 - g); p.pv = .4; p.fwd = -1.15 * o; p.up = .8 * bump(k, 0, .34) + .15 * bump(k, .34, .5); p.body.x = -PI * 2 * E(k, 0, .34); p.sq = 1 - .3 * bump(k, .32, .6); p.body.z = sin(k * 30) * .16 * o },
  flat(p, k) { const o = E(k, 0, .2) * (1 - E(k, .6, .86)); p.sq = 1 - .78 * o + .25 * bump(k, .7, 1); p.up = .25 * bump(k, .74, 1) },
  hopback(p, k) { const o = E(k, .04, .38), b = E(k, .62, 1); p.sq = 1 - .22 * bump(k, 0, .14) - .16 * bump(k, .36, .56); p.up = .62 * bump(k, .06, .4) + .22 * bump(k, .62, 1); p.fwd = -1.15 * o * (1 - b); p.body.x = -.28 * bump(k, .05, .26) + .22 * bump(k, .24, .46); p.head.x = .3 * o * (1 - b); p.ex = { q0: { x: .8 * bump(k, .06, .4) }, q1: { x: .8 * bump(k, .06, .4) }, q2: { x: -.8 * bump(k, .06, .4) }, q3: { x: -.8 * bump(k, .06, .4) } } },
  skitter(p, k, d) { const o = E(k, 0, .3) * (1 - E(k, .6, 1)), v = bump(k, 0, .3) + bump(k, .6, 1); p.side = 1.15 * o * d; p.up = -.12 * o + .05 * v; p.body.y = -.35 * o * d; p.ex = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map(i => ['s' + i, { z: Math.max(0, sin(k * 70 + i * 2.1)) * .5 * v }])) },
  flyup(p, k, d) { const o = E(k, 0, .28) * (1 - E(k, .56, 1)); p.up = 1.15 * o; p.side = .35 * o * d; p.fwd = -.35 * o; p.body.x = -.35 * o },
  phase(p, k, d) { const o = E(k, 0, .22) * (1 - E(k, .58, .85)); p.sc = 1 - .72 * o; p.side = .75 * o * d; p.up = .45 * o; p.body.y = k * PI * 6 },
  sway(p, k, d) { const o = E(k, 0, .26) * (1 - E(k, .58, 1)); p.torso.z = -1.05 * o * d; p.head.z = .6 * o * d; p.torso.x = -.25 * o },
  roar(p, k) { const s = bump(k, 0, 1) ** .6; p.sq = 1 + .2 * s; p.head.x = -.6 * s; p.body.z = sin(k * 60) * .05 * s },
  cheer(p, k) { p.up = Math.abs(sin(k * PI * 3)) * .35 }, die(p, k) { BEAST.fall(p, k) },
  fall(p, k) { const s = E(k, .1, .6); p.up = .22 * bump(k, 0, .3) + .12 * s; p.body.z = 1.5 * s; p.head.x = .4 * s; p.ex = { q0: { x: -.5 * s }, q1: { x: .4 * s }, q2: { x: .5 * s }, q3: { x: -.4 * s } } },
  melt(p, k) { const s = E(k, .08, .85); p.sq = 1 - .92 * s + sin(k * 34) * .06 * (1 - s); p.sc = 1 - .55 * E(k, .55, 1) },
  flip(p, k) { const s = E(k, .06, .44); p.pv = .38; p.body.x = PI * s; p.up = .9 * bump(k, .04, .46) - .12 * s; const c = -.9 * s + sin(k * 46) * .25 * E(k, .4, .6) * (1 - E(k, .8, 1)); p.ex = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map(i => ['s' + i, { z: -c }])) },
  drop(p, k) { const s = E(k, .12, .5); p.up = .3 * bump(k, 0, .2) - .85 * s + .12 * bump(k, .5, .7); p.body.x = 1.3 * s; p.body.y = 5 * s },
  fizzle(p, k) { const s = E(k, .1, .9); p.sc = (1 + .35 * bump(k, 0, .25)) * (1 - .97 * s); p.up = .7 * s; p.body.y = 14 * s },
}
const CALM = new Set(['hit', 'knock', 'sidestep', 'duck', 'lean', 'roll', 'backflip', 'blink', 'block', 'drink', 'roar', 'cheer', 'flee', 'die', 'kneel', 'crumble', 'flat', 'hopback', 'skitter', 'flyup', 'phase', 'sway', 'fall', 'melt', 'flip', 'drop', 'fizzle']), FINAL = new Set(['die', 'kneel', 'crumble', 'fall', 'melt', 'flip', 'drop', 'fizzle'])
export const DUR = { slash: .85, chop: 1.05, stab: .7, flurry: 1, cast: .95, meteor: 1.5, bow: 1, hit: .5, bash: .95, throw: .85, aim: 1.5, skyshot: 1.15, pray: 1.3, brace: 1, fade: 1.2, warcry: 1.25, whirl: 1.35, zapcast: .9, volleycast: 1.15, knock: 1.15, sidestep: .68, duck: .66, lean: .74, roll: 1, backflip: 1.05, blink: .85, ambush: 1.1, leapchop: 1.2, spin: 1.15, volley: 1.25, claws: .95, grab: 1.3, headbutt: .85, thrust: .85, slam: 1.15, summon: 1.4, doubleslash: 1.2, iai: 1.35, puff: 1, kneel: 1.3, crumble: 1, bite: .8, pounce: 1.2, fangs: .85, leap: 1.1, webshot: 1.15, slap: .8, crush: 1.25, engulf: 1.6, dive: .95, swirl: 1.25, pinch: .8, spincrab: 1.1, chomp: .85, whip: 1.15, burst: .85, orbit: 1.3, zap: .85, discharge: 1.2, curl: 1.15, flat: .75, hopback: .85, skitter: .68, flyup: .85, phase: .8, sway: .72, fall: .95, melt: 1.05, flip: 1.1, drop: .9, fizzle: .9, block: .6, drink: 1, roar: 1, cheer: 1.1, flee: .9, die: .95, attack: .85 }
const IMPACT = { bash: .45, throw: .48, aim: .61, skyshot: .52, pray: .56, brace: .42, fade: .4, warcry: .42, whirl: .3, zapcast: .41, volleycast: .28, slash: .52, chop: .54, stab: .43, flurry: .6, cast: .52, meteor: .68, bow: .54, ambush: .4, leapchop: .55, spin: .4, volley: .3, claws: .42, grab: .4, headbutt: .46, thrust: .46, slam: .57, summon: .61, doubleslash: .72, iai: .45, puff: .5, bite: .43, pounce: .37, fangs: .46, leap: .53, webshot: .5, slap: .48, crush: .55, engulf: .42, dive: .46, swirl: .4, pinch: .44, spincrab: .36, chomp: .46, whip: .46, burst: .5, orbit: .48, zap: .48, discharge: .38, curl: .5 }

// набор движений открыт: змеи (snakerig.js) и плавание (swim.js) добавляют свои
export const moveKit = { DO, ACT, BEAST, DUR, IMPACT, CALM, FINAL }
const blobM = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .3, depthWrite: false }), blobG = new THREE.CircleGeometry(.5, 12)
const silM = new THREE.MeshBasicMaterial({ color: '#7fb8ac', transparent: true, opacity: .3, depthFunc: THREE.GreaterDepth, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp })
// силуэт сквозь стены мешает, когда камера вплотную
export const ghost = on => { silM.visible = on }
const own = m => { m.geometry.userData.keep = true; return m }; blobG.userData.keep = true

const PV = new THREE.Vector3()
const WQ = new THREE.Quaternion(), WR = new THREE.Quaternion(), WE = new THREE.Euler(), WX = new THREE.Vector3(), WS = new THREE.Vector3()
// кисть: поворачивает оружие в руке так, чтобы клинок смотрел туда, куда велит удар
function wrist(r, p, L) {
  const J0 = r.j, st = r.act?.st, bow = st && r.act.st.form.kind === 'bow'
  for (const [w, arm] of [[r.weapon, 'aR'], [r.weapon2, 'aL']]) { if (!w) continue; const o = w.userData.r0 ||= [w.rotation.x, w.rotation.y, w.rotation.z]; if (bow && !st.melee) { WQ.setFromEuler(WE.set((p.bl - .2) * .6, r.yaw, 0, 'YXZ')).multiply(WR.setFromEuler(WE.set(0, 0, 0))).multiply(WR.setFromAxisAngle(WX.set(0, 0, 1), p.bq)).multiply(WR.setFromAxisAngle(WX.set(0, 1, 0), -PI / 2 - (w.userData.y0 || 0))); w.parent.updateWorldMatrix(true, false); w.parent.matrixWorld.decompose(WX, WR, WS); w.quaternion.slerp(WR.invert().multiply(WQ), Math.min(1, L * 1.1)); w.userData.free = 1; w.userData.p0 ||= w.position.clone(); w.position.lerp(PV.set(.24, -6.4 * U + .16, .5 * U + .62), L * .8); continue }
    if (w.userData.free) { w.userData.free = 0; w.rotation.set(o[0], o[1], o[2]); w.position.copy(w.userData.p0) } let x = o[0], z = o[2]; if (st && !bow) { x = p.bl - J0[arm].rotation.x - J0.torso.rotation.x + p.bw; z += p.bq } else if (st) z += p.bq
    let d = x - w.rotation.x; if (!st) { w.rotation.x -= Math.round((w.rotation.x - o[0]) / (PI * 2)) * PI * 2; d = x - w.rotation.x } const q = st ? Math.min(1, L * 1.15) : L; w.rotation.x += d * q; w.rotation.z += (z - w.rotation.z) * q }
}
export class Rig {
  constructor(size = 1, shadow = .8) {
    this.g = new THREE.Group(); this.g.userData.rig = this; this.j = {}; this.mat = voxMat(); this.yaw = 0; this.yawT = 0; this.speed = 0; this.ph = Math.random() * 6; this.t = Math.random() * 20; this.size = size; this.act = null; this.task = null; this.extra = []; this.smooth = 14
    const b = (this.j.body = new THREE.Group()); b.scale.setScalar(size); this.g.add(b)
    const s = new THREE.Mesh(blobG, blobM); s.rotation.x = -PI / 2; s.position.y = .035; s.scale.set(shadow * size * 1.5, shadow * size * 1.2, 1); this.g.add(s); this.blob = s
  }
  part(name, geometry, parent, x, y, z) { const pv = new THREE.Group(); pv.position.set(x, y, z); (parent ? this.j[parent] : this.j.body).add(pv); if (geometry) { const m = new THREE.Mesh(geometry, this.mat); m.castShadow = true; pv.add(m); own(m) } this.j[name] = pv; return pv }
  hold(mesh, hand = 'aR', rx = PI / 2, ry = 0, rz = 0, dx = 0, dy = 0, dz = 0) { const q = new THREE.Group(); q.position.set(dx, -6.4 * U + dy, .5 * U + dz); q.rotation.set(rx, ry, rz); q.add(mesh); mesh.castShadow = true; this.j[hand].add(q); return q }
  // сквозь стены виден силуэт; трафарет не даёт ему лечь поверх самого героя
  silhouette() { const list = []; this.j.body.traverse(o => o.isMesh && list.push(o)); for (const m of list) { if (m.material === sharedMat) m.material = this.mat2 ||= voxMat(.22); m.renderOrder = 4; Object.assign(m.material, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }); const s = new THREE.Mesh(m.geometry, silM); s.renderOrder = 5; m.add(s) } return this }
  face(yaw) { this.yawT = yaw } dir(d) { this.yawT = [0, PI, PI / 2, -PI / 2][d] ?? 0 }
  // проиграть действие; hit срабатывает в момент удара, done — в конце
  play(name, speed = 1, lead = 0) { this.act?.end(); const st = name.beats ? name : null; if (st) name = st.name; const a = { name, st, t: 0, lead, sgn: Math.random() < .5 ? -1 : 1, strike: !CALM.has(name), last: FINAL.has(name), dur: (st ? st.dur : DUR[name] || .8) / speed, at: st ? st.at : IMPACT[name] ?? .5 }; a.hit = new Promise(r => (a.onHit = r)); a.cue = new Promise(r => (a.onCue = r)); a.done = new Promise(r => (a.onDone = r)); a.end = () => { a.onCue(); a.onHit(); a.onDone() }; this.act = a; return a }
  flash(c = '#ffffff') { this.mat.userData.flash.value.set(c).multiplyScalar(.55); this.fl = .13 }
  base(p, dt) { // человекоподобные
    const w = clamp(this.speed / 2, 0, 1), run = clamp((this.speed - 2.5) / 3, 0, 1), s = sin(this.ph), am = (.62 + run * .35) * w
    p.lL.x = s * am; p.lR.x = -s * am; p.aL.x = -s * am * .9; p.aR.x = s * am * (this.armed ? .4 : .9); p.up = Math.abs(cos(this.ph)) * .075 * w * (1 + run); p.torso.x = .07 * w + .14 * run; p.torso.y = s * .12 * w; p.head.y = -s * .08 * w; p.body.z = s * .03 * w; p.cloak.x = .1 + .22 * w + .34 * run + sin(this.ph * 2) * .06 * w + sin(this.t * 1.4) * .03; p.cloak.z = -s * .06 * w
    p.aL.z = .09 + sin(this.t * 1.7) * .025; p.aR.z = -.09 - sin(this.t * 1.7) * .025; if (this.armed) p.aR.x -= .22 * (1 - run)
    if (w < .1) { p.torso.x += sin(this.t * 1.7) * .018; p.head.y = sin(this.t * .43 + this.size) * sin(this.t * .19) * .5 }
  }
  update(dt, speed = this.speed) {
    this.speed += (speed - this.speed) * Math.min(1, dt * 12); this.t += dt; this.ph += dt * (3.2 + this.speed * 1.75) * (this.speed > .05 ? 1 : 0) / Math.sqrt(this.size)
    let d = (this.yawT - this.yaw) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; this.yaw += d * Math.min(1, dt * 11); this.g.rotation.y = this.yaw
    const p = rest(); this.base(p, dt); let sm = this.smooth
    if (this.task && this.speed < .25) { const f = DO[this.task]; if (f) f(p, this.t) } else if (this.carry) DO[this.carry](p, this.t)
    if (this.seat) { const q = rest(); DO.sit(q, this.t); p.up = q.up; p.cloak.x = .12; p.lL = q.lL; p.lR = q.lR }
    if (this.talk > 0) { this.talk -= dt; if (!this.act && this.speed < 1) { const k = this.t * 5; p.aR.x = -.9 - Math.max(0, sin(k)) * .6; p.aR.z = -.25 + sin(k * .7) * .25; p.head.x = sin(k * 1.3) * .1; p.head.z = sin(k * .6) * .08; if (!this.task) p.aL.x = -.5 - Math.max(0, cos(k * .8)) * .5 } } else if (this.listen && !this.act) p.head.x += Math.max(0, sin(this.t * 2.4)) * .16
    if (this.act) {
      const a = this.act, set = this.human ? ACT : BEAST; a.t += dt; const k = Math.min(1, a.t / a.dur), f = set[a.name] || (this.human ? BEAST : ACT)[a.name] || (this.human ? ACT.slash : BEAST.bite)
      const q = rest(); q.cloak.x = .25; if (a.st) stylePose(q, k, a.st); else f(q, k, a.sgn); p.sc = q.sc; p.pv = q.pv; p.ex = q.ex; for (const n of J) if (n !== 'cloak') p[n] = q[n]; p.cloak.x = q.cloak.x + Math.abs(q.torso.x) * .5; p.up = q.up; p.fwd = q.fwd; p.side = q.side; p.sq = q.sq; sm = a.st ? 58 : 32; p.bl = q.bl; p.bq = q.bq; p.bw = q.bw
      if (a.t >= a.dur * a.at - a.lead) a.onCue(); if (k >= a.at) a.onHit(); if (k >= 1 && !a.last) { this.act = null; a.end(); const br = this.j.body.rotation; for (const n of ['x', 'y', 'z']) br[n] -= Math.round(br[n] / (PI * 2)) * PI * 2; p.body.x = p.body.y = p.body.z = 0 } else if (k >= 1) a.onDone()
    }
    const L = Math.min(1, dt * sm), J0 = this.j
    for (const n of J) { const o = J0[n], q = p[n]; if (!o || n === 'body') continue; o.rotation.x += (q.x - o.rotation.x) * L; o.rotation.y += (q.y - o.rotation.y) * L; o.rotation.z += (q.z - o.rotation.z) * L }
    if (this.weapon) wrist(this, p, L)
    const b = J0.body, fast = this.act ? 1 : L; b.rotation.x += (p.body.x - b.rotation.x) * fast; b.rotation.y += (p.body.y - b.rotation.y) * fast; b.rotation.z += (p.body.z - b.rotation.z) * fast
    b.position.y += (p.up * this.size + (this.hover || 0) - b.position.y) * (this.act ? 1 : Math.min(1, dt * 20)); b.position.z = p.fwd * this.size; b.position.x = p.side * this.size; if (p.pv) { PV.set(0, p.pv * this.size, 0).applyEuler(b.rotation); b.position.x -= PV.x; b.position.y += p.pv * this.size - PV.y; b.position.z -= PV.z } const sc = this.size * p.sc, wd = Math.min(1.75, 2 - p.sq); b.scale.set(sc * wd, sc * p.sq, sc * wd); this.blob.position.set(p.side * this.size, .035, p.fwd * this.size); if (this.ex) { for (const n in this.ex) { const o = J0[n], q = this.ex[n]; if (o) { o.rotation.x -= q.x || 0; o.rotation.y -= q.y || 0; o.rotation.z -= q.z || 0 } } this.ex = null }
    if (this.jaw) this.jaw(p, this.t, this)
    if (p.ex) { this.ex = p.ex; for (const n in p.ex) { const o = J0[n], q = p.ex[n]; if (o) { o.rotation.x += q.x || 0; o.rotation.y += q.y || 0; o.rotation.z += q.z || 0 } } }
    if (this.fl > 0 && (this.fl -= dt) <= 0) this.mat.userData.flash.value.setRGB(0, 0, 0)
  }
}
// облик каждого героя свой, поэтому помним только последние: старые освобождают память (видеокарта загрузит их снова, если понадобятся)
const FIT = new WeakMap(), heads = new Map(), bin = g => { if (!g?.dispose) return; g.dispose(); const f = FIT.get(g); for (const k in f || {}) f[k].dispose() }
function human(k, make) { let p = heads.get(k); if (p) heads.delete(k); else p = make(); heads.set(k, p); if (heads.size > 90) { const [k0, q] = heads.entries().next().value; heads.delete(k0); for (const x in q) bin(q[x]) } return p }
export function dropHead(r) { const p = heads.get(r.hk); if (!p) return; heads.delete(r.hk); for (const x in p) bin(p[x]) }
export function humanoid(L, o = {}) {
  const r = new Rig(o.size || 1, .75); r.human = true; const k = 'h' + JSON.stringify(L), P = human(k, () => humanParts(L, o)); r.hk = k
  r.part('lL', P.leg, null, -2.1 * U, 7 * U, 0); r.part('lR', P.leg, null, 1.6 * U, 7 * U, 0); r.j.lL.scale.y = r.j.lR.scale.y = 1.4; r.part('torso', P.torso, null, 0, 7.2 * U, 0); r.part('head', P.head, 'torso', 0, 7.6 * U, 0); r.part('aL', P.arm, 'torso', -4.6 * U, 6.4 * U, 0); r.part('aR', P.arm, 'torso', 5 * U, 6.4 * U, 0); if (P.cloak) r.part('cloak', P.cloak, 'torso', 0, 7 * U, -2.2 * U)
  r.j.head.scale.setScalar((o.headScale || 1) * (L.kid ? .94 : .77))
  return r
}
// что надето на герое: оружие, броня и амулет меняют модель
// t: [голова, руки, ноги, амулет] — вещи с рисунками; own — герой спрятал доспехи и ходит в своей одежде
export const gearOf = h => { const e = h.eq, g = { w: e.weapon && [e.weapon.icon, e.weapon.rar], a: h.own ? null : e.armor && [e.armor.icon, e.armor.rar], m: e.amulet && !WEAR[e.amulet.icon] ? e.amulet.rar : null }; if (e.cloak && !h.own) g.c = e.cloak.icon; const t = [h.own ? 0 : e.head?.icon || 0, h.own ? 0 : e.hands?.icon || 0, h.own ? 0 : e.legs?.icon || 0, WEAR[e.amulet?.icon] ? e.amulet.icon : 0]; if (t.some(Boolean)) g.t = t; return g }
const STEEL = ['#857f8c', '#93a08f', '#8fa6bd', '#9a86ae', '#c9a878'], CLOTH = ['#7a6a72', '#5f7f62', '#4f6f9f', '#7a4f95', '#b5603a']
// фигура: одежда любого вида ложится по телу. У девушек уже плечи и талия, у мужчин шире плечи
const lerpAt = (T, y) => { for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * Math.max(0, (y - a) / (b - a)) } return T.at(-1)[1] }
const WAIST = [[[-6, 1], [3, .98], [5, 1.05], [8, 1.07]], [[-6, 1.02], [-1, 1], [1, .9], [2.6, .74], [4.6, .84], [7, .8], [9, .82]]]
function fit(g, kind, f) {
  let m = FIT.get(g); if (!m) FIT.set(g, m = {}); const k = kind + f; if (m[k]) return m[k]; const q = g.clone(), P = q.attributes.position; q.userData = { ...g.userData, keep: true }
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const v = y / U
    if (kind === 'torso') { const w = lerpAt(WAIST[f], v); x *= w; if (f) { z *= v > 0 && v < 4 ? .92 : 1; if (z > U * 1.2) z += U * 1.05 * Math.max(0, 1 - ((v - 4.7) / 1.9) ** 2) * Math.max(0, 1 - (Math.abs(x) / (3.3 * U)) ** 4) } }
    else if (kind === 'arm') { const w = f ? .82 : v > -3 ? 1.06 : 1; x *= w; z *= w } else { const w = f ? (v > -2 ? .98 : .84) : 1; x = (x - .5 * U) * w + .5 * U; z *= w } P.setXYZ(i, x, y, z) }
  return (m[k] = q)
}
function figure(r, f) {
  for (const [j, kind] of [['torso', 'torso'], ['aL', 'arm'], ['aR', 'arm'], ['lL', 'leg'], ['lR', 'leg']]) for (const c of r.j[j].children) if (c.isMesh) c.geometry = fit(c.geometry, kind, f)
  if (f) { r.j.aL.position.x = -3.75 * U; r.j.aR.position.x = 4.1 * U; r.j.lL.position.x = -1.95 * U; r.j.lR.position.x = 1.2 * U; if (r.j.cloak) r.j.cloak.scale.x = .86 } else { r.j.aL.position.x = -4.85 * U; r.j.aR.position.x = 5.25 * U }
}
export function heroRig(race, cls, look, gear) {
  const t = gear?.t || [], body = (q => W3.isBody(q) ? q : null)(OLD_BODY[gear?.a?.[0]] || gear?.a?.[0]), cape = WEAR[gear?.c] ? gear.c : null, hat = t[0] && WEAR[t[0]] ? t[0] : null
  if (body || cape || hat) { look = { ...look }; if (body) { look.under = W3.tone(body).d; look.armc = W3.armBase(body); look.nocape = 1; gear = { ...gear, a: null } } if (hat) look.hat = W3.hides(hat); if (cape) { look.nocape = 1; gear = { ...gear, c: null }; if (!hat && /greencloak|camocloak/.test(cape)) look.hat = 3 } }
  if (gear) { look = { ...look }; if (gear.a && (gear.a[1] > 0 || look.wear == null)) { look[gear.a[0] === 'robe' ? 'robe' : 'plate'] = (gear.a[0] === 'robe' ? CLOTH : STEEL)[gear.a[1]]; look.trim = RARITY_COLOR[gear.a[1]] } if (gear.c && CLOAK[gear.c]) { look.cape = CLOAK[gear.c] } if (gear.m != null) look.gem = RARITY_COLOR[gear.m] }
  const L = { ...(RACE_LOOK[race] || RACE_LOOK.human), tint: CLASS_TINT[cls] || '#b5412f', ...look, nf: look?.bones ? 0 : 1 }, dw = race === 'dwarf', r = humanoid(L, { size: (L.kid ? .74 : dw ? .93 : race === 'orc' ? 1.1 : 1) * (L.ht || 1) })
  if (dw || L.bu) { r.j.body.children.forEach(c => c.scale.x = (dw ? 1.12 : 1) * (L.bu || 1)) }
  const put = (k, f, j, x = 0, y = 0, z = 0) => { const g = G(k, () => f() || 0); if (!g) return; const m = new THREE.Mesh(g, r.mat); m.castShadow = true; m.position.set(x, y, z); r.j[j].add(m); own(m) }, both = (k, f, a, b, z = 0) => { const s = z && a === 'aL' ? z * .7 : 0; put(k, f, a, -s, 0, z); put(k, f, b, s, 0, z) }
  const sew = (k, f, j, key, sheet, side) => { const g = G(k, () => f() || 0); if (!g) return; const m = new THREE.Mesh(g, clothMat(key, sheet, r.mat.userData.flash, side)); m.castShadow = true; r.j[j].add(m); own(m) }
  if (body) { const sh = () => W3.bodySheet(body); sew('wb' + body, () => W3.bodyWear(body), 'torso', 'b' + body, sh); sew('ws' + body, () => W3.sleeve(body), 'aL', 'b' + body, sh); sew('ws' + body, () => W3.sleeve(body), 'aR', 'b' + body, sh) }
  if (hat) put('wh' + hat, () => W3.headWear(hat), 'head'); if (t[1] && WEAR[t[1]]) { if (t[1] === 'gr_archcuff') put('wg' + t[1], () => W3.handWear(t[1]), 'aL', -.02, 0, .03); else both('wg' + t[1], () => W3.handWear(t[1]), 'aL', 'aR', .03) } if (t[2] && WEAR[t[2]]) both('wl' + t[2], () => W3.legWear(t[2]), 'lL', 'lR')
  if (cape) { const up = !hat, q = geo['wc' + cape + up] ||= W3.capeWear(cape, { up }); if (q.over) put('wco' + cape + up, () => q.over, 'torso'); if (q.arm) both('wca' + cape, () => q.arm, 'aL', 'aR'); if (q.head) put('wch' + cape, () => q.head, 'head'); if (q.tail) { r.part('cloak', null, 'torso', 0, 7 * U, -2.2 * U); sew('wct' + cape, () => q.tail, 'cloak', 't' + cape, () => W3.tailSheet(cape), 1) } }
  if (t[3] && WEAR[t[3]]) put('wn' + t[3], () => W3.neckWear(t[3]), 'torso', 0, 0, (cape ? { fur: 6.3 }[cape.slice(3, 6)] || (/pauldrons/.test(cape) ? 3.1 : /scarf/.test(cape) ? 4.6 : 5.6) : body ? 2.85 : 3.2) * U)
  if (L.nf && !L.kid) figure(r, L.fem ? 1 : 0)
  const gw = gear ? gear.w : [WEAPON[cls], 1]
  if (WEAPON[cls] && !look?.nowep && gw) { r.armed = true; const w = gw[0], q = gw[1]; const lean = leanOf(FACE[w] || w), far = lean < 1; r.weapon = r.hold(weaponMesh(w, q), 'aR', lean, 0, far && w !== 'w_censer' ? -.16 : 0, w === 'w_bow' ? .24 : far ? .1 : 0, w === 'w_censer' || w === 'w_bow' ? .16 : ART[w]?.up ? .1 : 0, !far ? 0 : w === 'w_bow' ? .62 : w === 'w_censer' ? .5 : ART[w]?.up ? .4 : .14); r.weapon.userData.y0 = lean === 1.15 ? -PI / 2 : w === 'w_bow' ? -1.2 : -.6; if (cls === 'rogue' && kindOf(w) === 'dagger') r.weapon2 = r.hold(weaponMesh(w, q), 'aL', 1.15) }
  return r
}

// ─── Существа ───
const beast = (size, sh) => { const r = new Rig(size, sh); r.base = function (p) { const w = clamp(this.speed / 2, 0, 1); p.up = Math.abs(sin(this.ph)) * .08 * w; p.sq = 1 + sin(this.t * 2.4) * .02 }; return r }
function slime(c, size, o = {}) {
  const r = beast(size, .95); r.part('head', G('sl' + c + (o.jelly || ''), () => vox(b => { b(-5, 0, -5, 10, 6, 10, c); b(-6, 1, -4, 12, 4, 8, c); b(-4, 1, -6, 8, 4, 12, c); b(-4, 6, -4, 8, 2, 8, shade(c, 1.2)); b(-2, 8, -2, 4, 1, 4, shade(c, 1.45)); b(-3, 7, 0, 2, 1, 2, '#f4fff4'); b(-3, 3, 6, 2, 3, 1, '#14231c'); b(1, 3, 6, 2, 3, 1, '#14231c'); b(-3, 5, 6, 1, 1, 1, '#fff'); b(1, 5, 6, 1, 1, 1, '#fff'); b(-1, 2, 6, 2, 1, 1, '#14231c'); b(-5, 0, -6, 2, 1, 2, shade(c, .7)); b(3, 0, 4, 3, 1, 3, shade(c, .7)) })), null, 0, 0, 0)
  r.base = function (p) { const w = clamp(this.speed / 1, 0, 1), h = Math.abs(sin(this.ph * .9)); p.up = h * .35 * w; p.sq = 1 + (h - .5) * .35 * w + sin(this.t * 3) * .05 }; return r
}
function quad(L, size) {
  const r = beast(size, 1.15), c = L.c, d = shade(c, .65), l = shade(c, 1.35)
  r.part('torso', G('qt' + c, () => vox(b => { b(-3, -2, -7, 6, 6, 13, c); b(-4, -1, 0, 8, 6, 6, l); b(-3, 4, -6, 6, 1, 12, d); b(-2, 5, 1, 4, 1, 4, d); if (L.fire) for (const z of [-5, -2, 1, 4]) b(-1, 5, z, 2, 2 + (z & 1), 2, '#ff8a2e', 1); if (L.ice) for (const z of [-4, 0, 3]) b(-1, 5, z, 2, 3, 1, '#d8f4ff', 1) })), null, 0, 6 * U, 0)
  r.part('head', G('qh' + c + L.eye, () => vox(b => { b(-3, -2, 0, 6, 6, 6, c); b(-2, -2, 6, 4, 3, 4, l); b(-1, 1, 9, 2, 1, 1, '#17111a'); b(-3, 4, 0, 2, 3, 2, d); b(1, 4, 0, 2, 3, 2, d); b(-3, 2, 5, 2, 1, 2, L.eye, 1); b(1, 2, 5, 2, 1, 2, L.eye, 1); b(-2, -3, 7, 1, 1, 2, '#f4ecdc'); b(1, -3, 7, 1, 1, 2, '#f4ecdc') })), 'torso', 0, 3 * U, 6 * U)
  const leg = G('ql' + c, () => vox(b => { b(-1, -5, -1, 2, 6, 2, c); b(-1, -5, -1, 2, 1, 3, d) })); const ls = [[-2, 4], [3, 4], [-2, -5], [3, -5]].map(([x, z], i) => r.part('q' + i, leg, null, x * U - .5 * U, 5 * U, z * U)), tail = r.part('tail', G('qa' + c, () => vox(b => { b(-1, -1, -6, 2, 2, 6, c); b(-1, 0, -8, 2, 2, 3, l) })), 'torso', 0, 3 * U, -7 * U)
  r.jaw = (p, t, q) => { const w = clamp(q.speed / 1.5, 0, 1); ls.forEach((x, i) => (x.rotation.x = sin(q.ph * 1.2 + (i === 0 || i === 3 ? 0 : PI)) * .75 * w - (q.act ? p.body.x * .8 : 0))); tail.rotation.y = sin(t * (w ? 9 : 3)) * .4; tail.rotation.x = .5 + sin(t * 2) * .1 }; return r
}
function spider(L, size) {
  const r = beast(size, 1.25), c = L.c, d = shade(c, .6), l = L.l
  r.part('torso', G('st' + c + l + (L.big || ''), () => vox(b => { b(-4, 0, -10, 8, 7, 9, c); b(-5, 1, -9, 10, 5, 7, c); b(-3, 7, -9, 6, 1, 7, d); b(-2, 5, -11, 4, 2, 3, l, 1); b(-1, 8, -8, 2, 1, 5, l, 1); b(-3, 0, -1, 6, 5, 5, shade(c, 1.2)); if (L.crown) { for (const x of [-3, 0, 2]) b(x, 5, 1, 1, 3, 1, '#e0b44c'); b(-3, 5, 0, 6, 1, 3, '#e0b44c') } })), null, 0, 3 * U, 0)
  r.part('head', G('sh' + c + L.eye, () => vox(b => { b(-3, -1, 0, 6, 5, 4, c); for (const [x, y] of [[-2, 2], [1, 2], [-3, 1], [2, 1], [-1, 3], [0, 3]]) b(x, y, 4, 1, 1, 1, L.eye, 1); b(-2, -3, 3, 1, 3, 1, '#e8dfd0'); b(1, -3, 3, 1, 3, 1, '#e8dfd0') })), 'torso', 0, 1 * U, 4 * U)
  const leg = G('sl8' + c, () => vox(b => { for (let i = 0; i < 5; i++) b(i, i < 4 ? i : 3, 0, 1, 2, 1, c); for (let i = 0; i < 7; i++) b(5 + (i >> 1), 3 - i, 0, 1, 2, 1, i > 4 ? l : d) })), ls = []
  for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, pv = r.part('s' + i, leg, null, s * 2.5 * U, 4 * U, (2.4 - (i >> 1) * 1.7) * U); pv.userData.y = (s > 0 ? 0 : PI) + s * ((i >> 1) - 1.5) * .42; ls.push(pv) }
  r.jaw = (p, t, q) => { const w = clamp(q.speed / 1.2, 0, 1); ls.forEach((x, i) => { const f = q.ph * 1.6 + i * 2.1; x.rotation.y = x.userData.y + sin(f) * .28 * w; x.rotation.z = Math.max(0, cos(f)) * .35 * w + sin(t * 1.6 + i) * .04 + (q.act?.strike && i < 2 ? bump(q.act.t / q.act.dur, .1, .7) * 1 : 0) }) }; return r
}
function bat(L, size) {
  const r = beast(size, .7), c = L.c; r.hover = .95
  r.part('head', G('bh' + c, () => vox(b => { b(-3, -2, -2, 6, 6, 5, c); b(-3, 4, 0, 2, 3, 1, shade(c, .7)); b(1, 4, 0, 2, 3, 1, shade(c, .7)); b(-2, 1, 3, 2, 1, 1, L.eye, 1); b(1, 1, 3, 1, 1, 1, L.eye, 1); b(-2, -1, 3, 1, 1, 1, '#fff'); b(1, -1, 3, 1, 1, 1, '#fff'); b(-1, -4, 0, 2, 2, 1, c) })), null, 0, 0, 0)
  const w = G('bw' + c, () => vox(b => { for (let i = 0; i < 9; i++) b(i, -(i >> 2), -2, 1, 1, 5 - (i >> 2), i % 3 === 2 ? shade(c, .6) : shade(c, 1.35)) })), a = r.part('wl', w, null, 3 * U, 1 * U, 0), z = r.part('wr', w, null, -3 * U, 1 * U, 0); z.rotation.y = PI; z.children[0].scale.z = -1
  r.jaw = (p, t) => { const f = sin(t * 17) * .8; a.rotation.z = f; z.rotation.z = f; z.rotation.y = PI }; r.base = function (p) { p.up = sin(this.t * 3.4) * .12; p.body.x = this.speed * .06 }; r.mat.side = THREE.DoubleSide; return r
}
function crab(c, size) {
  const r = beast(size, 1.2); r.part('torso', G('cb' + c, () => vox(b => { b(-6, 0, -4, 12, 5, 8, c); b(-5, 5, -3, 10, 2, 6, shade(c, 1.25)); b(-3, 7, 2, 1, 3, 1, c); b(2, 7, 2, 1, 3, 1, c); b(-3, 9, 2, 1, 2, 2, '#fff'); b(2, 9, 2, 1, 2, 2, '#fff'); b(-3, 9, 4, 1, 1, 1, '#111'); b(2, 9, 4, 1, 1, 1, '#111'); for (const [x, z] of [[-4, -2], [1, 1], [3, -3]]) b(x, 7, z, 2, 1, 2, '#d8cdb0') })), null, 0, 3 * U, 0)
  const cl = G('cc' + c, () => vox(b => { b(-1, -1, 0, 3, 3, 4, c); b(-2, -1, 4, 5, 4, 3, shade(c, 1.2)); b(-2, -1, 7, 2, 4, 3, shade(c, 1.2)); b(2, -1, 7, 1, 4, 3, shade(c, .8)) })), a = r.part('c1', cl, 'torso', -7 * U, 2 * U, 2 * U), z = r.part('c2', cl, 'torso', 6 * U, 2 * U, 2 * U), leg = G('cg' + c, () => vox(b => { b(0, 0, 0, 4, 1, 1, c); b(3, -3, 0, 1, 3, 1, shade(c, .7)) })), ls = []
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, q = r.part('g' + i, leg, null, s * 5 * U, 3.6 * U, ((i >> 1) - 1) * 2.4 * U); if (s < 0) q.scale.x = -1; ls.push(q) }
  r.jaw = (p, t, q) => { const w = clamp(q.speed, 0, 1), k = q.act?.strike ? bump(q.act.t / q.act.dur, .1, .8) : 0; ls.forEach((x, i) => (x.rotation.z = sin(q.ph * 2 + i * 2) * .3 * w)); a.rotation.y = .3 - k * .7 + sin(t * 2) * .12; z.rotation.y = -.3 + k * .7 - sin(t * 2.3) * .12; a.rotation.x = z.rotation.x = -k * .9 - .15 }; return r
}
function plant(size) {
  const r = beast(size, 1); r.part('torso', G('pl', () => vox(b => { b(-1, 0, -1, 3, 9, 3, '#4f7a3c'); for (const [x, z, w, d] of [[-7, -1, 6, 3], [2, -1, 6, 3], [-1, 2, 3, 6], [-1, -7, 3, 6]]) { b(x, 1, z, w, 1, d, '#6a9a48'); b(x, 2, z, w > d ? 1 : w, 1, w > d ? d : 1, '#8fc05a') } b(2, 4, 0, 2, 1, 1, '#8fc05a') })), null, 0, 0, 0)
  r.part('head', G('ph', () => vox(b => { b(-4, 0, -4, 8, 4, 9, '#b5365a'); b(-5, 1, -3, 10, 3, 8, '#c94870'); b(-3, 0, 5, 6, 1, 1, '#f4ecd2'); for (const [x, y, z] of [[-3, 4, -2], [1, 4, 1], [2, 4, -3], [-2, 4, 2]]) b(x, y, z, 2, 1, 2, '#f0d27a'); b(-2, 3, 5, 1, 1, 1, '#ffe24a', 1); b(1, 3, 5, 1, 1, 1, '#ffe24a', 1) })), 'torso', 0, 9 * U, 1 * U)
  const jw = r.part('jw', G('pj', () => vox(b => { b(-4, -3, 0, 8, 2, 9, '#8a2444'); for (const x of [-4, -2, 0, 2]) b(x, -1, 8, 1, 1, 1, '#f4ecd2') })), 'head', 0, 1 * U, -3 * U)
  r.base = function (p) { p.torso.z = sin(this.t * 1.6) * .16; p.torso.x = cos(this.t * 1.1) * .1 + .12 }; r.jaw = (p, t, q) => { const k = q.act?.strike ? bump(q.act.t / q.act.dur, 0, .5) : 0; jw.rotation.x = .15 + Math.max(0, sin(t * 2)) * .15 + k * .8 }; return r
}
function elemental(L, size) {
  const r = beast(size, .8); r.hover = .55; r.part('head', G('el' + L.c, () => vox(b => { b(-3, 0, -3, 6, 7, 6, L.c, 1); b(-4, 2, -2, 8, 4, 4, L.c, 1); b(-2, 7, -2, 4, 2, 4, L.l, 1); b(-1, 9, -1, 2, 2, 2, L.l, 1); b(-2, -2, -2, 4, 2, 4, L.d); b(-1, -4, -1, 2, 2, 2, L.d); b(-2, 3, 3, 1, 2, 1, '#1a1014'); b(1, 3, 3, 1, 2, 1, '#1a1014'); b(-1, 1, 3, 2, 1, 1, '#1a1014') })), null, 0, 3 * U, 0)
  const sh = G('es' + L.c, () => vox(b => { b(-1, -1, -1, 3, 3, 2, L.d); b(0, 0, -1, 1, 1, 3, L.l, 1) })), ss = Array.from({ length: 5 }, (_, i) => r.part('e' + i, sh, null, 0, 0, 0))
  r.jaw = (p, t, q) => { const k = q.act?.strike ? bump(q.act.t / q.act.dur, .2, .8) : 0; ss.forEach((x, i) => { const a = t * (1.7 + k * 7) + i * 1.257, R = .72 - k * .2; x.position.set(cos(a) * R, .55 + sin(t * 2 + i) * .25, sin(a) * R); x.rotation.set(a, a, 0) }) }; r.base = function (p) { p.up = sin(this.t * 2.2) * .1; p.sq = 1 + sin(this.t * 6) * .03 }; return r
}
function jelly(c, size) {
  const r = beast(size, .8); r.hover = .8; r.part('head', G('je' + c, () => vox(b => { b(-5, 0, -5, 10, 4, 10, c, 1); b(-4, 4, -4, 8, 2, 8, shade(c, 1.3), 1); b(-2, 6, -2, 4, 1, 4, '#f4ffff', 1); b(-5, 0, -5, 1, 1, 10, shade(c, .6)); b(4, 0, -5, 1, 1, 10, shade(c, .6)); b(-2, 1, 5, 1, 2, 1, '#14202c'); b(1, 1, 5, 1, 2, 1, '#14202c') })), null, 0, 0, 0)
  const tn = G('jt' + c, () => vox(b => { for (let i = 0; i < 9; i++) b(i % 3 === 1 ? 1 : 0, -i - 1, 0, 1, 1, 1, i > 6 ? '#fff' : shade(c, 1 - i * .05), 1) })), ts = [[-3, -3], [2, -3], [-3, 2], [2, 2], [0, 0]].map(([x, z], i) => r.part('t' + i, tn, null, x * U, 0, z * U))
  r.base = function (p) { const k = sin(this.t * 2.6); p.up = k * .14; p.sq = 1 + k * .09 }; r.jaw = (p, t, q) => { const k = q.act?.strike ? bump(q.act.t / q.act.dur, .1, .9) : 0; ts.forEach((x, i) => { x.rotation.x = sin(t * 2.6 + i) * .25 - k * 1.5; x.rotation.z = cos(t * 2 + i * 2) * .2 }) }; return r
}
function grub(size) {
  const r = beast(size, .9), segs = []; for (let i = 0; i < 4; i++) segs.push(r.part(i ? 'b' + i : 'head', G('gr' + i, () => vox(b => { const w = i === 0 ? 6 : 7 - i; b(-w >> 1, 0, -2, w, w - 1, 4, i % 2 ? '#d9cfae' : '#c7ba92'); b((-w >> 1) + 1, w - 1, -2, w - 2, 1, 3, '#e9e0c4'); if (!i) { b(-2, 2, 2, 1, 1, 1, '#b8ff5a', 1); b(1, 2, 2, 1, 1, 1, '#b8ff5a', 1); b(-2, 0, 2, 4, 1, 2, '#6a4030') } })), null, 0, 0, (2 - i * 3.4) * U))
  r.jaw = (p, t, q) => segs.forEach((x, i) => { x.position.y = Math.max(0, sin(q.ph * 1.4 - i * 1.1)) * .14 * clamp(q.speed, .25, 1) }); return r
}
function pet(kind) {
  const r = beast(kind === 'hen' ? .62 : .6, .6), hen = kind === 'hen', c = hen ? '#efe6d2' : '#c8742f'
  r.part('torso', G('pt' + kind, () => vox(b => { if (hen) { b(-3, 0, -4, 6, 5, 7, c); b(-2, 5, -6, 4, 2, 3, '#d8cdbb'); b(-4, 1, -2, 1, 3, 4, '#cfc3aa'); b(3, 1, -2, 1, 3, 4, '#cfc3aa') } else { b(-2, 0, -5, 4, 4, 9, c); b(-2, 4, -4, 4, 1, 2, shade(c, .7)); b(-2, 4, 0, 4, 1, 2, shade(c, .7)); b(-1, 0, 2, 2, 2, 2, '#f0d2ae') } })), null, 0, 3 * U, 0)
  r.part('head', G('pe' + kind, () => vox(b => { if (hen) { b(-2, 0, -1, 4, 4, 3, c); b(-1, 4, -1, 2, 2, 2, '#cf3a3a'); b(-1, 1, 2, 2, 1, 2, '#e0a53c'); b(-1, -1, 2, 2, 2, 1, '#cf3a3a'); b(-2, 2, 1, 1, 1, 1, '#111'); b(1, 2, 1, 1, 1, 1, '#111') } else { b(-3, 0, -1, 6, 5, 4, c); b(-3, 5, 0, 2, 2, 1, c); b(1, 5, 0, 2, 2, 1, c); b(-2, 2, 3, 1, 1, 1, '#8be08f', 1); b(1, 2, 3, 1, 1, 1, '#8be08f', 1); b(-1, 1, 3, 2, 1, 1, '#f0d2ae') } })), 'torso', 0, (hen ? 4 : 3) * U, (hen ? 3 : 5) * U)
  const lg = G('pg' + kind, () => vox(b => { b(0, -3, 0, 1, 3, 1, hen ? '#e0a53c' : c); if (hen) b(0, -3, 1, 1, 1, 1, '#e0a53c') })), ls = (hen ? [[-2, 0], [1, 0]] : [[-2, 3], [1, 3], [-2, -4], [1, -4]]).map(([x, z], i) => r.part('g' + i, lg, null, x * U, 3 * U, z * U)); let tail; if (!hen) tail = r.part('tail', G('pq', () => vox(b => { b(0, 0, 0, 1, 6, 1, c); b(0, 5, 0, 1, 2, 1, '#f0d2ae') })), 'torso', 0, 3 * U, -5 * U)
  r.jaw = (p, t, q) => { const w = clamp(q.speed, 0, 1); ls.forEach((x, i) => (x.rotation.x = sin(q.ph * 3 + (i % 3 ? PI : 0)) * .8 * w)); if (tail) tail.rotation.z = sin(t * 2) * .5; r.j.head.rotation.x = hen && w < .1 && sin(t * .9 + q.ph) > .2 ? .9 + Math.max(0, sin(t * 9)) * .5 : 0 }; return r
}
// Белка: рыжая, с пушистым хвостом трубой и кошелём в зубах
function squirrel() {
  const r = beast(.42, .45), c = '#b8582a', d = '#8a3a1a', l = '#f0d2ae'
  r.part('torso', G('psq', () => vox(b => { b(-2, 0, -3, 4, 4, 6, c); b(-1, 0, 1, 2, 3, 2, l) })), null, 0, 2 * U, 0)
  r.part('head', G('phq', () => vox(b => { b(-2, 0, -1, 4, 4, 4, c); b(-2, 4, 0, 1, 2, 1, d); b(1, 4, 0, 1, 2, 1, d); b(-2, 2, 3, 1, 1, 1, '#111'); b(1, 2, 3, 1, 1, 1, '#111'); b(-1, 0, 3, 2, 1, 1, l); b(-2, -2, 3, 4, 2, 2, '#7a5a2a'); b(-1, -3, 3, 2, 1, 2, '#e0b44c') })), 'torso', 0, 3 * U, 3 * U)
  const lg = G('plq', () => vox(b => { b(0, -2, 0, 1, 2, 1, d) })), ls = [[-2, 2], [1, 2], [-2, -2], [1, -2]].map(([x, z], i) => r.part('g' + i, lg, null, x * U, 2 * U, z * U))
  const tail = r.part('tail', G('ptq', () => vox(b => { b(-1, 0, -1, 3, 3, 3, c); b(-2, 3, -2, 4, 4, 3, c); b(-2, 7, -1, 4, 3, 3, c); b(-1, 9, 1, 3, 2, 2, c); b(-1, 3, -3, 3, 3, 1, d) })), 'torso', 0, 2 * U, -3 * U)
  r.jaw = (p, t, q) => { const w = clamp(q.speed, 0, 1); ls.forEach((x, i) => (x.rotation.x = sin(q.ph * 4 + (i < 2 ? 0 : PI)) * .9 * w)); tail.rotation.x = -.25 + sin(t * 3) * .12 + w * .3; r.j.head.rotation.x = w < .1 ? sin(t * 6) * .12 : 0 }; return r
}
// Хомяк из Приюта: круглый, с полными щеками, перебирает лапками
function hamster() {
  const r = beast(.5, .5), c = '#e0a058', w = '#f6e6cc', p = '#e89aa4'
  r.part('torso', G('hmt', () => vox(b => { b(-3, 0, -4, 6, 5, 7, c); b(-2, 0, 0, 4, 3, 3, w); b(-2, 5, -3, 4, 1, 4, shade(c, 1.15)); b(-1, 1, -5, 2, 2, 1, w) })), null, 0, 1.5 * U, 0)
  r.part('head', G('hmh', () => vox(b => { b(-3, 0, -1, 6, 5, 5, c); b(-4, 0, 1, 1, 3, 3, w); b(3, 0, 1, 1, 3, 3, w); b(-2, 0, 3, 4, 2, 2, w); b(-3, 5, 0, 2, 1, 1, p); b(1, 5, 0, 2, 1, 1, p); b(-2, 3, 4, 1, 1, 1, '#141014'); b(1, 3, 4, 1, 1, 1, '#141014'); b(0, 2, 5, 1, 1, 1, '#ff8a9a') })), 'torso', 0, 1.5 * U, 3 * U)
  const lg = G('hml', () => vox(b => b(0, -2, 0, 1, 2, 1, p))), ls = [[-2, 1], [1, 1], [-2, -3], [1, -3]].map(([x, z], i) => r.part('g' + i, lg, null, x * U, 1.6 * U, z * U))
  r.jaw = (p_, t, q) => { const v = clamp(q.speed, 0, 1); ls.forEach((x, i) => (x.rotation.x = sin(q.ph * 4 + (i % 3 ? PI : 0)) * .9 * v)); r.j.head.rotation.x = v < .1 ? sin(t * 7) * .06 : 0; r.j.head.rotation.y = v < .1 ? sin(t * 1.3) * .3 : 0 }; return r
}
// ─── Звери из Приюта ─── четыре лапы, голова и хвост собираются по описанию, повадки у каждого свои
const EYE = '#17111a'
function paws(k, size, shadow, o) {
  const r = beast(size, shadow), y = o.y
  r.part('torso', G('zt' + k, () => vox(o.torso)), null, 0, y * U, 0); r.part('head', G('zh' + k, () => vox(o.head)), 'torso', 0, o.at[0] * U, o.at[1] * U)
  const lg = G('zl' + k, () => vox(o.leg)), [lx, z1, z2] = o.feet, w = o.lw || 2, ls = [[-lx, z1], [lx - w, z1], [-lx, z2], [lx - w, z2]].map(([x, z], i) => r.part('g' + i, lg, null, x * U, y * U, z * U))
  const tail = o.tail && r.part('tail', G('za' + k, () => vox(o.tail)), 'torso', 0, o.tat[0] * U, o.tat[1] * U), wings = o.wing && [1, -1].map(s => { const m = r.part(s > 0 ? 'wl' : 'wr', G('zw' + k, () => vox(o.wing)), 'torso', s * o.wat[0] * U, o.wat[1] * U, o.wat[2] * U); m.scale.x = s; return m })
  r.jaw = (p, t, q) => {
    const v = clamp(q.speed / (o.slow || 1.4), 0, 1), hit = q.act?.strike ? bump(q.act.t / q.act.dur, .1, .7) : 0
    ls.forEach((x, i) => (x.rotation.x = sin(q.ph * (o.gait || 1.4) + (i === 0 || i === 3 ? 0 : PI)) * (o.step || .75) * v))
    if (tail) { tail.rotation.x = (o.tilt || 0) + sin(t * 2) * .06 + v * .12; tail.rotation.y = sin(t * (v ? 7 : o.wag || 1.8)) * .3 }
    if (wings) { const f = sin(t * (1.5 + v * 5 + hit * 14)); wings[0].rotation.set(0, -.2, .5 + f * (.12 + v * .2 + hit * .8)); wings[1].rotation.set(0, .2, -.5 - f * (.12 + v * .2 + hit * .8)) }
    r.j.head.rotation.x = (o.graze && v < .1 && sin(t * .5 + size) > .3 ? .55 : 0) + hit * (o.butt || .3); r.j.head.rotation.y = v < .1 ? sin(t * .8 + size * 9) * .35 : 0
  }; return r
}
const hedgehog = () => paws('hog', .6, .5, { y: 2, at: [0, 4], feet: [3, 1, -4], step: .9, gait: 3, lw: 1,
  torso: b => { b(-3, 0, -5, 6, 5, 9, '#6a5040'); b(-4, 1, -4, 8, 3, 7, '#6a5040'); for (let i = 0; i < 60; i++) { const x = -4 + (i * 3) % 8, z = -5 + (i * 7) % 9, y = Math.abs(x + .5) > 3 ? 3 : 5; b(x, y, z, 1, 1 + (i & 1), 1, i % 3 ? '#4a362c' : '#e8d8b8') } for (let i = 0; i < 6; i++) b(-3 + i, 1 + (i * 2) % 4, -6, 1, 1, 1, i & 1 ? '#e8d8b8' : '#4a362c') },
  head: b => { b(-2, 0, -1, 4, 4, 3, '#d8b890'); b(-1, 0, 2, 2, 2, 2, '#e8cca4'); b(0, 1, 4, 1, 1, 1, EYE); b(-2, 2, 2, 1, 1, 1, EYE); b(1, 2, 2, 1, 1, 1, EYE); b(-3, 3, -1, 1, 2, 1, '#b8926a'); b(2, 3, -1, 1, 2, 1, '#b8926a') }, leg: b => b(0, -2, 0, 1, 2, 1, '#b8926a') })
const raccoon = () => paws('rac', .66, .7, { y: 3, at: [2, 5], feet: [3, 3, -4], tat: [2, -5], tilt: .5, wag: 2.4,
  torso: b => { b(-3, 0, -5, 6, 5, 10, '#7a7a88'); b(-2, 5, -4, 4, 1, 8, '#5a5a68'); b(-2, 0, -4, 4, 1, 9, '#a8a8b4') },
  head: b => { b(-3, 0, -1, 6, 5, 4, '#8a8a98'); b(-3, 2, 3, 6, 1, 1, '#2a2630'); b(-3, 1, 3, 2, 1, 1, '#2a2630'); b(1, 1, 3, 2, 1, 1, '#2a2630'); b(-3, 3, 3, 6, 1, 1, '#f0ecf4'); b(-1, 0, 3, 2, 2, 2, '#f0ecf4'); b(0, 1, 5, 1, 1, 1, EYE); b(-2, 2, 4, 1, 1, 1, '#ffffff'); b(1, 2, 4, 1, 1, 1, '#ffffff'); b(-3, 5, 0, 2, 2, 1, '#5a5a68'); b(1, 5, 0, 2, 2, 1, '#5a5a68') },
  leg: b => { b(0, -3, 0, 2, 3, 2, '#5a5a68'); b(0, -3, 0, 2, 1, 3, '#2a2630') }, tail: b => { for (let i = 0; i < 5; i++) b(-1, -1, -2 * i - 2, 3, 3, 2, i & 1 ? '#2a2630' : '#a8a8b4') } })
const turtle = () => paws('tur', .7, .9, { y: 2, at: [0, 6], feet: [4, 3, -5], slow: 1, step: .6, gait: 1.1, lw: 2, tat: [0, -6],
  torso: b => { b(-4, 0, -6, 8, 1, 12, '#c8b878'); b(-5, 1, -6, 10, 2, 12, '#3f7a4a'); b(-4, 3, -5, 8, 1, 10, '#4f9a5a'); b(-3, 4, -4, 6, 1, 8, '#62b06a'); b(-2, 5, -2, 4, 1, 4, '#7ac87a'); for (const [x, z] of [[-3, -3], [2, -3], [-3, 2], [2, 2]]) b(x, 4, z, 1, 1, 1, '#2f5a3a'); b(-5, 3, -1, 1, 1, 2, '#2f5a3a'); b(4, 3, -1, 1, 1, 2, '#2f5a3a'); b(-1, 6, -1, 2, 1, 2, '#a8e08a') },
  head: b => { b(-1, -1, -2, 2, 2, 3, '#a8b868'); b(-2, 0, 1, 4, 3, 4, '#b8c878'); b(-2, 2, 3, 1, 1, 1, EYE); b(1, 2, 3, 1, 1, 1, EYE); b(-1, 0, 5, 2, 1, 1, '#d8d898') }, leg: b => { b(0, -2, 0, 2, 3, 3, '#a8b868'); b(0, -2, 2, 2, 1, 1, '#d8d898') }, tail: b => b(0, 0, -2, 1, 1, 2, '#a8b868') })
const goat = () => paws('goa', .72, .9, { y: 5, at: [3, 6], feet: [3, 3, -5], tat: [4, -6], tilt: -.6, graze: 1, butt: .9,
  torso: b => { b(-3, 0, -6, 6, 5, 11, '#f0ece0'); b(-3, 5, -5, 6, 1, 9, '#ffffff'); b(-3, -1, -4, 6, 1, 7, '#d8d0c0'); b(-3, 1, -2, 1, 3, 3, '#8a6a4a'); b(-2, 5, -3, 3, 1, 4, '#8a6a4a') },
  head: b => { b(-1, -2, -2, 3, 4, 3, '#f0ece0'); b(-2, 0, 0, 4, 4, 5, '#ffffff'); b(-1, 0, 5, 2, 2, 2, '#e8b8a8'); b(-2, 2, 4, 1, 1, 1, '#e0a83c'); b(1, 2, 4, 1, 1, 1, '#e0a83c'); b(-4, 2, 0, 2, 1, 2, '#d8d0c0'); b(2, 2, 0, 2, 1, 2, '#d8d0c0'); b(-1, -3, 4, 1, 3, 1, '#d8d0c0'); b(0, -2, 4, 1, 2, 1, '#d8d0c0'); for (const x of [-2, 1]) { b(x, 4, 1, 1, 2, 1, '#6a5a48'); b(x, 6, 0, 1, 1, 1, '#6a5a48'); b(x, 7, -2, 1, 1, 2, '#4a3e32') } },
  leg: b => { b(0, -5, 0, 2, 6, 2, '#e8e0d0'); b(0, -5, 0, 2, 1, 2, '#3a3028') }, tail: b => b(0, 0, -1, 1, 3, 1, '#ffffff') })
const fox = () => paws('fox', .72, .8, { y: 4, at: [2, 5], feet: [2, 3, -4], tat: [2, -5], tilt: .15, wag: 2.2, gait: 1.7,
  torso: b => { b(-2, 0, -5, 4, 4, 10, '#b04a18'); b(-1, 4, -4, 2, 1, 8, '#c86428'); b(-2, 0, 2, 4, 2, 3, '#e0cdb8') },
  head: b => { b(-3, 0, -1, 6, 4, 4, '#b04a18'); b(-3, 0, 2, 2, 2, 2, '#e0cdb8'); b(1, 0, 2, 2, 2, 2, '#e0cdb8'); b(-1, 0, 3, 2, 2, 3, '#c86428'); b(0, 1, 6, 1, 1, 1, EYE); b(-2, 2, 3, 1, 1, 1, '#ffe24a', 1); b(1, 2, 3, 1, 1, 1, '#ffe24a', 1); for (const x of [-3, 1]) { b(x, 4, 0, 2, 2, 1, '#b04a18'); b(x === 1 ? 2 : x, 6, 0, 1, 1, 1, '#2a1a18') } },
  leg: b => { b(0, -4, 0, 2, 5, 2, '#b04a18'); b(0, -4, 0, 2, 2, 2, '#2a1a18') }, tail: b => { b(-1, -1, -3, 2, 2, 3, '#b04a18'); b(-2, -1, -8, 4, 4, 5, '#c8541c'); b(-1, 0, -11, 2, 3, 3, '#ff9a3a', 1); b(-1, 3, -7, 2, 1, 3, '#d8702a'); b(0, 1, -12, 1, 1, 1, '#ffd65a', 1) } })
const boar = () => paws('boa', .8, 1.15, { y: 4, at: [0, 6], feet: [4, 3, -5], tat: [3, -7], tilt: .3, butt: .5,
  torso: b => { b(-4, -1, -6, 8, 7, 12, '#6a4a3a'); b(-5, 0, 0, 10, 6, 5, '#5a3e30'); b(-3, 6, -4, 6, 1, 9, '#5a3e30'); for (let z = -6; z < 6; z++) b(-1, 6 + (z & 1), z, 2, 2, 1, '#2f2018'); b(-3, -1, -5, 6, 1, 10, '#8a6a54') },
  head: b => { b(-3, -1, 0, 6, 6, 4, '#6a4a3a'); b(-2, -1, 4, 4, 4, 3, '#7a5a48'); b(-2, 0, 7, 4, 3, 1, '#d89a8a'); b(-1, 1, 8, 1, 1, 1, '#5a2a2a'); b(1, 1, 8, 1, 1, 1, '#5a2a2a'); b(-3, 3, 4, 1, 1, 1, '#ff6a3a', 1); b(2, 3, 4, 1, 1, 1, '#ff6a3a', 1); for (const x of [-3, 2]) { b(x, 0, 5, 1, 1, 2, '#fff6e0'); b(x, 1, 6, 1, 2, 1, '#fff6e0'); b(x, 5, 0, 1, 2, 2, '#4a3226') } b(-1, 5, 0, 2, 2, 2, '#2f2018') },
  leg: b => { b(0, -4, 0, 2, 4, 3, '#4a3226'); b(0, -4, 0, 2, 1, 3, '#1f1612') }, tail: b => { b(0, 0, -2, 1, 1, 2, '#6a4a3a'); b(0, -2, -3, 1, 3, 1, '#2f2018') } })
const bear = () => paws('bea', .92, 1.4, { y: 5, at: [3, 6], feet: [5, 3, -6], lw: 3, tat: [4, -7], slow: 1.7, gait: 1.1,
  torso: b => { b(-5, -1, -7, 10, 8, 13, '#7a5236'); b(-4, 7, -5, 8, 1, 10, '#8a6040'); b(-5, 0, 2, 10, 7, 5, '#84593c'); b(-3, -2, -5, 6, 1, 10, '#5a3c28') },
  head: b => { b(-4, -2, 0, 8, 7, 5, '#7a5236'); b(-2, -2, 5, 4, 3, 3, '#c89a6a'); b(-1, 0, 8, 2, 1, 1, EYE); b(-3, 2, 5, 1, 1, 1, EYE); b(2, 2, 5, 1, 1, 1, EYE); for (const x of [-4, 2]) { b(x, 5, 1, 2, 2, 2, '#5a3c28'); b(x, 5, 3, 2, 1, 1, '#c89a6a') } },
  leg: b => { b(0, -5, 0, 3, 6, 4, '#6a462e'); b(0, -5, 4, 1, 1, 1, '#f4ecdc'); b(2, -5, 4, 1, 1, 1, '#f4ecdc') }, tail: b => b(-1, 0, -1, 2, 2, 2, '#5a3c28') })
const griffon = () => paws('gri', .9, 1.4, { y: 6, at: [4, 5], feet: [3, 3, -6], tat: [3, -7], tilt: .5, wag: 1.6, wat: [3, 5, 1],
  torso: b => { b(-3, 0, -7, 6, 5, 8, '#a87430'); b(-4, 0, 0, 8, 7, 6, '#d0c4a8'); b(-3, 5, -5, 6, 1, 5, '#b88440'); for (let i = 0; i < 9; i++) b(-4 + (i * 5) % 8, 1 + (i * 2) % 5, 6, 1, 1, 1, i & 1 ? '#d8c49a' : '#e4dcc8'); b(-3, 7, 1, 6, 1, 4, '#e4dcc8') },
  head: b => { b(-2, -2, -2, 4, 4, 4, '#d0c4a8'); b(-3, 1, -1, 6, 5, 5, '#e4dcc8'); b(-1, 2, 4, 2, 2, 3, '#d8902a'); b(-1, 1, 6, 2, 1, 1, '#d88a1a'); b(-3, 3, 3, 1, 1, 2, '#ff8a1a', 1); b(2, 3, 3, 1, 1, 2, '#ff8a1a', 1); b(-3, 4, 3, 2, 1, 2, '#8a6a3a'); b(1, 4, 3, 2, 1, 2, '#8a6a3a'); for (const x of [-3, 2]) { b(x, 6, -1, 1, 3, 1, '#d8c49a') } b(-1, 6, -2, 2, 1, 4, '#d8c49a') },
  leg: b => { b(0, -6, 0, 2, 7, 2, '#a87430'); b(0, -6, 0, 2, 2, 3, '#d8902a'); b(0, -6, 3, 1, 1, 1, '#3a3028') }, tail: b => { b(0, 0, -6, 1, 1, 6, '#a87430'); b(-1, -1, -9, 3, 3, 3, '#8a5a2a') },
  wing: b => { for (let i = 0; i < 13; i++) { const len = 10 - Math.abs(i - 4) * (i > 4 ? .8 : .5) | 0; b(i, 0, 1 - len, 1, 1, len, i & 1 ? '#b8a47a' : '#d0c4a8'); b(i, 0, -len, 1, 1, 1, '#8a6a3a'); b(i, 0, 1, 1, 2, 2, '#a87430') } } })
// птицы держатся в воздухе у плеча
function bird(k, size, C) {
  const r = beast(size, .5); r.hover = .95
  r.part('torso', G('bt' + k, () => vox(b => { b(-2, 0, -3, 4, 5, 5, C.c); b(-2, 0, 1, 4, 4, 2, C.l); if (C.dots) for (let i = 0; i < 5; i++) b(-2 + (i * 3) % 4, i % 4, 3, 1, 1, 1, C.dots); b(-1, 1, -7, 2, 1, 4, C.d); b(-2, -1, 0, 1, 1, 2, C.b); b(1, -1, 0, 1, 1, 2, C.b) })), null, 0, 2 * U, 0)
  r.part('head', G('bh' + k, () => vox(C.head)), 'torso', 0, 5 * U, 0)
  const wg = G('bw' + k, () => vox(b => { for (let i = 0; i < 8; i++) { const l = 6 - (i > 4 ? i - 4 : 0); b(i, 0, 2 - l, 1, 1, l, i & 1 ? C.c : C.d); b(i, 0, 1, 1, 1, 1, C.l) } })), a = r.part('wl', wg, 'torso', 2 * U, 4 * U, 0), z = r.part('wr', wg, 'torso', -2 * U, 4 * U, 0); z.scale.x = -1
  r.jaw = (p, t, q) => { const hit = q.act?.strike ? 1 : 0, f = sin(t * (7 + hit * 9)); a.rotation.z = .1 + f * .75; z.rotation.z = -.1 - f * .75; r.j.head.rotation.y = q.speed < .3 ? sin(t * .7) * (C.turn || .5) : 0 }; return r
}
const owl = () => bird('owl', .62, { c: '#a8845a', d: '#7a5a3a', l: '#f0e4c8', b: '#e0a53c', dots: '#a8845a', turn: 1.3, head: b => { b(-3, 0, -2, 6, 5, 4, '#a8845a'); b(-3, 0, 2, 6, 4, 1, '#f0e4c8'); for (const x of [-2, 1]) { b(x, 2, 3, 1, 1, 1, '#1a1014'); b(x - 1 + (x > 0 ? 1 : 0), 3, 3, 2, 1, 1, '#ffc83a', 1); b(x, 1, 3, 1, 1, 1, '#ffc83a', 1) } b(-1, 1, 3, 2, 1, 1, '#e0a53c'); b(-1, 0, 3, 1, 1, 1, '#c88a2a'); b(-3, 5, 0, 1, 2, 1, '#7a5a3a'); b(2, 5, 0, 1, 2, 1, '#7a5a3a') } })
const raven = () => bird('rav', .58, { c: '#2a2a3a', d: '#1a1a28', l: '#4a4a68', b: '#5a5a62', head: b => { b(-2, 0, -2, 4, 4, 4, '#2a2a3a'); b(-1, 4, -2, 2, 1, 3, '#4a4a68'); b(-1, 1, 2, 2, 2, 4, '#5a5a62'); b(-1, 0, 2, 2, 1, 2, '#3a3a42'); b(-2, 2, 1, 1, 1, 1, '#b06aff', 1); b(1, 2, 1, 1, 1, 1, '#b06aff', 1) } })
// Тренировочный манекен: солома на шесте
function dummy() {
  const r = beast(1.12, .8), S = '#c9a45c', R2 = '#7a4b33'
  r.part('torso', G('dmt', () => vox(b => { b(-1, 0, -1, 2, 9, 2, R2); b(-4, 0, -1, 8, 1, 2, '#5a3a2a'); b(-1, 0, -4, 2, 1, 8, '#5a3a2a'); b(-4, 7, -3, 8, 10, 6, S); b(-3, 6, -2, 6, 1, 4, '#b5904a'); for (let i = 0; i < 12; i++) b(-4 + (i * 5) % 8, 6 + (i * 7) % 11, 3, 1, 2, 1, i % 2 ? '#e0c484' : '#a8843f'); b(-4, 10, -3, 8, 1, 7, R2); b(-8, 14, -1, 16, 2, 2, R2); b(-9, 13, -2, 3, 4, 4, S); b(6, 13, -2, 3, 4, 4, S); b(-1, 12, 3, 3, 3, 1, '#cf3a3a'); b(0, 13, 3, 1, 1, 2, '#f6ead0') }, U, .22)), null, 0, 0, 0)
  r.part('head', G('dmh', () => vox(b => { b(-3, 0, -3, 6, 6, 6, '#d8b872'); b(-3, 0, -3, 6, 1, 6, R2); b(-2, 3, 3, 1, 1, 1, '#2a1a16'); b(1, 3, 3, 1, 1, 1, '#2a1a16'); b(-2, 1, 3, 4, 1, 1, '#2a1a16'); b(-1, 6, -1, 1, 3, 1, '#e0c484'); b(1, 6, 0, 1, 2, 1, '#e0c484'); b(0, 6, 1, 1, 3, 1, '#b5904a') }, U, .2)), 'torso', 0, 17 * U, 0)
  r.base = function (p) { p.torso.z = sin(this.t * 1.1) * .02 }; return r
}
// Лесная живность
function deer() {
  const r = beast(1, .9), c = '#a8714a', d = '#7a4a30', l = '#e6cfae'
  r.part('torso', G('dt', () => vox(b => { b(-3, 0, -6, 6, 5, 12, c); b(-2, -1, -5, 4, 1, 10, l); b(-1, 3, -8, 2, 2, 2, l); for (const [x, z] of [[-2, -4], [1, -1], [-1, 2], [2, -5]]) b(x, 5, z, 1, 1, 1, l) })), null, 0, 9 * U, 0)
  r.part('head', G('dh', () => vox(b => { b(-1, -3, -2, 3, 6, 3, c); b(-2, 3, -2, 5, 4, 5, c); b(-1, 3, 3, 3, 3, 3, l); b(0, 5, 5, 1, 1, 1, '#1a1014'); b(-2, 5, 2, 1, 1, 1, '#1a1014'); b(2, 5, 2, 1, 1, 1, '#1a1014'); b(-4, 6, -1, 2, 1, 1, c); b(3, 6, -1, 2, 1, 1, c); for (const s of [-1, 3]) { b(s === 3 ? 2 : -2, 7, -1, 1, 4, 1, d); b(s === 3 ? 3 : -3, 9, -1, 1, 3, 1, d); b(s === 3 ? 4 : -4, 11, -1, 1, 3, 1, d) } })), 'torso', 0, 5 * U, 6 * U)
  const lg = G('dl', () => vox(b => { b(0, -9, 0, 1, 10, 1, c); b(0, -9, 0, 1, 2, 1, d) })), ls = [[-2, 4], [1, 4], [-2, -5], [1, -5]].map(([x, z], i) => r.part('q' + i, lg, null, x * U, 9 * U, z * U))
  r.jaw = (p, t, q) => { const w = clamp(q.speed / 1.5, 0, 1); ls.forEach((x, i) => (x.rotation.x = sin(q.ph * 1.3 + (i % 3 ? PI : 0)) * .7 * w)); r.j.head.rotation.x = w < .1 && sin(t * .4 + q.size) > .1 ? 1.1 : 0 }; return r
}
function cow() {
  const r = beast(1, 1.2), c = '#efe8dc', d = '#4a3a34'; r.part('torso', G('cwt', () => vox(b => { b(-4, 0, -8, 8, 7, 15, c); b(-4, 3, -6, 3, 4, 5, d); b(1, 1, 0, 3, 5, 5, d); b(-2, 6, -2, 5, 1, 4, d); b(-2, -1, -5, 4, 1, 3, '#f0b0b0') })), null, 0, 7 * U, 0); r.part('head', G('cwh', () => vox(b => { b(-3, -1, 0, 6, 6, 5, c); b(-2, -2, 5, 4, 3, 2, '#f0b0b0'); b(-4, 5, 1, 1, 2, 1, '#d8cfb6'); b(3, 5, 1, 1, 2, 1, '#d8cfb6'); b(-5, 3, 1, 2, 1, 2, d); b(3, 3, 1, 2, 1, 2, d); b(-3, 2, 5, 1, 1, 1, '#14101a'); b(2, 2, 5, 1, 1, 1, '#14101a') })), 'torso', 0, 3 * U, 7 * U)
  const lg = G('cwl', () => vox(b => { b(-1, -7, -1, 2, 8, 2, c); b(-1, -7, -1, 2, 1, 2, d) })); [[-3, 4], [3, 4], [-3, -6], [3, -6]].forEach(([x, z], i) => r.part('q' + i, lg, null, x * U, 7 * U, z * U)); r.jaw = (p, t) => { r.j.head.rotation.x = .1 + sin(t * 1.4) * .12; r.j.head.rotation.y = sin(t * .5) * .3 }; return r
}
function critter(kind) {
  const r = beast(.62, .5), fly = kind === 'crow', c = { rabbit: '#b9a58e', duck: '#8a6a4a', frog: '#6fb04a', crow: '#26222c' }[kind]
  r.part('head', G('cr' + kind, () => vox(b => {
    if (kind === 'rabbit') { b(-2, 0, -4, 4, 4, 6, c); b(-1, 1, -5, 2, 2, 1, '#fff'); b(-2, 3, 1, 4, 4, 4, c); b(-2, 7, 2, 1, 4, 1, c); b(1, 7, 2, 1, 4, 1, c); b(-2, 5, 4, 1, 1, 1, '#1a1014'); b(1, 5, 4, 1, 1, 1, '#1a1014') }
    else if (kind === 'duck') { b(-2, 0, -4, 5, 3, 8, c); b(-1, 1, -5, 3, 3, 2, shade(c, .7)); b(-1, 3, 2, 3, 4, 3, '#2f7a52'); b(-1, 3, 2, 3, 1, 3, '#fff'); b(-1, 4, 5, 3, 1, 2, '#e0a53c'); b(-1, 5, 4, 1, 1, 1, '#111'); b(1, 5, 4, 1, 1, 1, '#111') }
    else if (kind === 'frog') { b(-2, 0, -2, 5, 2, 4, c); b(-2, 2, 0, 2, 1, 2, c); b(1, 2, 0, 2, 1, 2, c); b(-2, 2, 1, 1, 1, 1, '#111'); b(2, 2, 1, 1, 1, 1, '#111'); b(-3, 0, -2, 1, 1, 3, shade(c, .7)); b(3, 0, -2, 1, 1, 3, shade(c, .7)) }
    else { b(-1, 1, -3, 3, 3, 5, c); b(-1, 3, 1, 3, 3, 3, c); b(0, 3, 4, 1, 1, 2, '#8a8069'); b(0, 2, -6, 1, 1, 3, c); b(-1, 5, 3, 1, 1, 1, '#ff5a4a', 1); b(1, 5, 3, 1, 1, 1, '#ff5a4a', 1); b(0, 0, 0, 1, 1, 1, '#8a8069') }
  })), null, 0, 0, 0)
  if (fly) { const w = G('crw', () => vox(b => b(0, 0, -2, 5, 1, 4, '#1b1820'))), a = r.part('wl', w, 'head', 1.5 * U, 3 * U, 0), z = r.part('wr', w, 'head', -.5 * U, 3 * U, 0); r.jaw = () => { const f = r.up > .1 ? sin(r.t * 22) * .9 : -1.35; a.rotation.z = f; z.rotation.set(0, PI, f) } }
  r.base = function (p) { const w = clamp(this.speed, 0, 1); p.up = kind === 'duck' ? sin(this.t * 2) * .03 : fly ? 0 : Math.abs(sin(this.ph * 1.6)) * .45 * w }; return r
}
// Дракон: тело, шея, крылья, хвост. Маленький вариант без короны
function drake(L, size, big) {
  const r = beast(size, big ? 1.9 : 1.3), c = L.c, d = shade(c, .62), l = L.l, w = L.w, k = (big ? 'D' : 'd') + c
  r.part('torso', G('dr' + k, () => vox(b => { b(-4, -3, -8, 8, 7, 14, c); b(-3, -4, -7, 6, 2, 13, l); b(-3, 4, -7, 6, 1, 12, d); b(-5, -2, -1, 10, 5, 5, shade(c, 1.12)); for (let z = -8; z < 6; z += 3) b(-1, 5, z, 2, 2, 2, L.s); for (let i = 0; i < 12; i++) b(-4 + (i * 5) % 8, -2 + (i * 3) % 6, -8 + i, 1, 1, 1, i % 2 ? d : shade(c, 1.3)); if (big) { b(-5, 0, -6, 10, 2, 1, '#4a4650'); b(-5, -3, 2, 10, 1, 1, '#4a4650'); b(4, -3, 2, 1, 8, 1, '#6b6674'); b(-5, -3, 2, 1, 8, 1, '#6b6674') } })), null, 0, 8 * U, 0)
  r.part('neck', G('dn' + k, () => vox(b => { for (let i = 0; i < 6; i++) { b(-2, i * 1.5 | 0, i, 4, 4, 2, i % 2 ? c : shade(c, 1.1)); b(-1, (i * 1.5 | 0) + 4, i, 2, 1, 1, L.s) } b(-1, 0, 1, 2, 4, 6, l) })), 'torso', 0, 1 * U, 5 * U)
  r.part('head', G('dh' + k, () => vox(b => { b(-3, 0, 0, 6, 5, 6, c); b(-2, 0, 6, 4, 3, 5, shade(c, 1.1)); b(-3, 4, 1, 2, 1, 3, d); b(1, 4, 1, 2, 1, 3, d); b(-3, 2, 5, 1, 2, 1, L.eye, 1); b(2, 2, 5, 1, 2, 1, L.eye, 1); b(-2, 3, 10, 1, 1, 1, '#1a1014'); b(1, 3, 10, 1, 1, 1, '#1a1014'); for (const x of [-3, 2]) { b(x, 5, -1, 1, 2, 2, L.s); b(x, 6, -4, 1, 1, 4, L.s); if (big) { b(x, 7, -7, 1, 1, 4, shade(L.s, 1.2)); b(x * 1.4 | 0, 2, -2, 1, 2, 3, d) } } for (const x of [-2, 0, 1]) b(x, -1, 10 - (x & 1), 1, 1, 1, '#fff6e0') })), 'neck', 0, 8 * U, 5 * U)
  const jw = r.part('jw', G('dj' + k, () => vox(b => { b(-2, -2, 0, 4, 2, 9, d); b(-1, 0, 2, 2, 1, 6, '#c8304a'); b(-2, 0, 8, 1, 1, 1, '#fff6e0'); b(1, 0, 8, 1, 1, 1, '#fff6e0') })), 'head', 0, 0, 1 * U)
  const wg = G('dw' + k, () => vox(b => { for (let i = 0; i < 15; i++) { const len = 12 - Math.abs(i - 5) * (i > 5 ? .7 : .4) | 0; b(i, 0, -len + 3, 1, 1, len, i % 4 === 0 ? d : w); b(i, 0, 2, 1, 2, 2, c) } b(14, 0, 2, 2, 1, 1, L.s) })), a = r.part('wl', wg, 'torso', 3.5 * U, 4 * U, 0), z = r.part('wr', wg, 'torso', -3.5 * U, 4 * U, 0); z.scale.x = -1
  const leg = G('dq' + k, () => vox(b => { b(-1, -8, -1, 3, 9, 3, c); b(-1, -8, 0, 3, 2, 4, d); for (const x of [-1, 1]) b(x, -8, 4, 1, 1, 1, '#fff6e0') })), ls = [[-4, 3], [3, 3], [-4, -6], [3, -6]].map(([x, q], i) => r.part('q' + i, leg, null, x * U, 8 * U, q * U)), tl = []
  for (let i = 0; i < 4; i++) tl.push(r.part('t' + i, G('dt' + k + i, () => vox(b => { const q = 4 - i; b(-q / 2 | 0, 0, -6, Math.max(1, q), Math.max(1, q), 6, i % 2 ? d : c); b(0, Math.max(1, q), -4, 1, 1, 2, L.s); if (i === 3) b(-1, 0, -8, 3, 1, 3, L.s) })), i ? 't' + (i - 1) : 'torso', 0, i ? 0 : 0, (i ? -5.5 : -8) * U))
  r.jaw = (p, t, q) => { const v = clamp(q.speed / 1.5, 0, 1), kk = q.act?.strike ? bump(q.act.t / q.act.dur, .1, .8) : 0, f = sin(t * (1.6 + kk * 9 + v * 4)); a.rotation.set(0, -.25, .55 + f * (.18 + kk * .7 + v * .2)); z.rotation.set(0, .25, -.55 - f * (.18 + kk * .7 + v * .2)); ls.forEach((x, i) => (x.rotation.x = sin(q.ph * 1.1 + (i === 0 || i === 3 ? 0 : PI)) * .5 * v)); tl.forEach((x, i) => (x.rotation.set(i ? .06 : .28, sin(t * 1.3 - i * .6) * .22, 0))); jw.rotation.x = .12 + kk * .6 + Math.max(0, sin(t * .9)) * .1; r.j.neck.rotation.x = -.15 + sin(t * 1.1) * .06 }
  r.base = function (p) { const v = clamp(this.speed / 1.5, 0, 1); p.sq = 1 + sin(this.t * 1.8) * .015; p.up = Math.abs(sin(this.ph)) * .05 * v }; return r
}
// Сундук-обманка: крышка с зубами, язык и глаза внутри
function mimic(size) {
  const r = beast(size, 1.1); r.part('torso', G('mmb', () => vox(b => { b(-6, 0, -4, 12, 6, 8, '#8a5633'); b(-6, 0, -4, 1, 6, 8, '#e0b44c'); b(5, 0, -4, 1, 6, 8, '#e0b44c'); b(-5, 2, -4, 10, 1, 8, '#6a3f24'); b(-5, 5, -3, 10, 1, 6, '#3a0c16'); for (const x of [-5, -3, -1, 1, 3]) b(x, 6, 3, 1, 1, 1, '#fff6e0'); b(-2, 5, 2, 3, 1, 5, '#e2506a'); b(-2, 3, 6, 3, 2, 1, '#e2506a'); for (const x of [-6, 4]) b(x, -1, -3, 2, 1, 6, '#e0b44c') })), null, 0, 1 * U, 0)
  const l = r.part('head', G('mml', () => vox(b => { b(-6, 0, 0, 12, 3, 8, '#9a6238'); b(-5, 3, 1, 10, 1, 6, '#a86c40'); b(-6, 0, 0, 1, 3, 8, '#e0b44c'); b(5, 0, 0, 1, 3, 8, '#e0b44c'); for (const x of [-4, -2, 0, 2, 4]) b(x, -1, 7, 1, 1, 1, '#fff6e0'); b(-3, -1, 2, 2, 1, 2, '#ffe24a', 1); b(2, -1, 2, 2, 1, 2, '#ffe24a', 1) })), 'torso', 0, 6 * U, -4 * U)
  r.jaw = (p, t, q) => { const k = q.act?.strike ? bump(q.act.t / q.act.dur, .05, .6) : 0; l.rotation.x = -.5 - Math.max(0, sin(t * 2.4)) * .25 - k * .7 }; r.base = function (p) { const v = clamp(this.speed / 1, 0, 1); p.up = Math.abs(sin(this.ph * 1.2)) * .3 * v; p.body.z = sin(this.ph * 1.2) * .12 * v }; return r
}
const H = (L, size, hold, o = {}) => () => { const r = humanoid({ skin: '#cfc6ad', hair: '#222', eye: '#ff6a3d', cloak: '#4a3a3a', tint: '#7a2f2c', ...L }, { size, ...o }); r.armed = !!hold; if (hold) r.hold(WEAPON[hold] || ['sword', 'axe', 'bow', 'mace', 'dagger', 'staff'].includes(hold) ? weaponMesh(hold, 0) : ART[hold] ? weaponMesh(hold) : prop(hold), 'aR', o.rx ?? 1.1); if (o.left) r.hold(prop(o.left), 'aL', 1.1); r.style = o.style; return r }
const bone = { skin: '#d8cfb6', bones: 1, bare: 1, nocape: 1, cloak: '#6a5f54', pants: '#cfc6ad', tint: '#8a8069' }
export const CREATURES = {
  slime: () => slime('#4fb97c', .95), goblin: H({ skin: '#7fa548', eye: '#ffd84a', glowEyes: 1, ears: 1, bald: 1, cloak: '#6a3c2a', tint: '#8a5a34', nocape: 1 }, .78, 'dagger', { style: 'stab' }), wolf: () => quad({ c: '#6f6878', eye: '#ffce4a' }, 1.05), spider: () => spider({ c: '#4a3352', l: '#c65a8a', eye: '#ff4f3d' }, .85),
  orc: H({ skin: '#6f8f4a', hair: '#1d1a1c', eye: '#ff5a3d', glowEyes: 1, tusks: 1, mohawk: 1, ears: 1, plate: '#6a5a52', trim: '#8f2f2c', cloak: '#5a2a26', tint: '#8f2f2c', nocape: 1 }, 1.14, 'axe', { style: 'chop' }), orcbow: H({ skin: '#7f9a55', hair: '#5a2a1c', eye: '#ffce4a', glowEyes: 1, tusks: 1, ears: 1, cloak: '#4a3a2a', tint: '#8f2f2c', nocape: 1 }, 1.04, 'bow', { rx: .3, style: 'bow' }), orcsham: H({ skin: '#5f8050', eye: '#ffb04a', glowEyes: 1, tusks: 1, horns: 2, hornCol: '#d8cfc0', bald: 1, robe: '#6a2430', trim: '#e0a53c', cloak: '#3a2028', tint: '#e0a53c' }, 1.04, 'lavamace', { rx: .25, style: 'cast' }),
  bigslime: () => slime('#3f9fa0', 1.95), alpha: () => quad({ c: '#b5b0bb', eye: '#8fd0ff' }, 1.62), spinner: () => spider({ c: '#8a7f9a', l: '#f0e6ff', eye: '#ff4f7d' }, 1.5), warlord: H({ skin: '#5f7f42', eye: '#ff3f2d', glowEyes: 1, tusks: 1, ears: 1, helm: '#4a4650', horns: 2, hornCol: '#d8cfc0', plate: '#4a4650', trim: '#e0b44c', cloak: '#7a1f2c', tint: '#e0b44c', hair: '#1d1a1c' }, 1.6, 'greatsword', { style: 'chop' }),
  dummy: () => dummy(), deer: () => deer(), rabbit: () => critter('rabbit'), duck: () => critter('duck'), frog: () => critter('frog'), crow: () => critter('crow'),
  // Склеп
  skeleton: H(bone, 1.02, 'sword'), archer: H({ ...bone, eye: '#7fd0ff', hood: '#4a5266' }, .98, 'bow', { rx: .3, style: 'bow' }), ghoul: H({ skin: '#86a598', eye: '#e9f06a', glowEyes: 1, bald: 1, bare: 1, nocape: 1, cloak: '#57706c', tint: '#8a2f2f', pants: '#3a4b4c' }, 1.08, null, { style: 'slash' }), bat: () => bat({ c: '#6b4560', eye: '#ffcf4a' }, .85),
  // Паучье логово
  weaver: () => spider({ c: '#2f2438', l: '#b06ae0', eye: '#ff5a5a' }, .95), venom: () => spider({ c: '#3f5a2c', l: '#b8ff5a', eye: '#fff07a' }, .8), grub: () => grub(1.15), cocoon: H({ skin: '#a8a398', eye: '#b8ff5a', glowEyes: 1, hood: '#d8d2c4', cloak: '#cfc8b8', tint: '#b9b1a0', nocape: 1, pants: '#bdb5a4' }, 1, null, { style: 'slash' }),
  // Пепельная кузня
  imp: H({ skin: '#c4452e', eye: '#ffe24a', glowEyes: 1, bald: 1, horns: 1, hornCol: '#3a2226', bare: 1, cloak: '#8a2a20', tint: '#5a1c18', pants: '#7a241c' }, .74, 'trident', { style: 'stab', rx: .5 }), ember: () => elemental({ c: '#ff8a2e', l: '#ffd65a', d: '#4a2a28' }, 1.05), hound: () => quad({ c: '#3a2a30', eye: '#ff7a2e', fire: 1 }, 1.12), cultist: H({ skin: '#1a1014', eye: '#ffb04a', hood: '#8a2f34', cloak: '#772d3a', tint: '#c79a48' }, 1, 'staffrot', { rx: .25, style: 'cast' }),
  // Ледяные чертоги
  frostbone: H({ ...bone, skin: '#cfe6f0', eye: '#5ad0ff', ice: '#bfeaff', pants: '#b8d4e0' }, 1.04, 'iceblade'), frostwolf: () => quad({ c: '#b9cfdf', eye: '#5ad0ff', ice: 1 }, 1.12), shard: () => elemental({ c: '#8fd8f5', l: '#e8fbff', d: '#4a7a9a' }, 1), snowman: H({ skin: '#eef5fa', eye: '#1a2430', bald: 1, bare: 1, nocape: 1, cloak: '#dfeaf2', tint: '#c9d8e4', pants: '#e4eef5', glove: '#8a6a4a', horns: 1, hornCol: '#6a5038' }, 1.15, 'club', { style: 'chop' }),
  // Затопленный храм
  drowned: H({ skin: '#6fa39a', eye: '#d8fff0', glowEyes: 1, hair: '#2f5a4a', long: 1, cloak: '#2f4f5a', tint: '#4a7a70', pants: '#2a3f48', nocape: 1 }, 1.04, 'trident', { rx: .5, style: 'stab' }), crab: () => crab('#d0583c', .95), medusa: () => jelly('#7fb8f0', 1.05), deepslime: () => slime('#3f86c0', 1.05),
  // Грибные пещеры
  sporeling: H({ skin: '#e8d8b8', eye: '#2a1a24', bald: 1, bare: 1, nocape: 1, cap: '#c0483c', cloak: '#d8c6a0', tint: '#c9b48a', pants: '#d8c6a0' }, .86, null, { style: 'slash' }), snapper: () => plant(1.1), moldslime: () => slime('#a68ad0', 1), shaman: H({ skin: '#7fa548', eye: '#c8ff5a', glowEyes: 1, ears: 1, cap: '#5f8ac0', cloak: '#4a5a34', tint: '#9fe05a' }, .88, 'staffrot', { rx: .25, style: 'cast' }),
  // Боссы
  kingbone: H({ ...bone, crown: '#e0b44c', nocape: 0, cloak: '#8a2330', tint: '#e0b44c', eye: '#ff4a2e' }, 1.75, 'greatsword', { style: 'chop' }), broodqueen: () => spider({ c: '#5a1f44', l: '#e2607f', eye: '#b8ff5a', crown: 1, big: 1 }, 1.75),
  ashlord: H({ skin: '#4a343c', eye: '#ffd24a', glowEyes: 1, bald: 1, horns: 2, hornCol: '#d8cfc0', bare: 1, cloak: '#2f2228', tint: '#ff7a2e', pants: '#3a2a30' }, 1.8, 'lavamace', { style: 'chop' }), frostgiant: H({ skin: '#8fb8d4', eye: '#e8fbff', glowEyes: 1, hair: '#e8f4fa', beard: 1, ice: '#d8f6ff', cloak: '#4a6a8a', tint: '#bfe4f5', pants: '#3f5a74' }, 1.85, 'iceblade', { style: 'chop' }),
  abyss: H({ skin: '#3f7a86', eye: '#ffe27a', glowEyes: 1, bald: 1, fin: '#e2a03c', bare: 1, cloak: '#1f4450', tint: '#62d3b0', pants: '#2a5560' }, 1.75, 'trident', { rx: .5, style: 'stab' }), oldroot: H({ skin: '#6a4f34', eye: '#c8ff5a', glowEyes: 1, bald: 1, bare: 1, nocape: 1, leaves: '#5f9a3c', cloak: '#5a4430', tint: '#7fa84a', pants: '#4a3826', glove: '#7fa84a' }, 1.85, 'club', { style: 'chop' }),
  // Поле битвы
  bandit: H({ skin: '#d8a880', hair: '#3a2418', eye: '#2a1a14', messy: 1, hood: '#4a3a2c', cloak: '#5a4632', tint: '#8f3a2c', nocape: 1 }, 1.02, 'w_rust', { style: 'slash' }), crossbow: H({ skin: '#c89870', hair: '#8a4a24', eye: '#2a1a14', messy: 1, beard: 1, cloak: '#3f4a34', tint: '#8a7a44', nocape: 1 }, 1, 'bow', { rx: .3, style: 'bow' }), ataman: H({ skin: '#d09a70', hair: '#1d1512', eye: '#ffce4a', mohawk: 1, beard: 1, plate: '#5a4a44', trim: '#c79a48', cloak: '#8a2a24', tint: '#c79a48' }, 1.42, 'w_axe', { style: 'chop' }),
  darkelf: H({ skin: '#8a7fa8', hair: '#f0ecf8', eye: '#ff5a8a', glowEyes: 1, ears: 1, long: 1, cloak: '#2a1f40', tint: '#b06af0', wear: 4 }, 1.04, 'w_cleaver', { style: 'stab' }), witch: H({ skin: '#8a7fa8', hair: '#d8c8f0', eye: '#8affd0', glowEyes: 1, ears: 1, long: 1, fem: 1, wear: 2, cloak: '#3a1f54', tint: '#62d3b0' }, 1.02, 'w_geode', { rx: .45, style: 'cast' }), elflord: H({ skin: '#7a6f9c', hair: '#ffffff', eye: '#ff3f6a', glowEyes: 1, ears: 1, long: 1, crown: '#b06af0', plate: '#3a2f5a', trim: '#d8b0ff', cloak: '#1a1430', tint: '#b06af0' }, 1.32, 'w_kris', { style: 'stab', rx: .9 }),
  vampire: H({ skin: '#e0d4dc', hair: '#14101a', eye: '#ff2a3a', glowEyes: 1, cloak: '#1a1420', cape: '#8a1424', tint: '#c8203a', tusks: 0 }, 1.06, null, { style: 'slash' }), vampiress: H({ skin: '#ecdde4', hair: '#4a0f1c', eye: '#ff2a3a', glowEyes: 1, fem: 1, long: 1, wear: 2, cloak: '#5a0f20', tint: '#1a1018' }, 1, 'w_kris', { style: 'stab' }), countess: H({ skin: '#f0e4ea', hair: '#f4f0ff', eye: '#ff1a2a', glowEyes: 1, fem: 1, hs: 'long', wear: 2, crown: '#c8203a', cloak: '#1a0c14', cape: '#c8203a', tint: '#c8203a' }, 1.3, 'w_thorn', { style: 'stab', rx: .6 }),
  knight: H({ skin: '#d8a880', helm: '#8a92a4', eye: '#1a1a24', plate: '#9aa4b8', trim: '#a82a3a', cloak: '#54586a', tint: '#a82a3a', nocape: 1 }, 1.1, 'w_short', { style: 'slash', left: 'shield' }), herald: H({ skin: '#c89870', helm: '#8a92a4', eye: '#1a1a24', plate: '#7a8294', trim: '#e0b44c', cloak: '#a82a3a', cape: '#a82a3a', tint: '#e0b44c' }, 1.08, 'flag', { rx: .3, style: 'stab' }), captain: H({ skin: '#d8a880', helm: '#3a3e4e', horns: 1, hornCol: '#e0b44c', eye: '#ff5a3a', glowEyes: 1, plate: '#4a5064', trim: '#e0b44c', cape: '#a82a3a', cloak: '#3a3e4e', tint: '#e0b44c' }, 1.42, 'w_hammer', { style: 'chop', left: 'shield' }),
  mimic: () => mimic(1.05), baron: H({ skin: '#e8dce4', hair: '#d8d4e0', eye: '#ff2030', glowEyes: 1, hs: 'long', bd: 2, plate: '#2a2436', trim: '#c8203a', cape: '#14101c', cloak: '#14101c', tint: '#c8203a', gem: '#ff3a4a' }, 1.72, 'w_short', { style: 'slash', rx: .9 }),
  // Провал
  miner: H({ skin: '#b0a090', hair: '#4a3a2c', eye: '#6ad0ff', glowEyes: 1, beard: 1, helm: '#c79a48', cloak: '#54483c', tint: '#6ad0ff', nocape: 1 }, .96, 'w_pick', { style: 'chop' }), kobold: H({ skin: '#a8603c', eye: '#ffe24a', glowEyes: 1, ears: 1, horns: 1, hornCol: '#e8dcc0', bald: 1, cloak: '#5a4a34', tint: '#6ad0ff', nocape: 1 }, .76, 'w_sling', { style: 'stab', rx: .8 }), stonerat: () => quad({ c: '#7a7684', eye: '#6ad0ff' }, .95), foreman: H({ skin: '#a09080', hair: '#b0522c', eye: '#8fe8ff', glowEyes: 1, beard: 1, helm: '#e0b44c', plate: '#5a5048', trim: '#6ad0ff', cloak: '#4a3a2c', tint: '#6ad0ff', nocape: 1 }, 1.45, 'w_hammer', { style: 'chop' }),
  automat: H({ skin: '#c98a4a', eye: '#8affd0', glowEyes: 1, bald: 1, helm: '#a8703a', plate: '#d8a054', trim: '#5a4a40', cloak: '#8a5a30', pants: '#6a4a30', glove: '#5a4a40', tint: '#8affd0', nocape: 1 }, 1.08, 'w_saw', { style: 'slash' }), cogspider: () => spider({ c: '#b5783c', l: '#8affd0', eye: '#8affd0' }, .95), golem: H({ skin: '#7a7486', eye: '#6ad0ff', glowEyes: 1, bald: 1, plate: '#8a8496', trim: '#6ad0ff', cloak: '#6a6474', pants: '#5f5a6a', glove: '#8a8496', tint: '#6ad0ff', gem: '#6ad0ff', nocape: 1 }, 1.36, null, { style: 'chop', headScale: .72 }), overseer: H({ skin: '#d8a054', eye: '#ff6a3a', glowEyes: 1, bald: 1, crown: '#ffe08a', plate: '#e0b060', trim: '#3a2f2a', cloak: '#a8703a', cape: '#4a3a30', pants: '#5a3f28', glove: '#3a2f2a', tint: '#ff6a3a', gem: '#ff6a3a' }, 1.6, 'w_flail', { style: 'chop' }),
  drakeling: () => drake({ c: '#c8502e', l: '#e8c08a', w: '#e8843c', s: '#f0d8a0', eye: '#ffe24a' }, .62), chanter: H({ skin: '#1a1014', eye: '#ffb04a', hood: '#c79a48', cloak: '#8a3a1e', tint: '#ffe08a', robe: '#a8502a', trim: '#ffe08a' }, 1.04, 'w_book', { rx: .4, style: 'cast' }), ashguard: H({ skin: '#3a3034', eye: '#ff7a2e', glowEyes: 1, helm: '#2c262c', plate: '#3f363c', trim: '#ff7a2e', cloak: '#2a2226', tint: '#ff7a2e', cape: '#5a1c14' }, 1.14, 'w_torch', { style: 'slash', left: 'shield' }), confessor: H({ skin: '#1a1014', eye: '#ffffff', hood: '#f0e4c8', cloak: '#f0e4c8', robe: '#e8d8b0', trim: '#c8502e', cape: '#c8502e', tint: '#c8502e', gem: '#ffb04a' }, 1.36, 'w_censer', { rx: .4, style: 'cast' }),
  dragon: () => drake({ c: '#5a2430', l: '#d8a868', w: '#a83a2a', s: '#e8d8b0', eye: '#ffd24a' }, 1.95, 1), dog: () => quad({ c: '#c9a26a', eye: '#2a1a14' }, .62), cow: () => cow(),
  hen: () => pet('hen'), cat: () => pet('cat'), squirrel: () => squirrel(), hamster: () => hamster(), hedgehog, owl, raccoon, turtle, goat, raven, fox, boar, bear, griffon,
}
export const creature = kind => CREATURES[kind]()
// новые виды из других файлов (мини-боссы поля): облик по образцу человека, зверя или паука
export const addCreature = (kind, [type, L, size, hold, o, more]) => { CREATURES[kind] = more ? () => { const r = type === 'H' ? H(L, size, hold, o)() : type === 'crab' ? crab(L, size) : jelly(L, size); more(r); return r } : type === 'crab' ? () => crab(L, size) : type === 'jelly' ? () => jelly(L, size) : type === 'H' ? H(L, size, hold, o) : type === 'quad' ? () => quad(L, size) : () => spider(L, size) }

// ─── Частицы-кубики: искры, осколки, пыль, магия ───
export class Sparks {
  constructor(scene, n = 220) { this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 })); this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), n); this.m.frustumCulled = false; this.o = new THREE.Object3D(); this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, this.o.matrix); this.m.setColorAt(i, C.set('#fff')) } scene.add(this.m) }
  emit(x, y, z, colors, count, o = {}) { const { v = 3, up = 2, g = 8, size = .1, life = .6, spread = .2 } = o; for (let k = 0; k < count; k++) { const i = (this.i = (this.i + 1) % this.n), a = Math.random() * PI * 2, s = v * (.3 + Math.random() * .7); Object.assign(this.p[i], { x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread, z: z + (Math.random() - .5) * spread, vx: cos(a) * s, vy: up * (.3 + Math.random()), vz: sin(a) * s, g, s: size * (.6 + Math.random() * .8), life: life * (.6 + Math.random() * .6), max: life }); this.m.setColorAt(i, C.set(colors[(Math.random() * colors.length) | 0])) } this.m.instanceColor.needsUpdate = true }
  update(dt) { const o = this.o; this.p.forEach((p, i) => { if (p.life <= 0 && !p.on) return; p.life -= dt; p.on = p.life > 0; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05) { p.y = .05; p.vy *= -.35; p.vx *= .7; p.vz *= .7 } o.position.set(p.x, p.y, p.z); o.rotation.set(p.x * 3, p.y * 3, 0); o.scale.setScalar(p.on ? p.s * clamp(p.life / p.max * 2, 0, 1) : 0); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix) }); this.m.instanceMatrix.needsUpdate = true }
}

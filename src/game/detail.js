// Мелкая пиксельная фактура поверх всего мира: камешки, трещины, травинки на земле, сколы и прожилки на стенах.
// Ложится по мировым координатам (без растяжек), вблизи видна каждая крупинка, вдали плавно уходит, чтобы не рябило.
import * as THREE from 'three'

const N = 128, PPU = 16 // пикселей фактуры на единицу мира
let T = null
const rnd = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

function paint() {
  const r = rnd(77), top = new Float32Array(N * N).fill(.5), side = new Float32Array(N * N).fill(.5)
  const at = (A, x, y) => ((y + N * 8) % N) * N + ((x + N * 8) % N)
  const set = (A, x, y, v) => { A[at(A, x | 0, y | 0)] = v }, add = (A, x, y, v) => { const i = at(A, x | 0, y | 0); A[i] = Math.max(0, Math.min(1, A[i] + v)) }
  // крупные пятна в три ступени: земля не однотонная, но и не шумная
  const lf = (x, y, s) => Math.sin(x * .049 * s + 1.3) * Math.cos(y * .061 * s - .7) + Math.sin((x + y) * .083 * s) * .6
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = lf(x, y, 1) + lf(y, x, 2) * .5; top[y * N + x] += Math.round(a * 1.2) * .035; side[y * N + x] += Math.round(lf(x * .5, y * 2, 1) * 1.4) * .03 }
  // камешки: тёмный низ-право, светлый верх-лево, как нарисовано от руки
  for (let i = 0; i < 70; i++) { const cx = r() * N, cy = r() * N, rx = 1.2 + r() * 2.6, ry = rx * (.55 + r() * .35), b = .5 + (r() - .5) * .16
    for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) { const q = (x / rx) ** 2 + (y / ry) ** 2; if (q > 1) continue; const edge = q > .55, lit = x + y < -rx * .4; set(top, cx + x, cy + y, edge ? (lit ? b + .2 : b - .22) : b + (lit ? .1 : -.02)) }
    for (let x = -Math.ceil(rx); x <= rx; x++) add(top, cx + x + 1, cy + ry + 1, -.14) }
  // трещинки и корешки
  for (let i = 0; i < 16; i++) { let x = r() * N, y = r() * N, d = r() * 6.28; for (let k = 0; k < 9 + r() * 14; k++) { add(top, x, y, -.16); d += (r() - .5) * 1.1; x += Math.cos(d); y += Math.sin(d) } }
  // травинки: два-три пикселя, светлый кончик
  for (let i = 0; i < 260; i++) { const x = r() * N | 0, y = r() * N | 0, h = 2 + (r() * 2 | 0); for (let k = 0; k < h; k++) add(top, x + (k === h - 1 && r() < .5 ? 1 : 0), y - k, k === h - 1 ? .16 : .07) ; add(top, x + 1, y, -.08) }
  // песчинки кучками, а не по одной: так зерно не мерцает
  for (let i = 0; i < 90; i++) { const x = r() * N, y = r() * N, v = (r() < .5 ? -1 : 1) * (.07 + r() * .06); for (let k = 0; k < 3; k++) add(top, x + (r() * 3 | 0), y + (r() * 2 | 0), v) }
  // стены: слои, сколы, вертикальные прожилки
  for (let y = 0; y < N; y += 8 + (r() * 6 | 0)) for (let x = 0; x < N; x++) { if (r() < .9) add(side, x, y, -.12); if (r() < .5) add(side, x, y + 1, .06) }
  for (let i = 0; i < 46; i++) { const x = r() * N, y = r() * N, w = 2 + r() * 5, h = 1 + r() * 3, b = r() < .5 ? .16 : -.16; for (let a = 0; a < h; a++) for (let c = 0; c < w; c++) add(side, x + c, y + a, a === 0 ? b : b * .45) ; for (let c = 0; c < w; c++) add(side, x + c, y + h, -.1) }
  for (let i = 0; i < 24; i++) { let x = r() * N, y = r() * N; for (let k = 0; k < 8 + r() * 12; k++) { add(side, x, y, -.11); y += 1; x += (r() * 3 | 0) - 1 } }
  for (let i = 0; i < 120; i++) add(side, r() * N, r() * N, (r() - .5) * .22)
  for (const A of [top, side]) { let m = 0; for (const v of A) m += v; m /= A.length; for (let i = 0; i < A.length; i++) A[i] = Math.max(0, Math.min(1, A[i] - m + .5)) }
  const img = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { img[i * 4] = top[i] * 255; img[i * 4 + 1] = side[i] * 255; img[i * 4 + 2] = 128; img[i * 4 + 3] = 255 }
  return img
}

// Вторая фактура, по материалу: R — булыжник с раствором, G — трава с цветочками, B — доски, A — кладка из кирпича
function paint2() {
  const r = rnd(913), M4 = Array.from({ length: 4 }, () => new Float32Array(N * N).fill(.5)), [cob, gr, pl, br] = M4
  const at = (x, y) => (((y | 0) % N + N) % N) * N + (((x | 0) % N + N) % N), add = (A, x, y, v) => { const i = at(x, y); A[i] = Math.max(0, Math.min(1, A[i] + v)) }
  // булыжник: ячейки Вороного, у каждого камня свой тон, светлая кромка сверху-слева, тёмный шов
  const pts = Array.from({ length: 560 }, () => [r() * N, r() * N, (r() - .5) * .22])
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let d1 = 1e9, d2 = 1e9, k = 0, dx = 0, dy = 0
    for (let i = 0; i < pts.length; i++) { let ex = pts[i][0] - x, ey = pts[i][1] - y; ex -= Math.round(ex / N) * N; ey -= Math.round(ey / N) * N; const d = ex * ex + ey * ey; if (d < d1) { d2 = d1; d1 = d; k = i; dx = ex; dy = ey } else if (d < d2) d2 = d }
    const e = Math.sqrt(d2) - Math.sqrt(d1); let v = .55 + pts[k][2]; if (e < .9) v = .16; else if (e < 1.6) v = .34; else { const lit = (dx + dy) > 0 ? .09 : -.06; v += lit * Math.min(1, e / 3) } cob[y * N + x] = v }
  for (let i = 0; i < 60; i++) add(cob, r() * N, r() * N, (r() - .5) * .08)
  // трава: светлые и тёмные кочки, травинки, цветы (значение 1 — цветок, его цвет выбирает шейдер)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) gr[y * N + x] = .5
  for (let i = 0; i < 220; i++) { const cx = r() * N, cy = r() * N, rr = 1 + r() * 2.6, b = (r() - .5) * .3; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= rr * rr) add(gr, cx + x, cy + y, b * (1 - Math.hypot(x, y) / (rr + 1))) }
  for (let i = 0; i < 260; i++) { const x = r() * N, y = r() * N; add(gr, x, y, .08); add(gr, x, y + 1, -.05) }
  for (let i = 0; i < 90; i++) { const x = r() * N | 0, y = r() * N | 0; gr[at(x, y)] = 1; if (r() < .4) gr[at(x + 1, y)] = 1 }
  // доски: полосы по 4 пикселя, щели, волокна, сучки, гвоздики
  for (let y = 0; y < N; y++) { const row = y >> 2, ph = (row * 37) % 13, tone = ((row * 7919) % 11) / 11 * .14 - .07; for (let x = 0; x < N; x++) { let v = .52 + tone + Math.sin((x + ph * 9) * .19 + Math.sin(x * .05 + row) * 2.5) * .05; if ((y & 3) === 3) v = .2; if ((x + row * 23) % 48 === 0) v = .24; pl[y * N + x] = v } }
  for (let i = 0; i < 30; i++) { const x = r() * N, y = (r() * 32 | 0) * 4 + 1; add(pl, x, y, -.2); add(pl, x + 1, y, -.14); add(pl, x, y + 1, -.1) }
  for (let row = 0; row < 32; row++) for (let x = (row * 23) % 48 + 2; x < N; x += 48) { add(pl, x, row * 4 + 1, .28) }
  // кирпич: 8×4, ряды со сдвигом, раствор, у каждого кирпича свой тон и скол
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const row = y >> 2, off = row & 1 ? 4 : 0, bx = (x + off) >> 3, id = (bx * 73 + row * 151) % 97; let v = .5 + (id / 97 - .5) * .2; if ((y & 3) === 0 || ((x + off) & 7) === 0) v = .22; else if ((y & 3) === 1) v += .06; br[y * N + x] = v }
  for (let i = 0; i < 30; i++) { const x = r() * N, y = r() * N; add(br, x, y, -.1) }
  const img = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) for (let c = 0; c < 4; c++) img[i * 4 + c] = M4[c][i] * 255
  return img
}
let T2 = null
export function detailTex2(aniso = 8) { if (T2) return T2; T2 = new THREE.DataTexture(paint2(), N, N, THREE.RGBAFormat); T2.wrapS = T2.wrapT = THREE.RepeatWrapping; T2.magFilter = THREE.NearestFilter; T2.minFilter = THREE.NearestMipmapLinearFilter; T2.generateMipmaps = true; T2.anisotropy = aniso; T2.needsUpdate = true; return T2 }
export function detailTex(aniso = 8) {
  if (T) return T
  T = new THREE.DataTexture(paint(), N, N, THREE.RGBAFormat); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.magFilter = THREE.NearestFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.anisotropy = aniso; T.needsUpdate = true; return T
}
// мягкий шум для теней от облаков
let CL = null
function cloudTex() { if (CL) return CL; const n = 64, d = new Uint8Array(n * n * 4), r = rnd(5), g = Float32Array.from({ length: 16 * 16 }, r), sm = k => k * k * (3 - 2 * k)
  const v = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j), at = (a, b) => g[((b & 15) * 16) + (a & 15)]; return at(i, j) * (1 - fx) * (1 - fy) + at(i + 1, j) * fx * (1 - fy) + at(i, j + 1) * (1 - fx) * fy + at(i + 1, j + 1) * fx * fy }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = v(x / 8, y / 8) * .65 + v(x / 4 + 3, y / 4 + 7) * .35; d[(y * n + x) * 4] = q * 255; d[(y * n + x) * 4 + 3] = 255 }
  CL = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); CL.wrapS = CL.wrapT = THREE.RepeatWrapping; CL.magFilter = CL.minFilter = THREE.LinearFilter; CL.needsUpdate = true; return CL }
const U = { uOrg: { value: new THREE.Vector3() }, uDT: { value: null }, uDS: { value: PPU / N }, uDF: { value: new THREE.Vector2(44, 92) }, uT: { value: 0 }, uCL: { value: null }, uCO: { value: 0 }, uCZ: { value: 1e9 }, uHP: { value: new THREE.Vector3(0, -99, 0) }, uDT2: { value: null }, uWet: { value: 0 }, uMoss: { value: 0 }, uSnow: { value: 0 }, uWind: { value: 1 }, uBump: { value: 0 }, uToon: { value: 0 }, uShT: { value: new THREE.Color('#6a5aa0') }, uHiT: { value: new THREE.Color('#ffe0b0') }, uLit: { value: 1 }, uRel: { value: 1 }, uCau: { value: 0 }, uLeaf: { value: 0 }, uHD: { value: 0 }, uHT: { value: null } }
export const DETAIL = U

const VS = `#include <project_vertex>
 { vec4 dW = vec4(transformed, 1.);
 #ifdef USE_INSTANCING
 dW = instanceMatrix * dW;
 #endif
 dW = modelMatrix * dW; vDW = dW.xyz - uOrg; vec3 dN = objectNormal;
 #ifdef USE_INSTANCING
 dN = mat3(instanceMatrix) * dN;
 #endif
 vDN = mat3(modelMatrix) * dN; }`
// ветер: кроны, папоротник и трава покачиваются, у каждого куста своя фаза
const SW = `#include <begin_vertex>
 if (uSW > 0.) { vec3 ip = vec3(0.);
 #ifdef USE_INSTANCING
 ip = instanceMatrix[3].xyz;
 #endif
 vec3 w0 = (modelMatrix * vec4(ip, 1.)).xyz - uOrg; float hg = clamp(position.y + .5, 0., 2.), ph = uT * 1.6 + w0.x * .37 + w0.z * .29, sw = (sin(ph * (.7 + uWind * .3)) + sin(ph * 2.3 + 1.7) * .35) * uSW * hg * uWind; transformed.x += sw; transformed.z += sw * .45;
 // трава и кусты расступаются перед героем
 vec4 wv = vec4(transformed, 1.);
 #ifdef USE_INSTANCING
 wv = instanceMatrix * wv;
 #endif
 wv = modelMatrix * wv; vec2 dd = wv.xz - uHP.xz; float dl = length(dd), pk = smoothstep(1.5, .2, dl) * hg * uSW * 9. * (1. - smoothstep(.5, 1.4, wv.y)); vec2 pd = dl > .001 ? dd / dl : vec2(0.); transformed.x += pd.x * pk * .55; transformed.z += pd.y * pk * .55; transformed.y -= pk * .18; }`
const CF = `#include <color_fragment>
 { vec3 bc = diffuseColor.rgb; float mxc = max(bc.r, max(bc.g, bc.b)), mnc = min(bc.r, min(bc.g, bc.b)), sat = (mxc - mnc) / (mxc + .02);
   vec3 n = abs(normalize(vDN)); float up = smoothstep(.6, .9, n.y), dd = 1. - smoothstep(uDF.x * .8, uDF.y, length(vDW + uOrg - cameraPosition));
   vec3 P = floor(vDW * 8.) / 8. + 1. / 16.; vec2 A = P.xz * uDS * .25, S = (n.x > n.z ? P.zy : P.xy) * uDS * .5;
   vec4 tA = texture2D(uDT2, A), tS = texture2D(uDT2, S);
   float wG = smoothstep(.0, .07, bc.g - max(bc.r, bc.b) * .9), wR = smoothstep(.1, .28, bc.r - bc.g) * smoothstep(.15, .35, sat), wW = smoothstep(.04, .16, bc.r - bc.b) * (1. - wG) * (1. - wR), wS = (1. - smoothstep(.1, .3, sat)) * (1. - wG);
   dGl = clamp(.1 + wS * .22 + wR * .12 + wW * .06 - wG * .08, .02, .5);
   // ─── HD-фактуры: трава, земля, песок, булыжник, скала, кирпич, доски, листва. Материал выбирается по цвету места,
   // фактура ложится по мировым координатам (без растяжек), её рельеф наклоняет нормаль — грани ловят солнце ───
   if (uHD > .01 && dd > .01) { float lb = dot(bc, vec3(.3, .59, .11)), sd = smoothstep(.34, .5, lb) * smoothstep(.03, .12, bc.r - bc.b) * (1. - wG), wB = 1. - wG - wR - wW;
     float LT = 1., wt = -1., LS = 4., ws = -1.;
     #if defined(HDG)
     if (wG > wt) { wt = wG; LT = 0.; } if (wW * sd > wt) { wt = wW * sd + .01; LT = 2.; } if (wW * (1. - sd) + wR * .6 > wt) { wt = wW * (1. - sd) + wR * .6; LT = 1.; } if (wS * .9 > wt) { wt = wS * .9; LT = 3.; }
     LS = 8.; ws = wt;
     #elif defined(HDF)
     if (wW > wt) { wt = wW; LT = 6.; } if (wS > wt) { wt = wS; LT = 8.; } if (wR > wt) { wt = wR; LT = 5.; } if (wG > wt) { wt = wG; LT = 7.; }
     LS = LT; ws = wt;
     #elif defined(USE_MAP)
     if (wG > wt) { wt = wG; LT = 7.; } if (wW > wt) { wt = wW; LT = 1.; } if (wS > wt) { wt = wS; LT = 4.; } if (wR > wt) { wt = wR; LT = 4.; }
     if (wG > ws) { ws = wG; LS = 7.; } if (wW > ws) { ws = wW; LS = 9.; } if (wS > ws) { ws = wS; LS = 4.; } if (wR > ws) { ws = wR; LS = 4.; }
     #else
     if (wG > wt) { wt = wG; LT = 7.; } if (wW > wt) { wt = wW; LT = 6.; } if (wS > wt) { wt = wS; LT = 8.; } if (wR > wt) { wt = wR; LT = 5.; }
     if (wG > ws) { ws = wG; LS = 7.; } if (wW > ws) { ws = wW; LS = 6.; } if (wS > ws) { ws = wS; LS = 5.; } if (wR > ws) { ws = wR; LS = 5.; }
     #endif
     vec3 nS = normalize(vDN); const float e1 = 1. / 256.; vec3 tc = vec3(.5, .5, .5), gW = vec3(0.);
     if (up > .01) { vec2 p = vDW.xz * .5; vec3 a = texture(uHT, vec3(p, LT)).rgb; float hx = texture(uHT, vec3(p + vec2(e1, 0.), LT)).g - a.g, hz = texture(uHT, vec3(p + vec2(0., e1), LT)).g - a.g; tc = a; gW = vec3(hx, 0., hz) * sign(nS.y); }
     if (up < .99) { bool ax = n.x > n.z; vec2 p = (ax ? vDW.zy : vDW.xy) * .66; vec3 a = texture(uHT, vec3(p, LS)).rgb; float hu = texture(uHT, vec3(p + vec2(e1, 0.), LS)).g - a.g, hv = texture(uHT, vec3(p + vec2(0., e1), LS)).g - a.g;
       tc = mix(a, tc, up); gW = mix(ax ? vec3(0., hv, hu) : vec3(hu, hv, 0.), gW, up); }
     float kh = uHD * dd * clamp(max(wt, ws) * 1.4 + .3, 0., 1.);
     #if (defined(HDG) || defined(HDF)) && defined(USE_MAP)
     { vec2 ts = 1. / vec2(textureSize(map, 0)); vec3 lw = vec3(.3, .59, .11); float c0 = dot(texture2D(map, vMapUv).rgb, lw), cu = dot(texture2D(map, vMapUv + vec2(ts.x, 0.)).rgb, lw), cv = dot(texture2D(map, vMapUv + vec2(0., ts.y)).rgb, lw);
       gW += vec3(cu - c0, 0., -(cv - c0)) * .45 * (1. - wG * .8); }
     #endif
     vec3 dm = vec3(tc.r * 2.) * (1. + (tc.b - .5) * vec3(-.22, .3, -.26));
     float soft = LT == 0. || LT == 7. ? mix(.3, 1., 1. - up) : 1.; diffuseColor.rgb *= mix(vec3(1.), dm * 1.05, kh * .85); dRN = gW * kh * soft; dHt = tc.g; }
   float fl = step(.96, tA.g) * wG * up; float tv = (tA.r - .5) * wS * 1.2 + (min(tA.g, .8) - .5) * wG * 1.4 * (1. - fl);
   float sv = (tS.a - .5) * (wS * .75 + wR) + (tS.b - .5) * wW;
   float v2 = mix(sv, tv, up), k2 = uDK * dd * 1.25; dHt += v2 * k2 * .5;
   diffuseColor.rgb *= 1. + v2 * k2 * 0.;
   // большие цветовые пятна: трава то желтеет, то синеет, земля то рыжая, то серая, камень то лиловый, то зеленоватый
   float cn = texture2D(uCL, vDW.xz * .021 + .13).r * .65 + texture2D(uCL, vDW.xz * .057).r * .35; cn = smoothstep(.25, .75, cn); float ck = clamp(uDK * 1.6, 0., 1.);
   diffuseColor.rgb *= mix(vec3(1.), mix(vec3(1.16, 1.1, .74), vec3(.8, 1.0, 1.1), cn), wG * ck * .85);
   diffuseColor.rgb *= mix(vec3(1.), mix(vec3(1.12, .96, .82), vec3(.9, .94, 1.02), cn), wW * up * ck * .8);
   diffuseColor.rgb *= mix(vec3(1.), mix(vec3(1.06, .96, 1.1), vec3(.94, 1.04, .94), cn), wS * ck * .7);
   // цветы в траве: красные, жёлтые, белые, голубые
   if (fl > 5.) { float hh = fract(sin(dot(floor(P.xz * 4.), vec2(12.9898, 78.233))) * 43758.5); vec3 fc = hh < .3 ? vec3(.95, .3, .3) : hh < .55 ? vec3(1., .85, .3) : hh < .8 ? vec3(.98, .96, .9) : vec3(.5, .7, 1.); diffuseColor.rgb = mix(diffuseColor.rgb, fc * (.6 + mxc * .5), .85 * dd); }
   // мох в швах камня и у самой земли
   if (uMoss > 0.) { float mo = up * wS * smoothstep(.36, .2, tA.r) + (1. - up) * wS * (1. - smoothstep(.0, .7, vDW.y)) * smoothstep(.45, .3, tS.a); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .36, .16) * (.7 + mxc * .6), clamp(mo * uMoss * .8 * dd, 0., .75)); }
   // снег ложится на всё, что смотрит вверх: крыши, кроны, землю; в швах и вдали — пятнами
   // снег: сугробы с чёткой пиксельной кромкой; на дороге его разметали — белеет только в швах, а камень мокрый
   if (uSnow > .01) { float wet2 = smoothstep(.1, .22, bc.b - bc.r); vec3 Q = floor(vDW * 16.) / 16.;
     float big = texture2D(uCL, Q.xz * .031 + .37).r, mid = texture2D(uCL, Q.xz * .093 + .71).r, fld = big * .62 + mid * .38;
     float gnd = 1. - smoothstep(.25, .7, vDW.y), topk = smoothstep(.45, .85, n.y), seam = smoothstep(.36, .22, tA.r);
     float road = gnd * up * (1. - wG) * clamp(wS + wR + wW * .6 + .35, 0., 1.), thr = mix(1. - uSnow * .9, 1. - uSnow * .46, gnd);
     float cov = topk * smoothstep(thr - .04, thr + .04, fld + (1. - gnd) * .25) * (1. - wet2); cov = mix(cov, max(cov * .15, seam * topk * smoothstep(.15, .6, uSnow) * .9), road);
     float rim = cov * (1. - smoothstep(thr + .02, thr + .1, fld + (1. - gnd) * .25)); float gl = fract(sin(dot(Q.xz, vec2(91.7, 37.3))) * 43758.5);
     vec3 sc = vec3(.71, .76, .86) * (.95 + (mid - .5) * .16) + vec3(.05, .04, .02) * (tA.g - .5); sc = mix(sc, vec3(.56, .64, .82), rim * .55);
     diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.72, .78, .9), road * (1. - cov) * uSnow * .6);
     diffuseColor.rgb = mix(diffuseColor.rgb, sc, cov); dHt = mix(dHt, .5 + (fld - .5) * .7 - rim * .25, cov); dSnow = cov * step(.993, gl); dSnP = gl; }
   // солнечные пятна сквозь листву: большие мягкие круги света медленно плывут по земле
   if (uLeaf > .01) { vec2 lq = mix(floor(vDW.xz * 8.) / 8., vDW.xz, uHD); float lv = texture2D(uCL, lq * .085 + vec2(uT * .004, uT * .0025) * uWind).r * .6 + texture2D(uCL, lq * .19 - vec2(uT * .006, -uT * .004) * uWind).r * .4; lv = smoothstep(.55, .63, lv);
     diffuseColor.rgb *= mix(1., mix(.86, 1.32, lv), uLeaf * up * (1. - wG * .3)); }
   // дождь: всё темнеет и становится насыщеннее, на земле собираются лужи
   if (uWet > .01) { diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(1.25)) * .78, uWet * (.4 + up * .6)); dGl = mix(dGl, .55 + up * .4, uWet); }
   if (uSnow > .01) dGl = mix(dGl, .35, uSnow * up * .6); }`
const EM = `#include <emissivemap_fragment>
 if (dSnow > 0.) totalEmissiveRadiance += vec3(.55, .6, .7) * dSnow * pow(.5 + .5 * sin(uT * 2.3 + dSnP * 60.), 6.); // снег искрится
 if (uWet > .01) { vec3 n2 = normalize(vDN); if (n2.y > .9) { vec2 pq = floor(vDW.xz * 16.) / 16. * .05; float pm = texture2D(uCL, pq).r * .7 + texture2D(uCL, pq * 2.7 + .3).r * .3; pm = smoothstep(.56, .64, pm) * uWet; vec2 ce = floor(vDW.xz * .9); float hs = fract(sin(dot(ce, vec2(12.99, 78.23))) * 43758.5), rr = fract(uT * .7 + hs), ring = smoothstep(.05, 0., abs(length(fract(vDW.xz * .9) - .5 - (hs - .5) * .3) - rr * .45)) * (1. - rr); totalEmissiveRadiance += vec3(.025, .035, .06) * pm + vec3(.16, .2, .28) * ring * pm * .5; diffuseColor.rgb *= 1. - pm * .62; dPud = pm; dGl = max(dGl, pm); } }`
// Пиксельный свет ступенями: освещённость ложится полосами по полстопа, на стыках — точечный узор 4×4,
// тени уходят в холодный цвет места, свет — в тёплый. Так 3D выглядит нарисованным, а пятна фонарей — кругами-ступенями.
export const TOON_HEAD = 'uniform float uToon, uLit; uniform vec3 uShT, uHiT;\nfloat bay4(vec2 p){ vec2 q = mod(floor(p), 4.); float i = q.x + q.y * 4.; return mod(i * 9. + floor(i / 4.) * 2., 16.) / 16.; }\n'
// Живой свет: блик солнца по гладкому (мокрый камень, металл, лак), отражение неба по краю и тёплый контровой свет.
// Сила блика своя у каждого материала (dGl), в тени блика нет. Дёшево: одна степень и одно скалярное на пиксель.
export const LIT = (gl, rim = 0) => `
#if NUM_DIR_LIGHTS > 0
 if (uLit > .01) { vec3 lN = normalize(normal), lV = normalize(vViewPosition), lL = directionalLights[0].direction, lH = normalize(lL + lV);
  vec3 la = max(diffuseColor.rgb, vec3(.02)); float lf = dot(outgoingLight - totalEmissiveRadiance, vec3(.3, .59, .11)) / dot(la, vec3(.3, .59, .11));
  float g = clamp(${gl}, 0., 1.), nl = max(dot(lN, lL), 0.), sun = smoothstep(.45, 1.25, lf) * nl;
  float sp = pow(max(dot(lN, lH), 0.), mix(6., 120., g * g)) * mix(.035, .9, g * g) * sun;
  float fr = pow(1. - max(dot(lN, lV), 0.), 4.);
  vec3 sky = vec3(.55, .62, .75);
  #if NUM_HEMI_LIGHTS > 0
  sky = hemisphereLights[0].skyColor;
  #endif
  vec3 add = directionalLights[0].color * sp + sky * fr * g * g * .5;
  ${rim ? `add += directionalLights[0].color * la * pow(1. - max(dot(lN, lV), 0.), 2.5) * max(dot(-lV, lL) * .5 + .5, 0.) * ${rim.toFixed(2)};` : ''}
  outgoingLight += add * uLit; }
#endif
`
export const TOON = `{ vec3 lt = outgoingLight - totalEmissiveRadiance; vec3 alb = max(diffuseColor.rgb, vec3(.01)); float la = dot(alb, vec3(.3, .59, .11)), lf = dot(lt, vec3(.3, .59, .11)) / la;
  if (uToon > .01 && lf > .001) { float q = log2(lf) * 1.5, d = bay4(gl_FragCoord.xy) - .5, fq = floor(q + .5 + d * .7) / 1.5, lq = exp2(fq);
    float sh = 1. - smoothstep(.25, .9, lq), hi = smoothstep(1.05, 1.8, lq); vec3 tS = uShT / max(dot(uShT, vec3(.3333)), .01), tH = uHiT / max(dot(uHiT, vec3(.3333)), .01);
    vec3 nl = lt * (lq / lf) * mix(vec3(1.), tS, sh * .85) * mix(vec3(1.), tH, hi * .5); outgoingLight = mix(outgoingLight, nl + totalEmissiveRadiance, uToon); } }
#include <opaque_fragment>`
const NM = `#include <normal_fragment_maps>
 if (uHD > .01) { vec3 wn = normalize(inverseTransformDirection(normal, viewMatrix) - dRN * 9.); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz); }
 { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(dHt), hy = dFdy(dHt); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1); vec3 gr = sign(det) * (hx * r1 + hy * r2); normal = normalize(abs(det) * normal - gr * uBump * .55); }`
const FS = `#include <map_fragment>
 float dHt = .5, dSnow = 0., dSnP = 0., dGl = .1, dPud = 0.; vec3 dRN = vec3(0.);
 { vec3 n = abs(normalize(vDN)); n = n * n * n * n; n /= n.x + n.y + n.z + 1e-4; float dd = 1. - smoothstep(uDF.x, uDF.y, length(vDW + uOrg - cameraPosition));
   vec3 P = floor(vDW * ${PPU}.) / ${PPU}. + .5 / ${PPU}.; vec2 o = vec2(${(1/128).toFixed(6)}), A = P.xz * uDS, B = P.zy * uDS, C = P.xy * uDS;
   // рельеф: светлый край сверху-слева, тень снизу-справа — камешки и сколы выглядят объёмными
   float a0 = texture2D(uDT, A).r, b0 = texture2D(uDT, B).g, c0 = texture2D(uDT, C).g;
   a0 += (a0 - texture2D(uDT, A - o).r) * .85; b0 += (b0 - texture2D(uDT, B + vec2(0., o.y)).g) * .7; c0 += (c0 - texture2D(uDT, C + vec2(0., o.y)).g) * .7;
   float v = a0 * n.y + b0 * n.x + c0 * n.z, k = uDK * dd * .6 * (1. - uHD * .92); dHt = v * k * .25;
   diffuseColor.rgb *= 1. + (v - .5) * k * (2. + n.y * .9);
   // светлое на земле теплее, тёмное холоднее: земля играет цветом, а не только яркостью
   diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.9, .96, 1.1), vec3(1.08, 1.03, .88), clamp(v * 1.6 - .3, 0., 1.)), n.y * k * 1.2);
   // тени облаков плывут по земле ступенями, как в пиксельной картинке
   if (uCO > 0. && vDW.z < uCZ) { vec2 cq = mix(P.xz, vDW.xz, uHD) * .011 + vec2(uT * .006, uT * .0035); float cl = texture2D(uCL, cq).r * .7 + texture2D(uCL, cq * 2.3 + .37).r * .3; cl = mix(floor(smoothstep(.38, .62, cl) * 4.) / 4., smoothstep(.36, .66, cl), uHD); diffuseColor.rgb *= mix(1.05, .7, cl * uCO); } }`
// навесить фактуру на материал мира (персонажей, стекло, свечение и воду не трогаем)
export function detailize(m, k) {
  if (!m || !m.isMeshLambertMaterial || m.userData.dt || m.userData.flash || m.userData.noDetail) return
  if (m.transparent && !m.alphaTest && !m.userData.ground) return
  const ground = m.map?.image?.width >= 512 || m.userData.ground; if (ground) { m.defines = { ...(m.defines || {}), [m.userData.hdKind === 'floor' ? 'HDF' : 'HDG']: 1 } }
  if (m.map && HDON()) { m.map.magFilter = THREE.LinearFilter; m.map.minFilter = THREE.LinearMipmapLinearFilter; m.map.generateMipmaps = true; m.map.needsUpdate = true }
  const K = k ?? (m.side === THREE.DoubleSide || m.alphaTest ? .25 : m.map ? .55 : .6); m.userData.dt = K
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey
  m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); s.uniforms.uDT = U.uDT; s.uniforms.uOrg = U.uOrg; s.uniforms.uDS = U.uDS; s.uniforms.uDF = U.uDF; s.uniforms.uDK = { value: K }; s.uniforms.uT = U.uT; s.uniforms.uCL = U.uCL; s.uniforms.uCO = U.uCO; s.uniforms.uCZ = U.uCZ; s.uniforms.uSW = { value: m.userData.sway || 0 }; s.uniforms.uHP = U.uHP; s.uniforms.uDT2 = U.uDT2; s.uniforms.uWet = U.uWet; s.uniforms.uMoss = U.uMoss; s.uniforms.uSnow = U.uSnow; s.uniforms.uWind = U.uWind; s.uniforms.uBump = U.uBump; s.uniforms.uToon = U.uToon; s.uniforms.uShT = U.uShT; s.uniforms.uHiT = U.uHiT; s.uniforms.uLit = U.uLit; s.uniforms.uRel = U.uRel; s.uniforms.uCau = U.uCau; s.uniforms.uLeaf = U.uLeaf; s.uniforms.uHD = U.uHD; s.uniforms.uHT = U.uHT
    s.vertexShader = 'uniform float uT, uSW, uWind; uniform vec3 uHP, uOrg; varying vec3 vDW, vDN;\n' + s.vertexShader.replace('#include <begin_vertex>', SW).replace('#include <project_vertex>', VS)
    s.fragmentShader = TOON_HEAD + 'uniform sampler2D uDT, uCL, uDT2; uniform highp sampler2DArray uHT; uniform float uHD, uDS, uDK, uT, uCO, uCZ, uWet, uMoss, uSnow, uBump, uRel, uCau, uLeaf, uWind; uniform vec2 uDF; uniform vec3 uOrg; varying vec3 vDW, vDN;\n' + s.fragmentShader.replace('#include <map_fragment>', FS).replace('#include <color_fragment>', CF).replace('#include <emissivemap_fragment>', EM).replace('#include <normal_fragment_maps>', NM).replace('#include <opaque_fragment>', LIT('dGl') + TOON + '\n#ifdef OPAQUE\n if (dPud > .35 && uLit > .01) gl_FragColor.a = .5;\n#endif') }
  m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|hd' + (m.defines?.HDG ? 'g' : m.defines?.HDF ? 'f' : '') + '|dt' + K + '|sw' + (m.userData.sway || 0)
  m.needsUpdate = true
}
// HD включены на обычной графике (и не выключены в адресе ?nohd)
export const TEX_PX = (() => { try { return localStorage.getItem('valor:tex') === 'px' || /nohd/.test(location.search) } catch { return false } })()
export const HDON = () => U.uLit.value > .5 && !TEX_PX
// смягчить нарисованную землю под HD: пиксельная крупка уходит, цвет места и границы остаются (два прохода размытия рамкой)
export function soften(c, r = 1) { if (!HDON() || !c?.getContext) return c; const w = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true }), im = g.getImageData(0, 0, w, h), A = im.data, B = new Uint8ClampedArray(A.length), n = 2 * r + 1
  for (let pass = 0; pass < 2; pass++) { const [S, D] = pass ? [B, A] : [A, B], hor = !pass
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let R = 0, G = 0, Bl = 0, Al = 0; for (let k = -r; k <= r; k++) { const xx = hor ? Math.min(w - 1, Math.max(0, x + k)) : x, yy = hor ? y : Math.min(h - 1, Math.max(0, y + k)), i = (yy * w + xx) * 4; R += S[i]; G += S[i + 1]; Bl += S[i + 2]; Al += S[i + 3] } const o = (y * w + x) * 4; D[o] = R / n; D[o + 1] = G / n; D[o + 2] = Bl / n; D[o + 3] = Al / n } }
  g.putImageData(im, 0, 0); return c }
// HD-фактуры грузятся один раз, пока игра уже идёт; до загрузки мир просто без них
let hdLoad = null
export function loadHD(url, aniso = 8) { if (hdLoad) return hdLoad; hdLoad = new Promise(ok => { const im = new Image(); im.onload = () => { try { const w = im.width, h = im.height, L = Math.round(h / w), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = new Uint8Array(g.getImageData(0, 0, w, h).data.buffer)
  const t = new THREE.DataArrayTexture(d, w, w, L); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; U.uHT.value = t; ok(t) } catch (e) { console.warn('HD', e); ok(null) } }; im.onerror = () => ok(null); im.src = url }); return hdLoad }
export function detailAll(root, aniso) { U.uDT.value = detailTex(aniso); U.uDT2.value = detailTex2(aniso); U.uCL.value = cloudTex(); root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) detailize(m) }) }

// Вода помечается в трафарете (бит 2): обработка кадра рисует в ней отражения того, что стоит на берегу
export function markWater(m) { Object.assign(m, { stencilWrite: true, stencilRef: 2, stencilWriteMask: 2, stencilFuncMask: 2, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }); return m }
// сетка солнечных бликов на мелководье (её рисует сама вода, дно под ней плоское)
export const CAUSTIC = `float cauF(vec2 p, float t) { vec2 i0 = p; float cc = 1., ci = .005; for (int k = 0; k < 4; k++) { float tk = t * (1. - 3.5 / float(k + 1)); i0 = p + vec2(cos(tk - i0.x) + sin(tk + i0.y), sin(tk - i0.y) + cos(tk + i0.x)); cc += 1. / length(vec2(p.x / (sin(i0.x + tk) / ci), p.y / (cos(i0.y + tk) / ci))); } cc = 1.17 - pow(cc / 4., 1.4); return clamp(pow(abs(cc), 8.), 0., 1.5); }`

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
const U = { uDT: { value: null }, uDS: { value: PPU / N }, uDF: { value: new THREE.Vector2(44, 92) }, uT: { value: 0 }, uCL: { value: null }, uCO: { value: 0 }, uCZ: { value: 1e9 }, uHP: { value: new THREE.Vector3(0, -99, 0) } }
export const DETAIL = U

const VS = `#include <project_vertex>
 { vec4 dW = vec4(transformed, 1.);
 #ifdef USE_INSTANCING
 dW = instanceMatrix * dW;
 #endif
 dW = modelMatrix * dW; vDW = dW.xyz; vec3 dN = objectNormal;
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
 vec3 w0 = (modelMatrix * vec4(ip, 1.)).xyz; float hg = clamp(position.y + .5, 0., 2.), ph = uT * 1.6 + w0.x * .37 + w0.z * .29, sw = (sin(ph) + sin(ph * 2.3 + 1.7) * .35) * uSW * hg; transformed.x += sw; transformed.z += sw * .45;
 // трава и кусты расступаются перед героем
 vec4 wv = vec4(transformed, 1.);
 #ifdef USE_INSTANCING
 wv = instanceMatrix * wv;
 #endif
 wv = modelMatrix * wv; vec2 dd = wv.xz - uHP.xz; float dl = length(dd), pk = smoothstep(1.5, .2, dl) * hg * uSW * 9. * (1. - smoothstep(.5, 1.4, wv.y)); vec2 pd = dl > .001 ? dd / dl : vec2(0.); transformed.x += pd.x * pk * .55; transformed.z += pd.y * pk * .55; transformed.y -= pk * .18; }`
const FS = `#include <map_fragment>
 { vec3 n = abs(normalize(vDN)); n = n * n * n * n; n /= n.x + n.y + n.z + 1e-4; float dd = 1. - smoothstep(uDF.x, uDF.y, length(vDW - cameraPosition));
   vec3 P = floor(vDW * ${PPU}.) / ${PPU}. + .5 / ${PPU}.; vec2 o = vec2(${(1/128).toFixed(6)}), A = P.xz * uDS, B = P.zy * uDS, C = P.xy * uDS;
   // рельеф: светлый край сверху-слева, тень снизу-справа — камешки и сколы выглядят объёмными
   float a0 = texture2D(uDT, A).r, b0 = texture2D(uDT, B).g, c0 = texture2D(uDT, C).g;
   a0 += (a0 - texture2D(uDT, A - o).r) * .85; b0 += (b0 - texture2D(uDT, B + vec2(0., o.y)).g) * .7; c0 += (c0 - texture2D(uDT, C + vec2(0., o.y)).g) * .7;
   float v = a0 * n.y + b0 * n.x + c0 * n.z, k = uDK * dd;
   diffuseColor.rgb *= 1. + (v - .5) * k * (2. + n.y * .9);
   // светлое на земле теплее, тёмное холоднее: земля играет цветом, а не только яркостью
   diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.9, .96, 1.1), vec3(1.08, 1.03, .88), clamp(v * 1.6 - .3, 0., 1.)), n.y * k * 1.2);
   // тени облаков плывут по земле ступенями, как в пиксельной картинке
   if (uCO > 0. && vDW.z < uCZ) { vec2 cq = P.xz * .011 + vec2(uT * .006, uT * .0035); float cl = texture2D(uCL, cq).r * .7 + texture2D(uCL, cq * 2.3 + .37).r * .3; cl = floor(smoothstep(.38, .62, cl) * 4.) / 4.; diffuseColor.rgb *= mix(1.05, .7, cl * uCO); } }`
// навесить фактуру на материал мира (персонажей, стекло, свечение и воду не трогаем)
export function detailize(m, k) {
  if (!m || !m.isMeshLambertMaterial || m.userData.dt || m.userData.flash || m.userData.noDetail) return
  if (m.transparent && !m.alphaTest) return
  const K = k ?? (m.side === THREE.DoubleSide || m.alphaTest ? .25 : m.map ? .55 : .6); m.userData.dt = K
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey
  m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); s.uniforms.uDT = U.uDT; s.uniforms.uDS = U.uDS; s.uniforms.uDF = U.uDF; s.uniforms.uDK = { value: K }; s.uniforms.uT = U.uT; s.uniforms.uCL = U.uCL; s.uniforms.uCO = U.uCO; s.uniforms.uCZ = U.uCZ; s.uniforms.uSW = { value: m.userData.sway || 0 }; s.uniforms.uHP = U.uHP
    s.vertexShader = 'uniform float uT, uSW; uniform vec3 uHP; varying vec3 vDW, vDN;\n' + s.vertexShader.replace('#include <begin_vertex>', SW).replace('#include <project_vertex>', VS)
    s.fragmentShader = 'uniform sampler2D uDT, uCL; uniform float uDS, uDK, uT, uCO, uCZ; uniform vec2 uDF; varying vec3 vDW, vDN;\n' + s.fragmentShader.replace('#include <map_fragment>', FS) }
  m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|dt' + K + '|sw' + (m.userData.sway || 0)
  m.needsUpdate = true
}
export function detailAll(root, aniso) { U.uDT.value = detailTex(aniso); U.uCL.value = cloudTex(); root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) detailize(m) }) }

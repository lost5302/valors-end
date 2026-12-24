// Острова издалека и то, что болтается на воде: каждый силуэт узнаётся с палубы.
import * as THREE from 'three'
import { bricks } from './ship.js'
import { foam } from './water.js'
import { ISLES } from './isledata.js'
import { FAR } from './faraway_data.js'
import { PEAK } from './peaks.js'
import { TH } from './islebuild.js'
const { sin, cos, PI, min, max, abs, sqrt } = Math
// Дальний вид снят с настоящих островов: tools/bake_far.py складывает их крупные части в faraway_data.js. Остров вдали и вблизи один и тот же.
const read = q => Uint8Array.from(atob(q), c => c.charCodeAt(0))
export function makeFar(id, lit) {
  const g = new THREE.Group(), D = ISLES[id], T = TH[D.th], R = D.rx, B = bricks(5), { b } = B, up = {}, d = read(FAR[id] || ''), v = new DataView(d.buffer), H = n => '#' + n.toString(16).padStart(6, '0')
  if (!T.plank) for (const [k, y, L] of [[1, -.1, T.beach], [.86, .1, T.mid], [.66, .24, T.high]]) for (let i = 0; i < 9; i++) { const z = (i - 4) / 4.5 * D.rz * k, w = sqrt(max(0, 1 - ((i - 4) / 4.5) ** 2)) * R * k * 2; b(0, y, z, w, 1.2, D.rz * k * .225, B.pick(L)) }
  for (let i = 0; i + 14 <= d.length; i += 14) b(v.getInt16(i) / 20, v.getInt16(i + 2) / 20, v.getInt16(i + 4) / 20, d[i + 6] / 5, d[i + 7] / 5, d[i + 8] / 5, H(d[i + 10] << 16 | d[i + 11] << 8 | d[i + 12]), 0, d[i + 9] / 40, 0, d[i + 13])
  g.add(B.mesh()); { const p = PEAK[id]; if (p?.f) { const Q = bricks(11); p.f(Q); const m = Q.mesh(); m.position.set(p.at[0], .62, p.at[1]); g.add(m) } } up.smoke = PEAK[id]?.smoke || null
  let turn = null; if (id === 'mayak' && lit) { const beam = new THREE.Group(); for (const s of [0, PI]) { const m = new THREE.Mesh(new THREE.ConeGeometry(16, 260, 4, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); m.rotation.z = PI / 2; m.position.x = 130; const w = new THREE.Group(); w.rotation.y = s; w.add(m); beam.add(w) } beam.position.set(LAMP[0], LAMP[1], LAMP[2]); g.add(beam); turn = beam }
  { const n = 26, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(R * .3, 1.2), new THREE.MeshBasicMaterial({ color: '#eefaff', transparent: true, opacity: .5, depthWrite: false }), n), o = new THREE.Object3D(); m.frustumCulled = false; g.add(m); up.f = t => { if (turn) turn.rotation.y = t * .5; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, k = (t * .16 + (i % 5) / 5) % 1, e = 1.12 - k * .08; o.position.set(cos(a) * R * e, .4, sin(a) * D.rz * e); o.rotation.set(-PI / 2, 0, -a + PI / 2); o.scale.setScalar(sin(k * PI)); o.updateMatrix(); m.setMatrixAt(i, o.matrix) } m.instanceMatrix.needsUpdate = true } }
  return { g, up }
}
const LAMP = [3, 14, -8]
// ─── Находки на воде ───
export const FLOAT = {
  crate(B) { B.b(0, 0, 0, 1.7, 1.5, 1.7, '#8a6a44'); for (const y of [-.6, .6]) B.b(0, y, 0, 1.8, .2, 1.8, '#6a4e30'); B.b(0, 0, .88, .3, 1.3, .06, '#6a4e30') }, tag(B) { FLOAT.crate(B); B.b(0, .86, 0, 1, .06, 1, '#c89a3a'); B.b(.2, .9, 0, .5, .06, .2, '#2a2a34') }, barrel(B) { B.b(0, .1, 0, 1.2, 1.7, 1.2, '#6a3a2a'); for (const y of [-.4, .7]) B.b(0, y, 0, 1.34, .16, 1.34, '#2a2a30') }, bottle(B) { B.b(0, .1, 0, .5, 1, .5, '#4fb98a', .5, 0, .3, 1); B.b(.1, .75, .2, .24, .5, .24, '#8ae8b8', .5, 0, .3, 1) },
  chest(B) { B.b(0, 0, 0, 1.9, 1, 1.2, '#5a3a24'); B.b(0, .7, 0, 1.9, .5, 1.2, '#6a4630'); for (const s of [-.7, .7]) B.b(s, .2, 0, .2, 1.6, 1.3, '#d8a83a'); B.b(0, .4, .64, .3, .4, .1, '#ffe08a', 0, 0, 0, 1) }, cloth(B) { B.b(0, 0, 0, 2.4, .5, 1.4, '#eadfc4', .1, 0, .1); B.b(.3, .3, .2, 1.4, .4, 1, '#d8ccb0', 0, .4) },
  wreck(B) { const { b, line, r, pick } = B; for (let i = 0; i < 9; i++) { const z = -6 + i * 1.5; for (const s of [-1, 1]) if (r() < .85) line([s * .4, -.6, z], [s * 2.6, 2 + r(), z], .34, pick(['#4a3a2e', '#5a4636'])); if (r() < .7) b(-2, .6, z, .3, .5, 1.6, '#6a5040') } line([0, 0, 1], [3, 9, 0], .5, '#4a3a2e'); b(2, 6, .4, 3.4, 3, .1, '#b8b0a0', 0, 0, .3); for (let i = 0; i < 4; i++) b((r() - .5) * 5, .4, (r() - .5) * 9, 1, 1, 1, pick(['#8a6a44', '#6a4a30']), r(), r()) },
  star(B) { for (let i = 0; i < 4; i++) B.b(0, .7, 0, .5, 2.4, .5, i % 2 ? '#fff4b0' : '#ffd86a', 0, 0, i * PI / 4, 1); B.b(0, .7, 0, 1, 1, 1, '#ffffff', .4, .4, .4, 1) }, pot(B) { for (const s of [-1, 1]) { B.b(0, 0, 0, 1.4, 1, 1.4, '#d8a83a'); B.b(s * .3, .8, s * .2, .5, 1.6, .5, '#e8604a'); B.b(s * .3, 1.7, s * .2, .34, .3, .34, '#ffffff', 0, 0, 0, 1) } },
  raft(B) { const { b } = B; for (let i = 0; i < 5; i++) b(-1.6 + i * .8, 0, 0, .7, .5, 4, i % 2 ? '#7a5638' : '#8a6444'); b(0, 1.6, -1, .16, 3.2, .16, '#4a3426'); b(.6, 2.4, -1, 1.2, 1, .06, '#eadfc4') },
}
export function makeFloat(k) { const B = bricks(k.length * 13 + 5); FLOAT[k](B); const g = new THREE.Group(); g.add(B.mesh()); return g }
// ─── Воронка ─── диск бегущей пены со спуском к середине
export function makeSwirl(R = 26, open = 0) {
  const geo = new THREE.PlaneGeometry(2, 2, 40, 40), u = { uT: { value: 0 }, uF: { value: foam() }, uO: { value: open }, uR: { value: R } }, m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10, uniforms: u, vertexShader: 'uniform float uO,uR;varying vec2 q;void main(){q=position.xy;float d=length(q);float y=.7+(1.-d)*.5;vec4 w=modelMatrix*vec4(q.x*uR,y,q.y*uR,1.);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform float uT,uO;uniform sampler2D uF;varying vec2 q;void main(){float d=length(q);if(d>1.)discard;float a=atan(q.y,q.x)+uT*(.7+1.6*(1.-d))+3./(d+.16);vec2 p=vec2(a*.95493,d*2.-uT*.1);float f=texture2D(uF,p).r*.7+texture2D(uF,p*2.1+.3).r*.5;float k=step(.82-.22*(1.-d),f);float s=smoothstep(.55,.95,sin(a*3.+d*5.)*.5+.5)*smoothstep(.12,.4,d);vec3 c=mix(vec3(.0,.03,.06),vec3(.03,.22,.28),d*d);c=mix(c,vec3(.55,.85,.88),max(k*.6,s*(.35+.5*f)));c=mix(c,vec3(.0,.01,.02),smoothstep(.46,.2,d)*(.6+.4*uO));c+=uO*vec3(.05,.7,.55)*smoothstep(.1,.0,abs(d-.4))*.35;float al=smoothstep(1.,.72,d)*clamp(k*.8+1.3*(1.-d)*(.35+.65*uO)+.1,0.,1.);gl_FragColor=vec4(c,al);}' })); m.frustumCulled = false; m.renderOrder = 1; return { m, u }
}
void abs; void min

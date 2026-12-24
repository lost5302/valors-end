// Подсветка цели: когда герой подошёл близко, у нужного человека, двери или места загорается мягкий круг света.
// Издалека только стрелка и метры на листке: дорогу игрок ищет сам.
import * as THREE from 'three'
import { S } from '../store.js'
import * as TK from './tasks.js'
const { min, max, hypot, sin, atan2, PI } = Math
export const FAR = 11, NEAR = 7 // с FAR метров свет начинает проступать, с NEAR горит полностью
export const els = { arrow: null, dist: null } // стрелка и метры на листке: пишем прямо в разметку, без перерисовки
let G = null, scene = null, root = null, beam = null, ring = null, aim = null, W0 = null, tk = null, tAim = 0, tDom = 0, k = 0
export const target = () => aim
export const lit = () => (root?.visible ? k : 0)
export function init(g, sc) {
  G = g; scene = sc; root = new THREE.Group(); root.visible = false; scene.add(root)
  const bg = new THREE.CylinderGeometry(.6, .75, 3.4, 20, 1, true); bg.translate(0, 1.7, 0)
  beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Color('#ffd070') } }, vertexShader: 'varying vec2 v;varying float r;void main(){v=uv;vec3 n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);r=abs(dot(n,normalize(p.xyz)));gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 v;varying float r;uniform float t,k;uniform vec3 c;void main(){float a=pow(1.-v.y,2.2)*smoothstep(0.,.9,r)*(.8+.2*sin(t*2.+v.y*9.));gl_FragColor=vec4(c*a*k*1.5,min(1.,a*k*1.3));}' })); beam.frustumCulled = false; root.add(beam)
  const rg = new THREE.RingGeometry(.62, .78, 32); rg.rotateX(-PI / 2); ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); root.add(ring)
}
export function reset() { aim = null; tk = null; tAim = 0; k = 0 }
export function tick(dt, T) {
  if (!root) return; const h = G.hero, W = G.W; if (root.parent !== scene) scene.add(root); const ok = !!h && !!W && S.screen === 'game' && !S.battle && !S.cine && !S.dead && !S.build && !S.swim && !S.fish && !G.sea && S.loc !== 'dungeon' && S.loc !== 'sea_deck' && !S.loc.startsWith('vil_') && S.loc !== 'in_arena'
  if (W !== W0) { W0 = W; reset() } if (!ok) { root.visible = false; return }
  if ((tAim -= dt) < 0) { tAim = .5; tk = TK.list(h, S.loc)[0] || null; const a = tk && TK.aim(h, W, S.loc, tk, G.pos, G.mobs); if (a && aim && hypot(a.x - aim.x, a.z - aim.z) > 2.5) k = 0; aim = a || null }
  const px = G.pos.x, pz = G.pos.z, d = aim ? hypot(aim.x - px, aim.z - pz) : 0
  if ((tDom -= dt) < 0) { tDom = .1; const a = els.arrow, e = els.dist; if (a) { a.style.opacity = aim ? 1 : .25; if (aim && d > 1.6) a.style.transform = `rotate(${atan2(aim.x - px, -(aim.z - pz))}rad)` } const t = !aim ? '' : d < 2.2 ? 'рядом' : Math.round(d) + ' м'; if (e && e.textContent !== t) e.textContent = t }
  const want = aim ? max(0, min(1, (FAR - d) / (FAR - NEAR))) : 0; k += (want - k) * min(1, dt * 4); root.visible = !!aim && k > .02; if (!root.visible) return
  const col = tk?.full ? '#7ff0c0' : tk?.ev.startsWith('kill:') && !aim.door ? '#ff9a6a' : '#ffd070'; beam.position.set(aim.x, 0, aim.z); beam.material.uniforms.t.value = T; beam.material.uniforms.k.value = k * .8; beam.material.uniforms.c.value.set(col)
  ring.material.color.set(col); ring.position.set(aim.x, .06, aim.z); ring.scale.setScalar(1 + sin(T * 2.6) * .1); ring.material.opacity = .7 * k
}

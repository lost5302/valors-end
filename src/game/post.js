// Обработка кадра: мрачная цветокоррекция, тени в углах и щелях, лёгкая виньетка и зерно. Пиксели остаются пикселями.
import * as THREE from 'three'
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}'
const FS = `
uniform sampler2D t;uniform sampler2D z;uniform vec2 px;uniform float time,ao,near,far,warm,mood;uniform vec3 fog;varying vec2 u;
float D(vec2 p){float d=texture2D(z,p).x*2.-1.;return 2.*near*far/(far+near-d*(far-near));}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
 vec3 c=texture2D(t,u).rgb;
 #ifdef AO
 float d=D(u),o=0.;if(d<far*.9){float r=clamp(26./d,.5,2.2);for(int i=0;i<8;i++){float a=float(i)*.7854+h(floor(u/px))*.6;vec2 q=vec2(cos(a),sin(a))*px*(i<4?3.:6.5)*r;float e=d-D(u+q);o+=smoothstep(.06,.5,e)*(1.-smoothstep(1.1,2.6,e));}c*=1.-ao*min(1.,o/5.);}
 #endif
 float l=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(l),c,mix(1.,.6,mood));
 vec3 cool=vec3(.86,.97,1.1),hot=vec3(1.07,1.,.88);c*=mix(vec3(1.),mix(cool,hot,smoothstep(.03,.42,l)),mood);
 c*=mix(1.08,1.2,mood);c=max(c-.0035*mood,0.);c=(c*(2.35*c+.12))/(c*(2.2*c+.58)+.11);
 vec2 v=u-.5;c*=1.-mood*smoothstep(.32,.95,length(v*vec2(1.05,1.15)))*.62;
 c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
 c+=(h(floor(u/px)+fract(time)*91.7)-.5)*.022*mood;
 gl_FragColor=vec4(c,1.);
}`
export class Post {
  constructor() { this.rt = null; this.on = true; this.ao = true; const m = this.m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, defines: { AO: 1 }, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, z: { value: null }, px: { value: new THREE.Vector2() }, time: { value: 0 }, ao: { value: .62 }, near: { value: 1 }, far: { value: 120 }, warm: { value: 0 }, mood: { value: 1 }, fog: { value: new THREE.Color() } } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const q = new THREE.Mesh(g, m); q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(q); this.c = new THREE.Camera() }
  size(w, h) { if (this.rt?.width === w && this.rt.height === h) return; this.rt?.depthTexture.dispose(); this.rt?.dispose(); const z = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type); z.format = THREE.DepthStencilFormat; this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: true, depthTexture: z, generateMipmaps: false }); const n = this.m.uniforms; n.t.value = this.rt.texture; n.z.value = z; n.px.value.set(1 / w, 1 / h) }
  level(ao) { if (this.ao === ao) return; this.ao = ao; if (ao) this.m.defines.AO = 1; else delete this.m.defines.AO; this.m.needsUpdate = true }
  render(ren, scene, cam, time) { const b = ren.domElement; this.size(b.width, b.height); const n = this.m.uniforms; n.time.value = time % 10; n.near.value = cam.near; n.far.value = cam.far; ren.setRenderTarget(this.rt); ren.clear(); ren.render(scene, cam); ren.setRenderTarget(null); ren.render(this.s, this.c) }
}

// Обработка кадра: мягкое свечение огней и чар, свет по верхней кромке фигур, мрачная цветокоррекция, тени в углах и щелях, лёгкая виньетка и зерно. Пиксели остаются пикселями.
import * as THREE from 'three'
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}'
const FS = `
uniform sampler2D t;uniform sampler2D gl;uniform float glow;uniform sampler2D z;uniform vec2 px;uniform float time,ao,near,far,warm,mood,dr;uniform vec3 fog;varying vec2 u;
float D(vec2 p){float d=texture2D(z,p).x*2.-1.;return 2.*near*far/(far+near-d*(far-near));}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
 vec3 c=texture2D(t,u).rgb;
 if(dr>.01){vec2 w=u+vec2(sin(u.y*7.+time*1.9),cos(u.x*6.+time*1.4))*.0045*dr;vec2 o=vec2(sin(time*.83),cos(time*.61))*.011*dr;c=mix(texture2D(t,w).rgb,texture2D(t,w+o).rgb,.42*min(dr,1.));c=mix(c,c*vec3(1.08,.98,.88),.5*min(dr,1.));}
 #ifdef AO
 float d=D(u),o=0.;if(d<far*.9){float r=clamp(26./d,.5,2.2);for(int i=0;i<8;i++){float a=float(i)*.7854+h(floor(u/px))*.6;vec2 q=vec2(cos(a),sin(a))*px*(i<4?3.:6.5)*r;float e=d-D(u+q);o+=smoothstep(.06,.5,e)*(1.-smoothstep(1.1,2.6,e));}c*=1.-ao*min(1.,o/5.);
  float up=D(u+vec2(0.,px.y*1.5))-d,dn=d-D(u-vec2(0.,px.y*1.5));c*=1.+.6*smoothstep(.3,1.4,up)*(1.-smoothstep(30.,60.,d))*(.35+min(1.,dot(c,vec3(.6))*3.))-.16*smoothstep(.5,1.8,dn);}
  // тёмный контур по краю ближнего предмета, как обводка в пиксель-арте
  if(d<far*.8){float e=max(max(D(u+vec2(px.x,0.)),D(u-vec2(px.x,0.))),max(D(u+vec2(0.,px.y)),D(u-vec2(0.,px.y))))-d;c*=1.-.5*smoothstep(.6,1.1,e/max(d*.05,.45))*(1.-smoothstep(45.,90.,d));}
 c+=texture2D(gl,u).rgb*glow;
 #endif
 float l=dot(c,vec3(.2126,.7152,.0722));
 float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(l),c,mix(1.,mix(.62,.98,smoothstep(.4,1.1,sat)),mood));c=max(c,0.);
 vec3 cool=vec3(.86,.97,1.1),hot=vec3(1.07,1.,.88);c*=mix(vec3(1.),mix(cool,hot,smoothstep(.03,.42,l)),mood);
 c*=mix(1.08,1.2,mood);c=max(c-.0035*mood,0.);c=(c*(2.35*c+.12))/(c*(2.2*c+.58)+.11);
 // мягкий тёплый полумрак, как у очага: тени не проваливаются в черноту
 c+=vec3(.034,.024,.012)*(1.-smoothstep(0.,.32,dot(c,vec3(.3,.5,.2))))*mood;
 vec2 v=u-.5;c*=1.-mood*smoothstep(.34,1.,length(v*vec2(1.05,1.15)))*.5;
 c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
 c+=(h(floor(u/px))-.5)*.012*mood;
 gl_FragColor=vec4(c,1.);
}`
// яркое отдельно, в четверть размера, и размываем в две стороны
const BR = 'uniform sampler2D t;uniform vec2 px;varying vec2 u;void main(){vec3 c=vec3(0.);for(int x=0;x<2;x++)for(int y=0;y<2;y++)c+=min(texture2D(t,u+(vec2(float(x),float(y))*2.-1.)*px).rgb,vec3(3.));c*=.25;float m=max(c.r,max(c.g,c.b)),w=max(c.r-c.b,0.)+max(c.b-c.r,0.);gl_FragColor=vec4(c*smoothstep(.62,1.35,m+w*.35),1.);}'
const BL = 'uniform sampler2D t;uniform vec2 px;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb*.2;c+=(texture2D(t,u+px*1.4).rgb+texture2D(t,u-px*1.4).rgb)*.22;c+=(texture2D(t,u+px*3.3).rgb+texture2D(t,u-px*3.3).rgb)*.12;c+=(texture2D(t,u+px*6.2).rgb+texture2D(t,u-px*6.2).rgb)*.06;gl_FragColor=vec4(c,1.);}'
// увеличение до экрана: пиксели остаются чёткими квадратами, но не дрожат и не «ползут» при движении камеры
const UP = 'uniform sampler2D t;uniform vec2 px,sc;varying vec2 u;void main(){vec2 T=u/px,f=fract(T)-.5,r=.5-.5/sc;f=(f-clamp(f,-r,r))*sc+.5;gl_FragColor=texture2D(t,(floor(T)+f)*px);}'
const mat = (f, o) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, ...o })
export class Post {
  constructor() { this.rt = null; this.on = true; this.ao = true; const m = this.m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, defines: { AO: 1 }, depthTest: false, depthWrite: false, uniforms: { gl: { value: null }, glow: { value: .9 }, t: { value: null }, z: { value: null }, px: { value: new THREE.Vector2() }, time: { value: 0 }, ao: { value: .48 }, near: { value: 1 }, far: { value: 120 }, warm: { value: 0 }, mood: { value: 1 }, dr: { value: 0 }, fog: { value: new THREE.Color() } } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const q = new THREE.Mesh(g, m); q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(q); this.c = new THREE.Camera(); this.q = q; this.mb = mat(BR); this.ml = mat(BL); this.mu = mat(UP, { uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, sc: { value: new THREE.Vector2(1, 1) } } }); this.k = 1 }
  size(W, H) { const w = Math.max(1, Math.round(W * this.k)), h = Math.max(1, Math.round(H * this.k)); this.mu.uniforms.sc.value.set(W / w, H / h); if (this.rt?.width === w && this.rt.height === h) return; this.out?.dispose(); this.out = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }); this.mu.uniforms.px.value.set(1 / w, 1 / h); this.rt?.depthTexture.dispose(); this.rt?.dispose(); const z = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type); z.format = THREE.DepthStencilFormat; this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: true, depthTexture: z, generateMipmaps: false }); const n = this.m.uniforms; n.t.value = this.rt.texture; n.z.value = z; n.px.value.set(1 / w, 1 / h)
    this.a?.dispose(); this.b?.dispose(); const gw = Math.max(1, w >> 2), gh = Math.max(1, h >> 2), o = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }; this.a = new THREE.WebGLRenderTarget(gw, gh, o); this.b = new THREE.WebGLRenderTarget(gw, gh, o); this.gx = [1 / gw, 1 / gh]; this.mb.uniforms.px.value.set(1 / w, 1 / h); n.gl.value = this.a.texture }
  pass(ren, m, from, to) { m.uniforms.t.value = from.texture; this.q.material = m; ren.setRenderTarget(to); ren.render(this.s, this.c) }
  halo(ren) { this.pass(ren, this.mb, this.rt, this.a); const p = this.ml.uniforms.px.value; p.set(this.gx[0], 0); this.pass(ren, this.ml, this.a, this.b); p.set(0, this.gx[1]); this.pass(ren, this.ml, this.b, this.a); p.set(this.gx[0] * 2.6, 0); this.pass(ren, this.ml, this.a, this.b); p.set(0, this.gx[1] * 2.6); this.pass(ren, this.ml, this.b, this.a); this.q.material = this.m }
  level(ao) { if (this.ao === ao) return; this.ao = ao; if (ao) this.m.defines.AO = 1; else delete this.m.defines.AO; this.m.needsUpdate = true }
  render(ren, scene, cam, time) { const b = ren.domElement; this.size(b.width, b.height); const n = this.m.uniforms; n.time.value = time % 10; n.near.value = cam.near; n.far.value = cam.far; ren.setRenderTarget(this.rt); ren.clear(); ren.render(scene, cam); n.glow.value = this.ao ? .9 : 0; if (this.ao) this.halo(ren); this.q.material = this.m; ren.setRenderTarget(this.out); ren.render(this.s, this.c); this.pass(ren, this.mu, this.out, null); this.q.material = this.m }
}

// Доска розыска в каждом городе: столбы, козырёк, фонарь и шесть живых плакатов самых опасных героев.
// Плакаты перерисовываются, когда с сервера приходит свежая доска. Пойманных перечёркивает красная печать.
import * as THREE from 'three'
import { portrait } from './sprites.js'
import * as B from './bounty.js'

export const PLACES = { town: [-6.8, 1.4, 0], port: null, garden: null, field: null }
const lam = o => { const m = new THREE.MeshLambertMaterial(o); m.userData.noDetail = 1; return m }
const box = (g, w, h, d, m, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q }

// свободное место у входа в локацию, лицом к тому, кто входит
function spot(W) {
  const [sx, sz] = W.spawn || [0, 0]
  for (let r = 3.2; r < 9; r += .5) for (let a = 0; a < 6.28; a += .35) {
    const x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r; let ok = true
    for (let i = -1.8; i <= 1.8 && ok; i += .45) for (let j = -.6; j <= 1.6 && ok; j += .55) if (W.blocked(x + i, z + j, .3) || W.blocked(x + i, z - j, .3)) ok = false
    if (ok) return [x, z, 0]
  }
  return null
}

export function place(W, loc) {
  if (W.wanted || !(loc in PLACES)) return
  const p = PLACES[loc] || spot(W); if (!p) return
  const [x, z, yaw] = p, g = new THREE.Group(), wood = lam({ color: '#5a3d28' }), dark = lam({ color: '#3a271a' }), iron = lam({ color: '#3b3836' })
  for (const s of [-1.75, 1.75]) { box(g, .24, 3.3, .24, dark, s, 1.65, 0); box(g, .4, .14, .4, iron, s, .07, 0) }
  box(g, 3.7, 2.25, .14, wood, 0, 1.95, -.02); box(g, 3.9, .16, .3, dark, 0, .78, .02); box(g, 3.9, .16, .3, dark, 0, 3.12, .02)
  const roof = box(g, 4.3, .12, .9, dark, 0, 3.62, -.12); roof.rotation.x = -.28; box(g, 4.3, .1, .16, iron, 0, 3.5, .28)
  // плакаты
  const cvs = document.createElement('canvas'); cvs.width = 768; cvs.height = 448; const t = new THREE.CanvasTexture(cvs); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.04), new THREE.MeshBasicMaterial({ map: t })); face.material.userData.noDetail = 1; face.position.set(0, 1.95, .06); g.add(face)
  // фонарь и лужица света
  const lampG = new THREE.Mesh(new THREE.BoxGeometry(.22, .3, .22), new THREE.MeshBasicMaterial({ color: '#ffb658' })); lampG.position.set(1.55, 3.05, .55); g.add(lampG)
  const halo = new THREE.Mesh(new THREE.SphereGeometry(.42, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffaa48', transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.copy(lampG.position); g.add(halo)
  // объявление-лента сверху
  const hd = document.createElement('canvas'); hd.width = 256; hd.height = 40; const q = hd.getContext('2d'); q.fillStyle = '#7a1e1a'; q.fillRect(0, 0, 256, 40); q.fillStyle = '#f2d9a0'; q.font = 'bold 26px serif'; q.textAlign = 'center'; q.fillText('ОХОТА ЗА ГОЛОВАМИ', 128, 29)
  const band = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hd) })); band.material.map.colorSpace = THREE.SRGBColorSpace; band.position.set(0, 3.1, .2); g.add(band)
  g.position.set(x, 0, z); g.rotation.y = yaw; W.group.add(g)
  for (const k of [-1.75, -.9, 0, .9, 1.75]) W.circle?.(x + Math.cos(yaw) * k, z - Math.sin(yaw) * k, .32)
  W.labels?.push({ x, y: 4, z, text: 'Доска розыска', kind: 'door' })
  // куда встать игроку: перед доской
  const fx = x + Math.sin(yaw) * 1.5, fz = z + Math.cos(yaw) * 1.5
  W.wanted = { x: fx, z: fz, cvs, t, drawn: -1 }
  paint(W.wanted, B.cached()); B.board().then(l => paint(W.wanted, l)).catch(() => { })
  let k = 0; W.anim?.push((tt, dt) => { k += dt; halo.material.opacity = .2 + Math.sin(k * 3) * .05 + Math.sin(k * 11) * .02; if (W.wanted.drawn !== B.cached().length + (B.cached()[0]?.b || 0)) paint(W.wanted, B.cached()) })
}

export function paint(o, list) {
  if (!o) return
  const g = o.cvs.getContext('2d'), W = o.cvs.width, H = o.cvs.height; g.imageSmoothingEnabled = false
  g.fillStyle = '#4a3220'; g.fillRect(0, 0, W, H); for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,220,160,.04)'; g.fillRect(0, i * 32, W, 18) }
  const top = (list || []).slice(0, 6); o.drawn = (list || []).length + (list?.[0]?.b || 0)
  const pw = 220, ph = 196, r = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(7)
  for (let i = 0; i < 6; i++) {
    const cx = 34 + (i % 3) * 248, cy = 22 + (i >> 1 ? 1 : 0) * 0 + Math.floor(i / 3) * 212, P = top[i]
    g.save(); g.translate(cx + pw / 2, cy + ph / 2); g.rotate((r() - .5) * .07); g.translate(-pw / 2, -ph / 2)
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(5, 6, pw, ph)
    g.fillStyle = P ? '#e9d3a4' : '#b9a27c'; g.fillRect(0, 0, pw, ph); g.fillStyle = 'rgba(120,80,30,.18)'; for (let k = 0; k < 30; k++) g.fillRect(r() * pw, r() * ph, 2 + r() * 6, 2 + r() * 6)
    g.strokeStyle = '#6b4a2a'; g.lineWidth = 3; g.strokeRect(6, 6, pw - 12, ph - 12)
    g.fillStyle = '#3a2412'; g.textAlign = 'center'; g.font = 'bold 22px serif'; g.fillText('РАЗЫСКИВАЕТСЯ', pw / 2, 30)
    if (P) {
      g.fillStyle = '#c9b48a'; g.fillRect(pw / 2 - 48, 38, 96, 96); try { g.drawImage(portrait(['human', 'elf', 'dwarf', 'orc', 'ash'].includes(P.race) ? P.race : 'human', P.look || undefined), pw / 2 - 48, 38, 96, 96) } catch { }
      g.strokeStyle = '#3a2412'; g.strokeRect(pw / 2 - 48, 38, 96, 96)
      g.font = 'bold 18px serif'; g.fillText(String(P.name).slice(0, 16), pw / 2, 156); g.font = 'bold 20px monospace'; g.fillText('◉ ' + B.fmt(P.b), pw / 2, 180)
      if (P.safe) { g.save(); g.translate(pw / 2, 90); g.rotate(-.35); g.strokeStyle = '#b0201a'; g.fillStyle = 'rgba(176,32,26,.85)'; g.lineWidth = 4; g.strokeRect(-78, -20, 156, 40); g.font = 'bold 26px serif'; g.fillText('ПОЙМАН', 0, 9); g.restore() }
    } else { g.font = 'italic 16px serif'; g.fillStyle = '#5a4128'; g.fillText('место свободно', pw / 2, 100); g.fillText('пока что', pw / 2, 122) }
    g.fillStyle = '#9a8e80'; g.beginPath(); g.arc(pw / 2, 10, 5, 0, 7); g.fill()
    g.restore()
  }
  o.t.needsUpdate = true
}

export const near = (W, p) => !!W?.wanted && Math.hypot(W.wanted.x - p.x, W.wanted.z - p.z) < 2.2

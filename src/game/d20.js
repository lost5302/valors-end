// Настоящий двадцатигранник: грани пронумерованы, противоположные в сумме дают 21.
import * as THREE from 'three'
const CELL = 64
function atlas(bg, ink, edge) {
  const c = document.createElement('canvas'); c.width = CELL * 5; c.height = CELL * 4; const g = c.getContext('2d')
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'
  for (let i = 0; i < 20; i++) {
    const x = (i % 5) * CELL + 32, y = ((i / 5) | 0) * CELL + 32, R = 31
    g.beginPath(); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k * Math.PI * 2) / 3; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R) } g.closePath(); g.strokeStyle = edge; g.lineWidth = 3; g.stroke()
    g.fillStyle = ink; g.font = '700 27px Handjet, sans-serif'; g.fillText(i + 1, x, y + 2); if (i === 5 || i === 8) g.fillRect(x - 6, y + 13, 12, 2)
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}
export function makeD20() {
  const geo = new THREE.IcosahedronGeometry(1, 0), pos = geo.attributes.position, uv = geo.attributes.uv, faces = []
  for (let f = 0; f < 20; f++) {
    const v = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(pos, f * 3 + k)), c = v[0].clone().add(v[1]).add(v[2]).divideScalar(3), n = c.clone().normalize(), up = v[0].clone().sub(c).normalize(), right = up.clone().cross(n)
    faces.push({ n, up, right, v, c, num: 0 })
  }
  let k = 1
  for (const f of faces) if (!f.num) { f.num = k; faces.find(o => o.n.dot(f.n) < -.99).num = 21 - k; k++ }
  // перемешиваем соседство: 1..10 раскиданы шагом, чтобы большие числа не стояли рядом
  const mix = [1, 13, 5, 9, 3, 15, 7, 17, 10, 2]; faces.forEach(f => { const a = f.num <= 10 ? mix[f.num - 1] : 21 - mix[20 - f.num]; f.num = a })
  faces.forEach((f, i) => f.v.forEach((v, j) => { const d = v.clone().sub(f.c), r = f.v[0].distanceTo(f.c), x = (d.dot(f.right) / r) * 31, y = (d.dot(f.up) / r) * 31, cx = ((f.num - 1) % 5) * CELL + 32, cy = (((f.num - 1) / 5) | 0) * CELL + 32; uv.setXY(i * 3 + j, (cx + x) / (CELL * 5), 1 - (cy - y) / (CELL * 4)) }))
  const skins = { me: atlas('#8f2f35', '#fbeeda', '#5d1a22'), foe: atlas('#3a3446', '#e8dff0', '#211c2b'), gold: atlas('#e0a53c', '#3a1d10', '#fff2b0'), bad: atlas('#1c1218', '#ff5a4a', '#ff3b30') }
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: skins.me, flatShading: true }))
  const target = num => { const f = faces.find(q => q.num === num), m = new THREE.Matrix4().makeBasis(f.right, f.up, f.n); return new THREE.Quaternion().setFromRotationMatrix(m).invert() }
  if (new Set(faces.map(f => f.num)).size !== 20) throw new Error("d20: грани пронумерованы неверно")
  return { mesh, skins, target, faces }
}

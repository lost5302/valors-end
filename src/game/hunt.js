// Сторона охотника в мире: след добычи, красная метка над её головой, кнопка «Предъявить розыск».
// И сторона героя: когда его голова дорожает, газета «Вестник Четырёх земель» печатает новый плакат.
import * as THREE from 'three'
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import * as B from './bounty.js'
import * as WB from './wantedboard.js'
import { G, commit } from './engine.js'
import { LAND } from './tasks.js'

let mark = null, markOn = null, tick = 0, bt = 0
function makeMark() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d')
  g.fillStyle = 'rgba(120,14,10,.92)'; g.beginPath(); g.moveTo(64, 62); g.lineTo(44, 40); g.lineTo(6, 40); g.lineTo(6, 4); g.lineTo(122, 4); g.lineTo(122, 40); g.lineTo(84, 40); g.closePath(); g.fill()
  g.strokeStyle = '#ffd88a'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffe9b8'; g.font = 'bold 22px serif'; g.textAlign = 'center'; g.fillText('В РОЗЫСКЕ', 64, 30)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(1.6, .8, 1); s.renderOrder = 999; return s
}
const peerOf = hid => [...G.peers.values()].find(e => e.p?.hid === hid)

export function watch() { // раз в полсекунды, из арены
  const h = G.hero; if (!h || S.screen !== 'game') return
  // доска рядом
  const bd = !S.battle && !S.panel && WB.near(G.W, G.pos); if (!!S.board !== !!bd) set({ board: bd ? 1 : null })
  // заказ
  const q = h.hunt
  if (q && q.until <= Date.now()) { h.hunt = null; toast(`Заказ на ${q.name} истёк. Задаток остался у писаря`, 'warn'); commit() }
  const a = B.active(h), e = a && peerOf(a.hid)
  if (e !== markOn) { if (mark && markOn) markOn.g.remove(mark); markOn = e || null; if (e) { mark ||= makeMark(); mark.position.set(0, 3.1, 0); e.g.add(mark) } }
  if (mark && markOn) { tick += .5; mark.position.y = 3.1 + Math.sin(tick * 2) * .08 }
  let prey = null
  if (a) {
    if (e) { const dx = e.g.position.x - G.pos.x, dz = e.g.position.z - G.pos.z, d = Math.hypot(dx, dz); prey = { name: a.name, here: 1, d: Math.round(d), ang: Math.round(Math.atan2(dz, dx) * 180 / Math.PI / 15) * 15, near: d < 4.2 && !e.p.b && !S.battle && !S.trade, busy: !!e.p.b, end: a.until, b: a.b, r: a.r, safe: !B.HUNT_OK(S.loc) } }
    else prey = { name: a.name, here: 0, end: a.until, b: a.b, r: a.r, loc: LAND[a.loc] || null }
  }
  const was = S.prey; if (JSON.stringify(was) !== JSON.stringify(prey)) set({ prey })
  // своя награда: раз в десять секунд
  if ((bt -= .5) <= 0) { bt = 10; const b = B.mine(h), t = B.titleOf(b), w = (h.wanted ||= {})
    if (b >= 30000 && h.lvl >= B.MIN_LVL && (!w.ann || w.t !== t) && !S.battle && !S.panel && !S.duel) { const first = !w.ann, from = first ? 0 : w.last || 0; w.ann = 1; w.t = t; w.last = b; set({ bountyUp: { from, to: b, title: t, first } }); sfx('crit'); buzz('good'); commit() }
    else if (b > (w.last || 0)) w.last = b }
}
export function confront() { const a = B.active(G.hero), e = a && peerOf(a.hid); if (!e || S.battle) return null; return e.p }

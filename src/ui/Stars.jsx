import React, { useEffect, useRef, useState } from 'react'
import { G, commit } from '../game/engine.js'
import { set, toast } from '../store.js'
import { sfx } from '../sfx.js'
import { icon } from '../game/sprites.js'
import { CLASSES, derive } from '../game/rules.js'
import { byId, HYBRID, attuned } from '../game/skills.js'
import * as T from '../game/stars.js'
import { Gold, Ico } from './bits.jsx'
// Звёздное небо: тянуть пальцем или мышью, колесо и щипок меняют масштаб, касание звезды открывает её описание
const clsName = c => CLASSES[c]?.name || HYBRID[c]?.name || '', COL = Object.fromEntries(T.ART.filter(a => !a.master).map(a => [a.cls, a.col])), SIZE = { small: 6, big: 11, art: 17, key: 18, start: 20 }, colOf = n => COL[n.cls] || n.col || '#cfd8ff'
const halo = {}, glow = c => halo[c] ||= (() => { const q = document.createElement('canvas'); q.width = q.height = 64; const g = q.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, c + 'ff'); r.addColorStop(.25, c + '88'); r.addColorStop(.6, c + '22'); r.addColorStop(1, c + '00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return q })()
const SPAN = 6400, BACK = '#0a0b1c' // сторона неба в мировых единицах
let sky, far, dots
function makeSky() { // туманность рисуем один раз, к краям она гаснет
  if (sky) return; let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }, N = 1024; sky = document.createElement('canvas'); sky.width = sky.height = N; const g = sky.getContext('2d'), b = g.createLinearGradient(0, 0, N, N); b.addColorStop(0, '#080b1e'); b.addColorStop(.5, '#0f1230'); b.addColorStop(1, '#0a0a1c'); g.fillStyle = b; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 90; i++) { const t = i / 90, x = N * t + (r() - .5) * 320, y = 700 - 420 * t + Math.sin(t * 7) * 120 + (r() - .5) * 260, R = 60 + r() * 170, c = ['#2a4a9a', '#5a2f8a', '#1f6a80', '#7a3560', '#334a8a'][(r() * 5) | 0], q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, c + '26'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2) }
  // сотня наложенных градиентов оставляет сетку мелких точек: уменьшаем и растягиваем обратно, туман становится ровным
  g.globalCompositeOperation = 'source-over'; let from = sky; for (const n of [512, 256, 128, 256, 512]) { const q = document.createElement('canvas'); q.width = q.height = n; const z = q.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(from, 0, 0, n, n); from = q } g.drawImage(from, 0, 0, N, N)
  const v = g.createRadialGradient(N / 2, N / 2, N * .3, N / 2, N / 2, N * .5); v.addColorStop(0, BACK + '00'); v.addColorStop(1, BACK); g.fillStyle = v; g.fillRect(0, 0, N, N)
  far = Array.from({ length: 1500 }, () => [(r() - .5) * SPAN * .92, (r() - .5) * SPAN * .92, .15 + r() * .6, ['#ffffff', '#bfd0ff', '#ffe9c0'][(r() * 3) | 0], r() > .95 ? 2 : 1]); dots = Array.from({ length: 150 }, () => [(r() - .5) * 3600, (r() - .5) * 3600, r() * 6, .4 + r() * .8, r() < .12 ? 3 : 2])
}
// Рисунок неба целиком для заданного взгляда q {x, y, z} на холст w × h. Дорогой, поэтому вызывается, только когда карта стоит
function paint(g, q, w, h, k, hh, free) {
  const X = x => (x - q.x) * q.z + w / 2, Y = y => (y - q.y) * q.z + h / 2, L = id => T.lit(hh, id)
  g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = BACK; g.fillRect(0, 0, w, h); g.drawImage(sky, X(-SPAN / 2), Y(-SPAN / 2), SPAN * q.z, SPAN * q.z)
  for (const [x, y, a, c, r] of far) { const sx = X(x), sy = Y(y); if (sx < 0 || sy < 0 || sx > w || sy > h) continue; g.globalAlpha = a; g.fillStyle = c; g.fillRect(sx, sy, r, r) }
  g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter'
  const AT = attuned(hh), open = A => A.hy ? HYBRID[A.cls].pair.every(c => AT.includes(c)) : AT.includes(A.cls)
  for (const A of T.ART) { const R = (A.hy ? 900 : 1100) * q.z, x = X(A.mid[0]), y = Y(A.mid[1]); if (x < -R || y < -R || x > w + R || y > h + R) continue; g.globalAlpha = open(A) ? .2 : .08; g.drawImage(glow(A.col), x - R / 2, y - R / 2, R, R) }
  for (const A of T.ART) { const mine = open(A); for (const [lw, al] of [[46, .035], [24, .05], [9, .07]]) { g.strokeStyle = A.col; g.lineWidth = lw * q.z; g.globalAlpha = al * (mine ? 1.5 : .8); for (const l of A.lines) { g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke() } } }
  { const r = T.R3 * q.z, cx = X(0), cy = Y(0); for (const [lw, al] of [[60, .03], [26, .045], [8, .07]]) { g.strokeStyle = T.COMET; g.globalAlpha = al; g.lineWidth = lw * q.z; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke() }
    const fs = Math.max(18, 34 * q.z); g.globalAlpha = .7; g.font = `700 ${fs}px Handjet, sans-serif`; g.textAlign = 'center'; g.fillStyle = T.COMET; for (const a of [-90, 90]) { const t = a * Math.PI / 180, x = cx + Math.cos(t) * (r + 290 * q.z), y = cy + Math.sin(t) * (r + 290 * q.z); if (x > -200 && x < w + 200 && y > -50 && y < h + 50) g.fillText('Пояс комет', x, y) } }
  for (const [a0, b0] of T.EDGES) { const a = T.NODES.get(a0), b = T.NODES.get(b0), ax = X(a.x), ay = Y(a.y), bx = X(b.x), by = Y(b.y); if (Math.max(ax, bx) < -20 || Math.min(ax, bx) > w + 20 || Math.max(ay, by) < -20 || Math.min(ay, by) > h + 20) continue; const la = L(a0), lb = L(b0), on = la && lb; g.strokeStyle = on ? colOf(a) : '#8fa4e0'; g.globalAlpha = on ? .95 : la || lb ? .42 : .2; g.lineWidth = (on ? 2.6 : 1.3) * Math.max(.7, q.z); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); if (on) { g.globalAlpha = .18; g.lineWidth = 9 * q.z; g.stroke() } }
  for (const n of T.NODES.values()) {
    const x = X(n.x), y = Y(n.y); if (x < -60 || x > w + 60 || y < -60 || y > h + 60) continue; const on = L(n.id), can = !on && free && T.open(hh, n.id), no = T.foreign(hh, n), col = colOf(n), R = SIZE[n.kind] * q.z, dim = no ? .25 : 1
    g.globalCompositeOperation = 'lighter'; const hs = R * (on ? 6.5 : can ? 5 : n.kind === 'small' ? 3 : 4); g.globalAlpha = (on ? .95 : can ? .55 : .26) * dim; g.drawImage(glow(on ? col : can ? '#ffe9a0' : '#8fa4e0'), x - hs / 2, y - hs / 2, hs, hs)
    if (on || n.kind === 'key') { g.globalAlpha = (on ? .8 : .22) * dim; g.fillStyle = on ? '#fff' : '#bfd0ff'; const f = R * (on ? 2.3 : 1.7); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? R * .24 : f; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) } g.fill() }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = dim
    if (n.kind === 'art' || n.kind === 'start') { g.fillStyle = on ? '#2a2348' : '#12142c'; g.strokeStyle = on ? col : can ? '#ffe9a0' : '#5a6698'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.stroke(); const im = icon(n.kind === 'start' ? CLASSES[n.cls].weapon : byId[n.cls][n.skill].ico, 1), e = R * 1.3; g.imageSmoothingEnabled = false; g.globalAlpha = dim * (on || can ? 1 : .6); g.drawImage(im, x - e / 2, y - e / 2, e, e); g.imageSmoothingEnabled = true }
    else { g.fillStyle = on ? '#ffffff' : can ? '#fff2c8' : '#8f9fd0'; g.beginPath(); if (n.kind === 'key') { g.moveTo(x, y - R); g.lineTo(x + R * .8, y); g.lineTo(x, y + R); g.lineTo(x - R * .8, y); g.closePath() } else g.arc(x, y, R * (on ? .62 : .5), 0, 7); g.fill(); if (n.kind !== 'small') { g.strokeStyle = on ? col : can ? '#ffe9a0' : '#7f90c8'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke() } }
    if (q.z > .85 && n.kind !== 'small' || n.kind === 'art' && q.z > .6) { g.font = `600 ${n.kind === 'art' ? 15 : 13}px Handjet, sans-serif`; g.textAlign = 'center'; g.globalAlpha = (on ? 1 : .72) * dim; g.lineWidth = 4; g.strokeStyle = '#070916cc'; g.strokeText(n.name, x, y + R + 16); g.fillStyle = on ? '#fff6d8' : '#cdd6f8'; g.fillText(n.name, x, y + R + 16) }
  }
  for (const A of T.ART) { const fs = Math.max(18, 34 * q.z); g.globalAlpha = A.cls === hh.cls ? .95 : open(A) ? .8 : .45; g.font = `700 ${fs}px Handjet, sans-serif`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#070916aa'; const x = X(A.label[0]), y = Y(A.label[1]); const nm = A.master ? A.name : clsName(A.cls); g.strokeText(nm, x, y); g.fillStyle = A.col; g.fillText(nm, x, y); if (q.z > .45) { g.font = `500 ${fs * .55}px Handjet, sans-serif`; g.fillStyle = '#dfe6ff'; g.fillText('Созвездие: ' + A.title + (A.hy ? ` · ${HYBRID[A.cls].pair.map(c => CLASSES[c].name).join(' + ')}` : ''), x, y + fs * .7) } }
}
export default function Stars({ h }) {
  const cv = useRef(), V = useRef(null), [sel, setSel] = useState(null), hero = useRef(h), pickd = useRef(null), boom = useRef([]), [ask, setAsk] = useState(false); hero.current = h; pickd.current = sel
  const close = () => set({ panel: null }), free = T.left(h), n = sel && T.NODES.get(sel)
  // Карта из трёх слоёв, как у карт городов. «Обзор» и «чёткий кадр» — готовые картинки: при движении их двигает видеокарта,
  // сам рисунок не пересчитывается. Чёткий кадр обновляем, когда карта остановилась. Сверху тонкий слой с мерцанием.
  useEffect(() => {
    makeSky(); const c = cv.current, S0 = T.NODES.get(T.home(h.cls)), pts = new Map(), small = matchMedia('(pointer: coarse)').matches; let live = [], key = '', fresh0 = null, flow = [], comets = [], still = 0, lastL = 0, last = 0, raf, W, H, dpr, moved = 0, pinch = 0, hover = null, vx = 0, vy = 0, vt = 0, gs = 1
    const layer = n => { const e = document.createElement('canvas'); e.className = n; c.append(e); return { e, g: e.getContext('2d'), x: 0, y: 0, z: 1, w: 0, h: 0, sig: '' } }, over = layer('over'); let sharp = layer('sharp'), spare = layer('sharp'); const top = layer('glint'); spare.e.style.visibility = 'hidden'
    const fit = (L, w, h2, k) => { const pw = Math.round(w * k), ph = Math.round(h2 * k); if (L.e.width !== pw || L.e.height !== ph) { L.e.width = pw; L.e.height = ph } if (L.w !== w || L.h !== h2) { L.w = w; L.h = h2; Object.assign(L.e.style, { width: w + 'px', height: h2 + 'px', marginLeft: -w / 2 + 'px', marginTop: -h2 / 2 + 'px' }) } }
    const put = L => { L.e.style.transform = `translate3d(${(L.x - v.x) * v.z}px,${(L.y - v.y) * v.z}px,0) scale(${v.z / L.z})` }
    const size = () => { W = c.clientWidth; H = c.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); sharp.sig = ''; still = 0; fit(top, W, H, Math.min(1.5, dpr)) }
    const OV = small ? 1536 : 2048; fit(over, OV, OV, 1); over.z = OV / SPAN
    const a = T.angle(T.ORDER.indexOf(h.cls)), z0 = Math.max(.42, Math.min(.95, Math.min(c.clientWidth / 760, c.clientHeight / 900))), v = V.current = { x: S0.x * .6, y: S0.y * .6, z: z0 * .55, tx: Math.cos(a) * 640, ty: Math.sin(a) * 640, tz: z0, anc: null }; size()
    const lim = q => Math.max(-2350, Math.min(2350, q)), toW = (x, y) => [(x - W / 2) / v.z + v.x, (y - H / 2) / v.z + v.y], at = (x, y, R = 24) => { const [X, Y] = toW(x, y); let b = null, d = R / v.z; for (const q of T.NODES.values()) { const e = Math.hypot(q.x - X, q.y - Y) - SIZE[q.kind] * .6; if (e < d) { d = e; b = q } } return b }
    const pos = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
    // масштаб вокруг точки под пальцем или курсором; soft — плавно доезжает
    const zoom = (k, x, y, soft) => { const [X, Y] = toW(x, y); v.tz = Math.max(.11, Math.min(1.9, v.tz * k)); v.anc = [x, y, X, Y]; if (!soft) { v.z = v.tz; pin() } }, pin = () => { const [x, y, X, Y] = v.anc; v.x = v.tx = X - (x - W / 2) / v.z; v.y = v.ty = Y - (y - H / 2) / v.z }
    const down = e => { try { c.setPointerCapture(e.pointerId) } catch { } pts.set(e.pointerId, pos(e)); moved = pts.size > 1 ? 99 : 0; pinch = vx = vy = 0; v.anc = null; v.tx = v.x; v.ty = v.y; v.tz = v.z; vt = performance.now() }
    const move = e => {
      const p = pos(e), o = pts.get(e.pointerId); if (!o) { const n2 = e.pointerType === 'mouse' ? at(...p)?.id || null : null; if (n2 !== hover) { hover = n2; lastL = 0; c.style.cursor = hover ? 'pointer' : '' } return } pts.set(e.pointerId, p)
      if (pts.size === 1) { const dx = p[0] - o[0], dy = p[1] - o[1], t = performance.now(), dt = Math.max(4, t - vt); moved += Math.abs(dx) + Math.abs(dy); if (moved > 7) { v.x = v.tx = lim(v.x - dx / v.z); v.y = v.ty = lim(v.y - dy / v.z); vx = vx * .6 + dx / dt * .4; vy = vy * .6 + dy / dt * .4 } vt = t }
      else { const [A, B] = [...pts.values()], d = Math.hypot(A[0] - B[0], A[1] - B[1]); if (pinch) zoom(d / pinch, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2); pinch = d }
    }
    const up = e => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); pinch = 0; if (!p) return; if (moved <= 7) { if (e.type === 'pointercancel') return; const q = at(...p, e.pointerType === 'mouse' ? 18 : 28); setSel(q?.id || null); if (q) { sfx('coin'); v.anc = null; v.tz = Math.max(v.z, .62); v.tx = q.x; v.ty = q.y + (W < 700 ? 90 : 40) / v.tz } } else if (!pts.size && moved < 99999 && performance.now() - vt < 70) { v.anc = null; v.tx = lim(v.x - vx * 170 / v.z); v.ty = lim(v.y - vy * 170 / v.z) } } // отпустили на ходу: карта мягко докатывается
    const wheel = e => { e.preventDefault(); const k = e.deltaMode ? 16 : 1; if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { v.anc = null; v.x = v.tx = lim(v.x + e.deltaX * k / v.z); return } zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY * k)) * (e.ctrlKey ? .01 : .0024)), ...pos(e), true) }
    const g1 = e => { e.preventDefault(); gs = e.scale || 1 }, g2 = e => { e.preventDefault(); if (pts.size > 1) return; zoom((e.scale || 1) / gs, ...pos(e)); gs = e.scale || 1 } // щипок на тачпаде в Safari
    const ev = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, gesturestart: g1, gesturechange: g2 }; for (const k in ev) c.addEventListener(k, ev[k]); c.addEventListener('wheel', wheel, { passive: false }); addEventListener('resize', size)
    const draw = ms => {
      raf = requestAnimationFrame(draw); const dt = last ? Math.min(3, (ms - last) / 16.7) : 1; last = ms; const hh = hero.current, k1 = 1 - Math.pow(.9, dt)
      let go = pts.size > 0 && moved > 7 && performance.now() - vt < 120 || pts.size > 1
      if (v.z !== v.tz) { v.z = Math.abs(v.tz / v.z - 1) < .0015 ? v.tz : v.z * Math.pow(v.tz / v.z, k1); go = true; if (v.anc) pin() } else v.anc = null
      if (!v.anc && (v.x !== v.tx || v.y !== v.ty)) { go = true; v.x += (v.tx - v.x) * k1; v.y += (v.ty - v.y) * k1; if (Math.hypot(v.tx - v.x, v.ty - v.y) * v.z < .2) { v.x = v.tx; v.y = v.ty } }
      put(over); put(sharp); put(top); if (go) { still = ms; return }
      const k2 = (hh.tree || []).length + '|' + T.left(hh), sig = v.x.toFixed(2) + '|' + v.y.toFixed(2) + '|' + v.z.toFixed(4) + '|' + W + '|' + H, fresh = k2 !== key
      if (fresh || sharp.sig !== sig && ms - still > 90) { // карта стоит: рисуем чёткий кадр с запасом по краям и подменяем целиком
        const free = T.left(hh) > 0; if (fresh) { key = k2; live = [...T.NODES.values()].map(q => [q, T.lit(hh, q.id)]).filter(([q, on]) => on || free && T.open(hh, q.id)) }
        const w = Math.ceil(W * 1.3), h2 = Math.ceil(H * 1.3), k = Math.min(dpr, Math.sqrt((small ? 3.2e6 : 6e6) / (w * h2))); fit(spare, w, h2, k); Object.assign(spare, { x: v.x, y: v.y, z: v.z, sig }); paint(spare.g, v, w, h2, k, hh, free); put(spare); spare.e.style.visibility = ''; sharp.e.style.visibility = 'hidden'; [sharp, spare] = [spare, sharp]
        if (fresh) paint(over.g, { x: 0, y: 0, z: over.z }, OV, OV, 1, hh, free); return
      }
      if (ms - lastL < 32) return; lastL = ms; const g = top.g, t = ms / 1000, k = top.e.width / W, X = x => (x - v.x) * v.z + W / 2, Y = y => (y - v.y) * v.z + H / 2; Object.assign(top, { x: v.x, y: v.y, z: v.z }); put(top)
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, top.e.width, top.e.height); g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'
      for (const [x, y, p, sp, w] of dots) { const q = .6 * Math.sin(t * sp + p), sx = X(x), sy = Y(y); if (q < .1 || sx < 0 || sy < 0 || sx > W || sy > H) continue; g.globalAlpha = q; g.fillStyle = '#dfe6ff'; g.fillRect(sx, sy, w, w) }
      for (const [q, on] of live) { const x = X(q.x), y = Y(q.y); if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue; const hs = SIZE[q.kind] * v.z * 6; g.globalAlpha = .2 + .2 * Math.sin(t * (on ? 2 : 4) + q.x); g.drawImage(glow(on ? colOf(q) : '#ffe9a0'), x - hs / 2, y - hs / 2, hs, hs) }
      if (fresh0 !== key) { fresh0 = key; flow = T.EDGES.filter(([a0, b0]) => T.lit(hh, a0) && T.lit(hh, b0)).map(([a0, b0], i) => [T.NODES.get(a0), T.NODES.get(b0), (i * .618) % 1]) }
      for (const [A, B, ph] of flow) { const f = (t * .45 + ph) % 1, x = X(A.x + (B.x - A.x) * f), y = Y(A.y + (B.y - A.y) * f); if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue; const hs = 22 * Math.max(.5, v.z); g.globalAlpha = .75 * Math.sin(f * Math.PI); g.drawImage(glow(colOf(A)), x - hs / 2, y - hs / 2, hs, hs); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2) }
      if (Math.random() < .025 && comets.length < 3) { const a = .5 + Math.random() * .6; comets.push({ x: Math.random() * W, y: Math.random() * H * .5, dx: Math.cos(a) * W * .9, dy: Math.sin(a) * W * .9, t }) }
      comets = comets.filter(c => t - c.t < .9); for (const c of comets) { const e = (t - c.t) / .9, x = c.x + c.dx * e, y = c.y + c.dy * e, gr = g.createLinearGradient(x, y, x - c.dx * .12, y - c.dy * .12); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#ffffff00'); g.globalAlpha = Math.sin(e * Math.PI); g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - c.dx * .12, y - c.dy * .12); g.stroke() }
      for (const [q] of live) { if (q.kind !== 'key' && q.kind !== 'start' || !T.lit(hh, q.id)) continue; const x = X(q.x), y = Y(q.y), R = SIZE[q.kind] * v.z * 3.4; if (x < -R || y < -R || x > W + R || y > H + R) continue; g.strokeStyle = colOf(q); g.lineWidth = 1.4; for (let j = 0; j < 4; j++) { const a = t * .5 + j * Math.PI / 4 + q.x; g.globalAlpha = .35; g.beginPath(); g.moveTo(x + Math.cos(a) * R * .3, y + Math.sin(a) * R * .3); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.moveTo(x - Math.cos(a) * R * .3, y - Math.sin(a) * R * .3); g.lineTo(x - Math.cos(a) * R, y - Math.sin(a) * R); g.stroke() } }
      const pk = pickd.current, L = id => T.lit(hh, id); if (pk) { const path = new Set(T.path(hh, pk)); g.strokeStyle = '#fff2b0'; g.lineWidth = 2.4 * Math.max(.7, v.z); g.globalAlpha = .55 + .3 * Math.sin(t * 5); if (path.size) for (const [a0, b0] of T.EDGES) if ((path.has(a0) || path.has(b0)) && (path.has(a0) || L(a0)) && (path.has(b0) || L(b0))) { const A = T.NODES.get(a0), B = T.NODES.get(b0); g.beginPath(); g.moveTo(X(A.x), Y(A.y)); g.lineTo(X(B.x), Y(B.y)); g.stroke() } }
      g.globalCompositeOperation = 'source-over'; for (const [id, al] of [[hover, .55], [pk, 1]]) { const q = id && T.NODES.get(id); if (!q) continue; g.globalAlpha = al; g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash(id === pk ? [5, 5] : []); g.lineDashOffset = -t * 18; g.beginPath(); g.arc(X(q.x), Y(q.y), SIZE[q.kind] * v.z + 7, 0, 7); g.stroke() } g.setLineDash([])
      boom.current = boom.current.filter(q => t - q.t < 1.1); for (const q of boom.current) { const e = Math.max(0, t - q.t) / 1.1, N = T.NODES.get(q.id), x = X(N.x), y = Y(N.y); g.globalAlpha = 1 - e; g.strokeStyle = colOf(N); g.lineWidth = 3 * (1 - e) + .5; g.beginPath(); g.arc(x, y, (12 + e * 110) * v.z, 0, 7); g.stroke(); for (let j = 0; j < 14; j++) { const a2 = j * .449 + q.id.length, rr = (10 + e * (60 + j * 7)) * v.z; g.fillStyle = j % 2 ? '#fff' : colOf(N); g.fillRect(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr, 3, 3) } }
    }; raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); for (const L of [over, sharp, spare, top]) { L.e.width = L.e.height = 0; L.e.remove() } for (const k in ev) c.removeEventListener(k, ev[k]); c.removeEventListener('wheel', wheel) }
  }, [])
  const go = list => { const x = G.hero; let k = 0; for (const id of list) if (T.light(x, id)) { k++; boom.current.push({ id, t: performance.now() / 1000 + k * .12 }) } if (!k) return; const d = derive(x); x.hp = Math.min(x.hp, d.hp); x.mp = Math.min(x.mp, d.mp); sfx(T.NODES.get(list[list.length - 1]).kind === 'small' ? 'key' : 'level'); commit() }
  const reset = () => { const x = G.hero, c = T.resetCost(x); if (x.gold < c) { toast('Не хватает золота', 'warn'); return } x.gold -= c; x.tree = []; const d = derive(x); x.hp = Math.min(x.hp, d.hp); x.mp = Math.min(x.mp, d.mp); setAsk(false); sfx('warp'); commit() }
  const reborn = c => { const x = G.hero; if (!T.reborn(x, c)) return; const d = derive(x); x.hp = Math.min(x.hp, d.hp); x.mp = Math.min(x.mp, d.mp); boom.current.push({ id: T.home(c), t: performance.now() / 1000 }); sfx('level'); toast(`Вы переродились: теперь вы ${CLASSES[c].name.toLowerCase()}. Прежние приёмы остались с вами`, 'good'); commit() }
  const fly = id => { const q = T.NODES.get(id); V.current.anc = null; V.current.tx = q.x * (id === T.home(h.cls) ? 1.75 : 1); V.current.ty = q.y * (id === T.home(h.cls) ? 1.75 : 1) }
  let card = null
  if (n) {
    const on = T.lit(h, n.id), no = T.foreign(h, n), p = T.path(h, n.id), a = n.kind === 'art' && byId[n.cls][n.skill], gate = n.kind === 'start' && n.cls !== h.cls, hy = HYBRID[n.cls], what = gate ? 'Врата созвездия' : n.belt ? (n.kind === 'key' ? 'Комета' : 'Пояс комет') : n.spark ? 'Яркая искра' : { small: 'Звезда', big: 'Яркая звезда', art: a?.tab === 'hit' ? 'Новый вариант удара' : 'Новый приём', key: 'Звезда судьбы', start: 'Начало пути' }[n.kind]
    const need = no && (hy ? `Нужны оба созвездия: ${hy.pair.map(c => CLASSES[c].name).join(' и ')}. Зажгите врата того, что ещё закрыто.` : `Зажгите врата созвездия «${CLASSES[n.cls].name}», и этот приём станет вашим.`)
    const gateText = gate && (on ? <>{T.canReborn(h, n.cls) ? <><p>В созвездии горит {T.inSign(h, n.cls)} звёзд. Можно переродиться: класс сменится, все звёзды и приёмы останутся.</p><button className="cta" onClick={() => reborn(n.cls)}>Стать: {CLASSES[n.cls].name}</button></> : <p className="lit">Врата открыты: приёмы класса «{CLASSES[n.cls].name}» доступны, его оружие тоже. Зажгите в созвездии {T.REBIRTH} звёзд, и можно будет переродиться в этот класс (сейчас {T.inSign(h, n.cls)}).</p>}</> : h.lvl < T.GATE_LVL ? <p>Врата открываются с {T.GATE_LVL} уровня. Тогда приёмы и оружие этого класса станут доступны вам, и вы станете гибридом.</p> : null)
    card = <section className="starcard" aria-live="polite" style={{ '--sc': colOf(n) }}><button className="x" aria-label="Закрыть описание" onClick={() => setSel(null)}>×</button><small>{what}{n.cls && `, ${clsName(n.cls).toLowerCase()}`}</small><h3>{a && <Ico id={a.ico} size={34} />}{n.name}</h3>
      {a && <p>{a.note[0].toUpperCase() + a.note.slice(1)}.{a.mult ? ` Сила ${Math.round(a.mult * a.n * 100)}%` : ''}{a.mp ? `, ${a.mp} маны` : ''}{a.cd ? `, отдых ${a.cd} ${a.cd > 1 ? 'хода' : 'ход'}` : ''}{a.mult ? `, DC ${a.dc >= 0 ? '+' : '−'}${Math.abs(a.dc)} к броне врага` : ''}.</p>}
      {Object.keys(n.mods || {}).length > 0 && <ul>{T.modText(n.mods).map(x => <li key={x} className={/−|легче/.test(x) ? 'minus' : ''}>{x}</li>)}</ul>}{n.text && <p className="lore2">{n.text}</p>}{gate && <p className="lore2">{CLASSES[n.cls].text}</p>}{hy && n.kind !== 'art' && <p className="lore2">{hy.text}</p>}
      {n.kind === 'start' && !gate ? <p>Отсюда начинает {CLASSES[n.cls].name.toLowerCase()}. Это ваше созвездие.</p> : gateText ? gateText : on ? <p className="lit">Звезда горит</p> : no ? <p className="minus">{need}</p> : p.length <= free && p.length ? <button className="cta" onClick={() => go(p)}>{p.length > 1 ? `Проложить путь: ${p.length} ★` : 'Зажечь звезду'}</button> : <p>{p.length > 1 ? `До неё ${p.length} ★, у вас ${free}.` : 'Не хватает свободных звёзд.'} Звёзды дают за уровни и первые победы над боссами.</p>}</section>
  }
  return <div className="sky" role="dialog" aria-label="Звёздное небо"><div ref={cv} className="skymap" role="img" aria-label="Карта звёзд. Перетаскивайте и касайтесь звёзд" />
    <SkyHud h={h} free={free} close={close} />
    <div className="skybar"><button onClick={() => fly(T.home(h.cls))}>Моё созвездие</button><button onClick={() => { V.current.anc = null; V.current.tx = V.current.ty = 0; V.current.tz = Math.min(.3, cv.current.clientWidth / 4700, cv.current.clientHeight / 4700); setSel(null) }}>Всё небо</button>{T.spent(h) > 0 && (ask ? <><button className="danger" onClick={reset}>Погасить все за <Gold n={T.resetCost(h)} /></button><button onClick={() => setAsk(false)}>Оставить</button></> : <button onClick={() => setAsk(true)}>Начать заново</button>)}</div>
    {card || (T.spent(h) === 0 && <p className="skytip">Коснитесь звезды рядом со своим созвездием. Иконки в кругах открывают новые приёмы. С 5 уровня можно зажечь врата чужого созвездия и стать гибридом.</p>)}</div>
}

// Верхняя панель неба: свободные звёзды, резонанс и что уже дают зажжённые звёзды
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX']
const CHIP = [['dmg', 'Урон', '%'], ['school', 'Урон оружием', '%'], ['critd', 'Крит', '%'], ['hp', 'Здоровье', ''], ['ac', 'Броня', ''], ['heal', 'Лечение', '%'], ['dot', 'Яд и огонь', '%'], ['first', 'Первый удар', '%'], ['boss', 'По боссам', '%']]
function SkyHud({ h, free, close }) {
  const M = T.mods(h), z = T.res(h), lit = T.spent(h), into = lit % T.RES_EVERY, sch = h.cls === 'mage' || h.cls === 'priest' ? 'spell' : h.cls === 'ranger' ? 'bow' : 'melee'
  const val = k => k === 'school' ? M[sch] || 0 : M[k] || 0
  const chips = CHIP.map(([k, n, u]) => [k, n, u, val(k)]).filter(c => c[3] > 0 || c[0] === 'dmg').slice(0, 6)
  const mix = attuned(h).filter(c => c !== h.cls)
  return <header className="skyhud">
    <div className={'skyorb' + (free ? ' on' : '')} title="Свободные звёзды"><b>{free}</b><small>свободно</small></div>
    <div className="skymain">
      <div className="skyname"><h2>Звёздное небо</h2><span>{CLASSES[h.cls].name}{mix.length > 0 && ' + ' + mix.map(c => CLASSES[c].name).join(', ')} · горит {lit}</span></div>
      <div className="skyres" aria-label={`Резонанс ${z}`}><i>Резонанс {ROMAN[z] || z}</i><div className="ticks">{Array.from({ length: T.RES_EVERY }, (_, i) => <em key={i} className={i < into ? 'on' : ''} />)}</div><small>ещё {T.resNext(h)} ★ — весь урон +{T.RES_DMG}%</small></div>
      <div className="skychips">{chips.map(([k, n0, , v]) => { const n = k === 'school' ? { melee: 'Ближний бой', bow: 'Выстрелы', spell: 'Чары' }[sch] : n0; return <span key={k} className={k === 'dmg' || k === 'school' ? 'hot' : ''}>{n} <b>+{v}{k === 'hp' || k === 'ac' ? '' : '%'}</b></span> })}</div>
    </div>
    <button className="x" onClick={close} aria-label="Закрыть">×</button>
  </header>
}

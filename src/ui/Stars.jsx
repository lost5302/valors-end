import React, { useEffect, useRef, useState } from 'react'
import { G, commit } from '../game/engine.js'
import { set, toast } from '../store.js'
import { sfx } from '../sfx.js'
import { icon } from '../game/sprites.js'
import { CLASSES, derive } from '../game/rules.js'
import { byId } from '../game/skills.js'
import * as T from '../game/stars.js'
import { Gold, Ico } from './bits.jsx'
// Звёздное небо: тянуть пальцем или мышью, колесо и щипок меняют масштаб, касание звезды открывает её описание
const COL = Object.fromEntries(T.ART.map(a => [a.cls, a.col])), SIZE = { small: 6, big: 11, art: 17, key: 18, start: 20 }, colOf = n => COL[n.cls] || '#cfd8ff'
const halo = {}, glow = c => halo[c] ||= (() => { const q = document.createElement('canvas'); q.width = q.height = 64; const g = q.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, c + 'ff'); r.addColorStop(.25, c + '88'); r.addColorStop(.6, c + '22'); r.addColorStop(1, c + '00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return q })()
let sky, dots
function makeSky() { // туманность и далёкие звёзды рисуем один раз
  if (sky) return; let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }; sky = document.createElement('canvas'); sky.width = sky.height = 1024; const g = sky.getContext('2d'), b = g.createLinearGradient(0, 0, 1024, 1024); b.addColorStop(0, '#080b1e'); b.addColorStop(.5, '#0f1230'); b.addColorStop(1, '#0a0a1c'); g.fillStyle = b; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 70; i++) { const t = i / 70, x = 1024 * t + (r() - .5) * 260, y = 700 - 420 * t + Math.sin(t * 7) * 120 + (r() - .5) * 220, R = 60 + r() * 190, c = ['#2a4a9a', '#5a2f8a', '#1f6a80', '#7a3560', '#334a8a'][(r() * 5) | 0], q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, c + '24'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2) }
  for (let i = 0; i < 900; i++) { const a = r(); g.globalAlpha = .15 + a * .6; g.fillStyle = ['#ffffff', '#bfd0ff', '#ffe9c0'][(r() * 3) | 0]; const w = a > .96 ? 2 : 1; g.fillRect((r() * 1024) | 0, (r() * 1024) | 0, w, w) }
  dots = Array.from({ length: 150 }, () => [r() * 3000 - 1500, r() * 3000 - 1500, r() * 6, .4 + r() * .8, r() < .12 ? 3 : 2])
}
export default function Stars({ h }) {
  const cv = useRef(), V = useRef(null), [sel, setSel] = useState(null), hero = useRef(h), pickd = useRef(null), boom = useRef([]), [ask, setAsk] = useState(false); hero.current = h; pickd.current = sel
  const close = () => set({ panel: null }), free = T.left(h), n = sel && T.NODES.get(sel)
  useEffect(() => {
    makeSky(); const c = cv.current, g = c.getContext('2d'), S0 = T.NODES.get(T.home(h.cls)), pts = new Map(); const base = document.createElement('canvas'), b2 = base.getContext('2d'); let live = [], last = '', last2 = '', lastT = 0, dirty = 2, raf, W, H, dpr, moved = 0, pinch = 0, hover = null
    const size = () => { W = c.clientWidth; H = c.clientHeight; dpr = Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(2.2e6 / (W * H)))); if (W * H * dpr * dpr > 2.6e6) dpr = Math.sqrt(2.6e6 / (W * H)); dirty = 2; c.width = W * dpr; c.height = H * dpr; base.width = c.width; base.height = c.height }; size()
    const i = T.ORDER.indexOf(h.cls), a = T.angle(i), z0 = Math.max(.42, Math.min(.95, Math.min(W / 760, H / 900))); V.current = { x: S0.x * .6, y: S0.y * .6, z: z0 * .55, tx: Math.cos(a) * 640, ty: Math.sin(a) * 640, tz: z0 }
    const v = V.current, toW = (x, y) => [(x - W / 2) / v.z + v.x, (y - H / 2) / v.z + v.y], at = (x, y, R = 24) => { const [X, Y] = toW(x, y); let b = null, d = R / v.z; for (const q of T.NODES.values()) { const e = Math.hypot(q.x - X, q.y - Y) - SIZE[q.kind] * .6; if (e < d) { d = e; b = q } } return b }
    const pos = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }, zoom = (k, x, y) => { const [X, Y] = toW(x, y), z = Math.max(.14, Math.min(1.9, v.z * k)); v.z = v.tz = z; v.x = v.tx = X - (x - W / 2) / z; v.y = v.ty = Y - (y - H / 2) / z }
    const down = e => { try { c.setPointerCapture(e.pointerId) } catch { } pts.set(e.pointerId, pos(e)); moved = pts.size > 1 ? 99 : 0; pinch = 0 }
    const move = e => { const p = pos(e), o = pts.get(e.pointerId); if (!o) { hover = e.pointerType === 'mouse' ? at(...p)?.id : null; c.style.cursor = hover ? 'pointer' : 'grab'; return } pts.set(e.pointerId, p); if (pts.size === 1) { const dx = p[0] - o[0], dy = p[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 7) { v.x = v.tx = Math.max(-1200, Math.min(1200, v.x - dx / v.z)); v.y = v.ty = Math.max(-1200, Math.min(1200, v.y - dy / v.z)) } } else { const [A, B] = [...pts.values()], d = Math.hypot(A[0] - B[0], A[1] - B[1]); if (pinch) zoom(d / pinch, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2); pinch = d } }
    const up = e => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); pinch = 0; if (p && moved <= 7) { const q = at(...p, e.pointerType === 'mouse' ? 18 : 28); setSel(q?.id || null); if (q) { sfx('coin'); v.tx = q.x; v.ty = q.y + (W < 700 ? 90 : 40) / v.z; v.tz = Math.max(v.z, .62) } } }
    const wheel = e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0013), ...pos(e)) }
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', wheel, { passive: false }); addEventListener('resize', size)
    // Полный рисунок неба. Пока камера едет, рисуем его без дорогих свечений, а когда остановилась, один раз начисто
    const paint = (g, t, hh, fast) => {
      const X = x => (x - v.x) * v.z + W / 2, Y = y => (y - v.y) * v.z + H / 2
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; const sz = Math.max(W, H) * 1.35, par = .1; g.drawImage(sky, (W - sz) / 2 - Math.max(-1, Math.min(1, v.x / 1200)) * sz * par, (H - sz) / 2 - Math.max(-1, Math.min(1, v.y / 1200)) * sz * par, sz, sz)
      for (const [x, y, p, sp, w] of fast ? [] : dots) { g.globalAlpha = .25 + .5 * (.5 + .5 * Math.sin(t * sp + p)); g.fillStyle = '#dfe6ff'; g.fillRect((x - v.x * .55) * v.z * .8 + W / 2, (y - v.y * .55) * v.z * .8 + H / 2, w, w) }
      g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter'
      // призрачные рисунки созвездий
      for (const A of T.ART) { const mine = A.cls === hh.cls; for (const [w, al] of fast ? [[9, .12]] : [[46, .035], [24, .05], [9, .07]]) { g.strokeStyle = A.col; g.lineWidth = w * v.z; g.globalAlpha = al * (mine ? 1.5 : .8) * (1 + .18 * Math.sin(t * .8 + A.label[0])); for (const l of A.lines) { g.beginPath(); l.forEach(([x, y], k) => (k ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke() } } }
      const path = pickd.current ? new Set(T.path(hh, pickd.current)) : null, L = id => T.lit(hh, id)
      for (const [a0, b0] of T.EDGES) { const a = T.NODES.get(a0), b = T.NODES.get(b0), ax = X(a.x), ay = Y(a.y), bx = X(b.x), by = Y(b.y); if (Math.max(ax, bx) < -20 || Math.min(ax, bx) > W + 20 || Math.max(ay, by) < -20 || Math.min(ay, by) > H + 20) continue; const on = L(a0) && L(b0), way = path?.size && (path.has(a0) || L(a0)) && (path.has(b0) || L(b0)) && (path.has(a0) || path.has(b0)), half = L(a0) || L(b0); g.strokeStyle = on ? colOf(a) : way ? '#fff2b0' : '#8fa4e0'; g.globalAlpha = on ? .95 : way ? .55 + .3 * Math.sin(t * 5) : half ? .42 : .2; g.lineWidth = (on ? 2.6 : way ? 2.2 : 1.3) * Math.max(.7, v.z); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); if (on) { g.globalAlpha = .18; g.lineWidth = 9 * v.z; g.stroke(); const k = (t * .35 + (a.x + b.y) * .01) % 1; g.globalAlpha = .8 * Math.sin(k * Math.PI); g.fillStyle = '#fff'; g.fillRect(ax + (bx - ax) * k - 1, ay + (by - ay) * k - 1, 2.5, 2.5) } }
      for (const q of T.NODES.values()) {
        const x = X(q.x), y = Y(q.y); if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue; const on = L(q.id), can = !on && T.open(hh, q.id) && T.left(hh) > 0, no = T.foreign(hh, q), col = colOf(q), tw = 1 + .12 * Math.sin(t * 2 + q.x), R = SIZE[q.kind] * v.z * (hover === q.id ? 1.2 : 1), dim = no ? .25 : 1
        g.globalCompositeOperation = 'lighter'; const hs = R * (on ? 6.5 : can ? 5 + Math.sin(t * 4) * .8 : q.kind === 'small' ? 3 : 4) * tw; g.globalAlpha = (on ? .95 : can ? .62 : .26) * dim; g.drawImage(glow(on ? col : can ? '#ffe9a0' : '#8fa4e0'), x - hs / 2, y - hs / 2, hs, hs)
        if (on || q.kind === 'key') { g.globalAlpha = (on ? .8 : .22) * dim; g.fillStyle = on ? '#fff' : '#bfd0ff'; const f = R * (on ? 2.3 : 1.7) * tw; g.beginPath(); for (let k = 0; k < 8; k++) { const a2 = k * Math.PI / 4, rr = k % 2 ? R * .24 : f; g.lineTo(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr) } g.fill() }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = dim
        if (q.kind === 'art' || q.kind === 'start') { g.fillStyle = on ? '#2a2348' : '#12142c'; g.strokeStyle = on ? col : can ? '#ffe9a0' : '#5a6698'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.stroke(); const im = icon(q.kind === 'start' ? CLASSES[q.cls].weapon : byId[q.cls][q.skill].ico, 1), k = R * 1.3; g.imageSmoothingEnabled = false; g.globalAlpha = dim * (on || can ? 1 : .6); g.drawImage(im, x - k / 2, y - k / 2, k, k); g.imageSmoothingEnabled = true }
        else { g.fillStyle = on ? '#ffffff' : can ? '#fff2c8' : '#8f9fd0'; g.beginPath(); if (q.kind === 'key') { g.moveTo(x, y - R); g.lineTo(x + R * .8, y); g.lineTo(x, y + R); g.lineTo(x - R * .8, y); g.closePath() } else g.arc(x, y, R * (on ? .62 : .5), 0, 7); g.fill(); if (q.kind !== 'small') { g.strokeStyle = on ? col : can ? '#ffe9a0' : '#7f90c8'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke() } }
        if (pickd.current === q.id) { g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([5, 5]); g.lineDashOffset = -t * 18; g.beginPath(); g.arc(x, y, R + 7, 0, 7); g.stroke(); g.setLineDash([]) }
        if (v.z > .85 && q.kind !== 'small' || q.kind === 'art' && v.z > .6) { g.font = `600 ${q.kind === 'art' ? 15 : 13}px Handjet, sans-serif`; g.textAlign = 'center'; g.globalAlpha = (on ? 1 : .72) * dim; g.lineWidth = 4; g.strokeStyle = '#070916cc'; g.strokeText(q.name, x, y + R + 16); g.fillStyle = on ? '#fff6d8' : '#cdd6f8'; g.fillText(q.name, x, y + R + 16) }
      }
      for (const A of T.ART) { const fs = Math.max(18, 34 * v.z); g.globalAlpha = A.cls === hh.cls ? .95 : .5; g.font = `700 ${fs}px Handjet, sans-serif`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#070916aa'; const x = X(A.label[0]), y = Y(A.label[1]); g.strokeText(CLASSES[A.cls].name, x, y); g.fillStyle = A.col; g.fillText(CLASSES[A.cls].name, x, y); if (v.z > .45) { g.font = `500 ${fs * .55}px Handjet, sans-serif`; g.fillStyle = '#dfe6ff'; g.fillText('Созвездие: ' + A.title, x, y + fs * .7) } }
    }
    const draw = ms => {
      raf = requestAnimationFrame(draw); if (ms - lastT < 15) return; const dt = Math.min(3, (ms - lastT) / 16.7); lastT = ms; const t = ms / 1000, hh = hero.current, k1 = 1 - Math.pow(.91, dt)
      v.x += (v.tx - v.x) * k1; v.y += (v.ty - v.y) * k1; v.z += (v.tz - v.z) * k1; if (Math.abs(v.tx - v.x) * v.z < .15 && Math.abs(v.ty - v.y) * v.z < .15 && Math.abs(v.tz - v.z) < .0006) { v.x = v.tx; v.y = v.ty; v.z = v.tz }
      const view = v.x + '|' + v.y + '|' + v.z, key = (hh.tree || []).length + '|' + T.left(hh) + '|' + hover + '|' + pickd.current
      if (view !== last) { last = view; dirty = 2 } if (key !== last2) { last2 = key; dirty = Math.max(dirty, 1) }
      if (dirty) { const moving = dirty === 2 && (v.x !== v.tx || v.y !== v.ty || v.z !== v.tz || pts.size > 0); paint(b2, t, hh, moving); if (!moving) { dirty = 0; live = [...T.NODES.values()].map(q => [q, T.lit(hh, q.id)]).filter(([q, on]) => on || T.left(hh) > 0 && T.open(hh, q.id)) } }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(base, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0)
      const X = x => (x - v.x) * v.z + W / 2, Y = y => (y - v.y) * v.z + H / 2; g.globalCompositeOperation = 'lighter'
      if (!dirty) { for (const [x, y, p, sp, w] of dots) { const a = .5 * Math.sin(t * sp + p); if (a < .1) continue; g.globalAlpha = a; g.fillStyle = '#dfe6ff'; g.fillRect((x - v.x * .55) * v.z * .8 + W / 2, (y - v.y * .55) * v.z * .8 + H / 2, w, w) }
        for (const [q, on] of live) { const x = X(q.x), y = Y(q.y); if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue; const hs = SIZE[q.kind] * v.z * 6; g.globalAlpha = .22 + .22 * Math.sin(t * (on ? 2 : 4) + q.x); g.drawImage(glow(on ? colOf(q) : '#ffe9a0'), x - hs / 2, y - hs / 2, hs, hs) } }
      boom.current = boom.current.filter(q => t - q.t < 1.1); for (const q of boom.current) { q.t ||= t; const k = Math.max(0, t - q.t) / 1.1, N = T.NODES.get(q.id), x = X(N.x), y = Y(N.y); g.globalAlpha = 1 - k; g.strokeStyle = colOf(N); g.lineWidth = 3 * (1 - k) + .5; g.beginPath(); g.arc(x, y, (12 + k * 110) * v.z, 0, 7); g.stroke(); for (let j = 0; j < 14; j++) { const a2 = j * .449 + q.id.length, rr = (10 + k * (60 + j * 7)) * v.z; g.fillStyle = j % 2 ? '#fff' : colOf(N); g.fillRect(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr, 3, 3) } }
    }; raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size) }
  }, [])
  const go = list => { const x = G.hero; let k = 0; for (const id of list) if (T.light(x, id)) { k++; boom.current.push({ id, t: performance.now() / 1000 + k * .12 }) } if (!k) return; const d = derive(x); x.hp = Math.min(x.hp, d.hp); x.mp = Math.min(x.mp, d.mp); sfx(T.NODES.get(list[list.length - 1]).kind === 'small' ? 'key' : 'level'); commit() }
  const reset = () => { const x = G.hero, c = T.resetCost(x); if (x.gold < c) { toast('Не хватает золота', 'warn'); return } x.gold -= c; x.tree = []; const d = derive(x); x.hp = Math.min(x.hp, d.hp); x.mp = Math.min(x.mp, d.mp); setAsk(false); sfx('warp'); commit() }
  const fly = id => { const q = T.NODES.get(id); V.current.tx = q.x * (id === T.home(h.cls) ? 1.75 : 1); V.current.ty = q.y * (id === T.home(h.cls) ? 1.75 : 1) }
  let card = null
  if (n) {
    const on = T.lit(h, n.id), no = T.foreign(h, n), p = T.path(h, n.id), a = n.kind === 'art' && byId[n.cls][n.skill], what = { small: 'Звезда', big: 'Яркая звезда', art: a?.tab === 'hit' ? 'Новый вариант удара' : 'Новый приём', key: 'Звезда судьбы', start: 'Начало пути' }[n.kind]
    card = <section className="starcard" aria-live="polite" style={{ '--sc': colOf(n) }}><button className="x" aria-label="Закрыть описание" onClick={() => setSel(null)}>×</button><small>{what}{n.cls && `, ${CLASSES[n.cls].name.toLowerCase()}`}</small><h3>{a && <Ico id={a.ico} size={34} />}{n.name}</h3>
      {a && <p>{a.note[0].toUpperCase() + a.note.slice(1)}.{a.mult ? ` Сила ${Math.round(a.mult * a.n * 100)}%` : ''}{a.mp ? `, ${a.mp} маны` : ''}{a.cd ? `, отдых ${a.cd} ${a.cd > 1 ? 'хода' : 'ход'}` : ''}{a.mult ? `, DC ${a.dc >= 0 ? '+' : '−'}${Math.abs(a.dc)} к броне врага` : ''}.</p>}
      {Object.keys(n.mods || {}).length > 0 && <ul>{T.modText(n.mods).map(x => <li key={x} className={/−|легче/.test(x) ? 'minus' : ''}>{x}</li>)}</ul>}{n.text && <p className="lore2">{n.text}</p>}
      {n.kind === 'start' ? <p>Отсюда начинает {CLASSES[n.cls].name.toLowerCase()}.</p> : on ? <p className="lit">Звезда горит</p> : no ? <p className="minus">Этот приём доступен только классу «{CLASSES[n.cls].name}».</p> : p.length <= free && p.length ? <button className="cta" onClick={() => go(p)}>{p.length > 1 ? `Проложить путь: ${p.length} ★` : 'Зажечь звезду'}</button> : <p>{p.length > 1 ? `До неё ${p.length} ★, у вас ${free}.` : 'Не хватает свободных звёзд.'} Звёзды дают за уровни и первые победы над боссами.</p>}</section>
  }
  return <div className="sky" role="dialog" aria-label="Звёздное небо"><canvas ref={cv} aria-label="Карта звёзд. Перетаскивайте и касайтесь звёзд" />
    <header><div><h2>Звёздное небо</h2><p>Свободных звёзд: <b>{free}</b>, горит {T.spent(h)}</p></div><button className="x" onClick={close} aria-label="Закрыть">×</button></header>
    <div className="skybar"><button onClick={() => fly(T.home(h.cls))}>Моё созвездие</button><button onClick={() => { V.current.tx = V.current.ty = 0; V.current.tz = Math.min(.36, cv.current.clientWidth / 2350, cv.current.clientHeight / 2350); setSel(null) }}>Всё небо</button>{T.spent(h) > 0 && (ask ? <><button className="danger" onClick={reset}>Погасить все за <Gold n={T.resetCost(h)} /></button><button onClick={() => setAsk(false)}>Оставить</button></> : <button onClick={() => setAsk(true)}>Начать заново</button>)}</div>
    {card || (T.spent(h) === 0 && <p className="skytip">Коснитесь звезды рядом со своим созвездием. Иконки в кругах открывают новые приёмы.</p>)}</div>
}

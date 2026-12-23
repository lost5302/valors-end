// Взлом замка: отмычка ищет мёртвую точку, натяжитель проворачивает цилиндр.
// Чем ближе отмычка к точке, тем дальше поворачивается цилиндр. Перегнёте — отмычка трещит и ломается.
// ПК: A/D или ←/→ ведут отмычку, пробел или W — поворот. Телефон: тянуть по замку, держать кнопку.
import React, { useEffect, useRef, useState } from 'react'
import { set, use } from '../store.js'
import { G, openChest } from '../game/engine.js'
import * as R from '../game/rules.js'
import * as PK from '../game/perks.js'
import { Panel } from './bits.jsx'
import { sfx, buzz } from '../sfx.js'

const TIERS = [{ name: 'Простой замок', w: 15, picks: 3 }, { name: 'Крепкий замок', w: 10, picks: 3 }, { name: 'Мастерский замок', w: 7, picks: 3 }]
export function tierOf(c) { const L = G.W?.land || (/field|delve/.test(G.W?.name || '') ? 2 : 1); return c.wild ? 0 : L >= 2 || G.W?.delve ? 2 : 1 }

export function Lock() {
  const q = use(s => s.panel), h = G.hero, tier = TIERS[q.tier ?? 1], d = R.derive(h), rogue = h.cls === 'rogue'
  const width = tier.w + Math.max(0, R.mod(d.s.dex)) * 1.5 + (rogue ? 4 : 0) + (PK.has(h, 'lucky') ? 2 : 0) - ((h.buzz?.v || 0) > 1.6 ? 3 : 0)
  const st = useRef(null); if (!st.current) st.current = { a: 0, r: 0, s: 0, sweet: (Math.random() * 2 - 1) * 80, hold: false, keyL: 0, keyR: 0, picks: tier.picks + (rogue ? 1 : 0), broke: 0, done: false, click: 0 }
  const [, redraw] = useState(0), box = useRef(null), S0 = st.current; if (import.meta.env.DEV) window.__lock = S0
  const finish = res => { if (S0.fin) return; S0.fin = S0.done = true; set({ panel: null }); openChest(q.c, q.wild, res) }
  useEffect(() => {
    let raf, last = performance.now()
    const kd = e => { const k = e.key.toLowerCase(); if (k === 'a' || k === 'ф' || k === 'arrowleft') S0.keyL = 1; if (k === 'd' || k === 'в' || k === 'arrowright') S0.keyR = 1; if (k === ' ' || k === 'w' || k === 'ц' || k === 'arrowup') { S0.hold = true; e.preventDefault() } }
    const ku = e => { const k = e.key.toLowerCase(); if (k === 'a' || k === 'ф' || k === 'arrowleft') S0.keyL = 0; if (k === 'd' || k === 'в' || k === 'arrowright') S0.keyR = 0; if (k === ' ' || k === 'w' || k === 'ц' || k === 'arrowup') S0.hold = false }
    addEventListener('keydown', kd); addEventListener('keyup', ku)
    const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; const s = S0
      if (!s.done) {
        if (!s.hold) s.a = Math.max(-90, Math.min(90, s.a + (s.keyR - s.keyL) * 95 * dt))
        const off = Math.abs(s.a - s.sweet), max = off <= width ? 90 : 90 * Math.max(0, 1 - (off - width) / 50)
        if (s.hold) { s.r = Math.min(max, s.r + 150 * dt); if (s.r >= max - .5 && max < 89.5) { s.s += dt; if ((s.click -= dt) < 0) { s.click = .12; sfx('miss') } if (s.s > .8) { s.picks--; s.broke++; s.s = 0; s.r = 0; s.hold = false; sfx('hurt'); buzz('heavy'); if (s.picks <= 0) setTimeout(() => finish('fail'), 600) } } else s.s = Math.max(0, s.s - dt * 2); if (s.r >= 89.5) { sfx('door'); buzz('good'); setTimeout(() => finish(s.broke ? 'ok' : 'clean'), 450); s.done = true; s.won = 1 } }
        else { s.r = Math.max(0, s.r - 260 * dt); s.s = Math.max(0, s.s - dt * 3) }
      }
      redraw(x => x + 1); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop); return () => { cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku) }
  }, [])
  // тянуть пальцем или мышью по замку — отмычка идёт за рукой
  const aim = e => { if (S0.hold) return; const b = box.current?.getBoundingClientRect(); if (!b) return; const x = (e.touches?.[0]?.clientX ?? e.clientX) - b.left - b.width / 2, y = (e.touches?.[0]?.clientY ?? e.clientY) - b.top - b.height / 2; S0.a = Math.max(-90, Math.min(90, Math.atan2(x, -y) * 180 / Math.PI)) }
  const shake = S0.s > 0 ? (Math.random() - .5) * S0.s * 6 : 0, won = S0.won
  return <Panel title={`${tier.name}`} onClose={() => finish('leave')}>
    <p className="lock-tip">Ведите отмычку и ищите мёртвую точку. Цилиндр идёт дальше, когда вы рядом. Отмычка дрожит — отпустите, пока не сломалась.</p>
    <div className="lock" ref={box} onPointerMove={e => e.buttons && aim(e)} onPointerDown={aim} onTouchMove={aim}>
      <svg viewBox="-110 -110 220 220">
        <defs><radialGradient id="lkp" cx="40%" cy="35%"><stop offset="0" stopColor="#e8c06a" /><stop offset=".55" stopColor="#a8742a" /><stop offset="1" stopColor="#4a2a10" /></radialGradient><radialGradient id="lkc" cx="45%" cy="40%"><stop offset="0" stopColor="#c8b080" /><stop offset="1" stopColor="#5a4420" /></radialGradient></defs>
        <circle r="104" fill="#1a120c" /><circle r="98" fill="url(#lkp)" stroke="#2a1808" strokeWidth="3" />
        {Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 86} cy={Math.sin(a) * 86} r="3.2" fill="#5a3a14" stroke="#f0d48a" strokeWidth=".8" /> })}
        <path d="M-70 -30 Q-80 0 -70 30 M70 -30 Q80 0 70 30" stroke="#6a4416" strokeWidth="3" fill="none" opacity=".7" />
        <g transform={`rotate(${S0.r})`}><circle r="52" fill="url(#lkc)" stroke="#3a2610" strokeWidth="3" /><circle r="46" fill="none" stroke="#e8d0a0" strokeWidth="1" opacity=".4" /><path d="M0 -26 a10 10 0 1 1 -.1 0 M-5 -14 L5 -14 L8 22 L-8 22 Z" fill="#0c0806" /></g>
        <g transform={`rotate(${S0.r}) translate(0 40)`}><rect x="-3" y="0" width="6" height="64" rx="2" fill="#8a8a94" stroke="#2a2a30" /><rect x="-12" y="58" width="24" height="7" rx="2" fill="#5a5a64" /></g>
        <g transform={`translate(${shake} 0) rotate(${S0.a})`}><rect x="-1.6" y="-104" width="3.2" height="92" fill={S0.s > .5 ? '#ff9a6a' : '#d8d8e0'} stroke="#2a2a30" strokeWidth=".6" /><path d="M-1.6 -104 l-5 -6 l8 0 z" fill="#d8d8e0" /><rect x="-6" y="-14" width="12" height="20" rx="3" fill="#6a3a1a" stroke="#2a1808" /></g>
        {won && <circle r="60" fill="none" stroke="#ffe08a" strokeWidth="4" opacity=".8"><animate attributeName="r" from="50" to="104" dur=".45s" fill="freeze" /><animate attributeName="opacity" from=".9" to="0" dur=".45s" fill="freeze" /></circle>}
      </svg>
    </div>
    <div className="lock-row"><span className="picks">{Array.from({ length: tier.picks + (rogue ? 1 : 0) }, (_, i) => <i key={i} className={i < S0.picks ? 'ok' : 'gone'} />)}</span><span>{won ? 'Щёлк! Открыто' : S0.picks <= 0 ? 'Отмычки кончились' : S0.s > .4 ? 'Трещит!' : `Поворот ${Math.round(S0.r / .9)}%`}</span></div>
    <div className="lock-btns"><button className="cta lock-hold" onPointerDown={e => { e.preventDefault(); S0.hold = true }} onPointerUp={() => (S0.hold = false)} onPointerLeave={() => (S0.hold = false)} onContextMenu={e => e.preventDefault()}>Держать и поворачивать</button><button onClick={() => finish('roll')}>Сбить замок (бросок d20)</button></div>
    {rogue && <p className="hint">Плут: шире мёртвая точка и лишняя отмычка.</p>}
  </Panel>
}

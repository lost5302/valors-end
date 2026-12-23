import React, { useEffect, useRef, useState } from 'react'
import { use, set, S } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as A from '../game/angler.js'
import * as CO from '../game/coil.js'
import * as F from '../game/fish.js'
import * as L from '../game/loot.js'
import * as R from '../game/rules.js'
import { stat } from '../game/journal.js'
import { fishArt } from '../game/fishart.js'
import { RARITY_COLOR } from '../game/sprites.js'
import { Panel, Gold, Ico } from './bits.jsx'
import { sfx, buzz } from '../sfx.js'
import { toast } from '../store.js'
const art = new Map(), url = (id, sh) => { const k = id + (sh ? '#' : ''); if (!art.has(k)) art.set(k, fishArt(id, sh).toDataURL()); return art.get(k) }
export const Fish = ({ id, w = 88, shadow }) => <img className="px fishpic" alt="" width={w} height={Math.round(w * 26 / 44)} src={url(id, shadow)} />
// ─── Подводная схватка на холсте ───
const W = 176, H = 104
function Pool({ g, w }) {
  const c = useRef(), st = useRef({ dir: 0, to: null, keys: new Set(), done: false, msg: 0 }), [, tick] = useState(0)
  useEffect(() => {
    const q = c.current.getContext('2d'), P = F.WATERS[w], o = st.current; let raf, last = performance.now(), reel = 0, shown = 0, alive = true
    const weeds = Array.from({ length: 14 }, (_, i) => [6 + i * 12.6 + Math.sin(i * 7) * 4, 8 + (i * 37 % 15)]), bub = Array.from({ length: 12 }, (_, i) => [i * 15 % W, (i * 29) % H])
    const key = d => e => { const k = { KeyA: -1, KeyD: 1, ArrowLeft: -1, ArrowRight: 1 }[e.code]; if (k) { d ? o.keys.add(k) : o.keys.delete(k); o.to = null; e.preventDefault() } else if (d && !e.repeat && (e.code === 'Space' || e.code === 'KeyW')) { e.preventDefault(); o.tap() } }, kd = key(true), ku = key(false); addEventListener('keydown', kd); addEventListener('keyup', ku)
    o.tap = () => { const r = g.tap(); if (r === null) return; o.msg = r ? 1 : -1; o.mt = .8; if (r) { stat(G.hero, 'leap'); sfx('crit'); buzz('good') } else sfx('miss') }
    const draw = t => {
      const X = v => W / 2 + v * (W / 2 - 14), fy = 20 + g.dist * (H - 40), zx = X(g.z), hw = g.half * (W / 2 - 14), G2 = q.createLinearGradient(0, 0, 0, H); G2.addColorStop(0, P.top); G2.addColorStop(.35, mix(P.top, P.deep)); G2.addColorStop(1, P.deep); q.fillStyle = G2; q.fillRect(0, 0, W, H)
      for (let i = 0; i < 22; i++) { q.fillStyle = '#ffffff30'; q.fillRect((i * 8 + Math.floor(t * 6)) % (W + 8) - 8, Math.round(2 + Math.sin(t * 2 + i) * 1), 5, 1) }
      // луч, который ведёт игрок
      q.globalAlpha = g.on ? .42 : .22; q.fillStyle = g.on ? '#fff6c0' : '#ffffff'; q.beginPath(); q.moveTo(zx - hw * .45, 0); q.lineTo(zx + hw * .45, 0); q.lineTo(zx + hw, H - 8); q.lineTo(zx - hw, H - 8); q.fill(); q.globalAlpha = 1; q.fillStyle = g.on ? '#ffe9a0' : '#c8c0d0'; q.fillRect(Math.round(zx - hw), H - 9, Math.round(hw * 2), 2)
      q.fillStyle = P.bed; q.fillRect(0, H - 7, W, 7); q.fillStyle = '#00000030'; for (let i = 0; i < 24; i++) q.fillRect(i * 8 + (i * 5 % 4), H - 6 + (i % 3), 4, 1)
      for (const [x, h] of weeds) for (let k = 0; k < h; k++) { q.fillStyle = k % 3 ? mix(P.deep, '#5f9a5a') : mix(P.deep, '#8ac07a'); q.fillRect(Math.round(x + Math.sin(t * 1.4 + k * .35 + x) * k * .14), H - 7 - k, 2, 1) }
      for (const b of bub) { b[1] -= .25; if (b[1] < 3) { b[1] = H - 8; b[0] = (b[0] * 7 + 31) % W } q.fillStyle = '#ffffff50'; q.fillRect(Math.round(b[0] + Math.sin(t * 2 + b[1] * .1) * 2), Math.round(b[1]), 1, 1) }
      if (g.chest && !g.got) { const x = Math.round(X(g.chest.x)), y = H - 20; q.fillStyle = '#6a4028'; q.fillRect(x - 8, y, 16, 12); q.fillStyle = '#8a5a34'; q.fillRect(x - 8, y, 16, 4); q.fillStyle = '#e9bd58'; q.fillRect(x - 1, y + 3, 3, 4); q.fillRect(x - 8, y - 4, Math.round(16 * g.cover / 1.1), 2) }
      // леска и рыба
      const fx = X(g.x), show = g.hid <= 0; q.strokeStyle = g.ten > .7 ? '#ff6a5a' : '#f4f0ff'; q.lineWidth = 1; q.beginPath(); q.moveTo(W / 2, 0); q.quadraticCurveTo((W / 2 + fx) / 2, fy * .4, fx, fy); q.stroke()
      const id = g.f ? g.f.id : 'boot', im = fishArt(id, !G.hero.log?.fish?.[id]), k = g.f ? .62 + g.f.rar * .09 : .6; q.save(); q.globalAlpha = show ? 1 : .13; q.translate(Math.round(fx), Math.round(fy + (g.leap ? -Math.abs(Math.sin(g.leap.t * 3)) * 3 : 0))); if (g.vx > 0) q.scale(-1, 1); q.rotate(Math.sin(t * 16) * .05 * Math.min(1, Math.abs(g.vx) * 2)); q.imageSmoothingEnabled = false; q.drawImage(im, -22 * k, -13 * k, 44 * k, 26 * k); q.restore()
      if (g.leap) { const r = 11 + Math.max(0, g.leap.t) * 24, hot = Math.abs(g.leap.t) <= .2; q.strokeStyle = hot ? '#7fffb0' : '#ffe08a'; q.lineWidth = hot ? 2 : 1; q.beginPath(); q.arc(fx, fy, r, 0, 7); q.stroke(); q.strokeStyle = '#ffffff90'; q.lineWidth = 1; q.beginPath(); q.arc(fx, fy, 12, 0, 7); q.stroke() }
      if (o.mt > 0) { q.fillStyle = o.msg > 0 ? '#7fffb0' : '#ff8a7a'; q.font = '700 12px Handjet, sans-serif'; q.textAlign = 'center'; q.fillText(o.msg > 0 ? 'Подсёк!' : 'Мимо', Math.max(24, Math.min(W - 24, fx)), Math.max(14, fy - 16)) }
    }
    const loop = now => { if (!alive) return; const dt = Math.min(.05, (now - last) / 1000); last = now; o.step(dt); raf = requestAnimationFrame(loop) }
    o.step = dt => { if (o.mt > 0) o.mt -= dt; const dir = (o.keys.has(1) ? 1 : 0) - (o.keys.has(-1) ? 1 : 0), n = Math.max(1, Math.ceil(dt / .017)); for (let i = 0; i < n; i++) g.step(dt / n, dir, dir ? null : o.to); if (g.on && (reel += dt) > .16) { reel = 0; sfx('reel') } draw(performance.now() / 1000); if ((shown += dt) > .08) { shown = 0; tick(x => x + 1) } if (g.over && !o.done) { o.done = true; A.finish(g) } }
    if (import.meta.env.DEV) window.__pool = { g, o }; raf = requestAnimationFrame(loop); return () => { alive = false; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku) }
  }, [])
  const mv = e => { const b = c.current.getBoundingClientRect(); st.current.to = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width * W - W / 2) / (W / 2 - 14))) }, left = Math.round(g.dist * 12)
  return <><div className="tank"><canvas ref={c} width={W} height={H} aria-label="Рыба под водой. Ведите луч за ней" onPointerDown={e => { try { c.current.setPointerCapture(e.pointerId) } catch { } mv(e) }} onPointerMove={e => (e.buttons || e.pointerType === 'touch') && mv(e)} /><div className={'tens' + (g.ten > .7 ? ' hot' : '')} role="img" aria-label={`Натяжение лески ${Math.round(g.ten * 100)}%`}><i style={{ height: Math.min(100, g.ten * 100) + '%' }} /><span>леска</span></div></div>
    <p className="fstat"><span>{g.f ? F.MOVE[g.move][0].toUpperCase() + F.MOVE[g.move].slice(1) : 'Что-то тяжёлое'}</span><b>{left > 0 ? `осталось ${left} м` : 'почти у берега'}</b></p><button className={'leapbtn' + (g.leap ? ' cta' : '')} disabled={!g.leap} onPointerDown={e => { e.preventDefault(); st.current.tap?.() }}>{g.leap ? 'Рыба прыгает! Подсекай, когда кольцо сойдётся' : 'Держите рыбу в луче'}</button></>
}
const mix = (a, b) => { const p = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), q = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return `rgb(${p.map((v, i) => (v + q[i]) >> 1)})` }
// ─── «Змеиные кольца»: подсечка, когда голова змеи в золотом фонарике ───
// круг сверху: где змея и где золотой фонарик — его видно всегда, даже если в мире он за поплавком или вне кадра
function Radar() {
  const ref = useRef(null)
  useEffect(() => { let id; const draw = () => { id = requestAnimationFrame(draw); const cv = ref.current, c = CO.dbgCoil(); if (!cv || !c) return; const g = cv.getContext('2d'), W = cv.width, M = W / 2, R = W * .36, t = performance.now() / 1000
    g.clearRect(0, 0, W, W); g.fillStyle = '#0a2a2acc'; g.beginPath(); g.arc(M, M, M - 2, 0, 7); g.fill(); g.strokeStyle = '#3ff0d855'; g.lineWidth = 2; g.beginPath(); g.arc(M, M, R, 0, 7); g.stroke()
    const win = CO.RULE.win + c.R * .02, ta = c.lamps[c.target].a; if (c.st === 'play') { g.strokeStyle = '#ffe08a'; g.lineWidth = 14 + Math.sin(t * 9) * 3; g.globalAlpha = .55; g.beginPath(); g.arc(M, M, R, ta - win, ta + win); g.stroke(); g.globalAlpha = 1 }
    c.lamps.forEach((l, i) => { const hot = i === c.target && c.st === 'play', x = M + Math.cos(l.a) * R, y = M + Math.sin(l.a) * R; g.fillStyle = hot ? '#ffe08a' : '#3ff0d8'; g.shadowColor = g.fillStyle; g.shadowBlur = hot ? 16 : 4; g.beginPath(); g.arc(x, y, hot ? 9 + Math.sin(t * 9) * 2 : 5, 0, 7); g.fill() }); g.shadowBlur = 0
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(M, M, 4, 0, 7); g.fill()
    if (c.st === 'play') { for (let k = 6; k >= 0; k--) { const a = c.a - c.dir * k * .09, x = M + Math.cos(a) * R, y = M + Math.sin(a) * R; g.fillStyle = k ? `rgba(122,255,224,${.5 - k * .06})` : '#ffffff'; g.beginPath(); g.arc(x, y, k ? 7 - k * .6 : 8, 0, 7); g.fill() }
      const near = Math.abs(((ta - c.a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) <= win; if (near) { g.strokeStyle = '#ffe08a'; g.lineWidth = 3; g.beginPath(); g.arc(M, M, M - 4, 0, 7); g.stroke() } }
  }; draw(); return () => cancelAnimationFrame(id) }, [])
  return <canvas ref={ref} className="coilradar" width="220" height="220" aria-label="Где змея и золотой фонарик" />
}
function Coil({ c }) {
  useEffect(() => { const k = e => { if ((e.code === 'Space' || e.code === 'KeyW') && !e.repeat) { e.preventDefault(); CO.tap() } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  const fresh = !!c.at && Date.now() - c.at < 900
  return <div className="coilui"><p className="fstat"><span>Подсечки</span><b className="coilhits">{Array.from({ length: c.need || 0 }, (_, i) => <i key={i} className={i < c.hits ? 'on' : ''} />)}</b></p><p className="fstat"><span>Леска</span><b className="coilmiss">{Array.from({ length: c.max || 3 }, (_, i) => <i key={i} className={i < (c.max - c.miss) ? 'on' : ''} />)}</b></p><div className="coiltime"><i style={{ width: Math.round((c.left ?? 1) * 100) + '%' }} /></div>
    <Radar />{fresh && <p className={'coilmsg ' + (c.good ? 'g' : 'b')}>{c.msg}</p>}<button className="cta big bang" onPointerDown={e => { e.preventDefault(); CO.tap() }}>Подсечь!</button><p className="hint">Змея кружит под водой. Жмите, когда белая голова на круге заходит в <b style={{ color: '#ffe08a' }}>золотую дугу</b>. Круг светится — пора!</p></div>
}
function Cast() { // бегунок: чем ближе к середине, тем лучше рыба
  const [x, setX] = useState(0), r = useRef(0); useEffect(() => { let raf; const t0 = performance.now(), f = n => { r.current = Math.sin((n - t0) / 520); setX(r.current); raf = requestAnimationFrame(f) }; raf = requestAnimationFrame(f); const k = e => { if ((e.code === 'Space' || e.code === 'KeyW') && !e.repeat) { e.preventDefault(); go() } }; addEventListener('keydown', k); return () => { cancelAnimationFrame(raf); removeEventListener('keydown', k) } }, [])
  const go = () => A.cast(Math.max(0, 1 - Math.abs(r.current) * 1.25))
  return <><div className="castbar" aria-hidden="true"><i /><b style={{ left: 50 + x * 47 + '%' }} /></div><button className="cta big" onClick={go}>Забросить</button><p className="hint">Поймайте середину: там глубже и рыба лучше.</p></>
}
export default function Fishing() {
  const s = use(q => q.fish), h = use(q => q.hero); useEffect(() => { const k = e => { if ((e.code === 'Space' || e.code === 'KeyW') && !e.repeat && ['wait', 'bite'].includes(S.fish?.st)) { e.preventDefault(); A.strike() } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  if (!s) return null; const { st } = s
  if (st === 'done') {
    const g = s.got, f = g && F.FISH[g.id], J = g && F.JUNK[g.id]; if (!g) { const kn = h.log?.fish?.[s.lost]; return <section className="catch lost"><Fish id={s.lost} w={150} shadow={!kn} /><h3>Сорвалась!</h3><p>{kn && F.FISH[s.lost] ? `${F.FISH[s.lost].name} передаёт привет.` : 'Леска лопнула. Что это было, теперь знает только вода.'}</p><div className="row"><button className="cta" onClick={A.again}>Ещё раз</button><button onClick={A.stop}>Хватит</button></div></section> }
    return <section className="catch" style={{ '--rc': f ? RARITY_COLOR[f.rar] : '#8a7f8f' }}>{g.first && <em className="fresh2">Новая запись!</em>}<Fish id={g.id} w={176} /><h3>{f ? f.name : J[0]}</h3>{f && <p className="cm"><b style={{ color: RARITY_COLOR[f.rar] }}>{F.RAR[f.rar]}</b><span>{g.cm} см</span>{g.record && <span className="up">Ваш рекорд!</span>}{g.perfect && <span className="up">Идеально</span>}</p>}<p className="say2">{f ? f.text : J[1]}</p>
      <p className="gain">{f && <span>+{R.fishHeal(h, f)} здоровья{f.boon && f.boon !== 'gold' ? `, ${F.BOON[f.boon]}` : ''}</span>}{g.xp > 0 && <span>+{g.xp} опыта</span>}{g.gold > 0 && <Gold n={'+' + g.gold} />}</p>{g.level && <p className="lvl">Новый уровень: {g.level}!</p>}{g.chest && <p className="gain chest2"><b>Сундук со дна:</b><Gold n={'+' + g.chest.gold} /><span><Ico id={g.chest.mat[0]} size={26} />×{g.chest.mat[1]}</span>{g.chest.it && <span style={{ color: RARITY_COLOR[g.chest.it.rar] }}><Ico id={g.chest.it.icon} rar={g.chest.it.rar} size={26} />{g.chest.it.name}</span>}</p>}
      <div className="row"><button className="cta" onClick={A.again}>Ещё раз</button>{f && h.hp < R.derive(h).hp && L.count(h, 'f_' + g.id) > 0 && <button onClick={() => A.eat(g.id)}>Съесть сейчас</button>}<button onClick={A.stop}>Хватит</button></div></section>
  }
  return <section className={'rodbox st-' + st}><header><b>{F.WATERS[s.w].name}</b><button className="x" aria-label="Закончить рыбалку" onClick={A.stop}>×</button></header>{st === 'aim' ? <Cast /> : st === 'fight' ? (s.coil ? <Coil c={s.coil} /> : <Pool g={s.fight} w={s.w} />) : <><button className={'big' + (st === 'bite' ? ' cta bang' : '')} onPointerDown={e => { e.preventDefault(); A.strike() }}>{st === 'bite' ? 'Тяни!' : 'Подсечь'}</button><p className="hint" role="status">{{ fly: 'Летит…', wait: 'Ждём. Не подсекайте, пока поплавок не уйдёт под воду.', bite: 'Клюёт!', late: 'Поздно, ушла. Придёт другая.', spook: 'Рано! Рыба испугалась и уплыла.' }[st]}</p></>}</section>
}
// ─── Снасти: удочки и продажа рыбы ───
export function Tackle({ h }) {
  const cur = h.rod | 0, n = F.RODS[cur + 1], list = Object.entries(h.mats || {}).filter(([id, k]) => L.MATS[id]?.fish && k > 0).sort((a, b) => L.matPrice(b[0]) - L.matPrice(a[0])), sum = list.reduce((a, [id, k]) => a + L.matPrice(id) * k, 0)
  const sell = (id, k) => { const x = G.hero; k = Math.min(k, L.count(x, id)); if (!k) return; L.add(x, id, -k); x.gold += L.matPrice(id) * k; sfx('coin'); commit() }, buy = () => { const x = G.hero; if (x.gold < n.cost) return toast('Не хватает золота', 'warn'); x.gold -= n.cost; x.rod = cur + 1; sfx('level'); commit() }
  return <Panel title="Снасти" onClose={() => set({ panel: null })}><p className="purse"><Gold n={h.gold} /><span>Рыбак {F.angler(h)} уровня</span></p><ul className="list">{F.RODS.map((r, i) => <li key={r.name} className={'item' + (i === cur ? ' full' : '')} style={{ opacity: i > cur + 1 ? .55 : 1 }}><Ico id="rod" rar={i} size={40} /><div><b>{r.name}</b><small>{r.text}{i ? ` Луч шире на ${Math.round(r.zone / .29 * 100)}%, леска крепче на ${Math.round(r.line * 60)}%, редкая рыба чаще.` : ''}</small></div><div className="acts">{i === cur ? <span className="hint">В руках</span> : i === cur + 1 ? <button className="cta" disabled={h.gold < r.cost} onClick={buy}><Gold n={r.cost} /></button> : null}</div></li>)}</ul>
    <h3>Продать рыбу</h3>{list.length ? <>{list.length > 1 && <button onClick={() => list.forEach(([id, k]) => sell(id, k))}>Продать всю <Gold n={sum} /></button>}<ul className="list">{list.map(([id, k]) => <li className="item" key={id}><Fish id={id.slice(2)} w={62} /><div><b>{L.MATS[id].name} ×{k}</b><small>{F.RAR[F.FISH[id.slice(2)].rar]}, лечит на {F.FISH[id.slice(2)].heal}%</small></div><div className="acts"><button onClick={() => sell(id, 1)}><Gold n={L.matPrice(id)} /></button></div></li>)}</ul></> : <p className="hint">Ведро пустое. Вода рядом.</p>}</Panel>
}

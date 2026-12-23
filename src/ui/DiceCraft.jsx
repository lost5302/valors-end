// Мастерская кубика: кубик крутится в окне, любую деталь можно примерить, купленное сразу идёт в бой.
import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { set, toast } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as DL from '../game/dicelook.js'
import { Panel, Gold } from './bits.jsx'
import { sfx } from '../sfx.js'

const close = () => set({ panel: null }), H = () => G.hero
const TABS = [...DL.SLOTS, 'color', 'sets'], TNAME = { color: 'Цвета', sets: 'Наборы' }
const CNAME = { body: 'Кубик', ink: 'Цифры', edge: 'Края', glow: 'Свечение' }

// живой кубик: своя маленькая сцена; throwIt(v) — пробный бросок с нужным числом
function Preview({ look, cmd }) {
  const ref = useRef(null), st = useRef({})
  useEffect(() => {
    const cv = ref.current, ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 50)
    cam.position.z = 10; const a = new THREE.DirectionalLight('#fff4e0', 2.6); a.position.set(-2, 4, 6); sc.add(a, new THREE.AmbientLight('#cbbfe0', 1.1))
    ren.setPixelRatio(Math.min(2, devicePixelRatio || 1)); st.current = { ren, sc, cam, D: null, an: null, t: 0 }
    let raf, last = performance.now(); const tick = now => { raf = requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000), s = st.current; last = now; s.t += dt; const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * ren.getPixelRatio())) { ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
      const D = s.D; if (D) { if (s.an) { s.an.t += dt; const q = Math.min(1, s.an.t / 1.05); D.move(s.an, q, cam.aspect * .55, false); D.g.position.y -= 1.05; if (q >= 1 && !s.an.done) { s.an.done = 1; D.land(s.an.v === 20, s.an.v === 1); s.hold = 1.6 } if (s.an.done && (s.hold -= dt) < 0) { s.an = null; D.reset() } } else { D.g.position.set(0, Math.sin(s.t * 1.6) * .08, 0); D.g.scale.setScalar(1.75); D.mesh.rotation.set(s.t * .5, s.t * .8, 0) } D.update(dt, s.t) }
      ren.render(sc, cam) }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); st.current.D?.dispose(); ren.dispose() }
  }, [])
  useEffect(() => { const s = st.current; if (!s.sc) return; s.D?.dispose(); s.D = DL.makeDie(look).attach(s.sc); s.an = null }, [DL.keyOf(look)])
  useEffect(() => { const s = st.current; if (!cmd || !s.D) return; s.D.reset(); s.D.mesh.rotation.set(0, 0, 0); s.an = { t: 0, v: cmd.v, ax: new THREE.Vector3(Math.random() - .5, 1, Math.random() - .5).normalize(), to: s.D.target(cmd.v), side: -1, spin: 15 + Math.random() * 5, s: 1.6 } }, [cmd])
  return <canvas ref={ref} className="diceview" aria-label="Ваш кубик" />
}

export function DiceCraft({ h }) {
  const mine = DL.look(H()), [draft, setDraft] = useState(mine), [tab, setTab] = useState('shape'), [cmd, setCmd] = useState(null), [, re] = useState(0)
  const own = (s, id) => DL.owns(H(), s, id), wear = (s, v) => { DL.pick(H(), s, v); commit(); re(x => x + 1) }
  const tryOn = (s, id) => { setDraft(d => ({ ...d, [s]: id })); if (own(s, id)) wear(s, id) }
  const buy = (s, id) => { const p = DL.part(s, id); if (H().gold < p.price) { toast('Не хватает золота', 'warn'); sfx('miss'); return } if (!DL.buy(H(), s, id)) return; sfx('coin'); wear(s, id); toast(`${DL.PARTS[s].name}: ${p.name} — ваше`, 'good') }
  const color = (c, v) => { setDraft(d => ({ ...d, [c]: v })); wear(c, v) }
  const missing = l => DL.SLOTS.filter(s => !own(s, l[s])).map(s => DL.part(s, l[s])), cost = l => missing(l).reduce((a, p) => a + p.price, 0)
  const takeSet = l => { setDraft({ ...DL.DEF, ...l }); for (const s of DL.SLOTS) if (own(s, l[s])) DL.pick(H(), s, l[s]); for (const c of Object.keys(CNAME)) DL.pick(H(), c, l[c]); commit(); re(x => x + 1) }
  const buySet = l => { const n = cost(l); if (H().gold < n) { toast('Не хватает золота', 'warn'); sfx('miss'); return } for (const s of DL.SLOTS) if (!own(s, l[s])) DL.buy(H(), s, l[s]); takeSet(l); sfx('level'); toast('Набор ваш', 'good', 'star') }
  const unpaid = missing(draft), dirty = unpaid.length > 0
  const throwIt = v => setCmd({ v, k: Math.random() })
  return <Panel title="Мастерская кубика" onClose={close}>
    <div className="dicecraft">
      <div className="dprev"><Preview look={draft} cmd={cmd} />
        <div className="row"><button onClick={() => throwIt(2 + Math.floor(Math.random() * 17))}>Бросить</button><button onClick={() => throwIt(20)}>Двадцать</button><button onClick={() => throwIt(1)}>Единица</button></div>
        {dirty ? <p className="hint">Примерка: {unpaid.map(p => p.name).join(', ')}. В бою пока ваш прежний кубик.</p> : <p className="hint">Такой кубик полетит в каждом бою. Его видят и соперники на арене.</p>}
        <p className="purse"><Gold n={h.gold} /></p></div>
      <div className="dtabs" role="tablist">{TABS.map(t => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{TNAME[t] || DL.PARTS[t].name}</button>)}</div>
      {DL.PARTS[tab] && <ul className="list dparts">{DL.PARTS[tab].list.map(p => { const o = own(tab, p.id), on = mine[tab] === p.id, see = draft[tab] === p.id; return <li key={p.id} className={'item' + (on ? ' next' : '') + (see && !on ? ' see' : '')} onClick={() => tryOn(tab, p.id)}>
        <div><b>{p.name}{on ? ' · у вас' : ''}</b>{p.about && <small>{p.about}</small>}</div>
        <div className="acts">{!o ? <button className="cta" disabled={h.gold < p.price} onClick={e => { e.stopPropagation(); buy(tab, p.id) }}><Gold n={p.price} /></button> : !on ? <button onClick={e => { e.stopPropagation(); tryOn(tab, p.id) }}>Выбрать</button> : null}</div></li> })}</ul>}
      {tab === 'color' && <div className="dcolors">{Object.entries(CNAME).map(([c, n]) => <div key={c}><b>{n}</b><div className="sw">{DL.COLORS.map(v => <button key={v} aria-label={v} aria-pressed={draft[c] === v} style={{ background: v }} onClick={() => color(c, v)} />)}<label className="own" style={{ background: draft[c] }}><input type="color" value={draft[c]} onChange={e => color(c, e.target.value)} aria-label={`Свой цвет: ${n}`} /></label></div></div>)}<p className="hint">Цвета бесплатные. Последний квадрат — любой свой цвет.</p></div>}
      {tab === 'sets' && <ul className="list dparts">{DL.SETS.map(S => { const n = cost(S.l); return <li key={S.name} className="item" onClick={() => setDraft({ ...DL.DEF, ...S.l })}><div className="dset">{[S.l.body, S.l.ink, S.l.edge, S.l.glow].map(c => <i key={c} style={{ background: c }} />)}</div><div><b>{S.name}</b><small>{DL.SLOTS.map(s => DL.part(s, S.l[s]).name).filter((x, i) => DL.SLOTS[i] !== 'font').slice(0, 6).join(' · ')}</small></div>
        <div className="acts">{n ? <button className="cta" disabled={h.gold < n} onClick={e => { e.stopPropagation(); buySet(S.l) }}><Gold n={n} /></button> : <button onClick={e => { e.stopPropagation(); takeSet(S.l) }}>Надеть</button>}</div></li> })}</ul>}
    </div>
  </Panel>
}

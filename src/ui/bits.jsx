import React, { useEffect, useRef } from 'react'
import { use } from '../store.js'
import { thumb, bust, setStage } from '../game/engine.js'
import { portrait, icon, iconURL, lively, RARITY_COLOR } from '../game/sprites.js'
import { ART } from '../game/uniques.js'
import { itemLines, RARITY } from '../game/rules.js'
const urls = new Map(), url = (k, f) => urls.get(k) || (urls.set(k, f().toDataURL()), urls.get(k))
export const Face = ({ race, look, size = 64 }) => <img className="px face" alt="" width={size} height={size} src={url('p' + race + (look ? JSON.stringify(look) : ''), () => portrait(race, look))} />
export const Ico = ({ id, rar = 0, size = 32 }) => <img className={ART[id] ? 'art' : 'px'} alt="" width={size} height={size} src={lively(id, rar) ? iconURL(id, rar) : url('i' + id + rar, () => icon(id, rar))} />
export const Mob = ({ kind, size = 48 }) => <img className="px" alt="" height={size} src={thumb(kind)} />
// лицо именно вашего героя: раса, класс и надетые вещи
export const Bust = ({ h, size = 56 }) => <img className="px" alt="" width={size} height={size} src={bust(h)} />
// живая фигура героя, её можно крутить пальцем или мышью
export function Figure({ children }) {
  const c = useRef(), s = useRef(), x = useRef(0); useEffect(() => { s.current = setStage(c.current); return () => setStage(null) }, [])
  return <div className="figure"><canvas ref={c} width={176} height={232} aria-label="Ваш герой" onPointerDown={e => { x.current = e.clientX; s.current.drag = true; try { c.current.setPointerCapture(e.pointerId) } catch { } }} onPointerMove={e => { if (s.current.drag) { s.current.turn += (e.clientX - x.current) * .02; x.current = e.clientX } }} onPointerUp={() => (s.current.drag = false)} onPointerCancel={() => (s.current.drag = false)} />{children}</div>
}
export const Bar = ({ v, max, kind, label }) => <div className={'bar ' + kind} role="img" aria-label={`${label}: ${v} из ${max}`}><i style={{ width: Math.max(0, Math.min(100, (v / max) * 100)) + '%' }} /><span>{v}/{max}</span></div>
export const Gold = ({ n }) => <span className="gold"><i />{n}</span>
export function ItemRow({ it, children, cmp }) {
  return <li className="item"><Ico id={it.icon} rar={it.rar} size={40} /><div><b style={{ color: RARITY_COLOR[it.rar] }}>{it.nick ? `«${it.nick}» · ` : ''}{it.name}</b><small>{RARITY[it.rar]}, ур. {it.lvl}. {itemLines(it).join(', ')}</small>{cmp}</div><div className="acts">{children}</div></li>
}
// окно одевается под край, где стоит герой: город, лес, поле, Сад, подземелье, арена, деревня
export const regionOf = loc => !loc ? 'town' : loc === 'garden' || loc === 'in_wake' || loc.startsWith('in_g_') ? 'garden' : loc === 'port' || loc.startsWith('in_p_') || loc.startsWith('isle_') ? 'port' : loc === 'in_arena' ? 'arena' : loc.startsWith('vil_') ? 'village' : ['in_l_mill', 'in_l_hunt'].includes(loc) ? 'forest' : ['in_l_sut', 'in_l_chap'].includes(loc) ? 'field' : ['forest', 'field', 'dungeon'].includes(loc) ? loc : 'town'
export function Panel({ title, onClose, children, skin = '' }) {
  const r = useRef(), loc = use(s => s.loc); useEffect(() => { r.current?.focus() }, [title])
  return <div className="veil" onPointerDown={e => e.target === e.currentTarget && onClose?.()}><section ref={r} tabIndex={-1} className={'panel reg-' + regionOf(loc) + ' ' + skin} role="dialog" aria-label={title}><i className="pcorner tl" /><i className="pcorner tr" /><i className="pcorner bl" /><i className="pcorner br" /><header><h2>{title}</h2>{onClose && <button className="x" onClick={onClose} aria-label="Закрыть">×</button>}</header><div className="body">{children}</div></section></div>
}
export const Stat = ({ children }) => <dl className="stats">{children.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

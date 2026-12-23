// Сундук в доме героя и полка с трофеями
import React, { useState } from 'react'
import { set, toast } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as R from '../game/rules.js'
import * as L from '../game/loot.js'
import * as ST from '../game/stash.js'
import { TROPHY } from '../game/trophies.js'
import { Panel, Ico, Mob } from './bits.jsx'
import { Slot, Cmp } from './Panels.jsx'
import { Mats, bag } from './Craft.jsx'
import { sfx } from '../sfx.js'
const close = () => set({ panel: null }), H = () => G.hero, KIND = [['', 'Всё'], ['weapon', 'Оружие'], ['armor', 'Одежда'], ['amulet', 'Амулеты']]
const sort = l => [...l].sort((a, b) => b.rar - a.rar || b.lvl - a.lvl || a.name.localeCompare(b.name)), fit = (it, k) => !k || (k === 'armor' ? !['weapon', 'amulet'].includes(it.slot) : it.slot === k)
export function Chest({ h, gift }) {
  const s = ST.look(h), [sel, setSel] = useState(null), [mat, setMat] = useState(null), [k, setK] = useState(''), inBox = s.i.find(x => x.id === sel), it = inBox || h.inv.find(x => x.id === sel), mine = sort(s.i.filter(x => fit(x, k))), bagI = sort(h.inv.filter(x => fit(x, k))), mb = Object.entries(s.m).filter(([id, n]) => L.MATS[id] && n > 0).sort((a, b) => L.MATS[b[0]].lvl - L.MATS[a[0]].lvl), my = bag(h)
  const move = x => { const e = s.i.includes(x) ? ST.take(H(), x.id) : ST.put(H(), x.id); if (e) { sfx('miss'); return toast(e, 'warn') } sfx('door'); setSel(null); commit() }
  const all = () => { const n = ST.putAll(H()); if (n) { sfx('door'); toast(`Убрано вещей: ${n}`, 'good'); commit() } else toast('Убирать нечего', 'warn') }
  const mv = n => { const [side, id] = mat, q = side === 'box' ? ST.matTake(H(), id, n) : ST.matPut(H(), id, n); if (q) { sfx('coin'); commit(); if (!(side === 'box' ? H().stash.m[id] : L.count(H(), id))) setMat(null) } }
  const Grid = ({ l, empty }) => l.length ? <div className="grid">{l.map(x => <span key={x.id} onDoubleClick={() => move(x)}><Slot it={x} on={sel === x.id} onClick={() => { setMat(null); setSel(x.id) }} /></span>)}</div> : <p className="count">{empty}</p>
  const n = mat && (mat[0] === 'box' ? s.m[mat[1]] || 0 : L.count(h, mat[1]))
  return <Panel title="Ваш сундук" skin="pack coffer" onClose={close}>{gift}
    <p className="story">Крышка скрипит по-домашнему. Что положите здесь, найдёте в любом своём доме. Гибель сундук не трогает.</p>
    <div className="tabs four">{KIND.map(([id, t]) => <button key={id} type="button" aria-pressed={k === id} className={k === id ? 'cta' : ''} onClick={() => setK(id)}>{t}</button>)}</div>
    <div className="tag" aria-live="polite">{it ? <><Ico id={it.icon} rar={it.rar} size={56} /><div><b style={{ color: ['#5a4a52', '#2f6a3a', '#22548f', '#73309a', '#a8480f'][it.rar] }}>{it.name}</b><small>{R.RARITY[it.rar]}, уровень {it.lvl}</small><small>{R.itemLines(it).join(', ')}</small><Cmp it={it} h={h} /></div><button className="cta" onClick={() => move(it)}>{inBox ? 'Забрать' : 'Положить'}</button></> : mat ? <><Ico id={mat[1]} size={56} /><div><b>{L.MATS[mat[1]].name}, {n}</b><small>{mat[0] === 'box' ? 'В сундуке' : 'В рюкзаке'}</small></div><span className="acts">{[1, 10].filter(q => q === 1 || n >= 10).map(q => <button key={q} onClick={() => mv(q)}>{mat[0] === 'box' ? 'Взять' : 'Убрать'} {q}</button>)}{n > 1 && <button className="cta" onClick={() => mv(n)}>Все</button>}</span></> : <p>Коснитесь вещи, чтобы рассмотреть. Двойное касание сразу перекладывает.</p>}</div>
    <div className="inside"><h3 className="pouch">В сундуке</h3><Grid l={mine} empty={k ? 'Такого здесь нет' : 'Пока пусто. Самое время навести порядок'} /><p className="count">{s.i.length} из {ST.ROOM}</p>{mb.length > 0 && <Mats list={mb} sel={mat?.[0] === 'box' ? mat[1] : null} onPick={id => { setSel(null); setMat(['box', id]) }} />}</div>
    <div className="inside"><h3 className="pouch">В рюкзаке</h3><Grid l={bagI} empty={k ? 'Такого в рюкзаке нет' : 'Рюкзак пуст'} /><p className="count">{h.inv.length} из {R.BAG}</p>{h.inv.length > 1 && <button type="button" onClick={all}>Убрать всё в сундук</button>}{my.length > 0 && <Mats list={my} sel={mat?.[0] === 'bag' ? mat[1] : null} onPick={id => { setSel(null); setMat(['bag', id]) }} />}{my.length > 1 && <button type="button" onClick={() => { let q = 0; for (const [id, c] of my) q += ST.matPut(H(), id, c); if (q) { sfx('coin'); commit() } }}>Убрать все материалы</button>}<p className="hint">Мастерская берёт материалы только из рюкзака.</p></div>
  </Panel>
}
export function Trophies({ h }) {
  const got = TROPHY.filter(([k]) => h.felled?.includes(k) || h.slain?.[k]).length
  return <Panel title="Полка трофеев" onClose={close}><p className="story">{got ? `Побеждено хозяев и вожаков: ${got} из ${TROPHY.length}. Фигурки вырезаны по памяти, поэтому немного льстят.` : 'Полка пустая и очень на что-то надеется.'}</p><ul className="list">{TROPHY.map(([k, t]) => { const on = h.felled?.includes(k) || h.slain?.[k]; return <li className="item" key={k} style={on ? null : { opacity: .45 }}><Mob kind={k} size={48} /><div><b>{on ? R.MOBS[k].name : '???'}</b><small>{on ? t : 'Место ждёт'}</small></div></li> })}</ul></Panel>
}

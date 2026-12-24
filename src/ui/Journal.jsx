import Life from './Life.jsx'
import React, { useEffect, useState } from 'react'
import { use, set } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as J from '../game/journal.js'
import * as F from '../game/fish.js'
import * as L from '../game/loot.js'
import * as R from '../game/rules.js'
import { Panel, Ico, Gold } from './bits.jsx'
import { Bestiary } from './Craft.jsx'
import { Fish } from './Fishing.jsx'
import { RARITY_COLOR } from '../game/sprites.js'
import { ARMS_LIST } from '../game/arms.js'
import { Seal, TabIcon, Stat, Chest } from './BookIcons.jsx'
const INK = ['#5a4a52', '#2f6a3a', '#22548f', '#73309a', '#a8480f'], SLOT = R.SLOTS
const TABS = [['life', 'Путь', 'boot'], ['ach', 'Подвиги', 'star'], ['fish', 'Рыба', 'f_okun'], ['beasts', 'Чудовища', 'skull'], ['gear', 'Вещи', 'sword'], ['mats', 'Находки', 'wolfhide']]
const Meter = ({ v }) => <div className="meter2"><i style={{ width: v[0] / v[1] * 100 + '%' }} /><span>{v[0]} из {v[1]}</span></div>
function Feats({ h }) {
  const [g, setG] = useState('near'), done = h.log?.ach || {}, rows = J.ACH.map(a => ({ a, v: Math.min(a.n, a.f(h)), ok: !!done[a.id] })), list = g === 'near' ? rows.filter(r => !r.ok).sort((x, y) => y.v / y.a.n - x.v / x.a.n).slice(0, 10) : g === 'done' ? rows.filter(r => r.ok) : rows.filter(r => r.a.g === g).sort((x, y) => x.ok - y.ok), titles = J.ACH.filter(a => a.title && done[a.id])
  return <><label className="field" htmlFor="ttl">Прозвище над головой<select id="ttl" value={h.title || ''} onChange={e => { G.hero.title = e.target.value || null; commit() }}><option value="">Без прозвища</option>{titles.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}</select></label>{!titles.length && <p className="hint">Прозвища дают за подвиги.</p>}
    <label className="field" htmlFor="grp">Показать<select id="grp" value={g} onChange={e => setG(e.target.value)}><option value="near">Почти готово</option><option value="done">Совершённые</option>{Object.entries(J.GROUPS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
    {(() => { const n = Object.keys(done).length, got = h.log?.chests || 0, k = n % J.CHEST_EVERY, c = J.chestGift(got + 1); return <div className="bchest"><Chest size={46} /><div><b>Сундук летописца №{got + 1}</b><small>Ещё {J.CHEST_EVERY - k} подвигов. Внутри: {c.gold} золота, {c.hp + c.mp} зелий, {c.xp} опыта</small><div className="bworld"><i style={{ width: k / J.CHEST_EVERY * 100 + '%' }} /></div></div>{got > 0 && <em>Открыто: {got}</em>}</div> })()}<ul className="feats">{list.map(({ a, v, ok }) => <li key={a.id} className={ok ? 'ok' : ''}><Seal g={a.g} ok={ok} p={a.n ? v / a.n : 0} size={50} /><div><b>{a.name}</b><small>{a.text}{a.title ? `. Прозвище «${a.title}»` : ''}</small>{!ok && <div className="prog"><i style={{ width: v / a.n * 100 + '%' }} /></div>}</div><em>{ok ? 'Есть' : a.n > 1 ? `${Math.floor(v)}/${a.n}` : ''}{!ok && <span className="brew"><Gold n={J.reward(a)} /></span>}</em></li>)}{!list.length && <li className="none">Пока пусто. Всё впереди.</li>}</ul></>
}
function Fishes({ h }) {
  const [w, setW] = useState('river'), [sel, setSel] = useState(null), k = h.log?.fish || {}, list = w === 'junk' ? Object.keys(F.JUNK) : F.inWater(w).map(f => f.id), f = sel && F.FISH[sel], c = sel && k[sel]
  return <><label className="field" htmlFor="wtr">Водоём<select id="wtr" value={w} onChange={e => { setW(e.target.value); setSel(null) }}>{Object.entries(F.WATERS).map(([id, q]) => <option key={id} value={id}>{q.name}: {F.inWater(id).filter(x => k[x.id]).length} из {F.inWater(id).length}</option>)}<option value="junk">Хлам со дна: {Object.keys(F.JUNK).filter(x => k[x]).length} из {Object.keys(F.JUNK).length}</option></select></label>
    <ul className="shelf">{list.map(id => { const q = F.FISH[id], got = k[id]; return <li key={id}><button className={sel === id ? 'on' : ''} style={{ '--rc': q ? RARITY_COLOR[q.rar] : '#8a7f8f' }} onClick={() => setSel(sel === id ? null : id)}>{q && <i className="rib">{F.RAR[q.rar]}</i>}<span className="pic"><Fish id={id} w={96} shadow={!got} /></span><b>{got ? (q ? q.name : F.JUNK[id][0]) : '???'}</b><small>{got ? (q ? `${got[0]} шт., ${got[1]} см` : `${got[0]} шт.`) : q ? F.RAR[q.rar] : 'Не попадалось'}</small></button></li> })}</ul>
    {sel && <div className="note2">{c ? <><b>{f ? f.name : F.JUNK[sel][0]}</b><p>{f ? f.text : F.JUNK[sel][1]}</p>{f && <p>{F.RAR[f.rar]}, {F.MOVE[f.move]}. Бывает от {f.a} до {f.b} см, ваш рекорд {c[1]} см. Лечит на {f.heal}%{f.boon ? `, ${F.BOON[f.boon]}` : ''}.</p>}</> : <><b>Неизвестная рыба</b><p>{f ? `${F.RAR[f.rar]}, ${F.MOVE[f.move]}. Силуэт кого-то напоминает.` : 'Лежит где-то на дне и ждёт.'}</p></>}</div>}</>
}
function Gear({ h }) {
  const [s, setS] = useState('weapon'), [sel, setSel] = useState(null), k = h.log?.items || {}, x = sel && k[sel]
  return <><div className="tabs four" role="tablist">{Object.entries(SLOT).map(([id, n]) => <button key={id} role="tab" aria-selected={s === id} onClick={() => { setS(id); setSel(null) }}>{n}</button>)}</div>
    {sel && <div className="note2"><b>{x ? sel : 'Ещё не найдено'}</b><p>{x ? `${R.RARITY[x[3]]}${J.drawn(x[2]) && J.GEAR[s].some(g => g.list.some(i => i[0] === sel && i[2] === null)) ? ', лучшая из найденных' : ''}. Находили ${x[0]} раз, лучший уровень ${x[1]}.` : 'Название впишется само, когда вещь попадёт к вам в руки.'}</p></div>}
    {J.GEAR[s].map(g => <section key={g.base} className="rack"><h3>{g.name} <small>{g.list.filter(i => k[i[0]]).length} из {g.list.length}</small></h3><div>{g.list.map(([n, ico, rar]) => <button key={n} className={(k[n] ? 'got' : '') + (sel === n ? ' on' : '')} style={{ '--rc': k[n] ? RARITY_COLOR[rar ?? k[n][3]] : '#a88c66' }} aria-label={k[n] ? n : rar === null ? 'Не найдено' : `Не найдено, ${R.RARITY[rar].toLowerCase()}`} onClick={() => setSel(sel === n ? null : n)}><Ico id={ico} rar={rar ?? 0} size={34} /></button>)}</div></section>)}</>
}
function Finds({ h }) {
  const k = h.log?.mats || {}, [sel, setSel] = useState(null)
  return <>{sel && <div className="note2"><b>{k[sel] ? L.MATS[sel].name : 'Ещё не найдено'}</b><p>Падает с: {L.sources(sel).map(([m, p]) => h.slain?.[m] ? `${R.MOBS[m].name.toLowerCase()} ${p}%` : '???').join(', ')}.</p></div>}<section className="rack"><div>{Object.keys(L.MATS).filter(id => !L.MATS[id].fish).map(id => <button key={id} className={(k[id] ? 'got' : '') + (sel === id ? ' on' : '')} style={{ '--rc': '#a88c66' }} aria-label={k[id] ? L.MATS[id].name : 'Не найдено'} onClick={() => setSel(sel === id ? null : id)}><Ico id={id} size={34} /></button>)}</div></section></>
}
export default function Journal({ h }) {
  const [tab, setTab] = useState(use(s => s.panel.tab) || 'life'), T = J.totals(h), C = { life: Life, ach: Feats, fish: Fishes, beasts: Bestiary, gear: Gear, mats: Finds }[tab], all = [T.fish, T.beasts, T.gear, T.mats, T.ach], pc = Math.floor(all.reduce((a, v) => a + v[0] / v[1], 0) / all.length * 100)
  useEffect(() => { if (G.hero.log?.news) { G.hero.log.news = 0; commit() } }, [])
  return <Panel title="Летопись" skin="tome book2" onClose={() => set({ panel: null })}><div className="bhead"><div className="bname"><small>Летопись героя</small><b>{h.name}</b><div className="bworld"><i style={{ width: pc + '%' }} /></div><small>Записано {pc}% мира</small></div><div className="bstats"><Stat k="kills" v={h.kills} n="врагов" /><Stat k="fish" v={J.ev(h, 'fish')} n="рыб" /><Stat k="walk" v={(J.ev(h, 'walk') / 1000).toFixed(1)} n="км" /></div></div>
    <div className="marks" role="tablist">{TABS.map(([id, n, ico]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}><TabIcon id={id} size={30} /><span>{n}</span></button>)}</div>{T[tab] && <Meter v={T[tab]} />}<C h={h} /></Panel>
}

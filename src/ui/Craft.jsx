import React, { useState } from 'react'
import { use, set, S, toast } from '../store.js'
import { G, commit, roll } from '../game/engine.js'
import * as L from '../game/loot.js'
import { canUse } from '../game/skills.js'
import * as R from '../game/rules.js'
import * as T from '../game/trade.js'
import { stat } from '../game/journal.js'
import { Panel, Gold, Ico, Mob, Face } from './bits.jsx'
import { FISH } from '../game/fish.js'
import { RARITY_COLOR } from '../game/sprites.js'
import { sfx, buzz } from '../sfx.js'
import { brewed } from '../game/gardenplay.js'
const close = () => set({ panel: null })
export const Lvl = ({ n, hero }) => <i className={'lv' + (hero && n > hero ? ' over' : '')}>ур. {n}</i>
// пучок материалов: рисунок и количество
export const Mats = ({ list, onPick, sel }) => <div className="mats">{list.map(([id, n]) => <button type="button" key={id} className={sel === id ? 'on' : ''} disabled={!onPick} aria-label={`${L.MATS[id].name}, ${n}`} onClick={() => onPick?.(id)}><Ico id={id} size={40} /><b>{n}</b><Lvl n={L.MATS[id].lvl} /></button>)}</div>
export const fishes = h => Object.entries(h.mats || {}).filter(([id, n]) => L.MATS[id]?.fish && n > 0).sort((a, b) => FISH[b[0].slice(2)].rar - FISH[a[0].slice(2)].rar)
export const bag = h => Object.entries(h.mats || {}).filter(([id, n]) => L.MATS[id] && !L.MATS[id].fish && n > 0).sort((a, b) => L.MATS[b[0]].lvl - L.MATS[a[0]].lvl || b[1] - a[1])
const from = id => L.sources(id).map(([k, p]) => `${R.MOBS[k].name} ${p}%`).join(', ')

// ─── Верстак ───
export function Craft({ h }) {
  const [tab, setTab] = useState('cloak'), [sel, setSel] = useState(null), [lv, setLv] = useState(null), [made, setMade] = useState(null), busy = use(s => !!s.roll), list = L.RECIPES.filter(r => r.tab === tab), r = sel && L.recipe(sel)
  const pick = id => { setSel(id); setLv(null); setMade(null) }
  if (r) {
    const [a, b] = L.range(h, r), lvl = Math.max(a, Math.min(b, lv ?? b)), c = L.cost(r, lvl), no = L.can(h, r, lvl), gear = r.tab !== 'use' && r.tab !== 'oil', ex = gear && L.build(r, lvl, 10)
    const go = async () => { let v = 10; if (gear) { v = await roll({ who: 'me', title: `Мастерская: ${r.name}`, bonus: 0, dc: 2, crit: 18, vs: 'Не испортить' }) } const x = L.craft(G.hero, r.id, lvl, v); if (!x) return; if (x.it) { stat(G.hero, 'craft'); if (v >= 18) stat(G.hero, 'craftq') } sfx(v >= 18 ? 'crit' : 'level'); buzz('good'); commit(); if (x.it) setMade({ it: x.it, v }); else if (x.oil) brewed(x.oil); else toast(x.eat ? 'Вкусно! Здоровье и мана полны' : `${r.name}: готово`, 'good') }
    return <Panel title={r.name} onClose={close}><div className="recipe"><Ico id={r.tab === 'amulet' ? 'am_' + r.id : r.icon} rar={r.rar} size={88} /><div>{gear ? <><b style={{ color: RARITY_COLOR[r.rar] }}>{R.RARITY[r.rar]}</b><p>{R.itemLines(ex).join(', ')}</p>{r.tab === 'weapon' && <small>{['warrior', 'rogue', 'mage', 'priest', 'ranger'].filter(q => canUse(q, r.icon)).map(q => R.CLASSES[q].name).join(', ')}</small>}</> : <p>{r.text}</p>}</div></div>
      {gear && <div className="lvpick"><span>Уровень вещи</span><button disabled={lvl <= a} aria-label="Ниже" onClick={() => setLv(lvl - 1)}>−</button><b>{lvl}</b><button disabled={lvl >= b} aria-label="Выше" onClick={() => setLv(lvl + 1)}>+</button></div>}
      <ul className="list">{c.need.map(([id, n]) => { const k = L.count(h, id); return <li className={'item need' + (k >= n ? ' full' : '')} key={id}><Ico id={id} size={40} /><div><b>{L.MATS[id].name}</b><small>{from(id)}</small></div><strong className={k >= n ? 'up' : 'down'}>{k} / {n}</strong></li> })}</ul>
      {gear && <p className="hint">Бросок d20 решает качество: 18 и выше сделает вещь на ступень лучше, единица — на ступень хуже. Вещь ниже уровнем можно сделать для друга.</p>}
      {made && <div className="errand made"><Ico id={made.it.icon} rar={made.it.rar} size={44} /><div><b>{made.it.name}, ур. {made.it.lvl}</b><small>Выпало {made.v}. {R.RARITY[made.it.rar]}. {R.itemLines(made.it).join(', ')}</small></div></div>}
      <div className="row"><button onClick={() => pick(null)}>Назад</button><button className="cta" disabled={!!no || busy} onClick={go}>Сделать {c.gold > 0 && <Gold n={c.gold} />}</button></div>{no && <p className="hint">{no}</p>}</Panel>
  }
  return <Panel title="Верстак" onClose={close}><p className="purse"><Gold n={h.gold} /><span>Материалы падают с врагов</span></p><div className="tabs six" role="tablist">{Object.entries(L.TABS).map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>
    <ul className="recipes">{list.map(q => { const a = L.range(h, q)[0], no = L.can(h, q, a); return <li key={q.id}><button className={no ? '' : 'ready'} onClick={() => pick(q.id)}><Ico id={q.tab === 'amulet' ? 'am_' + q.id : q.icon} rar={q.rar} size={48} /><span><b>{q.name}</b><small className="parts">{Object.entries(q.need).map(([id, n]) => <span key={id} className={L.count(h, id) >= n ? 'up' : ''}><Ico id={id} size={22} />{Math.min(n, L.count(h, id))}/{n}</span>)}</small></span><Lvl n={q.lvl} hero={h.lvl} /></button></li> })}</ul></Panel>
}

// ─── Книга зверей ───
export const Beasts = p => <Panel title="Книга зверей" onClose={close}><Bestiary {...p} /></Panel>
export function Bestiary({ h }) {
  const [reg, setReg] = useState(0), k = h.slain || {}
  return <><label className="field" htmlFor="reg">Где водятся<select id="reg" value={reg} onChange={e => setReg(+e.target.value)}>{L.REGIONS.map(([n], i) => <option key={n} value={i}>{n}</option>)}</select></label>
    <ul className="list">{L.REGIONS[reg][1].map(m => { const D = L.LOOT[m], M = R.MOBS[m]; return <li className={'item beast' + (k[m] ? '' : ' unseen')} key={m}><Mob kind={m} size={64} /><div><b>{M.name}{M.boss ? ', хозяин' : M.elite ? ', главарь' : ''}</b><small>{k[m] ? `Побеждено: ${k[m]}` : 'Вы ещё не встречались'}</small><div className="drops">{D.m.map(([id, p, a, b]) => <span key={id}><Ico id={id} size={26} />{L.MATS[id].name}{b > 1 ? ` ×${a === b ? a : a + '–' + b}` : ''} <em>{p}%</em></span>)}<span><Ico id={D.gb[0] || 'star'} size={26} />{M.boss ? 'Легендарная вещь' : 'Снаряжение'} <em>{D.g}%</em></span>{m === 'warlord' && <span><Ico id="katana" size={26} />Катана <em>15%</em></span>}<span><Ico id="hpot" size={26} />Зелье <em>{D.p}%</em></span></div></div></li> })}</ul></>
}

// ─── Обмен ───
const Pile = ({ o, title, hero, onItem, onMat, ok, note }) => <section className={'pile' + (ok ? ' ok' : '')}><h3>{title}</h3><ul>{o.its.map(i => <li key={i.id}><button disabled={!onItem} onClick={() => onItem?.(i)}><Ico id={i.icon} rar={i.rar} size={34} /><span><b style={{ color: RARITY_COLOR[i.rar] }}>{i.name}</b><small>{R.itemLines(i).join(', ')}</small></span><Lvl n={i.lvl} hero={hero} /></button></li>)}{Object.entries(o.m).map(([id, n]) => <li key={id}><button disabled={!onMat} onClick={() => onMat?.(id)}><Ico id={id} size={34} /><span><b>{L.MATS[id].name} ×{n}</b></span><Lvl n={L.MATS[id].lvl} hero={hero} /></button></li>)}{o.g > 0 && <li className="sum2"><Gold n={o.g} /></li>}{!o.its.length && !o.g && !Object.keys(o.m).length && <li className="none">Пусто</li>}</ul><p className="seal">{note}</p></section>
export const Trade = () => { const q = use(s => s.trade?.q); return q ? <Deal key={q} /> : null }
function Deal() {
  const t = use(s => s.trade), h = use(s => s.hero), [g, setG] = useState(''), [tab, setTab] = useState('it'); if (!t || !h) return null
  if (t.st === 'ask') return <div className="challenge"><p>Предложили обмен. Ждём ответа: <b>{t.name}</b></p><button onClick={T.cancel}>Отозвать</button></div>
  if (t.st === 'asked') return <Panel title="Вам предлагают обмен"><div className="vsask trade"><Face race={t.look[0]} look={t.look[1]} size={72} /><div><h3>{t.name}</h3><p>Уровень {t.lvl}</p></div></div><div className="row"><button className="cta" onClick={() => T.answer(true)}>Меняться</button><button onClick={() => T.answer(false)}>Не сейчас</button></div></Panel>
  const lock = t.st === 'lock', no = T.block(), inM = id => t.mine.m[id] || 0, inv = h.inv.filter(i => !t.mine.its.some(x => x.id === i.id)), mats = [...bag(h), ...fishes(h)].map(([id, n]) => [id, n - inM(id)]).filter(x => x[1] > 0)
  const putM = (id, n) => T.change(o => { const v = Math.max(0, Math.min(L.count(G.hero, id), (o.m[id] || 0) + n)); if (v) o.m[id] = v; else delete o.m[id] }), gold = v => { const n = Math.max(0, Math.min(h.gold, parseInt(v, 10) || 0)); setG(n ? String(n) : ''); T.change(o => { o.g = n }) }
  return <Panel title={`Обмен: ${t.name}`} skin="deal" onClose={T.cancel}><div className="table2"><Pile o={t.mine} title="Вы отдаёте" hero={t.lvl} ok={t.ok} note={lock || t.ok ? 'Вы согласны' : 'Нажмите на вещь, чтобы забрать'} onItem={!lock && (i => T.change(o => { o.its = o.its.filter(x => x.id !== i.id) }))} onMat={!lock && (id => putM(id, -1))} /><Pile o={t.theirs} title={`${t.name}, ур. ${t.lvl}`} hero={h.lvl} ok={t.his} note={t.his ? 'Согласие получено' : 'Думает…'} /></div>
    <div className="row deal-go"><button className="cta" disabled={!!no || lock} aria-pressed={t.ok} onClick={T.agree}>{lock ? 'Бьём по рукам…' : t.ok ? 'Передумать' : 'Согласен'}</button><button disabled={lock} onClick={T.cancel}>Уйти</button><small className={no ? 'down' : ''}>{no || 'Вещи перейдут, когда согласитесь оба.'}</small></div>
    <div className="tabs" role="tablist">{[['it', `Вещи (${inv.length})`], ['mt', `Материалы (${mats.length})`]].map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>
    {tab === 'it' ? inv.length ? <ul className="list give">{inv.map(i => { const high = i.lvl > t.lvl; return <li key={i.id}><button disabled={high || lock} onClick={() => T.change(o => { o.its.push(i) })}><Ico id={i.icon} rar={i.rar} size={36} /><span><b style={{ color: RARITY_COLOR[i.rar] }}>{i.name}</b><small>{high ? `${t.name} ещё не дорос: нужен ${i.lvl}-й уровень` : R.itemLines(i).join(', ')}</small></span><Lvl n={i.lvl} hero={t.lvl} /></button></li> })}</ul> : <p className="hint">Свободных вещей нет. Надетое снимите в рюкзаке.</p>
      : mats.length ? <ul className="list give">{mats.map(([id, n]) => { const high = L.MATS[id].lvl > t.lvl; return <li key={id} className="pair"><button disabled={high || lock} onClick={() => putM(id, 1)}><Ico id={id} size={36} /><span><b>{L.MATS[id].name} ×{n}</b><small>{high ? `${t.name} ещё не дорос: нужен ${L.MATS[id].lvl}-й уровень` : 'Добавить одну'}</small></span><Lvl n={L.MATS[id].lvl} hero={t.lvl} /></button><button disabled={high || lock} onClick={() => putM(id, n)}>Все</button></li> })}</ul> : <p className="hint">Материалов пока нет, они падают с врагов.</p>}
    <label className="field gold-in" htmlFor="tg">Добавить золото, есть {h.gold}<input id="tg" inputMode="numeric" value={g} disabled={lock} placeholder="0" onChange={e => gold(e.target.value.replace(/\D/g, '').slice(0, 7))} /></label></Panel>
}

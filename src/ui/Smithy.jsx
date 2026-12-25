// Кузнечное дело у мастера: перековка, возвышение, клейма, душа оружия и разбор. Правила в game/smithing.js
import React, { useState } from 'react'
import { set, toast } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as R from '../game/rules.js'
import * as L from '../game/loot.js'
import * as SM from '../game/smithing.js'
import * as ACT from '../game/acts.js'
import { Panel, ItemRow, Gold, Ico } from './bits.jsx'
import { sfx } from '../sfx.js'
const H = () => G.hero, close = () => set({ panel: null })
const Cost = ({ c }) => <span className="smcost"><Gold n={c.gold} />{c.mats.map(([id, n]) => <span key={id} className={L.count(H(), id) >= n ? '' : 'short'}><Ico id={id} size={22} />×{n}</span>)}</span>
// цены материалов у кузнеца: лом дёшев, звёздная сталь дорога (её лучше добывать разбором)
const BUY = { scrap: 14, starsteel: 260 }
const buyPrice = id => Math.round(BUY[id] * R.landPower())

// кнопка в лавке: открывает кузнечное дело этого мастера
export const SmithBtn = ({ at }) => { const M = SM.MASTERS[at]; return <button className="mg-open forge" onClick={() => set({ panel: { id: 'reforge', at } })}><b>Кузнечное дело · {M.who}</b><small>Перековать любимое оружие до своего уровня, выбить клеймо, разобрать на материалы</small></button> }

export function Smithy({ h, at = 'town' }) {
  const M = SM.MASTERS[at] || SM.MASTERS.town, list = [h.eq.weapon, ...h.inv.filter(i => i.slot === 'weapon')].filter(Boolean)
  const [sel, setSel] = useState(h.eq.weapon?.id || list[0]?.id), [roll, setRoll] = useState(null), [sure, setSure] = useState(0), [nick, setNick] = useState(''), [, tick] = useState(0)
  const J = k => { const l = (H().log ||= {}); (l.ev ||= {})['sm_' + k] = (l.ev['sm_' + k] || 0) + 1 }
  const it = list.find(i => i.id === sel), worn = it && h.eq.weapon?.id === it.id, done = () => { commit(); tick(x => x + 1) }
  const anvil = (c, title, after) => { if (!SM.pay(H(), c)) return toast('Не хватает золота или материалов', 'warn'); sfx('coin'); commit(); close(); setTimeout(() => ACT.forge({ title, done: n => { after(n); commit() } }), 60) }
  const buy = (id, n) => { const p = buyPrice(id) * n; if (H().gold < p) return toast('Не хватает золота', 'warn'); H().gold -= p; L.add(H(), id, n); sfx('coin'); done() }
  const mats = <p className="purse smmats"><Gold n={h.gold} />{[SM.SCRAP, SM.STEEL, SM.SHARD].map(id => <span key={id}><Ico id={id} size={24} />{L.count(h, id)}</span>)}</p>
  if (!list.length) return <Panel title={M.place + ' · кузнечное дело'} onClose={close}><p className="story">{M.who}: {M.line}</p>{mats}<p className="hint">Оружия нет ни в руках, ни в сумке.</p></Panel>
  const sl = it ? SM.soulLvl(it) : 0, nextAt = SM.SOUL_AT[sl + 1], props = it?.props || [], free = it ? SM.slots(it) - props.length : 0
  const rc = it && SM.reforgeCost(it, h.lvl), ac = it && (it.rar || 0) < 3 && SM.ascendCost(it), gain = it ? SM.powerAt(it, h.lvl) - (it.dmg || 0) : 0
  const reforge = () => anvil(rc, `Горн: ${M.who}`, n => { J('reforge'); const was = it.lvl, d = SM.reforge(H(), it, n); toast(`${SM.shown(it)}: ур. ${was} → ${it.lvl}, урон +${Math.max(0, d)}${n ? `. Закалка ${'★'.repeat(n)}` : ''}${n === 3 && it.master ? '. Мастерская закалка: попадание +1' : ''}`, 'good', 'star') })
  const ascend = () => anvil(ac, `Горн: ${M.who}`, n => { J('ascend'); SM.ascend(H(), it, n); toast(`${SM.shown(it)} теперь ${R.RARITY[it.rar].toLowerCase()}. Мест под клейма: ${SM.slots(it)}`, 'good', 'star') })
  const brand = id => { const have = props.find(m => m.id === id), t = have ? have.t + 1 : 1, c = SM.markCost(it, t); if (!SM.pay(H(), c)) return toast('Не хватает золота или материалов', 'warn'); const r = R.rnd(1, 20), res = SM.brand(it, id, r); setRoll({ r, id, ok: res.ok, t: res.t }); sfx(r === 20 ? 'crit' : r === 1 ? 'fumble' : 'anvil'); if (res.ok) toast(`${SM.MARKS[id].n} ${'I'.repeat(res.t)} легло на клинок${r >= 18 ? ` (на кости ${r})` : ''}`, 'good'); else { H().gold += Math.round(c.gold / 2); toast(`Единица. Клеймо не легло, ${M.who} возвращает половину золота`, 'warn') } J('brand'); done() }
  return <Panel title={M.place + ' · кузнечное дело'} onClose={close}>
    <p className="story">{M.who}: {M.line}</p>{mats}
    <div className="smbuy">{Object.keys(BUY).map(id => <button key={id} onClick={() => buy(id, 1)}>Купить {L.MATS[id].name.toLowerCase()} <Gold n={buyPrice(id)} /></button>)}<button onClick={() => buy('scrap', 10)}>Лом ×10 <Gold n={buyPrice('scrap') * 10} /></button></div>
    <h3>Какое оружие</h3><ul className="list smpick">{list.map(w => <ItemRow key={w.id} it={w}><button aria-pressed={w.id === sel} onClick={() => { setSel(w.id); setRoll(null); setSure(0) }}>{w.id === sel ? 'Выбрано' : h.eq.weapon?.id === w.id ? 'В руках' : 'Выбрать'}</button></ItemRow>)}</ul>
    {it && <>
      <div className="smsoul"><b>Душа: {SM.SOUL_NAME[sl]}</b><div className="bar"><i style={{ width: `${nextAt ? Math.min(100, ((it.soul || 0) - SM.SOUL_AT[sl]) / (nextAt - SM.SOUL_AT[sl]) * 100) : 100}%` }} /></div><small>{it.soul || 0} {nextAt ? `из ${nextAt} до «${SM.SOUL_NAME[sl + 1]}»` : 'врагов: выше некуда'}. Урон +{sl * SM.SOUL_DMG}%. Душа растёт, только пока оружие в руках, и не пропадает при перековке</small></div>
      <h3>Перековка</h3>
      {it.lvl < h.lvl ? <div className="errand"><div><b>Подтянуть до {h.lvl} уровня</b><small>Урон {it.dmg} → {SM.powerAt(it, h.lvl)}{gain > 0 ? ` (+${gain})` : ''}. Пять ударов у горна: каждая звезда закалки добавляет урон, три звезды — ещё и попадание</small><Cost c={rc} /></div><button className="cta" disabled={!SM.canPay(h, rc)} onClick={reforge}>К наковальне</button></div> : <p className="hint">Оружие уже вашего уровня. Растёте вы — растёт и оно.</p>}
      {ac ? <div className="errand"><div><b>Возвысить: {R.RARITY[(it.rar || 0) + 1].toLowerCase()}</b><small>Редкость на ступень выше: попадание, характеристика и место под клеймо</small><Cost c={ac} /></div><button disabled={!SM.canPay(h, ac)} onClick={ascend}>К наковальне</button></div> : <p className="hint">{it.rar === 4 ? 'Легендарное оружие выше не поднять: его можно только перековывать и клеймить.' : 'Эпическое оружие выше не возвысить.'}</p>}
      <h3>Клейма {props.length}/{SM.slots(it)}</h3>
      {props.length > 0 && <ul className="smmarks">{props.map(m => <li key={m.id} style={{ '--c': SM.MARKS[m.id]?.c }}><b>{SM.MARKS[m.id]?.n} {'I'.repeat(m.t)}</b><small>{SM.markText(m.id, m.t)}</small><button onClick={() => { SM.unbrand(it, m.id); toast('Клеймо сбито. Место свободно', 'warn'); done() }}>Сбить</button></li>)}</ul>}
      {roll && <p className={'smroll ' + (roll.r === 20 ? 'top' : roll.r === 1 ? 'bad' : '')}>На кости <b>{roll.r}</b>{roll.ok ? `: ${SM.MARKS[roll.id].n} ${'I'.repeat(roll.t)}` : ': не легло'}</p>}
      <ul className="list smoffer">{M.marks.map(id => { const have = props.find(m => m.id === id), t = have ? have.t + 1 : 1, c = SM.markCost(it, Math.min(3, t)), full = !have && free <= 0, top = have?.t >= 3
        return <li className="item" key={id} style={{ '--c': SM.MARKS[id].c }}><span className="smdot" /><div><b>{SM.MARKS[id].n}{have ? ` ${'I'.repeat(have.t)}` : ''}</b><small>{SM.MARKS[id].d}. Ступени: {SM.MARKS[id].p.map(p => Math.round(p * 100) + '%').join(' / ')}</small>{!top && <Cost c={c} />}</div><div className="acts"><button disabled={top || full || !SM.canPay(h, c)} onClick={() => brand(id)}>{top ? 'Предел' : full ? 'Нет места' : have ? 'Усилить · d20' : 'Выбить · d20'}</button></div></li> })}</ul>
      <p className="hint">Кость решает: 1 — клеймо не легло, 18–19 — на ступень сильнее, 20 — сразу третья ступень. У каждого кузнеца свои клейма: в Поле, Саду и Порту будут другие.</p>
      {h.sigils?.length > 0 && <><h3>Снятые клейма</h3><ul className="smmarks">{h.sigils.map((s, i) => <li key={i} style={{ '--c': SM.MARKS[s.id]?.c }}><b>{SM.MARKS[s.id]?.n} {'I'.repeat(s.t)}</b><small>Металл помнит знак: ставится без кости</small><button disabled={!props.find(m => m.id === s.id) && free <= 0} onClick={() => { if (SM.setSigil(H(), it, i)) { toast(`${SM.MARKS[s.id].n} перешло на ${SM.shown(it)}`, 'good'); sfx('anvil'); done() } }}>Поставить</button></li>)}</ul></>}
      <h3>Душа и имя</h3>
      {L.count(h, SM.SHARD) > 0 && <div className="errand"><div><b>Влить осколки души ({L.count(h, SM.SHARD)})</b><small>Каждый осколок — восемь поверженных врагов в память этого оружия</small></div><button onClick={() => { const n = SM.pourSoul(H(), it, L.count(H(), SM.SHARD)); toast(`Влито осколков: ${n}. Душа: ${SM.SOUL_NAME[SM.soulLvl(it)].toLowerCase()}`, 'good'); sfx('heal'); done() }}>Влить все</button></div>}
      {sl >= SM.NAME_AT ? <div className="smname"><input value={nick} maxLength={28} placeholder={it.nick || 'Имя оружия'} onChange={e => setNick(e.target.value)} /><button disabled={!nick.trim()} onClick={() => { if (SM.rename(it, nick)) { toast(`Теперь его зовут «${it.nick}»`, 'good', 'star'); setNick(''); J('name'); done() } }}>Дать имя</button></div> : <p className="hint">Имя оружию можно дать, когда душа станет «{SM.SOUL_NAME[SM.NAME_AT]}» ({SM.SOUL_AT[SM.NAME_AT]} врагов).</p>}
      <h3>Разобрать</h3>
      {worn ? <p className="hint">Оружие в руках не разобрать: сначала снимите его.</p> : <div className="errand"><div><b>Разобрать на материалы</b><small>Лом и звёздная сталь по уровню и редкости. Клейма сохранятся у вас, а душа станет осколками</small></div><button className={sure ? 'cta danger' : ''} onClick={() => { if (!sure) return setSure(1); const out = SM.salvage(H(), it); toast(`Разобрано: ${out.map(([id, n]) => `${L.MATS[id].name.toLowerCase()} ×${n}`).join(', ')}`, 'good'); sfx('anvil'); J('salvage'); setSure(0); setSel(H().eq.weapon?.id); done() }}>{sure ? 'Точно разобрать' : 'Разобрать'}</button></div>}
    </>}
  </Panel>
}

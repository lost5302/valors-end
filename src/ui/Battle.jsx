import { effects, when } from '../game/skillbook.js'
import React, { useState } from 'react'
import { use } from '../store.js'
import { actions, derive, CLASSES, potHeal, sip } from '../game/rules.js'
import { act } from '../game/engine.js'
import { sfx } from '../sfx.js'
import { Bar, Bust, Face, Ico, Mob } from './bits.jsx'
import { ME } from '../game/arena.js'
export function Roll() {
  const r = use(s => s.roll); if (!r) return null
  const done = r.value != null, tot = r.value + r.bonus, v = !done ? '' : r.crit ? 'Критический успех!' : r.fumble ? 'Критический провал!' : r.ok ? 'Успех' : 'Провал'
  return <div className={'roll ' + (done ? (r.crit ? 'crit' : r.fumble ? 'fumble' : r.ok ? 'ok' : 'no') : '') + ' ' + r.who} role="status"><b>{r.title}</b>{done ? <><p className="sum"><em>{r.value}</em> {r.bonus >= 0 ? '+' : '−'} {Math.abs(r.bonus)} = {tot} <small>против {r.dc}</small></p><p className="verdict">{v}</p></> : <p className="sum"><small>d20 {r.bonus >= 0 ? '+' : '−'} {Math.abs(r.bonus)}, {r.vs} {r.dc}</small></p>}</div>
}
// друзья в общем бою: здоровье и кто уже сходил
function Allies({ b }) {
  const l = use(s => s.party)?.list || [], o = (b.ros || []).filter(m => m.i !== ME); if (!o.length) return null
  return <ul className="allies">{o.map(m => { const p = l.find(x => x.i === m.i); return <li key={m.i} className={m.dn ? 'down' : m.ok ? 'ok' : ''}>{p && <Face race={p.r} look={p.a} size={28} />}<span><b>{m.n}</b><i><u style={{ width: (p ? Math.max(0, Math.min(100, p.hp / p.mh * 100)) : 0) + '%' }} /></i><small>{m.dn ? 'упал' : m.ok ? 'сходил' : 'выбирает'}</small></span></li> })}</ul>
}
const TAB = { warrior: ['Удар', 'Приёмы'], rogue: ['Удар', 'Уловки'], mage: ['Удар', 'Заклинания'], priest: ['Удар', 'Молитвы'], ranger: ['Выстрел', 'Охота'] }
let full = false // показывать ли подробности о приёмах
let last = null // какая вкладка была открыта в прошлый раз
export default function Battle() {
  const b = use(s => s.battle), hero = use(s => s.hero), rolling = use(s => !!s.roll), [tab, setTab] = useState(last), [give, setGive] = useState(false), [info, setInfo] = useState(full); if (!b) return null
  const h = b.duel ? b.me : hero, d = derive(h), m = b.mob, list = b.duel ? b.list : actions(h, b.ref.st || m, b.st), mine = b.phase === 'player', idle = mine && !rolling, pick = t => { last = tab === t ? null : t; setTab(last); sfx('coin') }, base = id => list.find(a => a.id === id), names = TAB[h.cls], food = list.filter(a => a.tab === 'food'),  kinds = t => { const n = list.filter(a => a.tab === t).length; return `${n} ${n === 1 ? 'вид' : n > 4 ? 'видов' : 'вида'}` }, st = b.st, q = b.dm, fs = b.fst || {}
  const good = [st.guard > 0 && `броня +${st.guard}`, st.ward > 0 && `щит ${st.ward}`, st.rage > 0 && `ярость ${st.rage}`, st.stealth > 0 && `скрытность ${st.stealth}`].filter(Boolean), bad = [st.open && 'открыт', st.poison > 0 && `яд ${st.poison}`, st.fire > 0 && `огонь ${st.fire}`, st.chill > 0 && 'холод −3'].filter(Boolean)
  if (b.duel) { if (fs.weak) bad.push('ослаблены'); if (fs.slow > 0) bad.push('скованы'); for (const [k, n] of [['burn', 'горите'], ['bleed', 'кровь'], ['venom', 'яд'], ['mark', 'метка']]) if (fs[k] > 0) bad.push(`${n} ${fs[k]}`) }
  const foe = [b.duel && fs.ward > 0 && `щит ${fs.ward}`, b.duel && fs.rage > 0 && 'ярость', b.duel && fs.stealth > 0 && 'скрытность', st.stun && 'оглушён', st.burn > 0 && `горит ${st.burn}`, st.venom > 0 && `яд ${st.venom}`, st.bleed > 0 && `кровь ${st.bleed}`, st.slow > 0 && 'скован', st.weak > 0 && 'ослаблен', st.mark > 0 && `метка ${st.mark}`, st.sunder && 'броня −3'].filter(Boolean)
  const Small = ({ id, ico, t }) => { const a = base(id) || { chance: 0 }; return <button className={'root ' + id} disabled={!idle || a.off} onClick={() => act(id)}><Ico id={ico} size={30} /><b>{t}</b><small>{id === 'potion' ? `×${h.pots.hp}` : a.chance + '%'}</small></button> }
  return <div className="battle">
    <div className="vs">
      <div className="side"><Bust h={h} size={44} /><div><b>{h.name}</b><Bar v={h.hp} max={d.hp} kind="hp" label="Здоровье" /><Bar v={h.mp} max={d.mp} kind="mp" label="Мана" /><small>Броня {d.ac}{good.length > 0 && <em className="buff">, {good.join(', ')}</em>}</small>{bad.length > 0 && <small className="warn">{bad.join(', ')}</small>}</div></div>
      <div className={'side foe' + (m.boss ? ' boss' : '')}><div><b>{m.name}</b><Bar v={m.hp} max={m.max} kind="hp" label="Здоровье врага" /><small>Ур. {m.lvl}, броня {m.ac}</small>{foe.length > 0 && <small className="buff">{foe.join(', ')}</small>}{st.heavy ? <small className="warn">Готовит сокрушительный удар!</small> : null}</div>{b.duel ? <Bust h={m.hero} size={44} /> : <Mob kind={m.kind} size={44} />}</div>
    </div>
    {b.co && <Allies b={b} />}
    <div className={'deck' + (mine ? '' : ' wait')}>
      {q && <dl className="meter">{[['Урон за ход', q.turns ? Math.round(q.sum / q.turns) : 0], ['Точность', (q.n ? Math.round(q.hit / q.n * 100) : 0) + '%'], ['Лучший удар', q.best], ['Повержен раз', q.downs]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      <p className="log" aria-live="polite">{b.log[b.log.length - 1]}{b.duel && mine && <b className="clock"> Ваш ход: {b.left} с</b>}{b.co && b.ros?.length > 1 && mine && <b className="clock"> Ваш ход: {b.left} с</b>}{b.co && b.phase === 'wait' && b.ros?.length > 1 && <span className="clock"> {b.ros.some(m => !m.dn && !m.ok) ? 'Ждём друзей…' : ''}</span>}{b.duel && b.phase === 'enemy' && <span className="clock"> Ходит соперник…</span>}</p>
      {tab && tab !== 'food' && <button type="button" className="moreinfo" aria-pressed={info} onClick={() => { full = !info; setInfo(full); sfx('ui') }}>{info ? 'Коротко' : 'Что делают приёмы?'}</button>}
      {tab && <div className={'moves' + (info && tab !== 'food' ? ' full' : '')} key={tab}>{list.filter(a => a.tab === tab || (tab === 'food' && a.id === 'potion')).map(a => a.id === 'potion' ? { ...a, ico: 'hpot', note: `+${potHeal(h, st)} здоровья${sip(st) < 1 ? ', слабее прошлого' : ''}. Осталось ${h.pots.hp}` } : a).map(a => <button key={a.id} disabled={!idle || a.off} onClick={() => act(a.id)} className={'move k-' + a.cat}>
        <Ico id={a.ico} size={38} /><span><b>{a.name}</b><small>{a.note}</small>{info && tab !== 'food' && <small className="fxs">{effects(a).map(t => <span key={t}>{t}.</span>)}<em>{when(a)}</em></small>}<i>{a.mult ? <u>≈{a.avg} урона</u> : null}{a.mp ? <u className="mana">{a.mp} маны</u> : null}{info && a.cd ? <u className="cd">отдых {a.cd}</u> : null}<u className={a.chance >= 65 ? 'hi' : a.chance >= 40 ? 'mid' : 'lo'}>{a.chance}%</u><u className="dc">DC {a.dc}</u></i></span>{a.wait ? <em className="cool">{a.wait}</em> : a.why ? <em className="why">{a.why}</em> : null}</button>)}</div>}
      <div className="roots"><button className="root main" aria-expanded={tab === 'hit'} onClick={() => pick('hit')}><Ico id={CLASSES[h.cls].weapon} rar={1} size={30} /><b>{names[0]}</b><small>{kinds('hit')}</small></button><button className="root main magic" aria-expanded={tab === 'art'} onClick={() => pick('art')}><Ico id={{ warrior: 'cleave', rogue: 'smoke', mage: 'fire', priest: 'sun', ranger: 'arrows' }[h.cls]} size={30} /><b>{names[1]}</b><small>{kinds('art')}</small></button><Small id="guard" ico="shield" t="Оборона" />{b.duel ? <button className="root run" disabled={!idle} onClick={() => give ? act('yield') : setGive(true)}><Ico id="boot" size={30} /><b>{give ? 'Точно?' : 'Сдаться'}</b></button> : q ? <button className="root run" disabled={!idle} onClick={() => act('run')}><Ico id="boot" size={30} /><b>Хватит</b></button> : <>{food.length ? <button className="root potion" aria-expanded={tab === 'food'} disabled={!idle} onClick={() => pick('food')}><Ico id={food[0].ico} size={30} /><b>Лечение</b></button> : <Small id="potion" ico="hpot" t="Зелье" />}<Small id="run" ico="boot" t="Побег" /></>}</div>
    </div>
  </div>
}

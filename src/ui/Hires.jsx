// Наём и состав команды: кого взять, сколько мест, что даёт каждый и что дают вместе.
import React, { useState } from 'react'
import { set, S, toast } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as HR from '../sea/hires.js'
import * as D from '../sea/isledata.js'
import { Panel, Gold, Face } from './bits.jsx'
import { sfx } from '../sfx.js'
const close = () => set({ panel: null })
const Rar = ({ r }) => <span className="hr-rar" style={{ color: HR.RAR[r][1], borderColor: HR.RAR[r][1] }}>{'★'.repeat(r)} {HR.RAR[r][0]}</span>
const Clan = ({ c }) => <span className="hr-clan" style={{ color: HR.CLANS[c].c }}>{HR.CLANS[c].n}</span>
export const Card = ({ k, h, children }) => { const q = HR.HIRES[k]; return <div className={'hr-card r' + q.rar}><Face race={q.race} look={q.look} size={58} /><div className="hr-body"><b>{q.n}</b><small>{q.job[0].toUpperCase() + q.job.slice(1)} · <Clan c={q.clan} /></small><Rar r={q.rar} /><p className="hr-b">{HR.bline(q.b)}</p>{children}</div></div> }

// Разговор у причала: нанять или нет
export function Hire({ h, who }) {
  const k = who || S.panel?.who, q = HR.HIRES[k]; if (!q) return null
  const [ok, why] = HR.canHire(h, k), n = HR.hired(h).length, cap = HR.slots(h), p = HR.price(h, k), same = HR.hired(h).filter(x => HR.HIRES[x].clan === q.clan).length
  const take = () => { const e = HR.hire(h, k); if (e) return void toast(e, 'warn'); sfx('level'); commit(); D.note(h, `${q.n} теперь в команде. ${q.job[0].toUpperCase() + q.job.slice(1)}`); toast(`${q.n} поднимается на борт`, 'good'); close() }
  return <Panel title="Наём в команду" onClose={close}>
    <Card k={k} h={h}><p className="story">{q.about}</p></Card>
    <p className="hint">Мест на борту: <b>{n}</b> из <b>{cap}</b> ({D.tier(h)}). {same ? `${HR.CLANS[q.clan].n} в команде уже: ${same}. ` : ''}{HR.CLANS[q.clan].sets.find(([m]) => m > same) ? `С ним будет ${same + 1}: ` + (HR.CLANS[q.clan].sets.find(([m]) => m === same + 1)?.[2] || `до общего бонуса ещё ${HR.CLANS[q.clan].sets.find(([m]) => m > same)[0] - same - 1}`) : ''}</p>
    <div className="row"><button className="cta" disabled={!ok} onClick={take}>Нанять · <Gold n={p} /></button><button onClick={() => set({ panel: { id: 'hires' } })}>Моя команда</button></div>
    {!ok && <p className="warn">{why}</p>}
  </Panel>
}

// Состав: личные бонусы, общие бонусы ремёсел, кого где искать
export function Hires({ h }) {
  const l = HR.hired(h), cap = HR.slots(h), b = HR.bonus(h), [t, setT] = useState(0), s = D.sea(h)
  const off = k => { HR.fire(h, k); sfx('coin'); commit(); toast(`${HR.HIRES[k].n} сошёл на берег. Вернётся за полцены`, '') }
  return <Panel title={`Команда: ${l.length} из ${cap}`} onClose={close}>
    <div className="row">{['На борту', 'Ремёсла', 'Кого искать'].map((n, i) => <button key={n} aria-pressed={t === i} className={t === i ? 'cta' : ''} onClick={() => setT(i)}>{n}</button>)}</div>
    {t === 0 && <>{l.length ? <>{l.map(k => <Card key={k} k={k} h={h}><button className="hr-off" onClick={() => off(k)}>Отпустить</button></Card>)}</> : <p className="hint">Пока никого. Наёмники ждут у причалов островов: подойдите и поговорите.</p>}
      {Object.keys(b).length > 0 && <div className="hr-sum"><b>Всего от команды</b><p>{HR.bline(b)}</p></div>}
      <p className="hint">Мест: шхуна 3, бриг 5, корвет 7, фрегат 9, второй трюм +1. Легенд не больше двух, и на шхуну они не идут.</p></>}
    {t === 1 && Object.entries(HR.CLANS).map(([c, C]) => { const n = l.filter(k => HR.HIRES[k].clan === c).length; return <div key={c} className="hr-set"><b style={{ color: C.c }}>{C.n}: {n}</b>{C.sets.map(([m, , txt]) => <p key={m} className={n >= m ? 'on' : ''}>{n >= m ? '✓' : m} · {txt}</p>)}</div> })}
    {t === 2 && <ul className="list">{HR.HIRE_IDS.map(k => { const q = HR.HIRES[k], I = D.ISLES[q.isle], here = s.hire?.[k]; return <li key={k} className={'item' + (here ? ' off' : '')}><div><b>{here ? '✓ ' : ''}{q.n}</b> <Rar r={q.rar} /><small><Clan c={q.clan} /> · {I?.n || q.isle} · {HR.bline(q.b)}</small></div></li> })}</ul>}
  </Panel>
}

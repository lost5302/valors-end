// Дела героя: листок на экране с живым компасом и книжка заданий
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { use, set } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as TK from '../game/tasks.js'
import * as TL from '../game/tales.js'
import * as GUIDE from '../game/guide.js'
import { sfx } from '../sfx.js'
import { Face, Gold, Ico, Mob, Panel } from './bits.jsx'
const Pic = ({ x, size }) => x.kind === 'flyer' ? (x.mob ? <span className="qmob"><Mob kind={x.mob} size={size - 6} /></span> : <Ico id={x.ico || 'scroll'} size={size - 6} />) : x.face ? <Face race={x.face.race} look={x.face.look} size={size} /> : <Ico id="scroll" size={size - 6} />
const Count = ({ x }) => x.n > 1 && !x.full ? <span className="qcount"><i style={{ '--w': Math.min(1, x.k / x.n) }} /><b>{x.k}/{x.n}</b></span> : null
const open = id => set({ panel: { id: 'quests', q: id } })
export const steer = () => { const h = G.hero; h.noGuide = !h.noGuide; sfx('ui'); commit() }

// листок на экране
export function Tickets({ h, loc, extra, bare }) {
  const all = bare ? [] : TK.list(h, loc), a = all[0], b = all[1], root = useRef(), was = useRef(null), [stamp, setStamp] = useState(null), [bump, setBump] = useState(0)
  // шаг выполнен: старая строка получает печать, потом появляется новая
  useEffect(() => {
    const o = was.current; was.current = a ? { id: a.id, key: a.key, k: a.k, x: a } : null; if (!o) return
    const now = all.find(x => x.id === o.id), gone = !now && (o.x.kind === 'flyer' || h.tales?.[o.id.slice(2)]?.done)
    if (gone || now && now.key !== o.key) { setStamp({ x: o.x, w: gone ? 'Награда!' : 'Сделано!', n: Date.now() }); sfx('ui') } else if (now && now.k > o.k) setBump(v => v + 1)
  })
  useEffect(() => { if (!stamp) return; const t = setTimeout(() => setStamp(null), 1700); return () => clearTimeout(t) }, [stamp])
  // остальные строки экрана встают под листок
  useLayoutEffect(() => { const e = root.current, r = document.documentElement; if (!e) return; const f = () => r.style.setProperty('--trk', e.offsetHeight + 'px'), o = new ResizeObserver(f); o.observe(e); f(); return () => { o.disconnect(); r.style.removeProperty('--trk') } }, [])
  const x = stamp?.x || a, ready = all.filter(q => q.full).length, on = GUIDE.on(h)
  return <div className="track" ref={root}>
    {extra}
    {x && <section className={'qcard' + (x.full && !stamp ? ' full' : '') + (stamp ? ' stamped' : '')} key={stamp ? 's' + stamp.n : x.id + x.key} aria-label={'Задание: ' + x.name}>
      <button type="button" className="qmain" onClick={() => open(x.id)}><span className="qface"><Pic x={x} size={46} /></span><span className="qtext"><b>{x.name}</b><span>{x.goal}</span><Count x={x} key={bump} /></span></button>
      <button type="button" className={'qway' + (on ? ' on' : '')} aria-pressed={on} aria-label={on ? 'Отпустить светлячка' : 'Позвать светлячка'} onClick={steer}><svg viewBox="0 0 40 40" ref={e => { GUIDE.els.arrow = e }} aria-hidden="true"><path d="M20 4 31 33 20 27 9 33Z" /></svg><small ref={e => { GUIDE.els.dist = e }} /><em ref={e => { GUIDE.els.where = e }} /></button>
      {stamp && <strong className="qstamp">{stamp.w}</strong>}
    </section>}
    {b && !stamp && <button type="button" className={'qnext' + (b.full ? ' full' : '')} onClick={() => open(b.id)}><Pic x={b} size={26} /><span>{b.name}</span>{b.full ? <i>✓</i> : b.n > 1 && <i>{b.k}/{b.n}</i>}</button>}
    {!bare && !all.length && !stamp && !loc.startsWith('in_') && <p>{loc === 'town' ? 'Задания дают в гильдии' : 'Знак «!» на карте: кому-то нужна помощь'}</p>}
    {!bare && <button type="button" className={'qall' + (ready ? ' full' : '')} onClick={() => open(null)}>{all.length ? <>Все задания <b>{all.length}</b></> : 'Книжка заданий'}</button>}
  </div>
}

const SLOT = { weapon: 'оружие', armor: 'доспех', helm: 'шлем', shield: 'щит', ring: 'кольцо', amulet: 'амулет', boots: 'сапоги', gloves: 'перчатки', cloak: 'плащ' }
function Page({ h, x, back }) {
  const pins = h.pins || [], t = x.t, s = t && h.tales[t.id], L = t && TL.steps(h, t), w = t && TK.words(h, t), r = x.s || t, o = t && TL.option(h, t), ask = [].concat(w?.ask || x.q?.text[x.s.t] || [])
  const lead = () => { TK.first(G.hero, x.id); G.hero.noGuide = false; commit(); sfx('ui'); set({ panel: null }) }
  return <article className="qpage"><button type="button" className="qback" onClick={back}>← К списку</button>
    <header><span className="qface"><Pic x={x} size={72} /></span><div><h3>{x.name}</h3><p>{x.src ? 'Просит ' + x.src.n : 'Доска гильдии, № ' + x.s.no}</p><p>{TK.LAND[x.land] || 'Где найдёте'}</p></div></header>
    <ol className="qsteps">{L ? L.slice(0, s.i + 1).map((q, i) => <li key={i} className={i < s.i ? 'ok' : 'cur'}>{q.goal}{i === s.i && <Count x={x} />}</li>) : !x.full && <li className="cur">{x.goal}<Count x={x} /></li>}{x.full && <li className="cur full">{x.goal}</li>}{L && s.i < L.length - 1 && <li className="hid">Что дальше, пока неизвестно</li>}</ol>
    {o && <p className="qpick">Вы решили: {o.t}</p>}
    <blockquote>{ask.map((q, i) => <p key={i}>{q}</p>)}</blockquote>
    <p className="qpay"><b>Награда</b>{(o?.gold ?? r.gold) > 0 && <Gold n={o?.gold ?? r.gold} />}{(o?.xp ?? r.xp) > 0 && <span>{o?.xp ?? r.xp} опыта</span>}{t?.gear && <span>{SLOT[t.gear[0]] || 'вещь'}</span>}{t?.pick && !o && <span>зависит от вашего решения</span>}</p>
    <div className="qacts"><button type="button" className="cta" onClick={lead}>Вести меня</button><button type="button" aria-pressed={pins.includes(x.id)} onClick={() => { TK.pin(G.hero, x.id); sfx('ui'); commit() }}>{pins.includes(x.id) ? 'Открепить' : 'Держать на экране'}</button></div>
  </article>
}
const Group = ({ name, l, sel, go }) => <section><h4>{name}</h4><ul>{l.map(x => <li key={x.id}><button type="button" className={(x.full ? 'full' : '') + (sel === x.id ? ' sel' : '')} aria-current={sel === x.id} onClick={() => go(x.id)}><Pic x={x} size={38} /><span><b>{x.name}</b><small>{x.goal}</small></span>{x.full ? <i>✓</i> : x.n > 1 && <i>{x.k}/{x.n}</i>}</button></li>)}</ul></section>
export function Quests({ h }) {
  const loc = use(s => s.loc), p = use(s => s.panel), [tab, setTab] = useState(0), [id, setId] = useState(p?.q || null), [pick, setPick] = useState(!!p?.q), all = TK.list(h, loc), dn = TK.done(h), x = all.find(q => q.id === id) || all[0], here = TK.landOf(loc)
  const lands = [here, ...['town', 'forest', 'field', 'garden', 'port', 'sea'].filter(l => l !== here), 'guild'], by = l => all.filter(q => q.home === l)
  return <Panel title="Книжка заданий" skin="qbook" onClose={() => set({ panel: null })}>
    <div className="qtabs" role="tablist">{[['В пути', all.length], ['Завершённые', dn.length]].map(([n, c], i) => <button type="button" role="tab" key={n} aria-selected={tab === i} className={tab === i ? 'on' : ''} onClick={() => { setTab(i); setPick(false) }}>{n} <b>{c}</b></button>)}</div>
    {tab === 0 ? all.length ? <div className={'qspread' + (pick ? ' one' : '')}><nav>{lands.map(l => by(l).length > 0 && <Group key={l} name={TK.LAND[l] + (l === here ? ', вы здесь' : '')} l={by(l)} sel={x?.id} go={q => { setId(q); setPick(true) }} />)}</nav>{x && <Page h={h} x={x} back={() => setPick(false)} />}</div> : <p className="qempty">Пока пусто. Ищите людей со знаком «!» на карте или загляните к доске в гильдии.</p>
      : dn.length ? <ul className="qdone">{dn.map(d => <li key={d.id}>{d.face && <Face race={d.face.race} look={d.face.look} size={44} />}<div><b>{d.name}</b><small>{TK.LAND[d.home]}</small>{d.pick && <p>Вы решили: {d.pick}</p>}{typeof d.after === 'string' && <p className="say">{d.after}</p>}</div></li>)}</ul> : <p className="qempty">Здесь будут истории, которые вы довели до конца.</p>}
  </Panel>
}

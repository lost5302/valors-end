import React, { useEffect, useState } from 'react'
import { use, set, S, toast } from '../store.js'
import { G, pic, commit } from '../game/engine.js'
import * as V from '../game/village.js'
import * as ST from '../game/steward.js'
import * as AR from '../game/arena.js'
import * as R from '../game/rules.js'
import { cloud, cleanName } from '../net/cloud.js'
import { Panel, Gold, Ico, Mob, Face } from './bits.jsx'
import { HuntAsk, HuntEnd } from './Hunt.jsx'
import { sfx } from '../sfx.js'
const close = () => set({ panel: null })
export const span = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} ч${m ? ` ${m} мин` : ''}` : m ? `${m} мин${s % 60 ? ` ${s % 60} с` : ''}` : `${s} с` }
const useNow = () => { const [n, f] = useState(Date.now()); useEffect(() => { const t = setInterval(() => f(Date.now()), 1000); return () => clearInterval(t) }, []); return n }
const pl = (n, a, b, c) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c}`
const lower = s => s[0].toLowerCase() + s.slice(1)

// ─── Указатель: покупка земли и выбор, куда поведёт дорога ───
export function Post({ h }) {
  const [list, setList] = useState(null), [name, setName] = useState(''), ok = V.ready(h), all = ok.lvl && ok.bosses && ok.gold, r = ST.road(); useEffect(() => { ST.invites().then(setList) }, [])
  const go = x => { ST.pickRoad(x); close() }, buy = e => { e.preventDefault(); const n = cleanName(name); if (n.length < 2) return toast('Назовите деревню', 'warn'); if (!V.found(G.hero, n)) return; sfx('level'); commit(true); ST.publish(true); toast(`Деревня «${n}» ваша!`, 'good', 'star'); go({ uid: cloud.uid, own: 1, name: n }) }
  const Need = ({ ok, t, v, n }) => <li className={ok ? 'ok' : ''}><span>{t}</span><b>{Math.min(v, n)} / {n}</b><i style={{ width: Math.min(100, v / n * 100) + '%' }} /></li>
  const Row = ({ x, title, sub, ico }) => <li className="item"><Ico id={ico} size={40} /><div><b>{title}</b><small>{r && r.uid === x.uid && !!r.demo === !!x.demo ? 'Сейчас дорога ведёт сюда' : sub}</small></div><div className="acts">{r && r.uid === x.uid && !!r.demo === !!x.demo ? <>{(x.demo || !x.own) && <button onClick={() => ST.clearRoad()}>{h.vil ? 'Вернуть к своей' : 'Убрать стрелку'}</button>}</> : <button className="cta" onClick={() => go(x)}>Повернуть сюда</button>}</div></li>
  return <Panel title="Указатель дорог" onClose={close}><p className="hint">Поверните стрелку, а потом идите в ворота рядом.</p>
    {h.vil ? <ul className="list"><Row x={{ uid: cloud.uid, own: 1, name: h.vil.n }} title={`«${h.vil.n}»`} sub="Ваша деревня" ico="star" /></ul> : <div className="deed"><h3>Вольная земля за воротами</h3><p>Здесь можно основать свою деревню: ставить дома, собирать войско и звать друзей.</p><ul className="needs"><Need ok={ok.lvl} t="Уровень героя" v={h.lvl} n={V.NEED.lvl} /><Need ok={ok.bosses} t="Побеждено боссов" v={h.bosses} n={V.NEED.bosses} /><Need ok={ok.gold} t="Золото" v={h.gold} n={V.NEED.gold} /></ul>{all && <form className="found" onSubmit={buy}><label className="field" htmlFor="vn">Как назовёте деревню?<input id="vn" maxLength={16} autoComplete="off" value={name} onChange={e => setName(e.target.value)} /></label><button className="cta">Основать <Gold n={V.NEED.gold} /></button></form>}</div>}
    <h3>Куда зовут</h3>{!list ? <p className="hint">Читаем таблички…</p> : list.length ? <ul className="list">{list.map(x => <Row key={x.uid} x={{ uid: x.uid, name: String(x.n).slice(0, 20) }} title={`«${String(x.n).slice(0, 20)}»`} sub={`Хозяин: ${String(x.o).slice(0, 16)}`} ico="hands" />)}</ul> : <p className="hint">{cloud.api.mode === 'local' ? 'Приглашения появятся, когда игра будет подключена к серверу.' : 'Пока никто не приглашал. Друг может позвать вас из своей ратуши.'}</p>}
    <h3>Посмотреть, как это бывает</h3><ul className="list"><Row x={{ uid: 'demo', demo: 1, name: 'Пробный участок' }} title="Пробный участок" sub="Готовая деревня и 100 000 золота на пробу. Ничего не сохраняется" ico="eye" /></ul></Panel>
}

// ─── Ратуша ───
export function Hall({ h }) {
  const v = ST.here(), [m, setM] = useState(null), [q, setQ] = useState(''), demo = G.vil?.demo; useEffect(() => { if (!demo) cloud.clans().then(d => setM(d.members)).catch(() => setM([])) }, []); if (!v) return null
  const t = V.troops(v), L = V.HALL[v.hall + 1], inv = v.inv || [], people = (m || []).filter(x => x.uid !== cloud.uid && x.uid !== 'me'), list = people.filter(x => inv.includes(x.uid) || !q || x.n.toLowerCase().includes(q.toLowerCase())).sort((a, b) => inv.includes(b.uid) - inv.includes(a.uid)).slice(0, 30)
  return <Panel title={`Ратуша «${v.n}»`} onClose={close}><p className="purse"><Gold n={ST.purse()} /><span>Ратуша {v.hall} уровня</span></p>
    <dl className="stats three"><div><dt>Построек</dt><dd>{v.b.length - 1} / {V.HALL[v.hall].cap}</dd></div><div><dt>Мест для солдат</dt><dd>{t.all} / {t.max}</dd></div><div><dt>Отрядов разом</dt><dd>{V.HALL[v.hall].teams}</dd></div></dl>
    <button className="cta wide" onClick={() => ST.start({ mode: 'menu' })}>Строить и украшать</button>
    {L ? <div className="errand"><div><b>Ратуша {v.hall + 1} уровня</b><small>{L.cap} построек, +{L.beds - V.HALL[v.hall].beds} мест, {pl(L.teams, 'отряд', 'отряда', 'отрядов')} разом, новые дома и войска</small></div><button className="cta" disabled={ST.purse() < L.cost} onClick={ST.upHall}><Gold n={L.cost} /></button></div> : <p className="hint">Ратуша улучшена до предела.</p>}
    <h3>Гости</h3>{demo ? <p className="hint">На пробный участок гостей не зовут. В своей деревне здесь будет список игроков.</p> : <><label className="check"><input type="checkbox" checked={!!v.clan} onChange={e => { v.clan = e.target.checked; ST.keep(false); ST.publish(true) }} />{h.clan ? `Пускать весь клан «${h.clan.name}»` : 'Пускать соклановцев, когда вступите в клан'}</label>
      {people.length ? <><input id="vq" aria-label="Имя друга" placeholder="Найти друга по имени" value={q} onChange={e => setQ(e.target.value)} autoComplete="off" /><ul className="list">{list.map(x => <li className="item" key={x.uid}><Face race={x.race in R.RACES ? x.race : 'human'} size={36} /><div><b>{x.n}</b><small>{R.CLASSES[x.cls]?.name}, ур. {x.lvl}{x.clan && x.clan === h.clan?.id ? ', ваш клан' : ''}</small></div><div className="acts">{inv.includes(x.uid) ? <button onClick={() => ST.invite(x.uid, false)}>Больше не звать</button> : <button className="cta" onClick={() => { ST.invite(x.uid, true); toast(`Приглашение отправлено: ${x.n}`, 'good') }}>Позвать</button>}</div></li>)}</ul></> : <p className="hint">{!m ? 'Ищем игроков…' : cloud.api.mode === 'local' ? 'Игроки появятся, когда игра будет подключена к серверу.' : 'Других игроков пока нет.'}</p>}</>}</Panel>
}

// ─── Казарма ───
export function Army() {
  use(s => s.hero); const now = useNow(), v = ST.here(), [tab, setTab] = useState(v?.raids.some(r => r.end <= Date.now()) ? 'raid' : 'men'), [pick, setPick] = useState(null), [team, setTeam] = useState({}); if (!v) return null
  const t = V.troops(v), gold = ST.purse(), sp = ST.speed(), ids = Object.keys(V.UNITS), tm = Object.fromEntries(Object.entries(team).map(([k, n]) => [k, Math.min(n, v.u[k] || 0)]).filter(x => x[1])), Q = pick && V.raidBy(pick), f = Q && V.forecast(Q, tm, v.forge), pw = V.might(tm, v.forge), busy = v.raids.length >= V.HALL[v.hall].teams
  const all = () => setTeam({ ...v.u }), bump = (k, n) => setTeam({ ...tm, [k]: Math.max(0, Math.min(v.u[k] || 0, (tm[k] || 0) + n)) })
  return <Panel title="Казарма" onClose={close}><p className="purse"><Gold n={gold} /><span>Сила войска {V.might(v.u, v.forge)}</span><span>Места {t.all} / {t.max}</span></p>
    <div className="tabs" role="tablist">{[['men', 'Обучение'], ['raid', `Вылазки${v.raids.length ? ` (${v.raids.length})` : ''}`]].map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>
    {tab === 'men' ? <>
      {v.q.length > 0 && <ul className="timers">{v.q.map((q, i) => <li key={i}><span>{V.UNITS[q.u].name} ×{q.n}</span><b>{span(q.end - now)}</b><i style={{ width: Math.max(0, Math.min(100, (now - q.start) / (q.end - q.start) * 100)) + '%' }} /></li>)}</ul>}
      <ul className="list">{ids.map(k => { const U = V.UNITS[k], no = !V.has(v, U.need) ? `Нужна постройка: ${lower(V.item(U.need).name)}` : (U.hall || 1) > v.hall ? `Нужна ратуша ${U.hall} уровня` : ''; return <li className={'item unit' + (no ? ' shut' : '')} key={k}><Ico id={{ militia: 'mace', spear: 'str', archer: 'bow', rider: 'boot', knight: 'sword', mage: 'staff' }[k]} rar={{ rider: 1, knight: 2, mage: 3 }[k] || 0} size={40} /><div><b>{U.name}: {v.u[k] || 0}</b><small>{no || `Сила ${U.pw}${U.carry ? ', добычи +3% за всадника' : ''}. Учится ${span(U.time * 1e3 / sp)}`}</small></div>{!no && <div className="acts">{[1, 5].map(n => <button key={n} disabled={gold < U.cost * n || t.all + n > t.max} onClick={() => ST.train(k, n)}>+{n} <Gold n={U.cost * n} /></button>)}</div>}</li> })}</ul>
      {t.all >= t.max && <p className="hint">Все места заняты. Поставьте ещё один дом или улучшите ратушу.</p>}
      {v.hurt.length > 0 && <p className="hint">Раненых {t.hurt}: {v.hurt.map(q => `${V.UNITS[q.u].name.toLowerCase()} ×${q.n} (${span(q.end - now)})`).join(', ')}</p>}
      <div className="errand"><div><b>Оружие армии: {v.forge} из {V.FORGE}</b><small>{V.has(v, 'forge') ? `Каждая ступень добавляет 10% силы всем солдатам. Сейчас +${v.forge * 10}%` : 'Чтобы улучшать, постройте кузницу'}</small></div>{V.has(v, 'forge') && v.forge < V.FORGE && <button className="cta" disabled={gold < V.forgeCost(v.forge)} onClick={ST.upForge}><Gold n={V.forgeCost(v.forge)} /></button>}</div></>
      : <>{v.raids.length > 0 && <ul className="timers">{v.raids.map((r, i) => { const done = r.end <= now; return <li key={r.seed} className={done ? 'done' : ''}><span>{V.raidBy(r.id).name}</span>{done ? <button className="cta" onClick={() => ST.claim(i)}>Забрать добычу</button> : <b>{span(r.end - now)}</b>}<i style={{ width: Math.min(100, (now - r.start) / (r.end - r.start) * 100) + '%' }} /></li> })}</ul>}
        {Q ? <div className="muster"><h3>{Q.name}</h3><p className="hint">{Q.text}. Займёт {span(Q.min * 60e3 / sp)}, нужна сила около {Q.need}.</p>
          <ul className="picker">{ids.filter(k => v.u[k]).map(k => <li key={k}><span>{V.UNITS[k].name}</span><button aria-label={`Меньше: ${V.UNITS[k].name}`} onClick={() => bump(k, -1)}>−</button><b>{tm[k] || 0} / {v.u[k]}</b><button aria-label={`Больше: ${V.UNITS[k].name}`} onClick={() => bump(k, 1)}>+</button></li>)}</ul>{!t.home && <p className="hint">В казарме пусто. Сначала обучите солдат.</p>}
          <div className={'might ' + (f.ratio >= 1 ? 'hi' : f.ratio >= .6 ? 'mid' : 'lo')}><i style={{ width: Math.min(100, f.ratio / 1.5 * 100) + '%' }} /><span>Сила отряда {pw}</span></div>
          <p className="fore"><span>Золото <b>{f.gold[0]}–{f.gold[1]}</b></span><span>Вещей около <b>{f.items < .5 ? '0–1' : Math.round(f.items)}</b></span><span>Ранеными до <b>{f.hurt}%</b></span></p>
          <div className="row"><button onClick={() => setPick(null)}>Назад</button><button onClick={all}>Взять всех</button><button className="cta" disabled={busy || f.ratio < .3} onClick={() => { if (ST.raid(Q.id, tm)) { setPick(null); setTeam({}) } }}>Отправить</button></div>{busy ? <p className="hint">Все отряды уже в пути.</p> : f.ratio < .3 && <p className="hint">Слишком мало сил, отряд не пойдёт.</p>}</div>
          : <ul className="raids">{V.RAIDS.map(Q => { const k = V.might(v.u, v.forge) / Q.need; return <li key={Q.id}><button onClick={() => { setPick(Q.id); setTeam({ ...v.u }) }}><Mob kind={Q.ico} size={56} /><span><b>{Q.name}</b><small>{span(Q.min * 60e3 / sp)}. Около {Q.gold} золота</small></span><em className={k >= 1 ? 'hi' : k >= .6 ? 'mid' : 'lo'}>сила {Q.need}</em></button></li> })}</ul>}</>}</Panel>
}

// ─── Стройка ───
export function Build() {
  const b = use(s => s.build), h = use(s => s.hero), [tab, setTab] = useState('home'); if (!b) return null; const v = ST.here(); if (!v) return null; const gold = ST.purse()
  if (b.mode === 'menu') return <Panel title="Что строим?" skin="yard" onClose={ST.stop}><p className="purse"><Gold n={gold} /><span>Построек {v.b.length - 1} из {V.HALL[v.hall].cap}</span></p>
    <div className="tabs five" role="tablist">{Object.entries(V.TABS).map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>
    {tab === 'path' ? <><ul className="cat">{V.PATHS.map((p, i) => <li key={p.id}><button onClick={() => ST.start({ mode: 'path', path: i, pen: false })}><i className={'sw ' + p.id} /><b>{p.name}</b><small><Gold n={p.cost} />за клетку</small></button></li>)}<li><button onClick={() => ST.start({ mode: 'path', path: -1, pen: false })}><i className="sw grass" /><b>Вернуть траву</b><small>бесплатно</small></button></li></ul><p className="hint">Тропинка ложится там, где вы идёте.</p></>
      : <ul className="cat">{V.ITEMS.filter(i => i.tab === tab).map(i => { const no = (i.hall || 1) > v.hall ? `Ратуша ${i.hall} уровня` : i.one && V.has(v, i.id) ? 'Уже построено' : ''; return <li key={i.id}><button disabled={!!no || gold < i.cost} onClick={() => ST.start({ mode: 'put', id: i.id, rot: 0, bad: '' })}><img className="px" alt="" width="96" height="96" src={pic(i.id)} /><b>{i.name}</b><small>{no || <><Gold n={i.cost} />{i.beds ? `+${pl(i.beds, 'место', 'места', 'мест')}` : ''}</>}</small>{i.note && <small>{i.note}</small>}</button></li> })}</ul>}
    <div className="row"><button onClick={() => ST.start({ mode: 'pick' })}>Перенести или снести</button></div></Panel>
  const I = b.id && V.item(b.id)
  return <div className="buildbar">{b.mode === 'put' ? <><p><b>{I.name}</b>{b.bad ? <em>{b.bad}</em> : b.back ? <span>Переносим бесплатно</span> : <Gold n={I.cost} />}</p><div><button className="cta" disabled={!!b.bad} onClick={ST.put}>Поставить</button><button onClick={ST.turn}>Повернуть</button><button onClick={() => (b.back ? ST.stop() : ST.start({ mode: 'menu' }))}>{b.back ? 'Вернуть' : 'Другое'}</button></div></>
    : b.mode === 'path' ? <><p><b>{b.path < 0 ? 'Возвращаем траву' : V.PATHS[b.path].name}</b><span>{b.pen ? 'Идите, она ложится под ноги' : 'Нажмите «Класть» и идите'}</span></p><div><button className={b.pen ? 'on' : 'cta'} aria-pressed={!!b.pen} onClick={() => set({ build: { ...b, pen: !b.pen } })}>{b.pen ? 'Хватит' : 'Класть'}</button><button onClick={() => ST.start({ mode: 'menu' })}>Другое</button></div></>
      : <><p><b>{b.on ? V.item(b.on).name : 'Подойдите к постройке'}</b>{b.on && b.on !== 'hall' && <span>за снос вернётся {Math.floor(V.item(b.on).cost / 2)}</span>}</p><div><button className="cta" disabled={!b.on} onClick={ST.lift}>Перенести</button><button disabled={!b.on || b.on === 'hall'} onClick={ST.raze}>Снести</button></div></>}<button className="done" onClick={ST.stop}>Готово</button></div>
}

// ─── Манекен ───
export function Dummy({ h }) {
  const list = G.trials || [], w = h.eq.weapon, d = R.derive(h), run = k => { set({ panel: null }); AR.practice(k) }
  return <Panel title="Бессмертный манекен" onClose={close}><p>Бейте сколько угодно: здоровье, мана и зелья не тратятся. Падёт, встанет и попросит ещё.</p><div className="kitnow">{Object.keys(R.SLOTS).map(s => <span key={s}>{h.eq[s] ? <Ico id={h.eq[s].icon} rar={h.eq[s].rar} size={40} /> : <i />}<small>{h.eq[s]?.name || R.SLOTS[s]}</small></span>)}</div><p className="hint">Сейчас: урон {d.die[0]}к{d.die[1]}+{d.flat}, попадание +{d.hit}, броня {d.ac}</p>
    <ul className="list">{AR.TRIALS.map(([k, n, t]) => <li className="item" key={k}><div><b>{n}</b><small>{t}</small></div><div className="acts"><button className="cta" onClick={() => run(k)}>Бить</button></div></li>)}</ul>
    {list.length > 0 && <><h3>Последние замеры</h3><div className="scroll"><table className="trials"><thead><tr><th>Снаряжение</th><th>Урон за ход</th><th>Точность</th><th>Криты</th><th>Лучший</th><th>Ходов до победы</th></tr></thead><tbody>{list.map((x, i) => <tr key={x.t} className={i ? '' : 'fresh'}><td>{x.icon && <Ico id={x.icon} rar={x.rar} size={24} />}{x.name}<small>{AR.TRIALS.find(q => q[0] === x.kind)[1]}, ходов {x.turns}</small></td><td>{x.per}</td><td>{x.acc}%</td><td>{x.crit}%</td><td>{x.best}</td><td>{x.down ?? '—'}</td></tr>)}</tbody></table></div><p className="hint">Переоденьтесь в рюкзаке и сравните.</p></>}</Panel>
}

// ─── Вызов на поединок и итог ───
export function Duel() {
  const d = use(s => s.duel); if (!d) return null
  if (d.hunt && d.end) return <HuntEnd d={d} />
  if (d.hunt && d.from) return <HuntAsk d={d} />
  if (d.hunt && d.wait) return <div className="challenge hunt"><p>Вы предъявили розыск. <b>{d.wait}</b> решает: бой, откуп или побег…</p></div>
  if (d.wait) return <div className="challenge"><p>Вызов брошен. Ждём ответа: <b>{d.wait}</b></p><button onClick={() => AR.cancel()}>Отозвать</button></div>
  if (d.end) return <Panel title={d.end} onClose={() => set({ duel: null })}><p>{d.why} Соперник: {d.name}.</p>{d.rec && <p className="hint">На арене побед {d.rec.w}, поражений {d.rec.l}. Здоровье, вещи и золото остались при вас.</p>}<button className="cta" autoFocus onClick={() => set({ duel: null })}>Дальше</button></Panel>
  const f = d.foe; return <Panel title="Вас вызывают на бой!"><div className="vsask"><Face race={f.race} look={f.look} size={88} /><div><h3>{f.name}</h3><p>{R.RACES[f.race].name}, {R.CLASSES[f.cls].name.toLowerCase()}, уровень {f.lvl}</p><small>{f.eq.weapon ? R.itemLines(f.eq.weapon).slice(0, 2).join(', ') : 'Без оружия'}</small></div></div><p className="hint">Оба начинают с полным здоровьем. Проигравший ничего не теряет.</p><div className="row"><button className="cta" onClick={() => AR.answer(true)}>Принять бой</button><button onClick={() => AR.answer(false)}>Отказаться</button></div></Panel>
}

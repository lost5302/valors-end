// Экран глубинной рыбалки и снасти Клима. Правила в sea/deep.js, сцена в sea/dive.js.
import React, { useEffect, useState } from 'react'
import { use, set, toast } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as DV from '../sea/dive.js'
import * as D from '../sea/deep.js'
import * as F from '../game/fish.js'
import * as L from '../game/loot.js'
import * as R from '../game/rules.js'
import { day } from '../game/market.js'
import { RARITY_COLOR } from '../game/sprites.js'
import { Pad, touch } from './Hud.jsx'
import { Fish } from './Fishing.jsx'
import { Panel, Gold } from './bits.jsx'
import { eat } from '../game/angler.js'
import { sfx } from '../sfx.js'
const name = id => F.FISH[id]?.name || F.JUNK[id]?.[0], H = () => G.hero
const Chain = ({ l, w = 40 }) => <div className="dchain" aria-label={'Цепочка: ' + l.map(name).join(', ')}>{l.map((id, i) => <React.Fragment key={i}>{i > 0 && <i>›</i>}<Fish id={id} w={w} /></React.Fragment>)}</div>
export default function Dive() {
  const s = use(q => q.dive), h = use(q => q.hero), [pad] = useState(touch), on = !!s && s.st !== 'done', panel = use(q => q.panel)
  useEffect(() => { if (!on) return; const k = e => { if (e.repeat) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); DV.act('hit') } else if (e.code === 'KeyR' || e.code === 'KeyE') DV.act('rise') }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [on])
  if (!s) return null; const tap = k => ({ onPointerDown: e => { e.preventDefault(); DV.act(k) } })
  if (!on) return panel ? null : <Result s={s} h={h} />
  const kn = h.log?.fish || {}, next = D.nextFor(D.tier(s.bait), s.max).filter(id => D.SEA[id][1] < s.m + 26 && D.SEA[id][2] > s.m - 8).slice(0, 5), t = s.tug
  return <div className={'dive z' + s.zone}>
    <div className="dtop"><div className="dbox"><p className="dhearts" aria-label={`Леска ${s.hp} из ${s.hpM}`}>{Array.from({ length: s.hpM }, (_, i) => <i key={i} className={i < s.hp ? 'on' : ''} />)}<small>леска</small></p><p className={'dfuel' + (s.fuel < 18 ? ' low' : '')} aria-label={`Фонарь ${s.fuel}%`}><b><i style={{ width: s.fuel + '%' }} /></b><small>фонарь</small></p></div></div>
    <div className="ddepth" aria-label={`Глубина ${s.m} метров`}>{D.ZONES.map((z, i) => <span key={i} className={'q' + i} style={{ flex: z.to - (i ? D.ZONES[i - 1].to : 0) }} />)}<em style={{ top: Math.min(100, s.max / 132 * 100) + '%' }} /><b style={{ top: s.m / 132 * 100 + '%' }}>{s.m} м</b></div>
    <div className="dzone" key={'z' + s.zone}><h2>{D.ZONES[s.zone].n}</h2><p>{D.ZONES[s.zone].sub}</p></div>
    {s.msg && <div className={'dmsg ' + s.mc} key={s.msg} role="status">{s.mt && <b>{s.mt}</b>}{s.msg}</div>}
    {s.warn !== 0 && <div className={'dwarn ' + (s.warn < 0 ? 'l' : 'r')} role="alert">!</div>}
    {t && <div className="dtug"><p>{t.d > 0 ? <><b className="hot">◀</b> Тяните влево</> : <>Тяните вправо <b className="hot">▶</b></>}</p><div><i style={{ width: t.p + '%' }} /></div></div>}
    {!t && <div className="dbait"><small>{s.bait ? 'На крючке' : 'Наживка: червяк'}</small>{s.chain.length > 0 && <Chain l={s.chain} w={34} />}{next.length > 0 && <><small>Клюнет здесь</small><div className="dnext">{next.map(id => <Fish key={id} id={id} w={30} shadow={!kn[id]} />)}</div></>}</div>}
    {pad && <Pad />}
    <div className="dacts">{s.bite ? <button className="cta dhit" {...tap('hit')}>Подсечь!{!pad && <kbd>пробел</kbd>}</button> : t ? null : <button className={s.rise ? 'cta' : ''} aria-pressed={s.rise} {...tap('rise')}>{s.rise ? 'Поднимаемся' : 'Наверх'}{!pad && <kbd>R</kbd>}</button>}</div>
    <button className="sexit" onClick={() => DV.close()} aria-label="Бросить рыбалку">✕</button>
  </div>
}
function Result({ s, h }) {
  const g = s.got, f = g && F.FISH[g.id], J = g && F.JUNK[g.id], give = () => { const q = H(), o = g.order; if (q.sea.ord === day() || !L.count(q, 'f_' + o.id)) return; L.add(q, 'f_' + o.id, -1); q.sea.ord = day(); q.gold += o.gold; sfx('level'); toast(`${o.who} доволен: ${o.gold} золота`, 'good', 'star'); commit(true) }
  return <div className="dive end"><section className="catch" style={{ '--rc': f ? RARITY_COLOR[f.rar] : '#8a7f8f' }}>{g?.first && <em className="fresh2">Новая запись!</em>}
    {g ? <><Fish id={g.id} w={190} /><h3>{f ? f.name : J[0]}</h3>{f && <p className="cm"><b style={{ color: RARITY_COLOR[f.rar] }}>{F.RAR[f.rar]}</b><span>{g.cm} см</span>{g.record && <span className="up">Ваш рекорд!</span>}{g.bites > 0 && <span className="down">откушено: {g.bites}</span>}</p>}{g.chain?.length > 1 && <Chain l={g.chain} />}<p className="say2">{f ? f.text : J[1]}</p><p className="gain">{f && <span>+{R.fishHeal(h, f)} здоровья</span>}{g.xp > 0 && <span>+{g.xp} опыта{g.chain.length > 1 ? ` (цепочка ×${D.bonus(g.chain.length).toFixed(1)})` : ''}</span>}{g.gold > 0 && <Gold n={'+' + g.gold} />}</p>{g.level && <p className="lvl">Новый уровень: {g.level}!</p>}</>
      : <>{s.lost && <Fish id={s.lost} w={150} shadow />}<h3>{s.snap ? 'Леска лопнула' : 'Крючок пустой'}</h3><p>{s.snap ? s.lost ? `${name(s.lost)} уплывает с вашим фонарём. Светло ей теперь.` : 'Фонарь ещё долго было видно. Потом не стало.' : 'Зато вы были там, куда другие не смотрят.'}</p></>}
    <p className="hint">Глубина {s.deep} м{s.gold > 0 ? `, со дна поднято ${s.gold} золота` : ''}</p>{g?.order && h.sea?.ord !== day() && <button className="cta" onClick={give}>{g.order.who} ждёт такую: отдать за <Gold n={g.order.gold} /></button>}
    <div className="row"><button className="cta" onClick={DV.again}>Ещё раз</button>{f && h.hp < R.derive(h).hp && L.count(h, 'f_' + g.id) > 0 && <button onClick={() => eat(g.id)}>Съесть</button>}<button onClick={() => set({ panel: { id: 'pklim' } })}>Снасти</button><button onClick={DV.close}>Хватит</button></div></section></div>
}
// ─── Снасти Клима ───
export function Klim({ h }) {
  const [, tick] = useState(0); useEffect(() => { const t = setInterval(() => tick(x => x + 1), 5000); return () => clearInterval(t) }, []); const o = D.order(day()), ok = h.sea?.ord === day(), pots = h.sea?.pots || [], pot = i => pots.find(p => p.k === i), left = p => Math.ceil((p.t - Date.now()) / 6e4)
  const buy = k => { const q = H(), v = D.lvOf(q, k), c = D.GEAR[k][4][v + 1]; if (v > 2) return; if (q.gold < c) return toast('Не хватает золота', 'warn'); q.gold -= c; ((q.sea ||= {}).gear ||= {})[k] = v + 1; sfx('level'); commit() }
  const put = i => { const q = (H().sea ||= {}); (q.pots ||= []).push({ k: i, t: Date.now() + D.POTS[i][1] * 6e4 }); sfx('miss'); toast('Верша ушла под воду. Клим присмотрит'); commit() }
  const take = i => { const q = H(), p = q.sea.pots.find(p => p.k === i); if (!p || p.t > Date.now()) return; q.sea.pots = q.sea.pots.filter(x => x !== p); const l = Array.from({ length: 2 + (Math.random() < .5) }, () => D.potFish(i)); for (const id of l) { L.add(q, 'f_' + id, 1); const e = (q.log.fish[id] ||= [0, 0]); e[0]++; e[1] = Math.max(e[1], F.FISH[id].a) } L.add(q, 'shell', 1 + i); sfx('coin'); toast(`В верше: ${l.map(name).join(', ').toLowerCase()} и панцири`, 'good'); commit(true) }
  return <Panel title="Снасти Клима" onClose={() => set({ panel: null })}><p className="story">«Удочкой ловят с берега. А я ловлю с того берега, который внизу. Крючок с фонарём, терпение и рыба на рыбу».</p><p className="purse"><Gold n={h.gold} /><span>Лучшая цепочка: {h.sea?.chain || 0}</span></p>
    <h3>Заказ дня</h3><div className="errand"><Fish id={o.id} w={70} shadow={!h.log?.fish?.[o.id]} /><div><b>{o.who} просит: {name(o.id).toLowerCase()} от {o.cm} см</b><small>{ok ? 'Сегодня уже принесли. Завтра будет новый' : 'Поймайте на глубине, отдать можно сразу. Длинная цепочка даёт рыбу крупнее'}</small>{!ok && <Gold n={o.gold} />}</div></div>
    <h3>Снасти</h3><ul className="list">{Object.entries(D.GEAR).map(([k, [n, t, v, u, c]]) => { const i = D.lvOf(h, k); return <li className="item" key={k}><div><b>{n} {'●'.repeat(i)}{'○'.repeat(3 - i)}</b><small>{t}: сейчас {u(D.val(h, k))}{i < 3 ? `, станет ${u(v[i + 1])}` : ''}</small></div><div className="acts">{i < 3 ? <button className="cta" disabled={h.gold < c[i + 1]} onClick={() => buy(k)}><Gold n={c[i + 1]} /></button> : <span className="hint">Лучше нет</span>}</div></li> })}</ul>
    <h3>Верши</h3><p className="hint">Поставили и ушли. Рыба наберётся сама, даже когда вы не в игре.</p><ul className="list">{D.POTS.map(([n, m], i) => { const p = pot(i), r = p && left(p) <= 0; return <li className="item" key={n}><div><b>{n}</b><small>{p ? r ? 'Полная! Что-то шевелится' : `Ещё ${left(p)} мин.` : `Наберётся за ${m < 60 ? m + ' мин.' : m / 60 + ' ч.'}`}</small></div><div className="acts"><button className={r ? 'cta' : ''} disabled={p && !r} onClick={() => p ? take(i) : put(i)}>{p ? 'Достать' : 'Поставить'}</button></div></li> })}</ul>
    {h.sea?.notes?.length > 0 && <><h3>Записки со дна: {h.sea.notes.length} из {D.NOTES.length}</h3><ul className="list dnotes">{D.NOTES.map(([, , t, s], i) => <li className="item" key={i}><div><b>{h.sea.notes.includes(i) ? t : '???'}</b>{h.sea.notes.includes(i) && <small>{s}</small>}</div></li>)}</ul></>}</Panel>
}

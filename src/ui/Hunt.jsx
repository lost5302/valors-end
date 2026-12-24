// Охота за головами: доска розыска, заказ, ответ цели, вступление к бою, итог и новый плакат.
import React, { useEffect, useState } from 'react'
import { use, set, S, toast } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as B from '../game/bounty.js'
import * as AR from '../game/arena.js'
import * as PT from '../game/party.js'
import * as R from '../game/rules.js'
import { LAND } from '../game/tasks.js'
import { Panel, Face, Gold, Ico } from './bits.jsx'
import { sfx } from '../sfx.js'
import { cloud } from '../net/cloud.js'
const close = () => set({ panel: null })
const ago = t => { const m = Math.round((Date.now() - new Date(t).getTime()) / 60e3); return m < 2 ? 'только что' : m < 60 ? `${m} мин назад` : m < 1440 ? `${Math.round(m / 60)} ч назад` : `${Math.round(m / 1440)} дн назад` }
const left = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
// бегущие цифры, как на свежем плакате
function Count({ from = 0, to, ms = 1600 }) {
  const [v, setV] = useState(from)
  useEffect(() => { let raf, t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; setV(Math.round(from + (to - from) * e)); if (k < 1) raf = requestAnimationFrame(f) }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf) }, [from, to])
  return <>{B.fmt(v)}</>
}
export function Poster({ p, big, stamp, children, from }) {
  return <div className={'poster' + (big ? ' big' : '') + (p.on ? ' on' : '')}>
    <h4>РАЗЫСКИВАЕТСЯ</h4><div className="wpi"><Face race={R.RACES[p.race] ? p.race : 'human'} look={p.look || undefined} size={big ? 112 : 72} /></div>
    <small className="wpd">живым или едва живым</small><b className="wpn">{p.name}</b>
    <p className="wpb"><i className="wpc" />{from != null ? <Count from={from} to={p.b} /> : B.fmt(p.b)}</p><small className="wpt">«{B.titleOf(p.b)}»</small>
    {stamp && <span className="wps">{stamp}</span>}{children}
  </div>
}

export function Wanted({ h }) {
  const [list, setList] = useState(B.cached()), [err, setErr] = useState(''), [, tick] = useState(0), local = cloud.api.mode === 'local'
  useEffect(() => { B.board(true).then(l => setList([...l])).catch(e => setErr(String(e?.message || e))); const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t) }, [])
  const me = { name: h.name, race: h.race, look: h.look, b: B.mine(h) }, hu = B.active(h), H = h.hunter || {}, W = h.wanted || {}
  const mates = PT.all().map(p => p.n), go = r => { const why = B.canTake(h, r, mates); if (why) return toast(why, 'warn'); const f = B.take(h, r); commit(); sfx('key'); toast(`Заказ на ${r.name} взят. Задаток ${f}`, 'good'); set({ hero: { ...h } }) }
  return <Panel title="Доска розыска" onClose={close} skin="wanted">
    <div className="wtop"><Poster p={me} big stamp={B.immune(W) ? 'ПОЙМАН' : null} /><div className="wme">
      <h3>{me.b >= 30000 && h.lvl >= B.MIN_LVL ? 'Вы в розыске' : 'Вас пока не ищут'}</h3>
      <p>{me.b >= 30000 && h.lvl >= B.MIN_LVL ? 'Ваш плакат висит в каждом городе. Охотники могут прийти за вами в любой земле, кроме домов, подземелий и моря.' : 'Голова дорожает за хозяев подземелий, вожаков, потопленные корабли, победы на арене и каждого охотника, которого вы отправили домой.'}</p>
      <ul className="wst"><li><b>{H.w | 0}</b>поймано голов</li><li><b>{H.l | 0}</b>охот сорвалось</li><li><b>{W.d | 0}</b>охотников отбито</li><li><b>{W.esc | 0}</b>побегов</li></ul>
      {hu ? <div className="wjob"><Ico id="scroll" size={28} /><div><b>Заказ: {hu.name}</b><small>Награда охотнику <Gold n={hu.r} />, осталось {left(hu.until - Date.now())}{hu.loc && LAND[hu.loc] ? `. Последний раз видели: ${LAND[hu.loc]}` : ''}</small></div><button onClick={() => { B.drop(h); commit(); set({ hero: { ...h } }) }}>Порвать</button></div>
        : <p className="hint">Заказов сегодня: {B.left(h)} из {B.PER_DAY}. Задаток писарю — двадцатая часть награды, при неудаче он не возвращается.</p>}
    </div></div>
    <h3>Самые опасные</h3>{err && <p className="err">{err}</p>}{local && !list.length && <p className="hint">Без входа в аккаунт доска пуста: розыск ведётся на общем сервере.</p>}
    {!list.length && !err && !local && <p className="hint">Писарь развешивает плакаты…</p>}
    <div className="wgrid">{list.slice(0, 24).map((r, i) => { const why = B.canTake(h, r, mates), mine = r.hid === h.id, taken = hu?.hid === r.hid
      return <Poster key={r.hid} p={r} stamp={r.safe && r.lvl >= B.MIN_LVL ? 'ПОЙМАН' : taken ? 'ВАШ ЗАКАЗ' : null}>
        <small className="wpm">#{i + 1} · {R.CLASSES[r.cls]?.name || '?'}, ур. {r.lvl}</small>
        <small className="wpm">{r.on ? <><i className="dot" />сейчас в игре{r.loc && LAND[r.loc] ? `: ${LAND[r.loc]}` : ''}</> : `был ${ago(r.seen)}${r.loc && LAND[r.loc] ? `, ${LAND[r.loc]}` : ''}`}</small>
        {!mine && !taken && <button className="cta" disabled={!!why} title={why || ''} onClick={() => go(r)}>{why ? why : <>Взять заказ · <Gold n={B.payFor(h, r)} /></>}</button>}{mine && <small className="wpm you">это вы</small>}
      </Poster> })}</div>
    <details className="codex"><summary>Кодекс охотников</summary><ul>
      <li>Один на один. Группа смотрит, но в бой не вмешивается и не распадается.</li><li>Цель выбирает: принять бой, откупиться половиной награды или рискнуть побегом на кубике (d20 плюс ловкость против 13).</li>
      <li>Не трогать своих по группе и тех, кто на 9 уровней слабее. Пойманный два часа вне розыска.</li><li>Поймали — голова дешевеет. Отбились — дорожает на 15%. Никто не умирает: розыск берёт живыми.</li></ul></details>
  </Panel>
}

// цель видит охотника
export function HuntAsk({ d }) {
  const [, t] = useState(0); useEffect(() => { const i = setInterval(() => t(x => x + 1), 250); return () => clearInterval(i) }, [])
  const f = d.foe, q = d.hunt, h = G.hero, rest = Math.max(0, 15000 - (Date.now() - q.t)), bonus = B.escapeBonus(h), chance = Math.round(Math.min(95, Math.max(5, (21 - (B.escapeDC - bonus)) / 20 * 100)))
  return <div className="huntask" role="alertdialog" aria-label="Охотник за головами">
    <div className="hk"><div className="hkposter"><Poster p={{ name: h.name, race: h.race, look: h.look, b: q.mine }} stamp="НАЙДЕН" /></div>
      <div className="hkwho"><small>за вашей головой пришёл</small><div className="vsask"><Face race={f.race} look={f.look} size={72} /><div><h3>{f.name}</h3><p>{R.RACES[f.race]?.name}, {R.CLASSES[f.cls]?.name.toLowerCase()}, уровень {f.lvl}</p></div></div>
        <p className="hint">Охотник получит {B.fmt(q.r)} золота, если возьмёт вас. Никто не умирает, вещи останутся при вас.</p>
        <div className="hkbar"><i style={{ width: rest / 150 + '%' }} /></div><small>{Math.ceil(rest / 1000)} с, потом бой начнётся сам</small>
        <div className="hkopts">
          <button className="cta" onClick={() => AR.answerHunt('fight')}><Ico id="sword" size={26} /><b>Принять бой</b><small>отобьётесь — награда +15%</small></button>
          <button disabled={!q.ransom} onClick={() => AR.answerHunt('pay')}><Ico id="key" size={26} /><b>Откупиться</b><small>{q.ransom ? <Gold n={q.ransom} /> : 'нет золота'}</small></button>
          <button onClick={() => AR.answerHunt('run')}><Ico id="boot" size={26} /><b>Бежать</b><small>кубик, шанс ~{chance}%</small></button>
        </div></div></div></div>
}

export function HuntEnd({ d }) {
  const o = d.hunt, h = G.hero, ok = () => set({ duel: null })
  let title = d.end, text = '', poster = null
  if (o.got != null) { title = 'Голова ваша'; text = `${o.name} связан и сдан писарю. Награда: ${B.fmt(o.got)} золота.` }
  else if (o.lost) { title = 'Охота сорвалась'; text = `${o.name} оказался не по зубам. Задаток пропал, вещи целы.` }
  else if (o.def) { title = 'Отбились!'; text = 'Охотник ушёл ни с чем. «Вестник Четырёх земель» уже печатает новый плакат.'; poster = { from: o.from, to: o.to, stamp: null } }
  else if (o.taken) { title = 'Вас взяли'; text = 'Охотник сдал вас писарю, и вас тут же отпустили под залог. Два часа вас никто не тронет.'; poster = { from: o.from, to: o.to, stamp: 'ПОЙМАН' } }
  else if (o.pay != null) { title = 'Откупились'; text = `Вы отсыпали ${B.fmt(o.pay)} золота, и ${o.name} сделал вид, что вас не узнал.` }
  else if (o.paid != null) { title = 'Откуп'; text = `${o.name} откупился: ${B.fmt(o.paid)} золота вам в карман. Заказ закрыт.` }
  else if (o.ran) { title = 'Ушли!'; text = `Вы нырнули в толпу и оставили ${o.name} с носом. Он может попробовать снова через десять минут.` }
  else if (o.slip) { title = 'Ушёл!'; text = `${o.name} выскользнул из рук. Заказ ещё действует, но к нему не подобраться десять минут.` }
  else if (o.draw) { title = 'Ничья'; text = 'Связь подвела или время вышло. Никто никого не поймал.' }
  return <Panel title={title} onClose={ok} skin="wanted"><div className="hend">{poster && <Poster p={{ name: h.name, race: h.race, look: h.look, b: poster.to }} from={poster.from} big stamp={poster.stamp} />}<div><p>{text}</p>{(o.got != null || o.paid != null) && <p className="purse"><Gold n={h.gold} /></p>}<button className="cta" autoFocus onClick={ok}>Дальше</button></div></div></Panel>
}

// вступление к охоте: плакат влетает, на него падает печать, его рвут пополам
export function Hunted() {
  const q = use(s => s.hunted), [, t] = useState(0)
  useEffect(() => { if (!q) return; const i = setTimeout(() => t(x => x + 1), 2700); return () => clearTimeout(i) }, [q])
  if (!q || Date.now() - q.t > 2600) return null
  const p = q.me ? { name: G.hero.name, race: G.hero.race, look: G.hero.look, b: q.b } : { name: q.name, race: q.race, look: q.look, b: q.b }
  return <div className="hunted" aria-live="assertive"><div className="hl"><Poster p={p} big stamp={q.me ? 'НАЙДЕН' : 'ВЗЯТЬ!'} /></div><h2>{q.me ? 'Охотник за головами!' : 'Охота!'}</h2></div>
}

// газета: голова подорожала
export function BountyUp() {
  const b = use(s => s.bountyUp), h = use(s => s.hero); if (!b || !h) return null
  return <div className="bup" role="dialog" aria-label="Новый плакат"><div className="paper"><h5>ВЕСТНИК ЧЕТЫРЁХ ЗЕМЕЛЬ</h5><small>экстренный выпуск · {new Date().toLocaleDateString('ru-RU')}</small>
    <h3>{b.first ? `${h.name} объявлен в розыск!` : `Голова ${h.name} подорожала!`}</h3>
    <Poster p={{ name: h.name, race: h.race, look: h.look, b: b.to }} from={b.from} big />
    <p>{b.first ? 'Писари развесили плакаты во всех городах. Теперь за вами могут прийти охотники, а каждый отбитый охотник поднимет цену ещё выше.' : `Новое прозвище: «${b.title}». Охотники уже перечитывают доску.`}</p>
    <button className="cta" autoFocus onClick={() => set({ bountyUp: null })}>Повесить в рамку</button></div></div>
}

// след добычи в углу экрана
export function Prey() {
  const p = use(s => s.prey), [, t] = useState(0); useEffect(() => { const i = setInterval(() => t(x => x + 1), 1000); return () => clearInterval(i) }, [])
  if (!p) return null
  return <div className="prey"><span className="pa" style={{ transform: `rotate(${p.here ? p.ang : 0}deg)` }}>{p.here ? '➤' : '?'}</span><div><b>Охота: {p.name}</b><small>{p.here ? (p.safe ? 'здесь розыск не действует' : p.busy ? `в бою, ждите · ${p.d} шагов` : `${p.d} шагов`) : p.loc ? `не здесь. Видели: ${p.loc}` : 'не здесь'} · {left(p.end - Date.now())}</small></div></div>
}
export const confront = () => { const p = S.prey; if (!p?.near || p.safe) return; const a = B.active(G.hero), e = [...G.peers.values()].find(x => x.p?.hid === a?.hid); if (e) AR.challenge(e.p, a) }

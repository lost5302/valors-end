import { freshN } from './News.jsx'
import { Prey, confront } from './Hunt.jsx'
import { inPort } from '../sea/portplay.js'
import React, { useEffect, useRef, useState } from 'react'
import { use, set, S } from '../store.js'
import { G, setMini } from '../game/engine.js'
import { derive, xpNeed } from '../game/rules.js'
import { free } from '../game/perks.js'
import { left } from '../game/stars.js'
import { Tickets } from './Quests.jsx'
import { cloud } from '../net/cloud.js'
import { own as mine, here } from '../game/steward.js'
import { challenge } from '../game/arena.js'
import { offer } from '../game/trade.js'
import * as PT from '../game/party.js'
import { help as joinFight } from '../game/coop.js'
import { Mates } from './Party.jsx'
import { SkinBar } from './Garden.jsx'
import { begin } from '../game/angler.js'
import { inspect } from '../game/expedition.js'
import { WATERS } from '../game/fish.js'
import { raidBy } from '../game/village.js'
import { span } from './Village.jsx'
import { Bar, Bust, Face, Gold, Ico } from './bits.jsx'
export const touch = () => matchMedia('(pointer: coarse)').matches || /android|ios/.test(window.Telegram?.WebApp?.platform || '')
function Arrows() { // экранные стрелки: можно вести палец между ними, есть диагонали
  const r = useRef(), [on, setOn] = useState({})
  const mv = e => { const b = r.current.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5, l = Math.hypot(x, y); if (l < .07) return; const X = Math.abs(x) / l > .4 ? Math.sign(x) : 0, Z = Math.abs(y) / l > .4 ? Math.sign(y) : 0; G.pad.x = X; G.pad.z = Z; setOn(o => o.x === X && o.z === Z ? o : { x: X, z: Z }) }
  const off = () => { G.pad.x = G.pad.z = 0; setOn({}) }; useEffect(() => off, [])
  const A = ({ c, d, a, l }) => <span className={'ar ' + c + (a ? ' on' : '')} aria-label={l}><svg viewBox="0 0 7 7" aria-hidden="true"><path d={d} fill="currentColor" shapeRendering="crispEdges" /></svg></span>
  return <div ref={r} className="pad" aria-label="Движение" onPointerDown={e => { try { r.current.setPointerCapture(e.pointerId) } catch { } mv(e) }} onPointerMove={e => (e.buttons || e.pointerType === 'touch') && (on.x || on.z) && mv(e)} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off} onContextMenu={e => e.preventDefault()}>
    <A c="u" l="Вверх" a={on.z === -1} d="M3 1h1v1h1v1h1v1h1v1H0V4h1V3h1V2h1z" /><A c="l" l="Влево" a={on.x === -1} d="M1 3v1h1v1h1v1h1v1h1V0H4v1H3v1H2v1z" /><A c="r" l="Вправо" a={on.x === 1} d="M6 3v1H5v1H4v1H3v1H2V0h1v1h1v1h1v1z" /><A c="d" l="Вниз" a={on.z === 1} d="M3 6h1V5h1V4h1V3h1V2H0v1h1v1h1v1h1z" /></div>
}
// джойстик появляется там, где палец коснулся левой нижней части экрана: можно вести плавно в любую сторону
function Stick() {
  const r = useRef(), [p, setP] = useState(null), R = 46
  const off = () => { G.pad.x = G.pad.z = 0; setP(null) }; useEffect(() => off, [])
  const move = e => { const c = r.current.o; if (!c) return; let x = e.clientX - c[0], y = e.clientY - c[1], l = Math.hypot(x, y); if (l > R * 1.7) { c[0] += x - x / l * R * 1.7; c[1] += y - y / l * R * 1.7; x = e.clientX - c[0]; y = e.clientY - c[1]; l = Math.hypot(x, y) } const k = l < 9 ? 0 : Math.min(1, .45 + l / R * .55) / (l || 1); G.pad.x = x * k; G.pad.z = y * k; const q = Math.min(1, R / (l || 1)), b = r.current.getBoundingClientRect(); setP([c[0] - b.left, c[1] - b.top, x * q, y * q]) }
  return <div ref={r} className="stick" aria-label="Движение: ведите пальцем" onPointerDown={e => { try { r.current.setPointerCapture(e.pointerId) } catch { } r.current.o = [e.clientX, e.clientY]; move(e) }} onPointerMove={e => p && move(e)} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off} onContextMenu={e => e.preventDefault()}>
    <i className={'ring' + (p ? ' on' : '')} style={p ? { left: p[0], top: p[1], bottom: 'auto' } : undefined}><b style={p ? { transform: `translate(${p[2]}px,${p[3]}px)` } : undefined} /></i></div>
}
export const padKind = () => { try { return localStorage.getItem('ashbones:pad') === 'arrows' ? 'arrows' : 'stick' } catch { return 'stick' } }
export const setPad = k => { try { localStorage.setItem('ashbones:pad', k) } catch { } }
export function Pad() { return padKind() === 'arrows' ? <Arrows /> : <Stick /> }
const CLOUD = { idle: 'Сохранение на устройстве', guest: 'Сохранение на устройстве', ok: 'Сохранено в облаке', saving: 'Сохраняю в облако', offline: 'Нет связи, копия на устройстве' }
export function Chat() {
  const list = use(s => s.chat), [t, setT] = useState(''), end = useRef(); useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [list.length])
  return <form className="chat" onSubmit={e => { e.preventDefault(); cloud.say(t); setT('') }}><div className="msgs">{list.length ? list.map(m => <p key={m.id} className={m.me ? 'me' : ''}><b>{m.n}</b> {m.t}</p>) : <p className="hint">Пока тихо. Вас услышат все, кто сейчас в игре.</p>}<i ref={end} /></div><div><input id="chat-in" aria-label="Сообщение" maxLength={120} autoComplete="off" value={t} onChange={e => setT(e.target.value)} placeholder="Сказать вслух" /><button disabled={!t.trim()}>Сказать</button></div></form>
}
export default function Hud() {
  const party = use(s => s.party), coop = use(s => s.coop)
  const board = use(s => s.board), prey = use(s => s.prey), h = use(s => s.hero), loc = use(s => s.loc), near = use(s => s.near), vill = loc.startsWith('vil_'), rival = use(s => s.rival), water = use(s => s.water), eggy = use(s => s.look), wild = loc === 'forest' || loc === 'field' || loc === 'garden' || loc === 'port' || loc.startsWith('isle_'), asked = use(s => s.duel || s.trade), city = loc === 'town' || loc === 'sea_deck' || vill || loc.startsWith('in_'), peers = use(s => s.peers), online = use(s => s.online), c = use(s => s.cloud), dg = use(s => s.dungeon), [chat, setChat] = useState(false), [pad] = useState(touch), unread = use(s => s.chat.length), [read, setRead] = useState(0), map = useRef()
  useEffect(() => { setMini(map.current); return () => setMini(null) }, [loc]); useEffect(() => { if (chat) setRead(unread) }, [chat, unread])
  const [now, setNow] = useState(Date.now()), away = (vill && here() || h.vil)?.raids || []; useEffect(() => { if (!away.length) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [away.length])
  const zn = use(s => s.zone), d = derive(h), goal = loc === 'dungeon' ? (dg?.boss ? (dg.delve && !dg.last ? 'Спускайтесь по лестнице' : 'Уйдите через зелёный портал') : dg?.door ? (dg.delve && !dg.last ? 'Победите старшего яруса' : 'Победите хозяина подземелья') : dg?.key ? 'Найдите запертую дверь' : 'Найдите ключ') : null
  return <><div className="plate"><button className="me" onClick={() => set({ panel: { id: 'hero' } })} aria-label="Профиль героя"><Bust h={h} size={56} />{(h.pts > 0 || free(h) > 0) && <span className="uparrow"><Ico id="up" size={26} /></span>}</button><div className="vit"><p><b>{h.name}</b> <span>ур. {h.lvl}</span></p><Bar v={h.hp} max={d.hp} kind="hp" label="Здоровье" /><Bar v={h.mp} max={d.mp} kind="mp" label="Мана" /><Bar v={h.xp} max={xpNeed(h.lvl)} kind="xp" label="Опыт" /><p className="line"><Gold n={h.gold} /><span className={'cl ' + c.state} title={CLOUD[c.state]}>{c.state === 'saving' ? 'сохраняю' : c.state === 'ok' ? 'в облаке' : c.state === 'offline' ? 'нет связи' : 'на устройстве'}</span></p>{(online > 0 || peers > 0) && <p className="onl" title="Сколько игроков сейчас в игре"><i />В игре: <b>{Math.max(online || 0, peers + 1)}</b>{peers > 0 && <span>рядом: {peers}</span>}</p>}</div></div>
    {(() => { const mm = !city || loc === 'town', hasMap = mm && (wild || loc === 'town'), menu = <button className={'menubtn' + (mm ? ' in' + (hasMap ? ' map' : '') : '')} onClick={() => set({ panel: { id: 'menu' } })} aria-label="Меню игры"><Ico id="menu" size={34} /><span>Меню</span>{freshN() > 0 && <i className="dot nova">{freshN()}</i>}</button>
      // кнопка меню живёт в одной колонке с мини-картой: под ней и под «Картой», никогда поверх
      return mm ? <div className="mini"><canvas ref={map} width={148} height={148} aria-label="Мини-карта" />{hasMap && <button className="mapbtn" onClick={() => set({ panel: { id: 'map' } })}>{loc === 'town' ? 'Карта города' : 'Карта края'}</button>}{menu}</div> : menu })()}
    {loc !== 'sea_deck' && <Tickets h={h} loc={loc} bare={vill || loc === 'in_arena' || (loc === 'dungeon' && !dg?.delve)} extra={<>{vill && <p className="goal">{G.vil.name}{!G.vil.own && `, хозяин ${G.vil.owner}`}</p>}{city && away.map(r => <p key={r.seed} className={r.end <= now ? 'full' : ''}>{raidBy(r.id).name}: <b>{r.end <= now ? 'отряд вернулся' : span(r.end - now)}</b></p>)}{loc === 'in_arena' && !rival && !asked && <p>{peers ? 'Подойдите к игроку, чтобы вызвать его' : 'Пока соперников нет. Позовите друга на арену'}</p>}{goal && <p className="goal">{dg?.key && !dg.door && <Ico id="key" size={20} />}{goal}</p>}</>} />}
    {zn && (wild || loc === 'dungeon') && <div className="zone" key={zn.t}><h2>{zn.n}</h2><p>{zn.sub}</p></div>}
    <div className="nearby">{coop && <button className="talkbtn duelbtn" onClick={joinFight}><Ico id="sword" size={32} />В бой к другу: {coop.n}, {coop.name}</button>}{eggy && <button className="talkbtn lookbtn" onClick={() => inspect(eggy)}><Ico id="eye" size={32} />{eggy.id === 'altar' ? 'Бросить кости' : 'Осмотреть'}: {eggy.name}</button>}{water && <button className="talkbtn fishbtn" onClick={begin}><Ico id="rod" size={32} />Закинуть удочку</button>}{near && <button className="talkbtn" onClick={() => set({ panel: { id: 'talk', f: near } })}><Face race={near.p.race} look={near.p.look} size={32} />Поговорить: {near.p.n}</button>}{rival && !asked && <button className="talkbtn tradebtn" onClick={() => offer(rival)}><Ico id="hands" size={32} />Обмен: {rival.n}, ур. {rival.v}</button>}{rival && !asked && !PT.isMate(rival) && <button className="talkbtn partybtn" onClick={() => PT.invite(rival)}><Ico id="hands" size={32} />В группу: {rival.n}</button>}{rival && !asked && loc === 'in_arena' && <button className="talkbtn duelbtn" onClick={() => challenge(rival)}><Ico id="sword" size={32} />Вызвать на бой</button>}{board && <button className="talkbtn wantedbtn" onClick={() => set({ panel: { id: 'wanted' } })}><Ico id="scroll" size={32} />Доска розыска</button>}{prey?.near && !prey.safe && !asked && <button className="talkbtn huntbtn" onClick={confront}><Ico id="sword" size={32} />Предъявить розыск: {prey.name}</button>}</div><Prey />
    <Mates /><SkinBar />{chat && <Chat />}{pad && <Pad />}
    <nav className="tools">{vill && !!mine() && <button onClick={() => set({ build: { mode: 'menu' }, panel: null })}><Ico id="fist" size={40} />Стройка</button>}<button onClick={() => set({ panel: { id: 'bag' } })}><Ico id="pack" size={40} />Рюкзак</button><button onClick={() => set({ panel: { id: 'hero' } })}><Bust h={h} size={40} />Герой{h.pts + free(h) > 0 && <i className="dot">{h.pts + free(h)}</i>}</button><button onClick={() => set({ panel: { id: 'stars' } })}><Ico id="sky" size={40} />Звёзды{left(h) > 0 && <i className="dot nova">{left(h)}</i>}</button><button onClick={() => set({ panel: { id: 'journal' } })}><Ico id="book" size={40} />Летопись{h.log?.news > 0 && <i className="dot nova">{Math.min(99, h.log.news)}</i>}</button><button onClick={() => set({ panel: { id: 'party' } })}><Ico id="hands" size={40} />Группа{party?.list.length > 0 && <i className="dot ally">{party.list.length + 1}</i>}</button><button aria-pressed={chat} onClick={() => setChat(!chat)}><Ico id="chat" size={40} />Чат{!chat && unread > read ? <i className="dot">{Math.min(9, unread - read)}</i> : null}</button></nav>
    {!pad && loc === 'town' && h.kills === 0 && !near && <p className="tip walktip">Ходите клавишами W A S D. Чтобы войти, подойдите к двери или воротам</p>}</>
}

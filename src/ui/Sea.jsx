import React, { useEffect, useRef, useState } from 'react'
import { use, set, S } from '../store.js'
import { Pad, touch, Chat } from './Hud.jsx'
import { Mates } from './Party.jsx'
import * as PT from '../game/party.js'
import * as FL from '../sea/fleet.js'
import { Panel, Face, Gold, Ico } from './bits.jsx'
import { travel } from '../game/engine.js'
import * as V from '../sea/voyage.js'
import { CREW } from '../sea/crew.js'
import { MATES } from '../sea/seatales.js'
import { G } from '../game/engine.js'
import * as SN from '../sea/sound.js'
import { shipName } from '../sea/portplay.js'
const hold = k => ({ onPointerDown: e => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { } V.press(k, true) }, onPointerUp: () => V.press(k, false), onPointerCancel: () => V.press(k, false), onContextMenu: e => e.preventDefault() })
const KEY = { Space: 'fire', KeyQ: 'brace', ShiftLeft: 'brace', KeyE: 'act', Enter: 'act', KeyR: 'ammo', KeyF: 'barrel', KeyG: 'mortar', KeyT: 'harpoon', KeyH: 'horn', KeyB: 'boost', KeyV: 'dragon' }
export default function Sea() {
  const s = use(s => s.sea), h0 = use(s => s.hero), [pad] = useState(touch), mk = useRef(), wr = useRef(), [bye, setBye] = useState(false), tg = useRef(), [chat, setChat] = useState(false), unread = use(s => s.chat.length), [read, setRead] = useState(0), on = !!s && !s.board
  useEffect(() => { if (!on) return; V.els.mark = mk.current; V.els.warn = wr.current; V.els.tags = tg.current; const h = d => e => { const k = KEY[e.code]; if (!k || e.repeat || e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON' && e.code === 'Enter') return; e.preventDefault(); V.press(k, d) }, a = h(true), b = h(false); addEventListener('keydown', a); addEventListener('keyup', b); return () => { removeEventListener('keydown', a); removeEventListener('keyup', b); V.els.mark = V.els.warn = V.els.tags = null } }, [on])
  useEffect(() => { if (chat) setRead(unread) }, [chat, unread])
  if (!on) return null
  const c = s.say && (CREW[s.say.k] || MATES[s.say.k]), low = s.hp < 35, helm = s.mode === 'helm', steer = s.mode === 'helm' || s.mode === 'boat', guns = helm || s.mode === 'guns', net = PT.net()
  return <div className={'seaui' + (s.cine ? ' film' : '') + (s.fight ? ' war' : '') + (s.free ? ' isfree' : '')}>
    <div className="sbars" aria-hidden="true"><i /><i /></div>
    {!s.cine && !s.card && <div className="stop">
      {s.mode !== 'boat' && <div className="shull"><b>«{s.guest || shipName(h0)}»</b><span className={'sbar' + (low ? ' low' : '')} key={'h' + (s.hit || 0)}><i style={{ width: s.hp + '%' }} /></span>{helm && <p className="ssail" aria-label={`Паруса ${s.sail} из 3`}>{[1, 2, 3].map(i => <i key={i} className={i <= s.sail ? 'on' : ''} />)}<small>{['паруса убраны', 'малый ход', 'средний ход', 'полный ход'][s.sail]}</small></p>}</div>}
      {s.foe && s.fight && <div className="shull foe"><b>{s.foe.n}</b><span className="sbar"><i style={{ width: s.foe.hp / s.foe.max * 100 + '%' }} /></span></div>}
    </div>}
    {s.free && !s.cine && !s.card && !s.choice && <div className="snav"><button onClick={() => set({ panel: { id: 'seachart' } })} aria-label="Карта моря"><Ico id="map" size={30} /></button><button onClick={() => set({ panel: { id: 'shipbook' } })} aria-label="Судовая книга"><Ico id="book" size={30} /></button>{net && <><button onClick={() => set({ panel: { id: 'party' } })} aria-label="Группа"><Ico id="hands" size={30} /></button><button aria-pressed={chat} onClick={() => setChat(!chat)} aria-label="Чат"><Ico id="chat" size={30} />{unread > read && !chat && <em>{Math.min(99, unread - read)}</em>}</button></>}{s.bounty > 0 && <i className="swant" title="Награда за голову" aria-label={`Розыск: ${s.bounty} из 5`}>{'★'.repeat(s.bounty)}</i>}</div>}
    {!s.card && !s.hurry && <button className="sexit" onClick={() => setBye(true)} aria-label="Закончить плавание">✕</button>}
    {s.goal && !s.title && !(s.line > 0) && !s.cine && !s.choice && <p className="sgoal" key={s.goal.replace(/\d+/g, '')}>{s.goal}</p>}
    <div className="stags" ref={tg} aria-hidden="true" />{!s.cine && !s.card && <div className="seamates"><Mates /></div>}{chat && !s.cine && <Chat />}
    <div className="smark" ref={mk} aria-hidden="true"><svg viewBox="0 0 7 7"><path d="M3 0h1v1h1v1h1v1h1v1H5v3H2V4H0V3h1V2h1V1h1z" fill="currentColor" shapeRendering="crispEdges" /></svg><small /></div>
    <div className="swave" ref={wr} aria-hidden="true"><b>▲</b><span>волна</span></div>
    {s.warn && <p className="swarn" role="alert">{s.warn}</p>}
    {s.note && <p className={'snote ' + s.note.c + (s.title ? ' low' : '')} key={s.note.id}>{s.note.t}</p>}
    {s.title && <div className="stitle"><h1>{s.title[0]}</h1><p>{s.title[1]}</p></div>}
    {s.lyric && !s.say && <p className="slyr"><i>{s.lyric[0]}</i>{s.lyric[1] && <b>{s.lyric[1]}</b>}</p>}
    {s.say && <div className="ssay" key={s.say.t}>{c && <Face race={c.race} look={c.look} size={44} />}<p><b>{s.say.n}</b>{s.say.t}</p></div>}
    {s.story && <p className="sstory">{s.story}</p>}{s.line > 0 && <p className="sline">Линь держит: {s.line}. Нос на зверя!</p>}
    {s.choice && <div className="schoice">{s.choice.map(([k, t, d]) => <button key={k} className="cta" onClick={() => V.pick(k)}><b>{t}</b><small>{d}</small></button>)}</div>}
    {!s.cine && !s.choice && !s.card && !s.fade && <>
      {pad && <Pad />}{s.act && <button className="sact" disabled={s.act.off} onClick={() => V.press('act', true)}>{s.act.t}{!pad && !s.act.off && <kbd>E</kbd>}</button>}
      {s.fight && guns && <div className="sguns">
        <button className={'sfire' + (s.arc ? ' arc' : '')} disabled={s.load < 1} {...hold('fire')}><i style={{ height: (s.load < 1 ? s.load : s.aim) * 100 + '%' }} /><b>{s.load < 1 ? 'Заряжаем' : s.aim ? 'Пли!' : 'Залп'}</b><small>{pad ? 'держать' : 'пробел'}</small></button>
        {!s.guest && <button className={'sbrace' + (s.warn ? ' now' : '')} {...hold('brace')}>Пригнись{!pad && <kbd>Q</kbd>}</button>}
        <button className="sam" onClick={() => V.press('ammo', true)}>{V.FIRE[s.ammo].n}{!pad && <kbd>R</kbd>}</button>{helm && !s.guest && <button className="sam" disabled={!s.keg} onClick={() => V.press('barrel', true)}>Бочка{!pad && <kbd>F</kbd>}</button>}{s.tools && [['boost', 'Рывок', 'B'], ['dragon', 'Дракон', 'V'], ['mortar', 'Мортира', 'G'], ['harpoon', 'Гарпун', 'T'], ['horn', 'Рог', 'H']].map(([k, n, q]) => s.tools[k] != null && <button key={k} className="sam sx" disabled={s.tools[k] > 0} onClick={() => V.press(k, true)}>{s.tools[k] > 0 ? s.tools[k] : n}{!pad && !s.tools[k] && <kbd>{q}</kbd>}</button>)}</div>}
      {helm && !s.fight && s.tools?.boost != null && <button className="sam sboost" disabled={s.tools.boost > 0} onClick={() => V.press('boost', true)}>{s.tools.boost > 0 ? s.tools.boost : 'Рывок'}{!pad && !s.tools.boost && <kbd>B</kbd>}</button>}
      {!pad && steer && <p className="skeys">{helm ? 'W и S паруса, A и D поворот' : 'W грести, A и D поворот'}</p>}</>}
    {s.cine && s.hurry && <button className="sskip" onClick={() => V.press('act', true)}>Быстрее</button>}
    {s.card && <div className="scard"><h1>Море открыто</h1><p>Вода унесла голос, но не слова. Дальше острова, у каждого свой хозяин, и дно, где до сих пор горят окна.</p><button className="cta" onClick={() => V.finish('free')}>Плыть дальше</button><button onClick={() => V.finish()}>Вернуться в порт</button><button onClick={() => V.finish('again')}>Ещё раз морской бой</button></div>}
    {bye && <Panel title={s.guest ? 'Сойти с корабля?' : 'Закончить плавание?'} onClose={() => setBye(false)}><p>{s.guest ? 'Капитан поплывёт дальше без вас. Вернуться можно через «Группу».' : s.free ? 'Корабль уйдёт в порт. Место, где вы сейчас, команда запомнит.' : 'Вы вернётесь туда, откуда отплыли.'}</p><button className="cta" onClick={() => { setBye(false); const f = s.free; V.leave(false, f); if (f) void travel('port', { at: [1.6, -22] }) }}>{s.free ? 'Вернуться в порт' : 'Вернуться на берег'}</button>{s.guest && h0.sea?.sunk > 0 && <button onClick={() => { setBye(false); void FL.home() }}>На свой корабль</button>}<button onClick={() => setBye(false)}>Плыть дальше</button></Panel>}
    <div className={'fade' + (s.fade ? ' on' : '') + (s.deep ? ' deep' : '')} />
  </div>
}
export const PARTS = [['ship', 'Выйти в море', 'Маяк, плот, шторм, бой и ночь. Минут десять'], ['storm', 'Шторм', 'Четыре волны-стены подряд'], ['fight', 'Морской бой', 'Сторожевой корабль Царя и абордаж']]
// Море открыто тем, кто закончил историю Сада (любая концовка)
export function SeaPier() {
  const h = use(s => s.hero); if (!V.allowed(h)) return <Panel title="Царская цепь" onClose={() => set({ panel: null })}><p className="story">Цепь толщиной с руку перегородила реку от башни до башни. Лодка привязана, вода под ней чёрная. Рыбак Сом не оборачивается: «Рано. Сначала узнай, кто ты. Потом плыви».</p><p className="hint">{h?.garden ? 'Чтобы цепь опустили, закончите историю Сада Сброшенных Кож.' : 'Чтобы цепь опустили, пройдите третью землю, Сад Сброшенных Кож. Вход туда на южном краю Поля Тысячи Знамён.'}</p><button className="cta" onClick={() => set({ panel: null })}>Уйти</button></Panel>
  const go = () => { SN.wake(); V.open('river') }
  return <Panel title="Царская цепь" onClose={() => set({ panel: null })}><p className="story">Цепь через реку опущена. В лодке сидит Сом и смотрит на воду. «Сом дальше порта не рыбачит. Но отвезёт».</p>{h.sea?.port ? <ul className="list"><li className="item"><div><b>Сразу в порт</b><small>Сом гребёт, вы дремлете</small></div><div className="acts"><button className="cta" onClick={() => { set({ panel: null }); void travel('port') }}>Плыть</button></div></li><li className="item"><div><b>По реке, не торопясь</b><small>Грести самому, минуты две</small></div><div className="acts"><button onClick={go}>Грести</button></div></li></ul> : <><p className="hint">Впереди четвёртая земля. Советуем уровень 12. Вернуться можно в любой момент той же лодкой.</p><button className="cta" onClick={go}>Сесть в лодку</button></>}</Panel>
}
void S; void Gold

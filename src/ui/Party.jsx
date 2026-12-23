import React, { useState } from 'react'
import { use, set, toast } from '../store.js'
import * as P from '../game/party.js'
import { CLASSES } from '../game/rules.js'
import { DELVES } from '../game/delve.js'
import { Panel, Face, Ico } from './bits.jsx'
import { HUT_NAME } from '../game/kindle.js'
import { DEN_NAME } from '../game/market.js'
import { ISLES } from '../sea/isledata.js'
import { ME } from '../game/arena.js'
import * as FL from '../sea/fleet.js'
const PLACE = { town: 'Город', forest: 'Шепчущий лес', field: 'Поле Тысячи Знамён', garden: 'Сад Сброшенных Кож', in_tavern: 'Таверна', in_bakery: 'Пекарня', in_shelter: 'Приют', in_banya: 'Баня', in_fate: 'Шатёр гадалки', in_sky: 'Обсерватория', in_dice: 'Игорный дом', in_museum: 'Дом-музей', in_clock: 'Дом часовщика', in_guild: 'Гильдия', in_smith: 'Оружейная лавка', in_alchemy: 'Зельевар', in_craft: 'Мастерская', in_arena: 'Арена', sea: 'В море', sea_deck: 'Берёт корабль на абордаж', port: 'Порт Последний Гвоздь', isle_abyss: 'Город на дне', ...Object.fromEntries(Object.entries(ISLES).map(([k, q]) => ['isle_' + k, q.n])), ...DEN_NAME, ...HUT_NAME }
const where = m => !m.on ? 'отошёл от игры' : m.l === 'sea' && m.sc === ME ? 'у вас на борту' : m.l === 'sea' && m.sc && m.sc !== m.i ? 'плывёт с другом' : m.l === 'dungeon' ? `${DELVES[m.d]?.name || 'Подземелье'}${m.fl > 1 ? `, ярус ${m.fl}` : ''}` : m.l.startsWith('vil_') ? 'Деревня' : PLACE[m.l] || 'В пути'
// полоски друзей под плашкой героя
export function Mates() {
  const p = use(s => s.party), a = use(s => s.partyAsk), g = use(s => s.partyGo), loc = use(s => s.loc), sg = use(s => s.seaGo), sc = use(s => s.seaCall)
  return <>{p?.list.length > 0 && <ul className="squad">{p.list.map(m => <li key={m.i} className={m.on ? '' : 'away'}><button onClick={() => set({ panel: { id: 'party' } })} aria-label={`${m.n}, здоровье ${m.hp} из ${m.mh}`}><Face race={m.r} look={m.a} size={30} /><span><b>{m.n}</b><i><u style={{ width: Math.max(0, Math.min(100, m.hp / m.mh * 100)) + '%' }} /></i>{(m.l !== loc || !m.on || m.b > 0) && <small>{m.on && m.b && m.l === loc ? 'в бою' : where(m)}</small>}</span></button></li>)}</ul>}
    {a && <div className="pask" role="alertdialog" aria-label="Приглашение в группу"><Face race={a.r} look={a.a} size={48} /><p><b>{a.n}</b>, ур. {a.v}, зовёт вас в группу</p><button className="cta" onClick={() => P.answer(true)}>Вступить</button><button onClick={() => P.answer(false)}>Нет</button></div>}
    {sg && <div className="pask go" role="status"><Ico id="map" size={44} /><p>Отдаём концы через <b>{sg.left}</b>. Зовём на борт: {sg.n}</p><button onClick={FL.callOff}>Подождать</button></div>}
    {sc && !a && <div className="pask go" role="alertdialog" aria-label="Капитан отплывает"><Face race={sc.r} look={sc.a} size={48} /><p><b>{sc.n}</b> отплывает. Поднимаемся на борт через <b>{sc.left}</b></p><button className="cta" onClick={() => FL.answer(true)}>На борт</button><button onClick={() => FL.answer(false)}>Остаться</button></div>}
    {g && !a && <div className="pask go" role="alertdialog" aria-label="Группа идёт в подземелье"><Ico id="key" size={44} /><p><b>{g.n}</b> уже внутри: {g.name}. {g.can ? <>Идём следом через <b>{g.left}</b></> : 'Вам туда пока рано: сначала дойдите до Поля Тысячи Знамён'}</p>{g.can && <button className="cta" onClick={() => P.follow(true)}>Войти сейчас</button>}<button onClick={() => P.follow(false)}>{g.can ? 'Остаться здесь' : 'Понятно'}</button></div>}</>
}
export function Party() {
  const p = use(s => s.party), close = () => set({ panel: null }), [copied, setC] = useState(''), tg = window.Telegram?.WebApp
  const copy = async () => { const l = P.webLink(); if (!l) return; try { await navigator.clipboard.writeText(l); setC('Ссылка скопирована. Отправьте её другу') } catch { setC(l) } }
  const send = () => { const l = P.link(); if (!l) return; const u = `https://t.me/share/url?url=${encodeURIComponent(l)}&text=${encodeURIComponent('Пойдём со мной в Valor’s End! Открой ссылку, и ты сразу в моей группе.')}`; tg?.openTelegramLink ? tg.openTelegramLink(u) : window.open(u, '_blank', 'noopener') }
  return <Panel title="Группа" onClose={close}>
    {!P.net() && <p className="danger2 p1"><b>Нужен вход</b><span>Без аккаунта друзья вас не увидят. Откройте «Герой» и войдите по почте или через Telegram.</span></p>}
    {p?.list.length ? <ul className="list">{p.list.map(m => <li className="item" key={m.i}><Face race={m.r} look={m.a} size={48} /><div><b>{m.n}</b><small>{CLASSES[m.c]?.name}, ур. {m.v}, здоровье {m.hp}/{m.mh}</small><small>{where(m)}</small></div><div className="acts">{m.prep ? <button className="cta" onClick={() => P.gather(m.i)}>В поход</button> : P.reach(m) ? <button onClick={() => P.go(m.i)}>{m.l === 'dungeon' ? 'Войти к нему' : m.l === 'sea' ? 'На корабль' : 'К другу'}</button> : null}</div></li>)}</ul> : <p>{p ? 'Вы пока одни. Отправьте другу ссылку: он откроет её и сразу попадёт в группу.' : 'Соберите до четырёх человек. Подойдите к игроку и нажмите «В группу» или отправьте ссылку.'}</p>}
    <div className="row"><button className="cta" onClick={send}>Позвать в Telegram</button><button onClick={copy}>Скопировать ссылку</button>{p && <button className="danger" onClick={() => { P.leave(); close() }}>Выйти из группы</button>}</div>{copied && <p className="hint copied" role="status">{copied}</p>}
    <h3>Что даёт группа</h3><ul className="perksl"><li><Ico id="map" size={26} />В море вы плывёте на одном корабле: один ведёт, остальные у пушек, у штурвала или латают корпус. На берег сходите вместе.</li><li><Ico id="sword" size={26} />Бой один на всех: друг рядом сам вступает в него, вы ходите вместе, а враг становится крепче.</li><li><Ico id="shield" size={26} />Кто в обороне, того враг бьёт чаще. Молитвы жреца лечат и поднимают друзей.</li><li><Ico id="star" size={26} />Опыт, золото и добычу за общий бой каждый получает целиком. За победу друга неподалёку вам достаётся доля.</li><li><Ico id="key" size={26} />В подземелье и на каждый ярус группа заходит вместе. Ключ, враги и выход общие.</li><li><Ico id="chat" size={26} />Чат группы слышно из любого места.</li></ul></Panel>
}

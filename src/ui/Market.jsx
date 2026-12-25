// Панели Рынка людей-змей: лавки, меняла, дозор, бега, купели. Товары и цены считает game/market.js.
import React, { useState } from 'react'
import { set, toast, S } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as R from '../game/rules.js'
import * as L from '../game/loot.js'
import * as M from '../game/market.js'
import * as GP from '../game/gardenplay.js'
import { RELICS } from '../game/relics.js'
import { OILS } from '../game/serpents.js'
import { age, BREED } from '../game/pet.js'
import { canUse } from '../game/skills.js'
import { Panel, ItemRow, Gold, Ico, Mob } from './bits.jsx'
import { Cmp, sell, sellMat, Vit, restTo } from './Panels.jsx'
import { Boon, buff, fx } from './Houses.jsx'
import { bag } from './Craft.jsx'
import { sfx } from '../sfx.js'
import { SmithBtn } from './Smithy.jsx'
const close = () => set({ panel: null }), H = () => G.hero
const pay = n => { if (H().gold < n) { toast('Не хватает золота', 'warn'); sfx('miss'); return false } H().gold -= n; sfx('coin'); return true }
const Purse = ({ h, children }) => <p className="purse"><Gold n={h.gold} />{children}</p>
// ─── Торг ───
function Haggle({ h, shop, who }) {
  const d = M.deal(h, shop), [v, setV] = useState(0), go = () => { const r = R.rnd(1, 20), n = M.haggle(H(), shop, r); setV(r); sfx(n < 1 ? 'crit' : 'miss'); toast(n === .75 ? `${who} смеётся: «Ладно, грабитель!» Скидка 25%` : n < 1 ? 'По рукам! Скидка 15% до завтра' : n > 1 ? `${who} обижается. Сегодня всё дороже на 10%` : 'Цена не сдвинулась. Завтра можно попробовать снова', n < 1 ? 'good' : 'warn'); commit() }
  return <div className="errand"><div><b>{d ? d < 1 ? `Сторговались: −${Math.round((1 - d) * 100)}%` : d > 1 ? 'Продавец обижен: +10%' : 'Продавец стоит на своём' : 'Поторговаться'}</b><small>{d ? `${v ? `На кости ${v}. ` : ''}Новая попытка завтра` : `Бросок кости плюс обаяние (${R.mod(h.st.cha) >= 0 ? '+' : ''}${R.mod(h.st.cha)}) против ${M.HAG.dc}. Одна попытка в день`}</small></div>{!d && <button className="cta" onClick={go}>Торговаться</button>}</div>
}
function Sell({ h, slots }) {
  const l = h.inv.filter(i => !slots || slots.includes(i.slot)), junk = l.filter(i => i.rar === 0)
  return <><h3>Продать</h3>{junk.length > 1 && <button onClick={() => sell(junk)}>Продать все обычные ({junk.length})</button>}{l.length ? <ul className="list">{l.map(it => <ItemRow key={it.id} it={it} cmp={<Cmp it={it} h={h} />}><button onClick={() => sell([it])}><Gold n={R.sellPrice(it)} /></button></ItemRow>)}</ul> : <p className="hint">Продавать пока нечего.</p>}</>
}
export const Shop = (kind, title, who, story, slots, land = 3, More) => function ShopPanel({ h }) {
  const items = M.stock(kind, h, land), cost = it => M.priced(h, kind, R.shopPrice(h, it))
  const buy = it => { if (H().inv.length >= R.BAG) return toast('Сумка полна', 'warn'); if (!pay(cost(it))) return; M.taken(kind, it); H().inv.push(it); toast(`${it.name}: теперь ваше`, 'good'); commit() }
  return <Panel title={title} onClose={close}><p className="story">{story}</p><Purse h={h} /><Haggle h={h} shop={kind} who={who} />{More && <More h={h} />}<h3>Купить</h3><ul className="list">{items.map(it => <ItemRow key={it.id} it={it} cmp={<Cmp it={it} h={h} />}><button onClick={() => buy(it)} disabled={h.gold < cost(it)}><Gold n={cost(it)} /></button></ItemRow>)}</ul>{!items.length && <p className="hint">Всё раскупили. Новый товар привезут через десять минут.</p>}<Sell h={h} slots={slots} /></Panel>
}
export const Blade = Shop('blade', 'Оружейная «Клык»', 'Жерр', 'Жерр проводит ногтем по лезвию и слушает звук. «Эти голодные. Зато верные».', ['weapon'], 3, () => <SmithBtn at="garden" />)
export const Scale = Shop('scale', 'Бронник «Чешуя и шёлк»', 'Шелле', 'Шелле уже сняла с вас мерку взглядом. «Всё сшито из того, что мы переросли».', ['armor', 'head', 'cloak', 'hands', 'legs'])
export const Gems = Shop('gems', 'Ювелир «Змеиный глаз»', 'Иоль', 'Камни на витрине поворачиваются вам вслед. «Не бойся. Они просто выбирают».', ['amulet'])
// ─── Масла ───
export function OilShop({ h }) {
  const cost = k => M.priced(h, 'oils', M.oilPrice(h, k)), buy = k => { if (!pay(cost(k))) return; const q = H(); q.oils ||= {}; q.oils[k] = (q.oils[k] || 0) + 1; commit() }
  return <Panel title="Масловарня Оши" onClose={close}><p className="story">Одной склянки хватает на шесть боёв. Масло работает на любом оружии, но на клинке живёт только одно.</p><Purse h={h}>{h.oil?.n > 0 && <span>На клинке: {OILS[h.oil.id].name}, боёв {h.oil.n}</span>}</Purse><Haggle h={h} shop="oils" who="Ошка" />
    <ul className="list">{M.OIL_IDS.map(k => <li className="item" key={k}><Ico id={OILS[k].ico} size={48} /><div><b style={{ color: OILS[k].c }}>{OILS[k].name}</b><small>{OILS[k].text}</small>{h.oils?.[k] > 0 && <small className="up">У вас {h.oils[k]}</small>}</div><div className="acts"><button disabled={h.gold < cost(k)} onClick={() => buy(k)}><Gold n={cost(k)} /></button>{h.oils?.[k] > 0 && <button onClick={() => GP.applyOil(k)}>Нанести</button>}</div></li>)}</ul><button className="cta" onClick={() => set({ panel: { id: 'craft' } })}>Сварить самому</button></Panel>
}
// ─── Диковины ───
export function Rare({ h }) {
  const cost = id => M.priced(h, 'rare', M.rarePrice(h, id)), buy = id => { if (H().inv.length >= R.BAG) return toast('Сумка полна', 'warn'); if (!pay(cost(id))) return; H().inv.push(R.makeUnique(id, H().lvl, H().cls)); M.note(H(), 'r:' + id); sfx('level'); toast(`${RELICS[id].name}: теперь ваше`, 'good', 'star'); commit() }
  return <Panel title="Лавка диковин" onClose={close}><p className="story">«Шесть вещей. Сегодня у всех на Рынке одни и те же, завтра будут другие. Я не держу того, что не хочет уходить».</p><Purse h={h} /><Haggle h={h} shop="rare" who="Господин Никто" />
    <ul className="list">{M.rarities().map(id => { const it = R.makeUnique(id, h.lvl, h.cls), own = M.bought(h, 'r:' + id), ok = canUse(h, id); return <ItemRow key={id} it={it} cmp={<><small>{RELICS[id].lore}</small>{ok ? <Cmp it={it} h={h} /> : <small className="down">Не для вашего класса</small>}</>}><button disabled={!!own || h.gold < cost(id)} onClick={() => buy(id)}>{own ? 'Продано' : <Gold n={cost(id)} />}</button></ItemRow> })}</ul></Panel>
}
// ─── Меняла ───
export function Swap({ h }) {
  const left = m => m.n - M.bought(h, 'm:' + m.id), Rate = ({ id }) => { const k = M.rate(id); return <small className={k >= 1.15 ? 'up' : k <= .85 ? 'down' : ''}>Сегодня {k >= 1.15 ? 'в цене' : k <= .85 ? 'дёшево' : 'как обычно'}: ×{k.toFixed(2)}</small> }
  const buy = m => { if (!left(m) || !pay(M.matBuy(h, m.id))) return; L.add(H(), m.id, 1); M.note(H(), 'm:' + m.id); commit() }, out = (id, n) => { const q = H(); n = Math.min(n, L.count(q, id)); if (!n) return; L.add(q, id, -n); q.gold += n * M.matSell(id); sfx('coin'); commit() }
  return <Panel title="Меняльная «Вес и мера»" onClose={close}><p className="story">Цены каждый день новые и для всех одинаковые. Дешёвое берите, дорогое несите.</p><Purse h={h} /><h3>Продаёт сегодня</h3><ul className="list">{M.mats().map(m => <li className="item" key={m.id}><Ico id={m.id} size={44} /><div><b>{L.MATS[m.id].name}</b><Rate id={m.id} /><small>Осталось {left(m)}, у вас {L.count(h, m.id)}</small></div><div className="acts"><button disabled={!left(m) || h.gold < M.matBuy(h, m.id)} onClick={() => buy(m)}><Gold n={M.matBuy(h, m.id)} /></button></div></li>)}</ul>
    <h3>Купит у вас</h3>{bag(h).length ? <ul className="list">{bag(h).map(([id, n]) => <li className="item" key={id}><Ico id={id} size={44} /><div><b>{L.MATS[id].name} ×{n}</b><Rate id={id} /></div><div className="acts">{[1, n].filter((x, i) => !i || n > 1).map((k, i) => <button key={i} onClick={() => out(id, k)}>{i ? 'Все ' : ''}<Gold n={M.matSell(id) * k} /></button>)}</div></li>)}</ul> : <p className="hint">Материалов пока нет. Их снимают с побеждённых.</p>}</Panel>
}
// ─── Дозор ───
export function Duty({ h }) {
  const q = M.duty(h), take = i => { const w = M.dutyDone(H(), i); if (!w) return; sfx(w.up ? 'level' : 'crit'); toast(`+${w.gold} золота, +${w.xp} опыта, ${OILS[w.oil].name}`, 'good', 'star'); if (w.all) toast('Все поручения дня закрыты. Харр впервые улыбнулся', 'good'); commit(true) }
  return <Panel title="Поручения дозора" onClose={close}><p className="story">Три дела на день, у всех на Рынке одинаковые. Брать не нужно: победы засчитываются сами.</p><ul className="list">{M.jobs().map(([k, n, name], i) => { const w = M.dutyPay(h, i), full = q.k[i] >= n; return <li className="item" key={k}><Mob kind={k} size={52} /><div><b>{name}</b><small>{R.MOBS[k].name}: {Math.min(n, q.k[i])} из {n}</small><small>Награда: {w.gold} золота, {w.xp} опыта, {OILS[w.oil].name.toLowerCase()}</small></div><div className="acts">{q.got[i] ? <span className="hint">Оплачено</span> : <button className={full ? 'cta' : ''} disabled={!full} onClick={() => take(i)}>{full ? 'Забрать' : 'Не готово'}</button>}</div></li> })}</ul><p className="hint">Новые поручения появятся завтра.</p></Panel>
}
// ─── Бега ───
export function Race({ h }) {
  const pet = h.pet && age(h.pet) > 0 ? h.pet : null, RN = M.RUNNERS.map((q, k) => (pet && k === 0 ? [pet.n, BREED[pet.k].c, '#ffffff', 1] : q)), [c] = useState(() => M.card(Math.random, pet ? [0, 1.7, 2.4][age(pet)] : 0)), [i, setI] = useState(0), top = M.maxBet(h), [bet, setBet] = useState(Math.min(20, top)), left = M.RACES - M.bought(h, 'race'), busy = !!G.W?.race
  const go = () => { if (left <= 0 || busy || !G.W?.runRace || !pay(bet)) return; M.note(H(), 'race'); const win = M.winner(c), W = G.W, prize = win === i ? Math.round(bet * c[i].odds) : 0; if (prize) H().gold += prize; commit(true); close(); toast(`Ставка на змею «${RN[i][0]}». Пошли!`); W.runRace(win, () => { if (G.W !== W && !prize) return; sfx(prize ? 'level' : 'miss'); toast(prize ? `«${RN[win][0]}» первая! Выигрыш ${prize}` : `Первой пришла «${RN[win][0]}». Зузу разводит руками`, prize ? 'good' : 'warn') }) }
  return <Panel title="Змеиные бега" onClose={close}><p className="story">Четыре змеи, одна дорожка славы. Чем ниже выплата, тем вернее змея.</p><Purse h={h}><span>Забегов сегодня: {left}</span></Purse>{pet && <p className="hint">{pet.n} сегодня бежит вместо Полосатого.</p>}<ul className="list">{RN.map(([n, col], k) => <li className="item" key={n} style={i === k ? { outline: `2px solid ${col}` } : null}><Mob kind={pet && k === 0 ? pet.k : 'viper'} size={44} /><div><b style={{ color: col }}>{n}</b><small>Выплата ×{c[k].odds.toFixed(1)}, шанс около {Math.round(c[k].p * 100)}%</small></div><div className="acts"><button className={i === k ? 'cta' : ''} aria-pressed={i === k} onClick={() => setI(k)}>{i === k ? 'Выбрана' : 'Выбрать'}</button></div></li>)}</ul>
    <h3>Ставка: {bet}</h3><div className="row">{[...new Set([10, 20, 50, 100, top].filter(x => x <= top))].map(x => <button key={x} aria-pressed={bet === x} className={bet === x ? 'cta' : ''} onClick={() => setBet(x)}>{x}</button>)}</div><button className="cta" disabled={left <= 0 || busy || h.gold < bet} onClick={go}>{left <= 0 ? 'Змеи устали, приходите завтра' : busy ? 'Забег уже идёт' : `Поставить ${bet} на «${RN[i][0]}»`}</button></Panel>
}
// ─── Купели, таверна, еда, сны ───
const Buffs = ({ h, list, base, min }) => <ul className="list">{list.map(([n, t, m, k]) => { const c = Math.round(base * k); return <li key={n} className="item"><div><b>{n}</b><small>{t}. {fx(m)}</small></div><div className="acts"><button disabled={h.gold < c} onClick={() => pay(c) && buff(n, m, min)}><Gold n={c} /></button></div></li> })}</ul>
export const Bath = ({ h }) => { const d = R.derive(h), full = h.hp >= d.hp; return <Panel title="Лотосовые купели" onClose={close}><p className="story">Вода светится сама. Лиан протягивает полотенце, сотканное из чьей-то старой кожи.</p><Vit h={h} d={d} /><Purse h={h} /><Boon h={h} /><Buffs h={h} list={M.BATHS} base={14 + h.lvl * 4} min={45} /><button disabled={full} onClick={() => { const q = H(); q.hp = d.hp; sfx('heal'); commit(); toast('Вода затянула раны', 'good') }}>{full ? 'Раны уже затянулись' : 'Окунуться бесплатно: полное здоровье'}</button></Panel> }
export function TreeInn({ h }) {
  const d = R.derive(h), cost = 6 + h.lvl * 3, full = h.hp >= d.hp && h.mp >= d.mp
  return <Panel title="Стойка Дорры" onClose={close}><p className="story">Дерево тихо гудит вокруг. Наверху гамаки из лозы, внизу кружки, которые светятся.</p><Vit h={h} d={d} /><Purse h={h} /><ul className="list"><li className="item"><div><b>Гамак и ужин</b><small>Полностью восстанавливает здоровье и ману</small></div><div className="acts"><button disabled={full || h.gold < cost} onClick={() => pay(cost) && restTo(d, 1, 'Дерево пело всю ночь. Силы восстановлены')}><Gold n={cost} /></button></div></li></ul><Boon h={h} /><h3>Кухня</h3><Buffs h={h} list={M.TREATS} base={10 + h.lvl * 3} min={30} /></Panel>
}
export const Food = ({ h }) => <Panel title="Лепёшки и супы" onClose={close}><p className="story">Пахнет дымом, мёдом и чем-то, о чём лучше не спрашивать.</p><Purse h={h} /><Boon h={h} /><Buffs h={h} list={M.TREATS} base={9 + h.lvl * 3} min={30} /></Panel>
export function Dream({ h }) {
  const left = 3 - M.bought(h, 'dream'), c = 25 + h.lvl * 6, open = () => { if (left <= 0 || !pay(c)) return; const q = H(); M.note(q, 'dream'); const r = Math.random(); if (r < .3) { const k = R.pick(M.OIL_IDS); q.oils ||= {}; q.oils[k] = (q.oils[k] || 0) + 1; toast(`Вам приснился котёл. В кармане ${OILS[k].name.toLowerCase()}`, 'good') } else if (r < .6) { const id = R.pick(M.mats()).id; L.add(q, id, 2); toast(`Приснилась охота. ${L.MATS[id].name} ×2`, 'good') } else if (r < .8) { buff('Вещий сон', { crit: 3, hit: 1 }, 30) } else if (r < .92) { const g = c * 3; q.gold += g; toast(`Приснился клад. Под подушкой ${g} золота`, 'good') } else toast('Кошмар. Кто-то стоял у кровати и вязал', 'warn'); commit() }
  return <Panel title="Сны в банках" onClose={close}><p className="story">Внутри банок что-то шевелится и вздыхает. «Открывать дома. Или здесь, мне тоже интересно».</p><Purse h={h}><span>Осталось сегодня: {left}</span></Purse><button className="cta" disabled={left <= 0 || h.gold < c} onClick={open}>{left > 0 ? <>Открыть банку <Gold n={c} /></> : 'Сны кончились до завтра'}</button><p className="hint">Чаще всего внутри масло, материалы или усиление. Иногда золото. Изредка кошмар.</p></Panel>
}
// ─── Тук: понемногу всего ───
export function Tuk({ h }) {
  return <Panel title="Всякая всячина Тука" onClose={close}><p className="story">«Тук покупает всё! Цену назначает Тук, но Тук добрый!»</p><Purse h={h} /><ul className="list">{['hp', 'mp'].map(k => { const p = Math.ceil(R.potPrice(h, k) * 1.1); return <li className="item" key={k}><Ico id={R.POTION[k].icon} size={40} /><div><b>{R.POTION[k].name}</b><small>У вас {h.pots[k]}</small></div><div className="acts">{[1, 5].map(n => <button key={n} disabled={h.gold < p * n} onClick={() => { if (pay(p * n)) { H().pots[k] += n; commit() } }}>×{n} <Gold n={p * n} /></button>)}</div></li> })}</ul><Sell h={h} />{bag(h).length > 0 && <><h3>Материалы</h3><ul className="list">{bag(h).map(([id, n]) => <li className="item" key={id}><Ico id={id} size={40} /><div><b>{L.MATS[id].name} ×{n}</b><small>Меняла даёт честнее, если сегодня цена высокая</small></div><div className="acts"><button onClick={() => sellMat(id, n)}>Все <Gold n={L.matSell(id) * n} /></button></div></li>)}</ul></>}</Panel>
}
void S

// ─── Дома в лесу и на Поле ───
const HIDES = ['wolfhide', 'wolffang', 'silk', 'spidereye', 'tusk', 'meat', 'slime']
const Trophy = ({ h }) => { const l = HIDES.filter(k => L.MATS[k] && L.count(h, k) > 0), p = k => Math.ceil(L.matPrice(k) * .8); return <><h3>Берёт шкуры и клыки, дороже скупщика</h3>{l.length ? <ul className="list">{l.map(k => <li className="item" key={k}><Ico id={k} size={40} /><div><b>{L.MATS[k].name} ×{L.count(h, k)}</b></div><div className="acts"><button onClick={() => { const q = H(), n = L.count(q, k); L.add(q, k, -n); q.gold += n * p(k); sfx('coin'); commit() }}>Все <Gold n={p(k) * L.count(h, k)} /></button></div></li>)}</ul> : <p className="hint">Принесите волчьи шкуры, клыки или паучий шёлк.</p>}</> }
export const Hunt = Shop('hunt', 'Сруб охотницы', 'Сойка', 'На столе разложены шкуры, пахнет дымом и хвоей. «Всё сшито мной. Дырки все специально».', ['armor', 'head', 'cloak', 'hands', 'legs'], 1, Trophy)
export const Sutler = Shop('sut', 'Шатёр маркитантки', 'Барба', '«Мечи, латы, сапоги почти без хозяев! Торгуемся, но в мою пользу». За шатром стучит молот: у Барбы гостит походный кузнец Онуфрий.', null, 2, () => <SmithBtn at="field" />)
const LOAVES = [['Ржаной с тмином', 'Тяжёлый и честный', { hp: 12 }, 1], ['Пирог с рыбой', 'Рыба до последнего спорила', { hp: 8, mp: 8 }, 1.3], ['Калач на удачу', 'Внутри запечена монетка', { gold: 15 }, 1.6]]
export function Mill({ h }) {
  const free = !M.bought(h, 'loaf'), d = R.derive(h)
  return <Panel title="Мельница" onClose={close}><p className="story">Жернов гудит, в воздухе висит мука и солнечный свет. Млада вытирает руки о фартук.</p><Vit h={h} d={d} /><Purse h={h} /><Boon h={h} /><div className="errand"><div><b>Горбушка путнику</b><small>Раз в день бесплатно: полное здоровье и мана</small></div><button className="cta" disabled={!free} onClick={() => { M.note(H(), 'loaf'); restTo(d, 1, 'Горячая горбушка. Лучшее, что случилось сегодня') }}>{free ? 'Взять' : 'Завтра'}</button></div><Buffs h={h} list={LOAVES} base={8 + h.lvl * 3} min={30} /></Panel>
}
const CANDLES = [['Свеча за павших', 'Они стоят за вашим плечом', { hit: 1, hp: 8 }, 1], ['Свеча за живых', 'Чтобы было куда вернуться', { hp: 20 }, 1], ['Свеча за врага', 'Рука тяжелеет, но не дрожит', { ac: 1, crit: 2 }, 1.5]]
export function Chapel({ h }) {
  const free = !M.bought(h, 'names'), x = 30 + h.lvl * 12
  return <Panel title="Часовня без крыши" onClose={close}><p className="story">Сквозь дыру в крыше падает свет. Фома читает имена вполголоса и ни разу не сбивается.</p><Purse h={h} /><Boon h={h} /><div className="errand"><div><b>Прочесть вслух десять имён</b><small>Раз в день: +{x} опыта</small></div><button className="cta" disabled={!free} onClick={() => { M.note(H(), 'names'); const up = R.gainXp(H(), x); sfx(up ? 'level' : 'star'); toast(`Вы прочли десять имён. Последнее было похоже на ваше. +${x} опыта`, 'good'); commit() }}>{free ? 'Прочесть' : 'Завтра'}</button></div><Buffs h={h} list={CANDLES} base={12 + h.lvl * 4} min={45} /></Panel>
}

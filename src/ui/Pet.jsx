// Змей героя: выбор породы, имя, еда. И ночной прилавок.
import React, { useState } from 'react'
import { set, toast } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as R from '../game/rules.js'
import * as L from '../game/loot.js'
import * as M from '../game/market.js'
import * as PET from '../game/pet.js'
import * as SKY from '../game/sky.js'
import { SNAKE_RELICS } from '../game/serpents.js'
import { FISH } from '../game/fish.js'
import { Panel, ItemRow, Gold, Ico, Mob, Bar } from './bits.jsx'
import { fishes } from './Craft.jsx'
import { sfx } from '../sfx.js'
const close = () => set({ panel: null }), H = () => G.hero, tidy = v => v.replace(/[^\p{L}\p{N} \-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, 14)
export function Hatch() {
  const [k, setK] = useState('viper'), [n, setN] = useState('')
  const go = () => { const h = H(); if (!h.pet) h.pet = { k, n: n.trim() || 'Шнурок', xp: 0 }; sfx('level'); toast(`${h.pet.n} выбирается из скорлупы и сразу кусает вас за палец. Любя`, 'good', 'star'); commit(true); close() }
  return <Panel title="Скорлупа треснула"><p className="story">Из трещины смотрит глаз. Моргает. Юна шепчет: «Кем он вырастет, решать тебе».</p><ul className="list">{Object.entries(PET.BREED).map(([id, b]) => <li className="item" key={id} style={k === id ? { outline: `2px solid ${b.c}` } : null}><Mob kind={id} size={56} /><div><b style={{ color: b.c }}>{b.name}</b><small>{b.text}</small></div><div className="acts"><button className={k === id ? 'cta' : ''} aria-pressed={k === id} onClick={() => setK(id)}>{k === id ? 'Выбран' : 'Выбрать'}</button></div></li>)}</ul><label className="field">Имя<input value={n} maxLength={14} placeholder="Шнурок" onChange={e => setN(tidy(e.target.value))} /></label><button className="cta" onClick={go}>Протянуть руку</button></Panel>
}
export function Pet({ h }) {
  const p = h.pet, [n, setN] = useState(p?.n || ''); if (!p || !PET.BREED[p.k]) return <Panel title="Змей" onClose={close}><p>Пока никого. В Инкубаторе Сада Юна ищет хозяина одному упрямому яйцу.</p></Panel>
  const b = PET.BREED[p.k], a = PET.age(p), nx = PET.next(p), base = PET.AGE[a][1], meals = [...(L.count(h, 'meat') ? [['meat', L.count(h, 'meat'), 5, 'Сырое мясо']] : []), ...fishes(h).map(([id, c]) => { const f = FISH[id.slice(2)]; return [id, c, 4 + f.rar * 4, f.name] })]
  const eat = ([id, , xp, name]) => { const q = H(); if (!L.count(q, id)) return; L.add(q, id, -1); const up = PET.feed(q, xp); sfx(up ? 'level' : 'heal'); PET.rigOf('me')?.play('bite'); toast(up ? `${p.n} вырос! Теперь он ${PET.AGE[up][0].toLowerCase()}` : `${name}: проглочено не жуя`, 'good', up ? 'star' : undefined); commit() }
  return <Panel title={p.n} onClose={close}><div className="who"><Mob kind={p.k} size={96} /><div><h3 style={{ color: b.c }}>{b.name} змей, {PET.AGE[a][0].toLowerCase()}</h3><small>{b.text}</small><Bar v={nx ? p.xp - base : 1} max={nx ? nx - base : 1} kind="xp" label={nx ? `До возраста «${PET.AGE[a + 1][0]}»` : 'Вырос'} /></div></div>
    <p className="hint">Кусает после вашего удара, шанс {Math.round(PET.AGE[a][3] * 100)}%, сила {Math.round(PET.AGE[a][4] * 100)}% вашего обычного удара. Растёт от боёв и еды.{a > 0 ? ' Можно выставить на змеиных бегах.' : ' Подрастёт, и его возьмут на змеиные бега.'}</p>
    <h3>Покормить</h3>{meals.length ? <ul className="list">{meals.map(m => <li className="item" key={m[0]}><Ico id={m[0] === 'meat' ? 'meat' : 'hpot'} size={36} /><div><b>{m[3]} ×{m[1]}</b><small>+{m[2]} к росту</small></div><div className="acts"><button disabled={!nx} onClick={() => eat(m)}>{nx ? 'Дать' : 'Сыт'}</button></div></li>)}</ul> : <p className="hint">Нужны мясо или рыба. Мясо падает с волков и полозов, рыбу ловят.</p>}
    <h3>Имя</h3><div className="row"><input value={n} maxLength={14} aria-label="Имя змея" onChange={e => setN(tidy(e.target.value))} /><button disabled={!n.trim() || n.trim() === p.n} onClick={() => { H().pet.n = n.trim(); sfx('key'); commit() }}>Сохранить</button></div></Panel>
}
export const PetLine = ({ h }) => (h.pet && PET.BREED[h.pet.k] ? <div className="errand petline"><Mob kind={h.pet.k} size={48} /><div><b>{h.pet.n}</b><small>{PET.AGE[PET.age(h.pet)][0]}, {PET.BREED[h.pet.k].name.toLowerCase()}</small></div><button onClick={() => set({ panel: { id: 'pet' } })}>Открыть</button></div> : null)
// ─── Ночной прилавок ───
const SACKS = 3
export function NightShop({ h }) {
  const [got, setGot] = useState(null), on = SKY.isNight(), key = 'nt' + SKY.nightNo(), left = SACKS - M.bought(h, key), c = Math.round(120 + h.lvl * 34)
  if (!on) return <Panel title="Ночной прилавок" onClose={close}><p className="story">Прилавок накрыт тёмной тканью. Из-под неё доносится: «Днём не торгую. Приходи, когда закроются лотосы».</p><p className="hint">До ночи примерно {SKY.left()} мин.</p></Panel>
  const old = M.rarities(M.day() - 1).filter(id => !M.rarities().includes(id)).slice(0, 2), price = id => Math.round(M.rarePrice(h, id) * .8)
  const pay = n => { if (H().gold < n) { toast('Не хватает золота', 'warn'); return false } if (H().inv.length >= R.BAG) { toast('Рюкзак полон', 'warn'); return false } H().gold -= n; sfx('coin'); return true }
  const sack = () => { if (left <= 0 || !pay(c)) return; const q = H(); M.note(q, key); const r = Math.random(), was = R.where.land; R.where.land = 3; let it; try { it = r < .07 ? R.makeUnique(R.pick(Object.keys(SNAKE_RELICS)), q.lvl, q.cls) : R.makeItem(q.lvl + 1, r < .3 ? 3 : r < .7 ? 2 : 1, R.lootBase(q.cls)) } finally { R.where.land = was } q.inv.push(it); setGot(it); sfx(it.rar >= 3 ? 'level' : 'crit'); commit() }
  const buy = id => { if (!pay(price(id))) return; H().inv.push(R.makeUnique(id, H().lvl, H().cls)); M.note(H(), 'nr:' + id); sfx('level'); commit() }, sellAt = it => Math.round(R.sellPrice(it) * 1.3)
  const sell = it => { const q = H(), i = q.inv.findIndex(x => x.id === it.id); if (i < 0 || M.bought(q, key + 's') >= 5) return; q.inv.splice(i, 1); q.gold += sellAt(it); M.note(q, key + 's'); sfx('coin'); commit() }, sl = 5 - M.bought(h, key + 's')
  return <Panel title="Ночной прилавок" onClose={close}><p className="story">Полуночник считает монеты на ощупь. «Не спрашивай, чьё. Спрашивай, почём».</p><p className="purse"><Gold n={h.gold} /><span>До рассвета {SKY.left()} мин.</span></p>
    <h3>Кот в мешке</h3><div className="errand"><div><b>Мешок шевелится</b><small>Любая вещь Сада, иногда легендарная. Мешков на эту ночь: {left}</small></div><button className="cta" disabled={left <= 0 || h.gold < c} onClick={sack}><Gold n={c} /></button></div>{got && <ul className="list"><ItemRow it={got} /></ul>}
    <h3>Вчерашние диковины, дешевле на 20%</h3><ul className="list">{old.map(id => { const it = R.makeUnique(id, h.lvl, h.cls), own = M.bought(h, 'nr:' + id); return <ItemRow key={id} it={it}><button disabled={!!own || h.gold < price(id)} onClick={() => buy(id)}>{own ? 'Продано' : <Gold n={price(id)} />}</button></ItemRow> })}</ul>
    <h3>Скупка: на 30% дороже, ещё {sl}</h3>{h.inv.length ? <ul className="list">{h.inv.map(it => <ItemRow key={it.id} it={it}><button disabled={sl <= 0} onClick={() => sell(it)}><Gold n={sellAt(it)} /></button></ItemRow>)}</ul> : <p className="hint">Рюкзак пуст.</p>}</Panel>
}

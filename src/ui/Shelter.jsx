// Приют «Тёплый нос» на главной аллее: здесь берут питомца. Купленный остаётся навсегда, с собой идёт один.
import React from 'react'
import { set, toast } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as BS from '../game/beasts.js'
import { Panel, Gold, Mob } from './bits.jsx'
import { sfx } from '../sfx.js'

const close = () => set({ panel: null }), H = () => G.hero
export function Shelter({ h }) {
  const cur = BS.cur(h)
  const buy = k => { const q = H(), b = BS.BEASTS[k]; if (q.gold < b.price) { toast('Не хватает золота', 'warn'); sfx('miss'); return } if (!BS.buy(q, k)) return; sfx('level'); commit(true); toast(`${b.name} теперь с вами`, 'good', 'star') }
  const take = k => { BS.take(H(), k); sfx('coin'); commit(); toast(k ? `${BS.BEASTS[k].name} идёт с вами` : 'Питомец остался в приюте', 'good') }
  return <Panel title="Приют «Тёплый нос»" onClose={close}>
    <p className="story">Веста вытирает руки о фартук: «Каждый тут кого-то ждёт. Берите насовсем. Ходить с вами будет один, остальные подождут дома».</p>
    <p className="purse"><Gold n={h.gold} /></p>
    <ul className="list shelter">{BS.ORDER.map(k => { const b = BS.BEASTS[k], own = BS.has(h, k), on = cur === k; return <li key={k} className={'item' + (on ? ' next' : '')}>
      <Mob kind={k} size={56} /><div><b>{b.name}{on ? ' · с вами' : own ? ' · ваш' : ''}</b><small>{b.text}</small></div>
      <div className="acts">{!own ? <button className="cta" disabled={h.gold < b.price} onClick={() => buy(k)}><Gold n={b.price} /></button> : on ? <button onClick={() => take(null)}>Оставить</button> : <button onClick={() => take(k)}>Взять с собой</button>}</div></li> })}</ul>
    <p className="hint">Кот, собака и волк помогают, когда на вашем кубике выпадает 20. Хомяк приносит золото с каждого врага.</p>
  </Panel>
}

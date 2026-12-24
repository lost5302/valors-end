// Мини-игры города. Здесь только выбор и оплата; сама игра идёт в мире (game/acts.js):
// камера подъезжает, герой бьёт молотом, мешает варево, вынимает хлеб, бросает дротики, гладит Мурку, кидает монетку.
import React, { useEffect } from 'react'
import { set, toast } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as R from '../game/rules.js'
import { Panel, Gold } from './bits.jsx'
import * as ACT from '../game/acts.js'
import * as FUN from '../game/fun.js'

const close = () => set({ panel: null })
const pay = n => { const h = G.hero; if (h.gold < n) { toast('Не хватает монет', 'warn'); return false } h.gold -= n; commit(); return true }
const go = f => { set({ panel: null }); setTimeout(f, 60) }

export function Forge({ h }) {
  const cost = 12 + h.lvl * 3
  return <Panel title="Горн Харды" onClose={close}><p>Харда кивает на наковальню: «Пять ударов. Бей, когда металл просит, а не когда хочется. Удачная закалка держится до сорока минут».</p>
    <button className="cta" disabled={h.gold < cost} onClick={() => pay(cost) && go(() => ACT.forge())}>Встать к наковальне · <Gold n={cost} /></button></Panel>
}
export function Brew({ h }) {
  const price = k => R.potPrice(h, k) * 2
  return <Panel title="Котёл Селены" onClose={close}><p>Селена протягивает половник: «Держи жар ровно. Получится — до четырёх склянок за цену двух».</p>
    <div className="mg-row wrap">{[['hp', 'Зелье здоровья'], ['mp', 'Зелье маны']].map(([k, n]) => <button key={k} className="cta" disabled={h.gold < price(k)} onClick={() => pay(price(k)) && go(() => ACT.brew(k))}>{n} · <Gold n={price(k)} /></button>)}</div></Panel>
}
export function Bake({ h }) {
  const cost = 6 + h.lvl * 3
  return <Panel title="Печь Малуши" onClose={close}><p>Малуша отдаёт вам лопату: «Три каравая. Тяни, когда корка золотая. Все три золотые — сила хлеба в полтора раза больше».</p>
    <div className="mg-row wrap">{ACT.BREADS.map(([n], i) => <button key={n} className="cta" disabled={h.gold < cost} onClick={() => pay(cost) && go(() => ACT.bake(i))}>{n} · <Gold n={cost} /></button>)}</div></Panel>
}
export function Darts({ h }) {
  const top = 20 + h.lvl * 10, bets = [...new Set([5, Math.round(top / 2), top])]
  return <Panel title="Дротики у камина" onClose={close}><p>Пузырь вытирает доску рукавом. Три броска: 100 очков — ставка втрое, 60 — вдвое, 35 — своё назад.{h.buzz?.v > 1 ? ' Вы навеселе: прицел будет плясать.' : ''}</p>
    <div className="mg-row wrap">{bets.map(b => <button key={b} className="cta" disabled={h.gold < b} onClick={() => pay(b) && go(() => ACT.darts(b))}>Ставка · <Gold n={b} /></button>)}</div></Panel>
}
export function Cat() {
  useEffect(() => { go(() => ACT.cat(FUN.murka)) }, [])
  return null
}
export function Wish({ h }) {
  return <Panel title="Фонтан желаний" onClose={close}><p>По воде плавает золотое кольцо. Попадёте монеткой в кольцо — желание сбудется.</p>
    <button className="cta" disabled={h.gold < 5} onClick={() => pay(5) && go(() => ACT.wish())}>Бросить монетку · <Gold n={5} /></button></Panel>
}

// Мини-игры в краях: короткое объяснение и «Начать». Награда раз в 10 минут, играть можно сколько угодно
const MG = {
  archery: ['Стрельбище охотника', 'Три мишени на разной дальности, и все они ходят. Пять стрел. Ловите миг, когда кольцо прицела на мишени. Награда: «Глаз охотника» и немного золота.', () => ACT.archery()],
  shoes: ['Подковы у лагеря', 'Солдаты кидают подковы на колышек. Четыре броска: держите, чтобы набрать силу, отпустите на нужной. Ветер сносит. В кольцо — три очка, рядом — одно.', () => ACT.shoes()],
  charm: ['Корзина заклинателя', 'В корзине дремлет садовая змея. Ведите мелодию дудочкой в лад, и она поднимется и затанцует. Собьётесь надолго — бросится.', () => ACT.charm()],
  cannon: ['Пушка на причале', 'Старая пушка и три бочки на воде. Ствол ходит вверх-вниз: чем выше, тем дальше. Пять ядер.', () => ACT.cannon()],
}
export const mgPanels = Object.fromEntries(Object.entries(MG).map(([k, [t, d, f]]) => ['mg_' + k, () => <Panel title={t} onClose={close}><p>{d}</p><button className="cta" onClick={() => go(f)}>Начать</button></Panel>]))

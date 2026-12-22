import React, { useEffect } from 'react'
import { use, set } from '../store.js'
import { G } from '../game/engine.js'
import * as R from '../game/rules.js'
import * as SW from '../game/swim.js'
import * as GP from '../game/gardenplay.js'
import { OILS } from '../game/serpents.js'
import { WOUNDS } from '../game/skinwatch.js'
import { Panel, Ico, Mob } from './bits.jsx'
const close = () => set({ panel: null })
// ─── Мини-игра: всё видно в мире, здесь только кнопка и подсказка ───
export function Swim() {
  const s = use(q => q.swim); useEffect(() => { if (!s) return; const f = e => { if (!e.repeat && ['Space', 'Enter', 'KeyW'].includes(e.code)) { e.preventDefault(); SW.tap() } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [!!s]); if (!s) return null
  const play = s.st === 'play' || s.st === 'sink'
  return <div className="swim" onPointerDown={e => { e.preventDefault(); SW.tap() }}>{s.msg && play && <b className={'swmsg ' + (s.good ? 'ok' : 'no')} key={s.at}>{s.msg}</b>}<p className="swhint" role="status">{s.st === 'swept' ? 'Воздух кончился. Течение несёт к берегу…' : s.st === 'cough' ? '' : s.st === 'climb' ? 'Выплыли!' : s.k ? `Гребки: ${s.k} из ${s.n}` : 'Жмите, когда змейка войдёт в светлую дугу'}</p>{play && <button className="cta swbtn">Грести!</button>}</div>
}
// ─── Перед входом ───
export function GardenIn({ h }) {
  const s = R.derive(h), low = h.lvl < 9, w = h.eq.weapon
  return <Panel title="Тоннель из змеиной кожи" skin="prep" onClose={close}><p className="story">Кожа шире городских ворот. Внутри тепло и пахнет цветами, которых вы никогда не видели. Кто бы её ни сбросил, он стал ещё больше.</p>
    <div className={'danger2 p' + (h.lvl >= 12 ? 0 : low ? 2 : 1)}><b>{h.lvl >= 12 ? 'Вам по силам' : low ? 'Слишком опасно' : 'Будет тяжело'}</b><span>Ваш уровень {h.lvl}, советуем 12. Враги не слабее 9-го</span></div>
    <div className="errand"><div><b>Назад дороги не будет</b><small>Выйти из Сада можно, только пройдя его историю до конца. Внутри есть рынок, лавка, мастерская и место, где вы проснётесь после гибели. Вещи, золото и друзья по группе останутся с вами.</small></div></div>
    <h3>Кто там живёт</h3><div className="foes">{['viper', 'spitcobra', 'glasssnake', 'twinhead', 'nagaspear', 'gorgon', 'husk', 'ssaera'].map(k => <span key={k} className={(h.slain?.[k] ? '' : 'dark') + (k === 'ssaera' ? ' lord' : '')}><Mob kind={k} size={k === 'ssaera' ? 64 : 46} />{k === 'ssaera' && <small>Хозяйка</small>}</span>)}</div>
    <ul className="checks"><li className={h.hp > s.hp * .75 ? 'ok' : 'no2'}><i>{h.hp > s.hp * .75 ? '✓' : '!'}</i><div><b>Здоровье {h.hp} из {s.hp}</b><small>Лучше входить полным сил</small></div></li><li className={h.pots.hp >= 5 ? 'ok' : 'no2'}><i>{h.pots.hp >= 5 ? '✓' : '!'}</i><div><b>Зелий здоровья: {h.pots.hp}</b><small>Возьмите хотя бы пять</small></div></li><li className={w && w.lvl >= h.lvl - 3 ? 'ok' : 'no2'}><i>{w && w.lvl >= h.lvl - 3 ? '✓' : '!'}</i><div><b>{w ? w.name : 'Без оружия'}</b><small>{w ? `Уровень ${w.lvl}` : 'Голыми руками далеко не уйти'}</small></div></li></ul>
    <div className="row go2"><button onClick={GP.enter}>Войти и не оглядываться</button><button className="cta" onClick={close}>Ещё не время</button></div></Panel>
}
// ─── Судьба Матери ───
const F = [['spare', 'Опустить оружие', 'Мать останется жить. Сад засветится ярче, змеелюды станут союзниками, кувшинки будут держать дольше.', 'lotus'], ['kill', 'Закончить начатое', 'Мать уйдёт. Волшебный свет погаснет, зато яйца вылупятся, а джунгли станут обычными. Больше золота и редкой чешуи.', 'motherscale'], ['throne', 'Занять её место', 'Вы станете хранителем Сада. Змеи больше не нападут первыми. Люди будут смотреть на вас иначе.', 'goldskin']]
export function Fate() { return <Panel title="Решить судьбу Матери Кож" skin="prep"><p className="story">Она лежит перед вами золотым холмом и ждёт. Этот выбор нельзя изменить: Сад навсегда останется таким, каким вы его сделаете.</p><ul className="list fates">{F.map(([k, n, t, i]) => <li className="item" key={k}><Ico id={i} rar={4} size={52} /><div><b>{n}</b><small>{t}</small></div><div className="acts"><button className="cta" onClick={() => GP.choose(k)}>Выбрать</button></div></li>)}</ul></Panel> }
// ─── Масла в рюкзаке ───
export function Oils({ h }) {
  const l = Object.entries(h.oils || {}).filter(([k, n]) => OILS[k] && n > 0); if (!l.length && !h.oil?.n) return null
  return <div className="bucket oils"><h3>Масла для оружия</h3>{h.oil?.n > 0 && <p className="hint">На клинке {OILS[h.oil.id].name.toLowerCase()}. Хватит на боёв: {h.oil.n}</p>}<ul>{l.map(([k, n]) => <li key={k}><Ico id={OILS[k].ico} size={44} /><div><b>{OILS[k].name} ×{n}</b><small>{OILS[k].text}</small></div><button onClick={() => GP.applyOil(k)}>Нанести</button></li>)}</ul></div>
}
// ─── Полоса мирового босса ───
export function SkinBar() { const s = use(q => q.skin); if (!s) return null; const n = Math.min(s.n, WOUNDS); if (!s.here || n >= WOUNDS) return <div className="skinbar" role="status"><b>{s.here ? 'Старая Кожа рассыпалась' : 'Старая Кожа спит'}</b><small>Мировой босс приползёт сюда в {s.next}</small></div>; return <div className="skinbar" role="status"><b>Старая Кожа в русле</b><div>{Array.from({ length: WOUNDS }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</div><small>Раны от всех игроков: {n} из {WOUNDS}. Уползёт через {Math.max(1, Math.round(s.left / 6e4))} мин</small></div> }
void G

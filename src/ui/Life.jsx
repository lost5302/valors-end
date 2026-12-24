// «Путь героя» в Летописи: всё, что герой успел за всё время, — бой, задания, золото, находки, мир, любимые враги.
import React from 'react'
import * as R from '../game/rules.js'
import * as J from '../game/journal.js'
import * as TL from '../game/tales.js'
import { PIT } from '../game/arena.js'
import { BEASTS } from '../game/beasts.js'
import { SLOTS as DSL, PARTS } from '../game/dicelook.js'
import { Ico } from './bits.jsx'
import * as B from '../game/bounty.js'

const n0 = v => Math.round(v || 0).toLocaleString('ru-RU').replace(/,/g, ' ')
const pct = (a, b) => (b > 0 ? Math.round(a / b * 100) : 0)
const word = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c }
function hm(sec) { const m = Math.floor((sec || 0) / 60), h = Math.floor(m / 60); return h ? `${h} ч ${m % 60} мин` : `${m} мин` }
const Row = ({ ico, v, t, sub, hot }) => <li className={'lrow' + (hot ? ' hot' : '')}><span className="lico"><Ico id={ico} size={30} /></span><b>{v}</b><span className="lt">{t}{sub && <small>{sub}</small>}</span></li>
const Bar = ({ v, of, label, c, bare }) => <div className="lbar"><span>{label}</span><i><em style={{ width: Math.min(100, pct(v, of)) + '%', background: c }} /></i><b>{n0(v)}{of && !bare ? ` из ${n0(of)}` : ''}</b></div>
const Part = ({ title, ico, children }) => <section className="lpart"><h3><Ico id={ico} size={28} />{title}</h3>{children}</section>

export default function Life({ h }) {
  const e = k => J.ev(h, k), T = J.totals(h), rolls = e('rolls'), atk = e('hits') + e('miss'), n20 = e('nat20')
  const tales = TL.TALES.filter(t => !t.hide), tDone = tales.filter(t => TL.state(h, t.id) === 'done').length, tOn = TL.running(h).length
  const slain = Object.entries(h.slain || {}).sort((a, b) => b[1] - a[1]), fav = slain[0], topK = slain.slice(0, 6), mx = fav?.[1] || 1
  const days = h.log?.born ? Math.max(1, Math.ceil((Date.now() - Math.min(h.log.born, h.savedAt || Date.now())) / 864e5)) : 1
  const goldIn = e('goldIn'), goldOut = e('goldOut'), rar = [0, 1, 2, 3, 4].map(i => e('r' + i)), found = rar.reduce((a, b) => a + b, 0) || e('found')
  const diceAll = DSL.reduce((a, s) => a + PARTS[s].list.filter(p => p.price).length, 0), diceOwn = (h.diceOwn || []).length
  const luck = rolls >= 40 ? (n20 / rolls) / .05 : 0
  const say = [
    fav && `Больше всего досталось: ${R.MOBS[fav[0]]?.name || fav[0]} — ${n0(fav[1])} ${word(fav[1], 'раз', 'раза', 'раз')}`,
    luck > 1.25 ? 'Кубик вас любит: двадцатки выпадают чаще, чем положено' : luck && luck < .75 ? 'Кубик капризничает: двадцаток меньше, чем положено. Дальше повезёт' : null,
    e('deaths') === 0 && h.kills > 20 ? 'Ни одного поражения. Летописец восхищён' : null,
    goldOut > goldIn * .9 && goldIn > 1000 ? 'Деньги у вас не задерживаются' : goldIn > 5000 && h.gold > goldIn * .5 ? 'Бережливый герой: больше половины заработанного при себе' : null,
  ].filter(Boolean)
  return <div className="life">
    <div className="lhero"><div><b>{h.name}</b><small>{R.RACES[h.race]?.name || ''} · {R.CLASSES[h.cls]?.name || ''} · {h.lvl} уровень</small></div>
      <div className="lbig"><span><b>{hm(e('time'))}</b><small>в пути</small></span><span><b>{days}</b><small>{word(days, 'день', 'дня', 'дней')} летописи</small></span><span><b>{(e('walk') / 1000).toFixed(1)}</b><small>км пройдено</small></span></div>
      {say.length > 0 && <ul className="lsay">{say.map((x, i) => <li key={i}>{x}</li>)}</ul>}</div>

    <Part title="Бой" ico="fist"><ul className="lgrid">
      <Row ico="skull" v={n0(h.kills)} t="врагов повержено" hot />
      <Row ico="horn" v={n0(h.bosses)} t="хозяев подземелий" sub={e('eliteWins') ? `и ${n0(e('eliteWins'))} вожаков` : null} />
      <Row ico="heart" v={n0(e('clean'))} t="побед без царапины" />
      <Row ico="back" v={n0(e('deaths'))} t={word(e('deaths'), 'поражение', 'поражения', 'поражений')} sub={e('fled') ? `отступали ${n0(e('fled'))} раз` : null} />
      <Row ico="d20" v={n0(rolls)} t="бросков кубика" />
      <Row ico="star" v={n0(n20)} t="чистых двадцаток" sub={rolls ? `${(n20 / rolls * 100).toFixed(1)}% бросков, обычно 5%` : null} hot={luck > 1.25} />
      <Row ico="smoke" v={n0(e('fumble'))} t="единиц" sub={e('twins') ? `двадцатка дважды подряд: ${n0(e('twins'))}` : null} />
      <Row ico="eye" v={atk ? pct(e('hits'), atk) + '%' : '—'} t="точность" sub={`${n0(e('hits'))} попаданий, ${n0(e('miss'))} мимо`} />
      <Row ico="spark" v={n0(e('crits'))} t="критических ударов" />
      <Row ico="cleave" v={n0(e('dmg'))} t="урона нанесено" sub={e('maxhit') ? `самый сильный удар — ${n0(e('maxhit'))}` : null} hot />
      <Row ico="shield" v={n0(e('taken'))} t="урона получено" sub={e('maxtaken') ? `самый страшный удар по вам — ${n0(e('maxtaken'))}` : null} />
      <Row ico="boot" v={n0(e('dodged'))} t="ударов врага мимо" />
      <Row ico="heart" v={n0(e('potions'))} t="зелий выпито" sub={e('healed') ? `приёмами вылечено ${n0(e('healed'))}` : null} />
      <Row ico="arcane" v={n0(e('spells'))} t="приёмов и чар" />
    </ul></Part>

    <Part title="Задания и подвиги" ico="book">
      <Bar label="Истории жителей" v={tDone} of={tales.length} c="#b8322a" />
      {tOn > 0 && <p className="lnote">Сейчас начато: {tOn}</p>}
      <Bar label="Подвиги Летописи" v={T.ach[0]} of={T.ach[1]} c="#c8963c" />
      <Bar label="Ступени арены" v={h.pit || 0} of={PIT.length} c="#8a5a3a" />
      <ul className="lgrid"><Row ico="map" v={n0(h.board?.done || 0)} t="заданий с доски" /><Row ico="fist" v={n0(e('dummy'))} t="ударов по манекену" /><Row ico="hands" v={n0(e('party'))} t="боёв с друзьями" /><Row ico="chat" v={n0(e('say'))} t="разговоров" /></ul>
    </Part>

    <Part title="Охота за головами" ico="scroll"><ul className="lgrid"><Row ico="scroll" v={n0(B.mine(h))} t="награда за вашу голову" sub={`«${B.titleOf(B.mine(h))}»`} hot /><Row ico="sword" v={n0(h.hunter?.w)} t="голов поймано" sub={h.hunter?.l ? `сорвалось охот: ${h.hunter.l}` : null} /><Row ico="shield" v={n0(h.wanted?.d)} t="охотников отбито" /><Row ico="boot" v={n0(h.wanted?.esc)} t="побегов от охотников" sub={h.wanted?.paid ? `откупались: ${h.wanted.paid}` : null} /></ul></Part>
    <Part title="Золото" ico="pack">
      <ul className="lgrid"><Row ico="up" v={n0(goldIn)} t="золота заработано" hot /><Row ico="pack" v={n0(goldOut)} t="потрачено" /><Row ico="star" v={n0(h.gold)} t="сейчас в кошеле" /><Row ico="sun" v={n0(e('goldMax'))} t="больше всего за раз" sub={e('goldTop') ? `самый толстый кошель — ${n0(e('goldTop'))}` : null} /></ul>
      {goldIn > 0 && <div className="lgold"><i style={{ width: pct(goldOut, goldIn) + '%' }} /><span>потрачено {pct(goldOut, goldIn)}% заработанного</span></div>}
    </Part>

    <Part title="Находки" ico="pack">
      <ul className="lgrid"><Row ico="sword" v={n0(found)} t="вещей добыто" hot /><Row ico="cage" v={n0(e('chests'))} t="сундуков открыто" sub={e('lockclean') ? `чисто, без сломанной отмычки: ${n0(e('lockclean'))}` : null} /><Row ico="rod" v={n0(e('fish'))} t="рыб поймано" sub={`видов ${T.fish[0]} из ${T.fish[1]}`} /><Row ico="leaf" v={T.mats[0]} t={`материалов из ${T.mats[1]}`} /></ul>
      <div className="lrar">{R.RARITY.map((n, i) => <Bar key={i} bare label={n} v={rar[i]} of={Math.max(...rar, 1)} c={['#9a9a9a', '#5aa04a', '#3a7ad8', '#a04ac8', '#e8a030'][i]} />)}</div>
      <Bar label="Вещей в Летописи" v={T.gear[0]} of={T.gear[1]} c="#5a7a9a" /><Bar label="Хлам со дна" v={T.junk[0]} of={T.junk[1]} c="#7a8a6a" />
    </Part>

    <Part title="Чудовища" ico="skull">
      <Bar label="Видов встречено" v={T.beasts[0]} of={T.beasts[1]} c="#6a3a2a" />
      {topK.length > 0 ? <ol className="ltop">{topK.map(([k, v], i) => <li key={k}><em>{i + 1}</em><span>{R.MOBS[k]?.name || k}</span><i><s style={{ width: v / mx * 100 + '%' }} /></i><b>{n0(v)}</b></li>)}</ol> : <p className="lnote">Пока никого. Летопись ждёт первой победы</p>}
    </Part>

    <Part title="Мир и прочее" ico="map"><ul className="lgrid">
      <Row ico="map" v={`${h.land || 1} из 4`} t="земель открыто" />
      <Row ico="sky" v={(h.tree || []).length} t="звёзд на небе" />
      <Row ico="hands" v={`${(h.beasts || []).length} из ${Object.keys(BEASTS).length}`} t="питомцев из приюта" />
      <Row ico="d20" v={`${diceOwn} из ${diceAll}`} t="деталей кубика" />
      <Row ico="fist" v={n0(e('craft'))} t="вещей сковано" />
      <Row ico="spark" v={n0(e('trade'))} t="обменов" />
      <Row ico="boot" v={n0(e('swim'))} t="заплывов" sub={e('drown') ? `чуть не утонули: ${n0(e('drown'))}` : null} />
      <Row ico="sun" v={n0(e('night'))} t="ночей под звёздами" />
    </ul></Part>
  </div>
}

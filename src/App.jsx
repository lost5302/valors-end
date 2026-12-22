import React, { useEffect, useRef } from 'react'
import { use, set, S } from './store.js'
import { mount, revive, closeLoot, flush, G, showPreview } from './game/engine.js'
import { RACES, CLASSES, RARITY } from './game/rules.js'
import { cloud } from './net/cloud.js'
import * as PT from './game/party.js'
import { resume, watchUpdates } from './net/update.js'
import { MATS } from './game/loot.js'
import { skins } from './ui/skins.js'
import { logo } from './ui/logo.js'
import Create from './ui/Create.jsx'
import Hud from './ui/Hud.jsx'
import Battle, { Roll } from './ui/Battle.jsx'
import Panels, { equip } from './ui/Panels.jsx'
import { Trade, Mats } from './ui/Craft.jsx'
import Fishing from './ui/Fishing.jsx'
import { Build, Duel } from './ui/Village.jsx'
import { Cine } from './ui/Prep.jsx'
import Coach from './ui/Coach.jsx'
import { Swim } from './ui/Garden.jsx'
import { Panel, ItemRow, Gold, Ico, Face } from './ui/bits.jsx'

function Loot() {
  const l = use(s => s.loot), h = use(s => s.hero); if (!l) return null
  return <Panel title={l.title} onClose={closeLoot}>{l.level && <p className="lvl">Новый уровень: {l.level}! Есть 2 очка характеристик и 2 звезды</p>}{l.star && <p className="rare star">Первая победа: новая звезда для неба!</p>}{l.rare && <p className="rare">Редчайшая находка!</p>}<p className="gain">{l.xp ? <span>+{l.xp} опыта</span> : null}<span><Gold n={'+' + l.gold} /></span>{l.pot && <span><Ico id={l.pot + 'ot'} size={28} />+1 зелье</span>}</p>{l.mats?.length > 0 && <><p className="matline">{l.mats.map(([id, n]) => `${MATS[id].name} ×${n}`).join(', ')}</p><Mats list={l.mats} /></>}{l.items.length > 0 && <ul className="list">{l.items.map(it => <ItemRow key={it.id} it={it}>{h.inv.some(x => x.id === it.id) ? <button onClick={() => equip(it)}>Надеть</button> : l.demo ? null : <span className="hint">Надето</span>}</ItemRow>)}</ul>}{l.d20 && <p className="hint">Кубик вылазки: {l.d20} из 20. {l.hurt.length ? `Ранены: ${l.hurt.map(x => `${x[0].toLowerCase()} ×${x[1]}`).join(', ')}.` : 'Все целы.'}{l.demo ? ' Это проба: вещи остаются здесь.' : ''}</p>}{l.full && <p className="hint">Сумка полна: лишнее продано на месте.</p>}<button className="cta" autoFocus onClick={closeLoot}>{l.d20 ? 'Забрать' : 'Забрать и идти дальше'}</button></Panel>
}
function Conflict() {
  const c = use(s => s.conflict); if (!c) return null
  const B = ({ h, t }) => <li className="item"><Face race={h.race} size={56} /><div><b>{h.name}</b><small>{RACES[h.race].name}, {CLASSES[h.cls].name.toLowerCase()}, ур. {h.lvl}, золота {h.gold}</small><small>{t}</small></div><div className="acts"><button className="cta" onClick={() => cloud.resolve(h)}>Играть</button></div></li>
  return <Panel title="Найдены два героя"><p>На аккаунте остаётся один. Выберите, кем продолжить: второй будет заменён.</p><ul className="list"><B h={c.rem} t="Из облака" /><B h={c.loc} t="С этого устройства" /></ul></Panel>
}
skins()
export default function App() {
  const cv = useRef(), lb = useRef(), screen = use(s => s.screen), fade = use(s => s.fade), battle = use(s => !!s.battle), dead = use(s => s.dead), toasts = use(s => s.toasts), conflict = use(s => !!s.conflict), cine = use(s => !!s.cine), fishing = use(s => !!s.fish || !!s.swim), building = use(s => !!s.build && s.build.mode !== 'menu')
  useEffect(() => {
    try { mount(cv.current, lb.current) } catch (e) { console.error(e); set({ screen: 'nogl' }); return }
    showPreview('human', 'warrior'); PT.boot(); cloud.boot().then(resume); watchUpdates()
    const vis = () => (document.hidden ? flush() : cloud.refresh()); document.addEventListener('visibilitychange', vis); addEventListener('pagehide', flush)
    return () => { document.removeEventListener('visibilitychange', vis); removeEventListener('pagehide', flush) }
  }, [])
  return <div className={'app s-' + screen + (battle ? ' inbattle' : '') + (building ? ' building' : '') + (fishing ? ' fishing' : '') + (cine ? ' cining' : '')}>
    <canvas ref={cv} className="world" /><div ref={lb} className="labels" aria-hidden="true" />
    {screen === 'load' && !conflict && <div className="splash"><h1><img className="px" src={logo()} alt="Valor's End" /></h1><p>Разжигаем фонари…</p></div>}
    {screen === 'nogl' && <div className="splash"><h1><img className="px" src={logo()} alt="Valor's End" /></h1><p>Браузер не дал запустить 3D (WebGL). Включите аппаратное ускорение или откройте игру в другом браузере.</p></div>}
    {screen === 'create' && <Create />}
    {screen === 'game' && !battle && !dead && !cine && <Hud />}<Cine /><Swim />{screen === 'game' && !dead && <Coach />}{screen === 'game' && battle && <Battle />}
    <Roll />{screen === 'game' && <Panels />}<Loot /><Conflict />{screen === 'game' && !battle && !dead && <><Fishing /><Build /><Duel /><Trade /></>}
    {dead && <div className="dead"><h1>{dead.pit ? 'Вы на песке' : 'Вы пали'}</h1><p>{dead.pit ? `${dead.by} поднимает руки, толпа ревёт. На арене не грабят: лекари уже несут воду.` : `Последним вы видели врага: ${dead.by}.`}{dead.pit ? '' : dead.rope ? ' Верёвка с узлами натянулась и вытащила вас наверх.' : dead.lost ? ` Мародёры унесли ${dead.lost} золота.` : ''} Вещи и опыт остались с вами.</p><button className="cta" onClick={revive}>{dead.room ? 'Проснуться в своей комнате' : dead.rope ? 'Очнуться у входа' : dead.pit ? 'Встать с песка' : 'Очнуться в таверне'}</button></div>}
    <div className="toasts" role="status">{toasts.map(t => <p key={t.id} className={t.kind}>{t.icon && <Ico id={t.icon} size={22} />}{t.text}</p>)}</div>
    <div className={'fade' + (fade ? ' on' : '')} />
  </div>
}

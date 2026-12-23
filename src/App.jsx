import { Act } from './ui/Act.jsx'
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
import * as MU from './music/index.js'
import NEWS from './news.json'
import Create from './ui/Create.jsx'
import Hud from './ui/Hud.jsx'
import Battle, { Roll } from './ui/Battle.jsx'
import Panels, { equip } from './ui/Panels.jsx'
import { Trade, Mats } from './ui/Craft.jsx'
import Fishing from './ui/Fishing.jsx'
import { Build, Duel } from './ui/Village.jsx'
import { Cine } from './ui/Prep.jsx'
import Dive from './ui/Dive.jsx'
import Sea from './ui/Sea.jsx'
import Coach from './ui/Coach.jsx'
import { Swim } from './ui/Garden.jsx'
import { Panel, ItemRow, Gold, Ico, Face, Mob } from './ui/bits.jsx'

// семейство врага для окна победы: свой цвет, свои лучи и подпись
const FAM = [['slime', /slime|gel|mold|grub|cocoon|spore/], ['beast', /wolf|hound|bat|rat|alpha|crab|snapper|boar/], ['spider', /spider|spinner|weaver|venom|brood|cog/], ['orc', /orc|goblin|shaman|warlord|kobold|snowman|ogre/], ['undead', /skelet|bone|ghoul|archer|kingbone|ghost|undertaker|headless|drowned|spear/], ['fire', /imp|ember|cultist|ashlord|ash|charred|cinder|chanter|pyre/], ['ice', /frost|ice|shard|giant/], ['snake', /snake|naga|cobra|gorgon|wurm|ssaera|serp|piper|skin|viper|mire|medusa/], ['blood', /vampire|countess|baron|bandit|ataman|crossbow|darkelf|witch|elflord/], ['steel', /knight|herald|captain|automat|golem|overseer|foreman|miner|dummy/], ['dragon', /dragon|drake/]]
const FAMN = { slime: 'Слизь и плесень', beast: 'Звери', spider: 'Пауки и прядильщики', orc: 'Орки и гоблины', undead: 'Мёртвые', fire: 'Пепел и огонь', ice: 'Лёд', snake: 'Змеиный народ', blood: 'Люди тьмы', steel: 'Сталь и механизмы', dragon: 'Драконы', foe: 'Противник' }
const famOf = k => (k && FAM.find(([, re]) => re.test(k))?.[0]) || 'foe'
function Loot() {
  const l = use(s => s.loot), h = use(s => s.hero); if (!l) return null
  const fam = famOf(l.kind), boss = l.boss
  return <Panel title={l.title} skin={'loot fam-' + fam + (boss ? ' boss' : '')} onClose={closeLoot}>{l.kind && <div className="foe"><span className="rays" /><Mob kind={l.kind} size={boss ? 120 : 96} /><b>{boss ? 'Великая победа' : 'Победа'}</b><small>{FAMN[fam]}</small>{Array.from({ length: boss ? 18 : 10 }, (_, i) => <i key={i} className="spark" style={{ '--a': i * (360 / (boss ? 18 : 10)) + 'deg', '--d': (i % 4) * .15 + 's' }} />)}</div>}{l.level && <p className="lvl">Новый уровень: {l.level}! Есть 2 очка характеристик и 2 звезды</p>}{l.star && <p className="rare star">Первая победа: новая звезда для неба!</p>}{l.rare && <p className="rare">Редчайшая находка!</p>}<p className="gain">{l.xp ? <span>+{l.xp} опыта</span> : null}<span><Gold n={'+' + l.gold} /></span>{l.pot && <span><Ico id={l.pot + 'ot'} size={28} />+1 зелье</span>}</p>{l.mats?.length > 0 && <><p className="matline">{l.mats.map(([id, n]) => `${MATS[id].name} ×${n}`).join(', ')}</p><Mats list={l.mats} /></>}{l.items.length > 0 && <ul className="list">{l.items.map(it => <ItemRow key={it.id} it={it}>{h.inv.some(x => x.id === it.id) ? <button onClick={() => equip(it)}>Надеть</button> : l.demo ? null : <span className="hint">Надето</span>}</ItemRow>)}</ul>}{l.d20 && <p className="hint">Кубик вылазки: {l.d20} из 20. {l.hurt.length ? `Ранены: ${l.hurt.map(x => `${x[0].toLowerCase()} ×${x[1]}`).join(', ')}.` : 'Все целы.'}{l.demo ? ' Это проба: вещи остаются здесь.' : ''}</p>}{l.full && <p className="hint">Сумка полна: лишнее продано на месте.</p>}<button className="cta" autoFocus onClick={closeLoot}>{l.d20 ? 'Забрать' : 'Забрать и идти дальше'}</button></Panel>
}
function Conflict() {
  const c = use(s => s.conflict); if (!c) return null
  const B = ({ h, t }) => <li className="item"><Face race={h.race} size={56} /><div><b>{h.name}</b><small>{RACES[h.race].name}, {CLASSES[h.cls].name.toLowerCase()}, ур. {h.lvl}, золота {h.gold}</small><small>{t}</small></div><div className="acts"><button className="cta" onClick={() => cloud.resolve(h)}>Играть</button></div></li>
  return <Panel title="Найдены два героя"><p>На аккаунте остаётся один. Выберите, кем продолжить: второй будет заменён.</p><ul className="list"><B h={c.rem} t="Из облака" /><B h={c.loc} t="С этого устройства" /></ul></Panel>
}
skins()
// обновление: сверху плашка «вышло обновление», при перезапуске — экран «обновляем», после — «игра обновлена». Нажать — список изменений
function Upd() {
  const u = use(s => s.upd), open = use(s => !!s.news); if (!u || open && !u.now) return null
  if (u.now) return <div className="updnow" role="alert"><b>Обновляем игру</b><p>Вышла новая версия. Через пару секунд всё перезапустится, и вы окажетесь на том же месте. Прогресс сохранён.</p>{u.msg && <small>{u.msg}</small>}</div>
  return <button type="button" className={'updbar' + (u.done ? ' done' : '')} onClick={() => set({ news: u.item ? [u.item] : true })}><b>{u.done ? 'Игра обновлена' : 'Вышло обновление'}{u.msg ? ': ' + u.msg : ''}</b><span>{u.done ? 'Нажмите, чтобы прочитать, что изменилось' : 'Включится само, когда вы выйдете из боя и закроете окна. Нажмите, чтобы прочитать, что нового'}</span></button>
}
function News() {
  const n = use(s => s.news); if (!n) return null; const list = Array.isArray(n) ? n : NEWS.slice(0, 8)
  return <Panel title="Что нового" onClose={() => set({ news: null })} skin="news">{list.map((e, k) => <article key={k}><h3>{e.t}</h3>{e.d && <small>{e.d}</small>}<ul>{e.i.map((x, i) => <li key={i}>{x}</li>)}</ul></article>)}<div className="news-end">{Array.isArray(n) && <button type="button" onClick={() => set({ news: true })}>Все обновления</button>}<button type="button" className="cta" onClick={() => set({ news: null })}>Закрыть</button></div></Panel>
}
// на заставке ещё нет меню героя, поэтому звук выключается прямо здесь
function Tune() { const m = use(s => s.muted); return <button type="button" className="tunebtn" aria-pressed={!m} aria-label={m ? 'Включить музыку и звук' : 'Выключить музыку и звук'} onClick={() => MU.setMute(!m)}>{m ? '♪ выкл' : '♪'}</button> }
// событие мира: что случилось и сколько осталось секунд
function EventBar() { const e = use(s => s.event); if (!e) return null; return <div className="eventbar"><b>{e.title}</b><span>{e.text}</span><i className={e.left <= 10 ? 'hot' : ''}>{e.left}</i></div> }
export default function App() {
  const cv = useRef(), lb = useRef(), screen = use(s => s.screen), fade = use(s => s.fade), battle = use(s => !!s.battle), dead = use(s => s.dead), toasts = use(s => s.toasts), conflict = use(s => !!s.conflict), cine = use(s => !!s.cine), fishing = use(s => !!s.fish || !!s.swim || !!s.act), sailing = use(s => !!s.sea && !s.sea.board || !!s.dive), building = use(s => !!s.build && s.build.mode !== 'menu')
  useEffect(() => {
    try { mount(cv.current, lb.current) } catch (e) { console.error(e); set({ screen: 'nogl' }); return }
    showPreview('human', 'warrior'); PT.boot(); cloud.boot().then(resume); watchUpdates(); MU.boot()
    const vis = () => (document.hidden ? flush() : cloud.refresh()); document.addEventListener('visibilitychange', vis); addEventListener('pagehide', flush)
    return () => { document.removeEventListener('visibilitychange', vis); removeEventListener('pagehide', flush) }
  }, [])
  return <div className={'app s-' + screen + (battle ? ' inbattle' : '') + (building ? ' building' : '') + (fishing ? ' fishing' : '') + (cine ? ' cining' : '') + (sailing ? ' sailing' : '')}>
    <canvas ref={cv} className="world" /><div ref={lb} className="labels" aria-hidden="true" />
    {screen === 'load' && !conflict && <div className="splash"><h1><img className="px" src={logo()} alt="Valor's End" /></h1><p>Разжигаем фонари…</p></div>}
    {screen === 'nogl' && <div className="splash"><h1><img className="px" src={logo()} alt="Valor's End" /></h1><p>Браузер не дал запустить 3D (WebGL). Включите аппаратное ускорение или откройте игру в другом браузере.</p></div>}
    <Upd /><News />
    {screen === 'create' && <><Create /><Tune /></>}
    {screen === 'kicked' && <div className="splash kicked"><h1><img className="px" src={logo()} alt="Valor's End" /></h1><p>Ваш аккаунт открыли на другом устройстве. Здесь игра остановлена, чтобы прогресс не раздвоился.</p><button className="cta" onClick={() => location.reload()}>Играть на этом устройстве</button></div>}
    {screen === 'game' && !battle && !dead && !cine && !sailing && <Hud />}<Sea /><Dive /><Cine /><Swim />{screen === 'game' && !dead && !sailing && <Coach />}{screen === 'game' && battle && <Battle />}
    <Roll />{screen === 'game' && <Panels />}<Loot /><Conflict />{screen === 'game' && !battle && !dead && <><Fishing /><Build /><Duel /><Trade /></>}
    {dead && <div className="dead"><h1>{dead.pit ? 'Вы на песке' : 'Вы пали'}</h1><p>{dead.pit ? `${dead.by} поднимает руки, толпа ревёт. На арене не грабят: лекари уже несут воду.` : `Последним вы видели врага: ${dead.by}.`}{dead.pit ? '' : dead.rope ? ' Верёвка с узлами натянулась и вытащила вас наверх.' : dead.lost ? ` Мародёры унесли ${dead.lost} золота.` : ''} Вещи и опыт остались с вами.</p><button className="cta" onClick={revive}>{dead.sea ? 'Подняться на свой корабль' : dead.room ? 'Проснуться в своей комнате' : dead.rope ? 'Очнуться у входа' : dead.pit ? 'Встать с песка' : 'Очнуться в таверне'}</button></div>}
    {screen === 'game' && <EventBar />}{screen === 'game' && <Act />}<div className="toasts" role="status">{toasts.map(t => <p key={t.id} className={t.kind}>{t.icon && <Ico id={t.icon} size={22} />}{t.text}</p>)}</div>
    <div className={'fade' + (fade ? ' on' : '')} />
  </div>
}

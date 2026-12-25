import { padKind, setPad, touch } from './Hud.jsx'
import { Wanted } from './Hunt.jsx'
import { known as knownSkills } from '../game/skills.js'
import { spotNow } from '../game/fun.js'
import { Quests } from './Quests.jsx'
import { SeaPier } from './Sea.jsx'
import { Party } from './Party.jsx'
import { Pit, Bakery, Banya, Fate, Sky, Dice, Museum, Clock, Wake, HomeBed } from './Houses.jsx'
import { Shelter } from './Shelter.jsx'
import { DiceCraft } from './DiceCraft.jsx'
import { Menu } from './Menu.jsx'
import React, { useEffect, useRef, useState } from 'react'
import { use, set, toast, S } from '../store.js'
import { G, E, commit, event, punch, gfx, setGfx, soft } from '../game/engine.js'
import { TEX_PX } from '../game/detail.js'
import { Smithy, SmithBtn } from './Smithy.jsx'
import * as QB from '../game/quests.js'
import * as PK from '../game/perks.js'
import { defLook } from '../game/looks.js'
import Looks, { Sex, swapSex } from './Looks.jsx'
import { STORY, originOf } from '../game/origins.js'
import { Skill } from './Skill.jsx'
import Auth, { ChangePassword } from './Login.jsx'
import Stars from './Stars.jsx'
import { Post, Hall, Army, Dummy } from './Village.jsx'
import { Craft, Beasts, Mats, Lvl, bag } from './Craft.jsx'
import * as L from '../game/loot.js'
import Journal from './Journal.jsx'
import { Tackle, Fish } from './Fishing.jsx'
import { fishes } from './Craft.jsx'
import { eat } from '../game/angler.js'
import { FISH, RAR, BOON } from '../game/fish.js'
import { titleOf } from '../game/journal.js'
import { publish } from '../game/steward.js'
import { canUse, ARMS } from '../game/skills.js'
import { WEAR, pickWear } from '../game/wear.js'
import { left as starsLeft, starSkill } from '../game/stars.js'
import * as TL from '../game/tales.js'
import * as R from '../game/rules.js'
import { cloud, cleanName } from '../net/cloud.js'
import { Panel, ItemRow, Gold, Ico, Face, Mob, Bar, Stat, Figure } from './bits.jsx'
import { RARITY_COLOR } from '../game/sprites.js'
import { sfx } from '../sfx.js'
import { advice, greet, WHERE, WOODS } from '../game/talk.js'
import { fieldGreet } from '../game/fieldtales.js'
import { Prep, Leave, Look, Way } from './Prep.jsx'
import { GardenIn, Fate as GardenFate, Oils } from './Garden.jsx'
import { Blade, Scale, Gems, OilShop, Rare, Swap, Duty, Race, Bath, TreeInn, Food, Dream, Tuk, Hunt, Sutler, Mill, Chapel } from './Market.jsx'
import { Hatch, Pet, PetLine, NightShop } from './Pet.jsx'
import * as SKY from '../game/sky.js'
import { Chest, Trophies } from './Chest.jsx'
import { inGarden } from '../game/gardenplay.js'
import * as MU from '../music/index.js'
import { inPort } from '../sea/portplay.js'
import * as IS from '../sea/isleplay.js'
import { Hire, Hires } from './Hires.jsx'
import { SeaChart, ShipBook, IsleShip, KitShop, HoldShop, MapShop, Heads, SeaInn, Campfire, Crown } from './Isles.jsx'
import { portGreet } from '../sea/porttales.js'
import { Klim } from './Dive.jsx'
import { Yard, Board, Ferry, Inn, Smoke, Maps, Customs, Crate, CaptainDice, PSail, PAnchor, PLost } from './Port.jsx'
import { gardenGreet } from '../game/garden.js'
import { talkWhen } from '../game/skinwatch.js'
import { Talk as Gossip } from '../game/folk.js'
import { Forge, Brew, Bake, Darts, Cat, Wish, mgPanels } from './Minis.jsx'
import * as FUN from '../game/fun.js'
const close = () => set({ panel: null }), H = () => G.hero, pay = n => { if (H().gold < n) { toast('Не хватает золота', 'warn'); sfx('miss'); return false } H().gold -= n; sfx('coin'); return true }
const clampV = h => { const d = R.derive(h); h.hp = Math.min(h.hp, d.hp); h.mp = Math.min(h.mp, d.mp) }
const power = it => (it.die ? it.die[0] * (it.die[1] + 1) / 2 + it.dmg : 0) * 2 + (it.ac || 0) * 4 + (it.hp || 0) * .6 + (it.mp || 0) * .4 + (it.hit || 0) * 4 + (it.bleed || 0) * 20 + Object.values(it.st || {}).reduce((a, b) => a + b * 2, 0)
export const Cmp = ({ it, h }) => { const e = h.eq[it.slot], d = Math.round(power(it) - (e ? power(e) : 0)); return e?.id === it.id ? null : <small className={d > 0 ? 'up' : d < 0 ? 'down' : ''}>{d > 0 ? `Лучше надетого на ${d}` : d < 0 ? `Слабее надетого на ${-d}` : 'Равно надетому'}</small> }
const fits = (h, it) => (it.slot !== 'weapon' && !WEAR[it.icon]) || canUse(h, it.icon)
export function equip(it) { const h = H(); if (!fits(h, it)) { sfx('miss'); return toast(`${R.CLASSES[h.cls].name} ${it.slot === 'weapon' ? 'не владеет этим оружием' : 'такое не носит'}`, 'warn') } const old = h.eq[it.slot]; h.inv = h.inv.filter(x => x.id !== it.id); if (old) h.inv.push(old); h.eq[it.slot] = it; clampV(h); sfx('door'); commit() }
const drink = k => { const h = H(), d = R.derive(h); if (!h.pots[k]) return; if (k === 'hp' ? h.hp >= d.hp : h.mp >= d.mp) return toast('Вы и так полны сил'); h.pots[k]--; if (k === 'hp') h.hp = Math.min(d.hp, h.hp + R.potHeal(h)); else h.mp = Math.min(d.mp, h.mp + Math.round(d.mp * .6)); sfx('heal'); commit() }
export const sell = list => { const h = H(), ids = new Set(list.map(i => i.id)), g = list.reduce((a, i) => a + R.sellPrice(i), 0); h.inv = h.inv.filter(i => !ids.has(i.id)); h.gold += g; sfx('coin'); toast(`Продано за ${g}`, 'good'); event('sell', list.length); commit() }
export const sellMat = (id, n) => { const h = H(); n = Math.min(n, L.count(h, id)); if (!n) return; L.add(h, id, -n); h.gold += n * L.matSell(id); sfx('coin'); commit() }
const Pots = ({ h }) => <ul className="list">{['hp', 'mp'].map(k => <li className="item" key={k}><Ico id={R.POTION[k].icon} size={40} /><div><b>{R.POTION[k].name}: {h.pots[k]}</b><small>{k === 'hp' ? `Восстанавливает ${R.potHeal(h)}` : 'Восстанавливает 60% маны'}</small></div><div className="acts"><button disabled={!h.pots[k]} onClick={() => drink(k)}>Выпить</button></div></li>)}</ul>

// ─── Рюкзак ───
export const Slot = ({ it, on, label, onClick }) => <button type="button" className={'slot' + (on ? ' on' : '') + (it ? '' : ' nil')} style={it && { '--rc': RARITY_COLOR[it.rar] }} disabled={!it && !label} aria-pressed={!!on} aria-label={it ? `${it.name}, ${R.RARITY[it.rar]}` : label || 'Пустая ячейка'} onClick={onClick}>{it ? <><Ico id={it.icon} rar={it.rar} size={40} /><i>ур. {it.lvl}</i></> : label && <small>{label}</small>}</button>
function Bag({ h }) {
  const inv = [...h.inv].sort((a, b) => b.rar - a.rar || b.lvl - a.lvl), [sel, setSel] = useState(null), [mat, setMat] = useState(null), mats = bag(h), worn = Object.values(h.eq).find(i => i && i.id === sel), it = worn || inv.find(i => i.id === sel), d = R.derive(h)
  const put = x => { equip(x); setSel(x.id) }
  return <Panel title="Рюкзак" skin="pack" onClose={close}>
    <i className="strap l" /><i className="strap r" /><i className="handle" />
    <div className="flap"><div className="mirror"><Figure /><button type="button" aria-pressed={!!h.own} onClick={() => { const x = H(); x.own = x.own ? 0 : 1; sfx('door'); commit() }}>{h.own ? 'Показать доспехи' : 'Своя одежда'}</button></div><div className="worn">{Object.keys(R.SLOTS).map(s => <div key={s}><Slot it={h.eq[s]} label={R.SLOTS[s]} on={h.eq[s] && sel === h.eq[s].id} onClick={() => h.eq[s] && (setMat(null), setSel(h.eq[s].id))} /><span>{R.SLOTS[s]}</span></div>)}
      <p>Броня {d.ac}, урон {d.die[0]}к{d.die[1]}+{d.flat}</p></div></div>
    <div className="tag" aria-live="polite">{it ? <><Ico id={it.icon} rar={it.rar} size={56} /><div><b style={{ color: RARITY_INK[it.rar] }}>{it.name}</b><small>{R.RARITY[it.rar]}, уровень {it.lvl}</small><small>{R.itemLines(it).join(', ')}</small>{!worn && (fits(h, it) ? <Cmp it={it} h={h} /> : <small className="down">Не для вашего класса</small>)}</div>{worn ? <span className="hint">Надето</span> : <button className="cta" disabled={!fits(h, it)} onClick={() => put(it)}>Надеть</button>}</> : <p>{inv.length ? 'Коснитесь вещи, чтобы рассмотреть её. Двойное касание сразу надевает.' : 'Рюкзак пуст. Добыча падает с монстров, лучшая в подземельях.'}</p>}</div>
    <div className="inside"><div className="grid">{Array.from({ length: R.BAG }, (_, i) => { const x = inv[i]; return <Slot key={x?.id || 'e' + i} it={x} on={x && sel === x.id} onClick={() => { setMat(null); setSel(x.id) }} />}).map((el, i) => inv[i] ? <span key={el.key} onDoubleClick={() => put(inv[i])}>{el}</span> : <span key={el.key}>{el}</span>)}</div><p className="count">{inv.length} из {R.BAG}</p>{mats.length > 0 && <><h3 className="pouch">Материалы</h3><Mats list={mats} sel={mat} onPick={id => setMat(mat === id ? null : id)} />{mat && L.MATS[mat] && <div className="matinfo"><><Ico id={mat} size={56} /><div><b>{L.MATS[mat].name}, {L.count(h, mat)}</b><small>Материал, уровень {L.MATS[mat].lvl}. Падает с: {L.sources(mat).map(x => R.MOBS[x[0]].name.toLowerCase()).join(', ')}</small><small>Нужно для: {L.RECIPES.filter(r => r.need[mat]).map(r => r.name).join(', ')}</small></div></></div>}</>}</div>
    {fishes(h).length > 0 && <div className="bucket"><h3>Рыба</h3><ul>{fishes(h).map(([id, n]) => { const f = FISH[id.slice(2)]; return <li key={id}><Fish id={f.id} w={58} /><div><b>{f.name} ×{n}</b><small>+{R.fishHeal(h, f)} здоровья{f.boon && f.boon !== 'gold' ? `, ${BOON[f.boon]}` : ''}</small></div><button onClick={() => eat(f.id)}>Съесть</button></li> })}</ul></div>}
    <PetLine h={h} /><Oils h={h} />
    <div className="pockets">{['hp', 'mp'].map(k => <div className="pocket" key={k}><Ico id={R.POTION[k].icon} size={44} /><div><b>×{h.pots[k]}</b><small>{k === 'hp' ? `+${R.potHeal(h)} здоровья` : '+60% маны'}</small></div><button disabled={!h.pots[k]} onClick={() => drink(k)}>Выпить</button></div>)}<div className="pocket purse2"><Gold n={h.gold} /><small>кошель</small></div></div>
  </Panel>
}
const RARITY_INK = ['#5a4a52', '#2f6a3a', '#22548f', '#73309a', '#a8480f']
function Hero({ h }) {
  const [gq, setGq] = useState(gfx); use(s => s.snd)
  const d = R.derive(h), mode = use(s => s.cloud.mode), cs = use(s => s.cloud.state), muted = use(s => s.muted), [ask, setAsk] = useState(false), [link, setLink] = useState(''), [mirror, setMirror] = useState(false), [auth, setAuth] = useState(null), A = cloud.api, spare = PK.free(h), next = [1, 4, 8][PK.slots(h.lvl)]
  const look = h.look || defLook(h.race), wear = l => { H().look = l; commit() }, learn = id => { if (PK.learn(H(), id)) { clampV(H()); sfx('level'); punch(); commit() } }
  const up = k => { const q = H(); if (q.pts < 1) return; q.pts--; q.st[k]++; sfx('level'); punch(); commit() }
  return <Panel title={h.name} skin="sheet" onClose={close}><div className="who"><Figure><span className="rank">{h.lvl}</span></Figure><div><h3>{R.RACES[h.race].name}, {R.CLASSES[h.cls].name.toLowerCase()}</h3>{h.title && <p className="nick">{titleOf(h.title)}</p>}{h.clan && <p>Клан «{h.clan.name}» [{h.clan.tag}]</p>}<Bar v={h.hp} max={d.hp} kind="hp" label="Здоровье" /><Bar v={h.mp} max={d.mp} kind="mp" label="Мана" /><Bar v={h.xp} max={R.xpNeed(h.lvl)} kind="xp" label="Опыт" /><small>До уровня {h.lvl + 1}: {R.xpNeed(h.lvl) - h.xp} опыта</small><p><Gold n={h.gold} /></p>
      <Stat>{[['Броня', d.ac], ['Попадание', '+' + d.hit], ['Урон', `${d.die[0]}к${d.die[1]}+${d.flat}`], ['Побед', h.kills], ['Боссов', h.bosses], ['Смертей', h.deaths], ...(h.duels ? [['На арене', `${h.duels.w} : ${h.duels.l}`]] : [])]}</Stat><button onClick={() => setMirror(!mirror)} aria-expanded={mirror}>{mirror ? 'Готово' : 'Изменить внешность'}</button></div></div>
    {mirror && <div className="mirror"><Sex look={look} on={g => wear(swapSex(h.race, look, g))} /><Looks race={h.race} look={look} set={wear} /></div>}
    <details className="past"><summary>Кто я: {originOf(h)?.name || STORY[h.race].title}</summary>{originOf(h) && <p>{originOf(h).text}</p>}<h4>{STORY[h.race].title}</h4>{STORY[h.race].text.map(t => <p key={t}>{t}</p>)}</details>
    <details className="past"><summary>Мои приёмы: как они работают</summary><div className="skl">{knownSkills(h, starSkill).map(a => <Skill key={a.id} a={a} />)}</div></details>
    <button className="skybtn" onClick={() => set({ panel: { id: 'stars' } })}><Ico id="sky" size={40} /><span><b>Звёздное небо</b><small>Приёмы, чары и пассивные звёзды</small></span>{starsLeft(h) > 0 && <i className="dot">{starsLeft(h)}</i>}</button>
    <button className="skybtn" onClick={() => set({ panel: { id: 'dicecraft' } })}><Ico id="d20" size={40} /><span><b>Мастерская кубика</b><small>Форма, материал, цвета, бросок и эффекты вашего d20</small></span></button>
    <div className="shards"><b>Последняя Доблесть: {(h.shards || []).length} из 6</b><div className="row">{Object.entries(TL.SHARDS).map(([k, w]) => <span key={k} className={(h.shards || []).includes(k) ? 'got' : ''} title={w}><Ico id="sword" size={22} />{(h.shards || []).includes(k) ? w : '?'}</span>)}</div><small>{(h.shards || []).length ? 'Меч слушается только храбрости. Осколки лежат у тех, кому Царь их доверил.' : 'Старик говорит, меч расколот на шесть частей. Где они, знают те, кто помнит.'}</small></div>
    {h.pts > 0 ? <p className="points"><Ico id="up" size={32} />Можно улучшить: {h.pts}</p> : <h3>Характеристики</h3>}
    <ul className="traits">{Object.keys(R.STATS).map(k => <li key={k} className={(k === R.CLASSES[h.cls].main ? 'main' : '') + (h.pts > 0 ? ' can' : '')}><Ico id={k} size={44} /><div><b>{R.STATS[k]}</b><small>{R.STAT_HINT[k]}</small></div><strong>{d.s[k]}<i>{R.mod(d.s[k]) >= 0 ? '+' : ''}{R.mod(d.s[k])}</i></strong>{h.pts > 0 && <button aria-label={`Повысить: ${R.STATS[k]} до ${d.s[k] + 1}`} onClick={() => up(k)}><Ico id="up" size={30} /></button>}</li>)}</ul>
    <h3>{spare ? `Перки: можно взять ${spare}` : 'Перки'}</h3><ul className="perks own"><li><Ico id="star" size={36} /><span><b>{PK.TRAIT[h.race][0]}</b><small>{PK.TRAIT[h.race][1]}. Дар расы</small></span></li>{PK.PERKS[h.cls].map(p => { const on = PK.has(h, p.id); return <li key={p.id} className={on ? 'on' : 'off'}><Ico id={p.ico} rar={2} size={36} /><span><b>{p.name}</b><small>{p.text}</small></span>{!on && spare > 0 && <button className="cta" onClick={() => learn(p.id)}>Взять</button>}</li> })}</ul>{!spare && next && <p className="hint">Следующий перк на {next}-м уровне.</p>}
    <h3>Аккаунт</h3><p className="hint">{mode === 'claude' ? 'Прогресс хранится в облаке этой страницы: откройте её под тем же аккаунтом на другом устройстве.' : mode === 'supabase' && cs !== 'guest' ? 'Прогресс хранится в облаке и общий для сайта и Telegram.' : 'Облако не подключено. Прогресс хранится в этом браузере.'}</p>
    <h3>Звук</h3><div className="seg gfx"><button aria-pressed={!muted} onClick={() => MU.setMute(!muted)}>{muted ? 'Всё выключено' : 'Всё включено'}</button></div><p className="hint">Музыка{MU.now() && !muted && MU.vol() > 0 ? `. Сейчас играет «${MU.now()}»` : ''}</p><div className="seg gfx" role="group" aria-label="Громкость музыки">{MU.LEVELS.map(([n, v]) => <button key={n} disabled={muted} aria-pressed={!muted && MU.vol() === v} onClick={() => MU.setVol(v)}>{n}</button>)}</div>
    <h3>Графика</h3><div className="seg gfx">{[['auto', 'Авто'], ['high', 'Красиво'], ['low', 'Быстро']].map(([k, n]) => <button key={k} aria-pressed={gq === k} onClick={() => { setGfx(k); setGq(k) }}>{n}</button>)}</div><p className="hint">«Быстро» отключает тени и снижает чёткость: включите, если игра тормозит.{soft && ' Сейчас браузер рисует без видеокарты: включите аппаратное ускорение в его настройках, и всё станет плавнее.'}</p>
    <h3>Фактуры</h3><div className="seg gfx">{[['hd', 'HD'], ['px', 'Пиксели']].map(([k, n]) => <button key={k} aria-pressed={(TEX_PX ? 'px' : 'hd') === k} onClick={() => { if ((TEX_PX ? 'px' : 'hd') === k) return; try { localStorage.setItem('valor:tex', k) } catch { } commit(); setTimeout(() => location.reload(), 400) }}>{n}</button>)}</div><p className="hint">HD: гладкие фактуры с рельефом — трава, камень, доски, вода. «Пиксели» — прежний вид. Игра перезагрузится, прогресс сохранён. На «Быстро» всегда пиксели.</p>
    {touch() && <><h3>Управление</h3><div className="seg gfx">{[['stick', 'Джойстик'], ['arrows', 'Стрелки']].map(([k, n]) => <button key={k} aria-pressed={padKind() === k} onClick={() => { setPad(k); setGq(gq); commit() }}>{n}</button>)}</div><p className="hint">Джойстик появляется там, где палец коснётся экрана слева внизу.</p></>}
    {mode === 'supabase' && <div className="row"><ChangePassword /></div>}
    {auth && <Auth way={auth} onClose={() => setAuth(null)} />}<div className="row">{mode === 'local' && cloud.auth && <><button onClick={() => setAuth('tg')}>Войти через Telegram</button><button onClick={() => setAuth('in')}>Войти по почте</button></>}{mode === 'supabase' && A.user && !window.Telegram?.WebApp?.initData && A.bot && (link ? <a className="btn" href={link} target="_blank" rel="noreferrer">Открыть Telegram и привязать</a> : <button onClick={() => A.linkUrl().then(setLink).catch(() => toast('Не удалось получить ссылку', 'warn'))}>Привязать Telegram</button>)}      <button onClick={() => cloud.leave()}>Сменить героя</button>{ask ? <><button className="danger" onClick={() => cloud.wipe()}>Да, удалить навсегда</button><button onClick={() => setAsk(false)}>Оставить</button></> : <button onClick={() => setAsk(true)}>Удалить героя</button>}</div></Panel>
}
let stock = null
const getStock = h => { if (!stock || stock.lvl !== h.lvl || stock.land !== h.land || Date.now() - stock.t > 6e5) { const own = R.CLASSES[h.cls].weapon, bases = [own, own, own, ...ARMS[h.cls], ...ARMS[h.cls], ...['armor', 'armor', 'armor', 'armor', 'armor', 'amulet', 'amulet'].map(b => pickWear(b, h.cls, 1, Math.random)), ...(h.lvl > 6 ? [0, 0].map(() => pickWear('armor', h.cls, 1, Math.random, 2)) : [])]; const rs = R.shopRars(h.lvl, bases.length); stock = { lvl: h.lvl, land: h.land, t: Date.now(), items: bases.map((b, i) => R.tune(R.makeItem(h.lvl + (Math.random() < .25 ? 1 : 0), rs[i], b), h.land || 1)).sort((a, b) => a.price - b.price) } } return stock.items }
function Smith({ h }) {
  const items = getStock(h), junk = h.inv.filter(i => i.rar === 0)
  const buy = it => { if (h.inv.length >= R.BAG) return toast('Сумка полна', 'warn'); if (!pay(R.shopPrice(H(), it))) return; stock.items = stock.items.filter(x => x !== it); H().inv.push(it); commit() }
  return <Panel title="Оружейная лавка" onClose={close}><button className="mg-open forge" onClick={() => set({ panel: { id: 'forge' } })}><b>Закалить клинок у горна</b><small>Пять ударов молотом в такт. Точность и крит на полчаса</small></button><SmithBtn at="town" /><p className="purse"><Gold n={h.gold} />{R.derive(h).disc > 0 && <span>Скидка за харизму {Math.round(R.derive(h).disc * 100)}%</span>}</p><h3>Купить</h3><ul className="list">{items.map(it => <ItemRow key={it.id} it={it} cmp={<Cmp it={it} h={h} />}><button onClick={() => buy(it)} disabled={h.gold < R.shopPrice(h, it)}><Gold n={R.shopPrice(h, it)} /></button></ItemRow>)}</ul>
    <h3>Продать</h3>{junk.length > 1 && <button onClick={() => sell(junk)}>Продать все простые ({junk.length})</button>}{h.inv.length ? <ul className="list">{h.inv.map(it => <ItemRow key={it.id} it={it} cmp={<Cmp it={it} h={h} />}><button onClick={() => sell([it])}><Gold n={R.sellPrice(it)} /></button></ItemRow>)}</ul> : <p className="hint">Продавать пока нечего.</p>}{bag(h).length > 0 && <><h3>Материалы</h3><ul className="list">{bag(h).map(([id, n]) => <li className="item" key={id}><Ico id={id} size={40} /><div><b>{L.MATS[id].name} ×{n}</b><small>Пригодится в мастерской</small></div><div className="acts">{[1, n].filter((x, i) => !i || n > 1).map((k, i) => <button key={i} onClick={() => sellMat(id, k)}>{i ? 'Все ' : ''}<Gold n={L.matSell(id) * k} /></button>)}</div></li>)}</ul></>}</Panel>
}
function Alchemy({ h }) {
  return <Panel title="Зельевар" onClose={close}><button className="mg-open brew" onClick={() => set({ panel: { id: 'brew' } })}><b>Сварить самому в котле Селены</b><small>Держите жар в нужной полосе. До четырёх зелий по цене двух</small></button><p className="purse"><Gold n={h.gold} /></p><ul className="list">{['hp', 'mp'].map(k => { const p = R.potPrice(h, k); return <li className="item" key={k}><Ico id={R.POTION[k].icon} size={40} /><div><b>{R.POTION[k].name}</b><small>{k === 'hp' ? `+${R.potHeal(h)} здоровья. Пьётся и в бою` : '+60% маны. Пьётся вне боя'}. У вас {h.pots[k]}</small></div><div className="acts">{[1, 5].map(n => <button key={n} disabled={h.gold < p * n} onClick={() => { if (pay(p * n)) { H().pots[k] += n; commit() } }}>×{n} <Gold n={p * n} /></button>)}</div></li> })}</ul><h3>Выпить сейчас</h3><Pots h={h} /></Panel>
}
export const restTo = (d, k, t) => { const q = H(); q.hp = Math.max(q.hp, Math.ceil(d.hp * k)); q.mp = Math.max(q.mp, Math.ceil(d.mp * k)); sfx('heal'); commit(); toast(t, 'good') }
export const Vit = ({ h, d }) => <><Bar v={h.hp} max={d.hp} kind="hp" label="Здоровье" /><Bar v={h.mp} max={d.mp} kind="mp" label="Мана" /></>
function Tavern({ h }) {
  const d = R.derive(h), cost = 6 + h.lvl * 3, full = h.hp >= d.hp && h.mp >= d.mp
  return <Panel title="Стойка трактирщика" onClose={close}><p>Борин протирает кружку и кивает на лестницу: комната свободна.</p><Vit h={h} d={d} /><p className="purse"><Gold n={h.gold} /></p><ul className="list"><li className="item"><div><b>Комната и ужин</b><small>Полностью восстанавливает здоровье и ману</small></div><div className="acts"><button disabled={full || h.gold < cost} onClick={() => pay(cost) && restTo(d, 1, 'Вы выспались. Силы восстановлены')}><Gold n={cost} /></button></div></li></ul><p className="hint">{full ? 'Вы полны сил.' : 'Нет денег? Погреться у очага можно бесплатно.'}</p><Drinks h={h} /></Panel>
}
// выпивка у стойки: хмель качает мир, водит ноги и чуть меняет силу и ловкость
function Drinks({ h }) {
  const l = FUN.level(h), drink = id => { const e = FUN.drink(H(), id); if (e) toast(e, 'warn'); commit() }
  return <><button className="mg-open darts" onClick={() => set({ panel: { id: 'darts' } })}><b>Дротики у камина</b><small>Три броска на ставку. После медовухи прицел пляшет</small></button><h3 className="bar-h">Что нальёшь, Борин?</h3><ul className="list drinks">{FUN.DRINKS.map(d => <li key={d.id} className="item"><div><b>{d.name}</b><small>{d.text}</small></div><div className="acts"><button disabled={h.gold < d.cost} onClick={() => drink(d.id)}><Gold n={d.cost} /></button></div></li>)}</ul>
    <p className="hint">{l ? `Сейчас вы ${FUN.LEVEL[l]}. ${l === 1 ? 'Рука твёрже, голова мягче: +1 к Силе, −1 к Мудрости.' : l === 2 ? 'Сила +2, Ловкость −1, Мудрость −2. Мир качается.' : 'Сила +2, Ловкость и Мудрость −3. Ещё кружка, и проснётесь дома.'}` : 'Борин наливает только тем, кто стоит на ногах. Пока стоите.'}</p></>
}
function Hearth({ h }) {
  const d = R.derive(h), half = h.hp >= d.hp / 2 && h.mp >= d.mp / 2
  return <Panel title="Очаг" onClose={close}><p>Трещат поленья, пахнет хлебом и мокрыми плащами.</p><Vit h={h} d={d} /><ul className="list"><li className="item"><div><b>Погреться</b><small>Бесплатно, до половины здоровья и маны</small></div><div className="acts"><button disabled={half} onClick={() => restTo(d, .5, 'Стало легче')}>Присесть</button></div></li></ul>{half && <p className="hint">Сильнее очаг не вылечит. Для этого есть комната.</p>}</Panel>
}
const named = h => !!h.tales?.banner?.done
const hello = (h, p) => {
  const c = TL.clue(h, p.id); if (c) return c
  const lv = FUN.level(h); if (lv >= 2 && !p.look?.kid && Math.random() < .7) return R.pick(lv >= 3 ? ['Ох и разит от тебя. Иди проспись, а потом поговорим.', 'Ты на ногах-то стоишь? Держись за стену. Нет, за другую.', 'Борин опять «Царскую» наливал? Не смотри на меня двумя глазами, страшно.'] : ['Ты чего такой весёлый? А, медовуха. Чую.', 'Глаза блестят. Был у Борина, да?', 'Шатаешься, как мачта в бурю. Что надо-то?'])
  if (p.id === 'starik' && h.garden?.end && !h.confessed) return 'Сядь. Ты был в Саду. Значит, знаешь, кто сбросил храбрость. А кто его туда привёл, знаешь? Я. Велемир. Я думал, Мать вылечит его страх. Держал его за рукав, как тогда у Дуба. Он отдал храбрость, а я смотрел и молчал. Двадцать пять лет я считаю твои утра, потому что это я их начал. Можешь ударить. Не надо. Лучше иди дальше и не повторяй за нами.'
  if (p.id === 'starik' && named(h) && !h.named) return 'Ты сорвал знамёна. Клык ушёл с дороги. Тогда слушай, раз заслужил. Меня зовут Велемир. Сын кузнеца. Под Дубом мы с ним мерились ростом. Зарубки видел? Нижняя моя. Я всегда был ниже.'
  const T = TL.byWho[p.id]; if (inPort(S.loc) && (!T || ['lock', 'done'].includes(TL.state(h, T.id)))) return T && TL.state(h, T.id) === 'done' && Math.random() < .6 ? R.pick(TL.lines(h, T)) : portGreet(h, p.says); if (inGarden(S.loc) && (!T || ['lock', 'done'].includes(TL.state(h, T.id)))) return T && TL.state(h, T.id) === 'done' && Math.random() < .5 ? R.pick(TL.lines(h, T)) : gardenGreet(h, p.says); if (!T || TL.state(h, T.id) === 'lock') return p.topics ? fieldGreet(h, p.says) : S.loc === 'forest' ? R.pick(p.says) : greet(h, p.says); const s = TL.state(h, T.id); return s === 'new' ? T.ask : R.pick(TL.lines(h, T)) }
// Карта края: только смотреть, ходить всё равно ногами
function Chart({ h }) {
  const c = useRef(); useEffect(() => { const W = G.W, M = W.map; if (!M?.names) return; const cv = c.current, g = cv.getContext('2d'); let K = 2; const X = x => (x + M.ox) * 2 * K, Z = z => (z + M.oz) * 2 * K
    const Q = M.px ? 2 / M.px : 1; if (M.px) K = Math.max(2, 700 / (M.canvas.width * Q)); cv.width = M.canvas.width * Q * K; cv.height = M.canvas.height * Q * K; const draw = t => { g.imageSmoothingEnabled = false; g.drawImage(M.canvas, 0, 0, cv.width, cv.height); g.fillStyle = '#e8c98a2e'; g.fillRect(0, 0, cv.width, cv.height); g.font = '600 25px Handjet, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; if (M.px) g.font = '600 25px Handjet, sans-serif'; for (const [n, x, z] of M.names) { const w = n.split(' '), k = w.length > 1 && n.length > 10 ? Math.ceil(w.length / 2) : w.length, L = k < w.length ? [w.slice(0, k).join(' '), w.slice(k).join(' ')] : [n]; L.forEach((t, i) => { const y = Z(z) + (i - (L.length - 1) / 2) * 23, hw = g.measureText(t).width / 2 + 6, cx = Math.max(hw, Math.min(cv.width - hw, X(x))); g.lineWidth = 6; g.strokeStyle = '#1a120ccc'; g.strokeText(t, cx, y); g.fillStyle = '#ffeecb'; g.fillText(t, cx, y) }) }
      const dot = (x, z, col, r) => { g.fillStyle = '#140d10'; g.fillRect(X(x) - r - 3, Z(z) - r - 3, r * 2 + 6, r * 2 + 6); g.fillStyle = col; g.fillRect(X(x) - r, Z(z) - r, r * 2, r * 2) }; for (const m of M.marks) dot(m[0], m[1], m[2], 6); { const m = spotNow(); if (m) dot(m[0], m[1], m[2], 10) } for (const m of W.goals?.(G.hero) || []) dot(m[0], m[1], m[2], 4); g.font = '700 30px Handjet, sans-serif'; g.textAlign = 'center'; const pu = 1 + .12 * Math.sin(t / 180); for (const m of W.givers?.(G.hero) || []) { const x = X(m[0]), y = Z(m[1]) - 22, r = 15 * pu; g.fillStyle = '#140d10'; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.fill(); g.fillStyle = m[2]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#140d10'; g.fillText('!', x, y + 10); g.fillStyle = '#140d10'; g.beginPath(); g.moveTo(x - 6, y + r); g.lineTo(x + 6, y + r); g.lineTo(x, y + r + 10); g.fill() } g.textAlign = 'start'; if (Math.floor(t / 350) % 3) dot(G.pos.x, G.pos.z, '#ffffff', 7) }
    draw(400); const id = setInterval(() => draw(performance.now()), 175); return () => clearInterval(id) }, [])
  const l = TL.running(h); return <Panel title={S.loc === 'town' ? 'Карта города' : S.loc === 'garden' ? 'Карта Сада' : S.loc === 'port' ? 'Карта порта' : S.loc === 'field' ? 'Карта поля' : S.loc.startsWith('isle_') ? 'Карта острова' : 'Карта леса'} skin="chart" onClose={close}><canvas ref={c} width={704} height={880} aria-label="Карта леса" /><p className="legend"><span><i style={{ background: '#fff' }} />вы</span>{(G.W.map?.legend || []).map(([c, t]) => <span key={t}><i style={{ background: c }} />{t}</span>)}<span><b>!</b>просят помощи</span><span><i style={{ background: '#ffe08a' }} />цель</span></p>{l.length > 0 && <ul className="errands">{l.map(t => { const s = TL.goal(h, t); return <li key={t.id}><b>{t.name}</b> {s.text}{s.n > 1 ? `: ${s.k} из ${s.n}` : ''}</li> })}</ul>}</Panel>
}
function Talk({ h }) {
  const f = use(s => s.panel.f), p = f.p, [log, setLog] = useState(() => [{ t: hello(h, p) }]), [k, setK] = useState(0), T = TL.byWho[p.id], st = T && TL.state(h, T.id), wild = S.loc === 'forest', bound = p.id === 'mirel' && st !== 'full' && st !== 'done'
  useEffect(() => { const x = H(); event('talk', 1, p.id); E.note(TL.bump(x, 'ask:' + p.id, p.id), 1); if (p.id === 'starik' && named(x)) x.named = 1; if (p.id === 'starik' && x.garden?.end) x.confessed = 1; commit() }, [])
  const take = () => { TL.start(H(), T.id); sfx('key'); ask('Я помогу.', T.yes); commit() }
  const pick = o => { const x = H(), q = typeof o.q === 'function' ? o.q(x) : o.q, r = TL.choose(x, T.id, o.k); if (!r) return; if (r.more) { sfx('key'); ask(q, 'Хорошо. Иди. Я буду здесь.'); toast(`«${T.name}»: ${r.more[0].goal[0].toLowerCase() + r.more[0].goal.slice(1)}`, 'good'); commit(); return } setLog(l => [...l.slice(-30), { q }]); reward(x, r); IS.finished(T.id) }
  const done = () => { const x = H(), t = TL.finish(x, T.id); if (!t) return; reward(x, t); IS.finished(T.id) }
  const reward = (x, t) => { let it = null; if (t.gear) { const w = { warrior: 'sword', rogue: 'dagger', mage: 'staff', priest: 'staff', ranger: 'bow' }[x.cls], base = t.gear[0] === 'weapon' ? w : t.gear[0] === 'armor' ? (['mage', 'priest'].includes(x.cls) ? 'robe' : 'armor') : 'amulet'; it = R.makeItem(x.lvl + 1, t.gear[1], R.garb(R.BASES.includes(base) ? base : R.pick(R.BASES), x.cls, t.gear[1])); x.inv.length < R.BAG ? x.inv.push(it) : (x.gold += R.sellPrice(it)) } for (const q in t.pots || {}) x.pots[q] += t.pots[q]; const up = R.gainXp(x, t.xp); sfx(up ? 'level' : 'crit'); setLog(l => [...l.slice(-30), ...(t.pick ? [] : [{ q: 'Готово.' }]), { t: t.thanks }, { got: t, it, lvl: up && x.lvl }]); commit(true); if (t.hatch && !x.pet) setTimeout(() => S.panel?.id === 'talk' && set({ panel: { id: 'hatch' } }), 2200) }
  const buy = () => { const n = Math.ceil(R.potPrice(h, 'hp') * .9); if (pay(n)) { H().pots.hp++; setLog(l => [...l.slice(-30), { t: R.pick(['Вкусное! Почти без лягушек!', 'Бери, бери! Шнырь ещё сварит!', 'Зелье! Честное гоблинское!']) }]); commit() } }
  const [used, setUsed] = useState([]), topic = (q, a, act) => {
    const x = H(), d = R.derive(x); setUsed(u => [...u, q]); ask(q, a)
    if (act === 'heal' || act === 'meal') { const was = x.hp < d.hp || x.mp < d.mp; x.hp = d.hp; if (act === 'meal') x.mp = d.mp; if (was) { sfx('heal'); toast(act === 'meal' ? 'Сытно! Здоровье и мана полны' : 'Раны затянулись', 'good') } commit() }
    if (act === 'potion' && pay(Math.ceil(R.potPrice(x, 'hp') * 1.3))) { x.pots.hp++; toast('+1 зелье здоровья', 'good'); commit() }
    if (act === 'hire') return void setTimeout(() => S.panel?.id === 'talk' && set({ panel: { id: 'hire', who: p.id } }), 700)
    if (act === 'craft') return void setTimeout(() => S.panel?.id === 'talk' && set({ panel: { id: 'craft' } }), 900)
    if (act === 'deep') return void setTimeout(() => S.panel?.id === 'talk' && set({ panel: { id: 'pklim' } }), 700)
    if (act === 'shop') return void setTimeout(() => S.panel?.id === 'talk' && set({ panel: { id: 'gtuk' } }), 900)
    if (act === 'when') return void setTimeout(() => setLog(l => [...l.slice(-30), { t: SKY.isNight() ? `Уже ночь. До рассвета минут ${SKY.left()}.` : S.loc === 'garden' && ['selena', 'polu'].includes(p.id) ? `Стемнеет минут через ${SKY.left()}.` : talkWhen() }]), 500)
    if (act === 'sword') { if (x.fakes) { toast('Вы уже купили один. Второй не нужен даже ему', 'warn'); return } if (x.inv.length >= R.BAG) { toast('Рюкзак полон', 'warn'); return } if (pay(3)) { const it = R.makeItem(1, 0, 'w_wood'); it.name = 'Древний Меч Судьбы'; it.made = 1; x.inv.push(it); x.fakes = 1; toast('Древний Меч Судьбы ваш. Скрипит подозрительно', 'good', 'w_wood'); commit() } }
    if (act === 'song' && !x.sang) { x.sang = 1; const n = 40 + x.lvl * 10; R.gainXp(x, n); toast(`Песня запала в душу: +${n} опыта`, 'good'); commit() }
  }
  const ask = (q, a) => { sfx('coin'); setLog(l => [...l.slice(-30), { q }, { t: a }]) }
  return <Panel title={p.id === 'starik' && named(h) ? 'Велемир, тот, кто помнит' : `${p.n}, ${p.job}`} onClose={close}><div className="talk"><Face race={p.race} look={p.look} size={96} /><div className="lines" aria-live="polite" ref={el => { if (el && el.dataset.n !== String(log.length)) { el.dataset.n = log.length; el.scrollTop = el.scrollHeight } }}>{log.map((l, i) => l.got ? <div key={i} className="prize"><Gold n={'+' + l.got.gold} /><span>+{l.got.xp} опыта</span>{Object.entries(l.got.pots || {}).map(([q, n]) => <span key={q}><Ico id={R.POTION[q].icon} size={26} />+{n}</span>)}{l.it && <span style={{ color: RARITY_COLOR[l.it.rar] }}><Ico id={l.it.icon} rar={l.it.rar} size={32} />{l.it.name}</span>}{l.lvl > 0 && <b>Уровень {l.lvl}!</b>}</div> : <p key={i} className={l.q ? 'q' : ''}>{l.q || l.t}</p>)}</div></div>
    {T && st !== 'done' && st !== 'lock' && <div className="errand"><div><b>{T.name}</b><small>{st === 'new' ? `Награда: ${T.gold} золота, ${T.xp} опыта${T.gear ? `, ${['', 'крепкая', 'редкая', 'эпическая'][T.gear[1]]} вещь` : T.hatch ? ', собственный змей' : ', зелья'}` : (g => g.text + (g.n > 1 ? `: ${g.k} из ${g.n}` : ''))(TL.goal(h, T))}</small>{st === 'new' && T.lvl > h.lvl && <small className="down">Советуем уровень {T.lvl}</small>}</div>{st === 'new' ? <button className="cta" onClick={take}>Помочь</button> : st === 'full' && !TL.deciding(h, T.id) ? <button className="cta" onClick={done}>Забрать награду</button> : null}</div>}
    {T && TL.deciding(h, T.id) && <div className="row picks">{T.pick.map(o => <button key={o.k} className="cta" onClick={() => pick(o)}>{o.t}</button>)}</div>}
    {T?.hatch && st === 'done' && !h.pet && <button className="cta" onClick={() => set({ panel: { id: 'hatch' } })}>Посмотреть, кто вылупился</button>}
    <div className="row">{p.topics ? p.topics.map(([q, a, act]) => <button key={q} className={used.includes(q) ? 'usedq' : ''} onClick={() => topic(q, a, act)}>{q}{act === 'potion' ? ` (${Math.ceil(R.potPrice(h, 'hp') * 1.3)} золота)` : act === 'sword' ? ' (3 золота)' : ''}</button>) : bound ? null : <><button onClick={() => ask('Что слышно в городе?', Gossip.tell(p))}>Что слышно?</button><button onClick={() => { ask('Расскажи о себе.', Gossip.own(p, k)); setK(k + 1) }}>Расскажи о себе</button>{(p.id === 'som' || p.id === 'prokop') && <button className="cta" onClick={() => set({ panel: { id: 'tackle' } })}>Удочки и рыба</button>}{!wild && <button onClick={() => ask('Что посоветуешь?', advice(h))}>Что посоветуешь?</button>}<button onClick={() => ask('Где тут что?', R.pick(wild ? WOODS : WHERE))}>Где тут что?</button>{p.shop && st === 'done' && <button onClick={buy}>Зелье здоровья за {Math.ceil(R.potPrice(h, 'hp') * .9)}</button>}</>}<button onClick={close}>Бывай</button></div></Panel>
}
// ─── Доска заданий ───
const mmss = t => `${Math.floor(t / 60e3)}:${String(Math.floor(t / 1e3) % 60).padStart(2, '0')}`
function Guild({ h }) {
  const [now, setNow] = useState(Date.now()), B = h.board || { list: [], next: now }, on = QB.active(h).length
  useEffect(() => { const f = () => { setNow(Date.now()); if (QB.tickBoard(H())) { sfx('key'); commit() } }; f(); const t = setInterval(f, 1000); return () => clearInterval(t) }, [])
  const take = u => { if (QB.take(H(), u)) { sfx('key'); commit() } else toast(`Больше ${QB.MAX_ON} заданий сразу не унести`, 'warn') }, drop = u => { QB.drop(H(), u); sfx('miss'); commit() }
  const claim = u => { const x = H(), s = QB.claim(x, u); if (!s) return; const up = R.gainXp(x, s.xp); sfx(up ? 'level' : 'coin'); toast(`Награда: ${s.gold} золота, ${s.xp} опыта${up ? `. Уровень ${x.lvl}!` : ''}`, 'good', 'star'); commit() }
  const list = [...B.list].sort((a, b) => (b.on && QB.full(b)) - (a.on && QB.full(a)) || b.on - a.on)
  return <Panel title="Доска заданий" skin="board" onClose={close}><p className="plaque">Доска общая: у всех героев одни и те же листовки. Выполните свою, и у вас её больше не будет, а друг ещё успеет. Новая через <b>{mmss(Math.max(0, B.next - now))}</b>, в работе {on} из {QB.MAX_ON}</p>
    <ul className="flyers">{list.map(s => { const q = QB.quest(s), full = s.on && QB.full(s); return <li key={s.u} className={`flyer s${s.skin}` + (s.on ? ' taken' : '') + (full ? ' full' : '')} style={{ '--tilt': s.tilt * .5 + 'deg' }}><i className="nail" />{s.isNew && <em className="new">Новое</em>}<em className="no">№ {s.no}</em>
      <div className="pic">{q.mob ? <Mob kind={q.mob} size={84} /> : <Ico id={q.ico} rar={2} size={72} />}<strong>{s.on ? `${s.k}/${s.n}` : '×' + s.n}</strong></div>
      <h3>{q.name}</h3><p className="goal2">{q.goal}: {s.n}</p><p className="lore">{q.text[s.t] || q.text[0]}</p>{s.on && <div className="prog"><i style={{ width: (s.k / s.n) * 100 + '%' }} /></div>}
      <p className="pay"><Gold n={s.gold} /><span>{s.xp} опыта</span></p>{q.lvl > h.lvl && <small>Советуем уровень {q.lvl}</small>}
      {full ? <button className="cta" onClick={() => claim(s.u)}>Забрать награду</button> : s.on ? <button onClick={() => drop(s.u)}>Вернуть на доску</button> : <button onClick={() => take(s.u)} disabled={on >= QB.MAX_ON}>Сорвать</button>}</li> })}
      {Array.from({ length: Math.max(0, QB.SLOTS - list.length) }, (_, i) => <li key={'e' + i} className="gap"><i className="nail" /><span>{i ? 'Свободное место' : `Здесь будет новое через ${mmss(Math.max(0, B.next - now))}`}</span></li>)}</ul></Panel>
}
const Clan = p => <GuildBase {...p} part="clan" />
function GuildBase({ h, part }) {
  const [data, setData] = useState(null), [f, setF] = useState({ name: '', tag: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false), mode = use(s => s.cloud.mode)
  const reload = () => cloud.clans().then(setData).catch(() => setData({ clans: [], members: [], fail: true })); useEffect(() => { reload() }, [])
  const joinTo = async (c, cost = 0) => { setBusy(true); const x = H(), was = x.clan; x.clan = c && { id: c.id, name: c.name, tag: c.tag }; try { await cloud.setMember(x); x.gold -= cost; commit(); publish(); await reload() } catch { x.clan = was; setErr('Облако не ответило. Попробуйте ещё раз') } setBusy(false) }
  const found = async e => { e.preventDefault(); const name = cleanName(f.name), tag = cleanName(f.tag).toUpperCase().slice(0, 4); if (name.length < 3) return setErr('Название — от 3 символов'); if (tag.length < 2) return setErr('Знак — 2–4 символа'); if (data?.clans.some(c => c.name.toLowerCase() === name.toLowerCase() || c.tag === tag)) return setErr('Такой клан или знак уже есть'); if (H().gold < 100) return setErr('Нужно 100 золота'); setErr(''); const c = { id: R.uid(), name, tag }; try { await cloud.createClan(c); await joinTo(c, 100); sfx('level') } catch { setErr('Не удалось создать клан') } }
  const count = id => data.members.filter(m => m.clan === id).length, my = h.clan && data?.members.filter(m => m.clan === h.clan.id)
  return <Panel title="Писарь гильдии" onClose={close}><p className="purse"><Gold n={h.gold} /></p>{part === 'clan' && <><h3>Клан</h3>{err && <p className="err" role="alert">{err}</p>}{h.clan ? <div><p><b>«{h.clan.name}» [{h.clan.tag}]</b></p>{my?.length > 0 && <ul className="roster">{my.map(m => <li key={m.uid}><span>{m.n}</span><span>{R.CLASSES[m.cls]?.name}, ур. {m.lvl}</span></li>)}</ul>}<button disabled={busy} onClick={() => joinTo(null)}>Покинуть клан</button></div> : <><form className="found" onSubmit={found}><label className="field" htmlFor="cn">Название<input id="cn" maxLength={16} autoComplete="off" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label><label className="field tag" htmlFor="ct">Знак<input id="ct" maxLength={4} autoComplete="off" value={f.tag} onChange={e => setF({ ...f, tag: e.target.value })} /></label><button disabled={busy || h.gold < 100}>Основать <Gold n={100} /></button></form>
      {!data ? <p className="hint">Спрашиваем писаря…</p> : data.clans.length ? <ul className="list">{data.clans.map(c => <li className="item" key={c.id}><div><b>«{c.name}» [{c.tag}]</b><small>Участников: {count(c.id)}</small></div><div className="acts"><button disabled={busy} onClick={() => joinTo(c)}>Вступить</button></div></li>)}</ul> : <p className="hint">{data.fail ? 'Список кланов не загрузился.' : 'Кланов ещё нет. Основайте первый.'}</p>}</>}
    {data?.members.length > 1 && <><h3>Зал славы</h3><ol className="roster">{data.members.slice(0, 20).map(m => <li key={m.uid}><span>{m.n}</span><span>{R.CLASSES[m.cls]?.name}, ур. {m.lvl}, боссов {m.bosses | 0}</span></li>)}</ol></>}{mode === 'local' && <p className="hint">Без облака кланы видны только на этом устройстве.</p>}</>}</Panel>
}
function Choose() {
  const q = use(s => s.panel), go = k => { set({ panel: null }); q.res?.(k) }
  return <Panel title={q.title} onClose={() => go(q.opts.at(-1)[0])}><p>{q.text}</p><div className="row picks">{q.opts.map(([k, t]) => <button key={k} className="cta" onClick={() => go(k)}>{t}</button>)}</div></Panel>
}
const P = { ...mgPanels, reforge: ({ h }) => <Smithy h={h} at={S.panel?.at} />, wanted: Wanted, quests: Quests, hire: Hire, hires: Hires, seachart: SeaChart, shipbook: ShipBook, isleship: IsleShip, kitshop: KitShop, holdshop: HoldShop, mapshop: MapShop, heads: Heads, seainn: SeaInn, campfire: Campfire, crown: Crown, forge: Forge, brew: Brew, bake: Bake, darts: Darts, cat: Cat, wish: Wish, choose: Choose, party: Party, prep: Prep, leave: Leave, look: Look, way: Way, bag: Bag, hero: Hero, smith: Smith, alchemy: Alchemy, tavern: Tavern, hearth: Hearth, guild: Guild, clan: Clan, talk: Talk, map: Chart, stars: Stars, craft: Craft, journal: Journal, tackle: Tackle, beasts: Beasts, post: Post, hall: Hall, army: Army, dummy: Dummy, pit: Pit, bakery: Bakery, banya: Banya, fate: Fate, sky: Sky, dice: Dice, museum: Museum, clock: Clock, shelter: Shelter, dicecraft: DiceCraft, menu: Menu, wake: Wake, chest: Chest, trophies: Trophies, homebed: HomeBed, hatch: Hatch, pet: Pet, gnight: NightShop, gardenin: GardenIn, gfate: GardenFate, gblade: Blade, gscale: Scale, ggems: Gems, goils: OilShop, grare: Rare, gswap: Swap, gduty: Duty, grace: Race, gbath: Bath, gtree: TreeInn, seapier: SeaPier, pklim: Klim, pyard: Yard, pship: Board, pboat: Ferry, pinn: Inn, psmoke: Smoke, pmaps: Maps, pcustoms: Customs, pcrate: Crate, pdice: CaptainDice, psail: PSail, panchor: PAnchor, plost: PLost, gfood: Food, lhunt: Hunt, lsut: Sutler, lmill: Mill, lchap: Chapel, gdream: Dream, gtuk: Tuk }
export default function Panels() { const p = use(s => s.panel), h = use(s => s.hero), C = p && P[p.id]; return C && h ? <C key={p.f?.p.id || p.id} h={h} /> : null }

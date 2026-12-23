// Панели свободных домов главной аллеи и распорядителя арены.
// У каждого дома своя маленькая механика: усиление на полчаса, ежедневное испытание или игра.
import React, { useEffect, useRef, useState } from 'react'
import { set, toast, use } from '../store.js'
import { G, commit } from '../game/engine.js'
import * as R from '../game/rules.js'
import * as L from '../game/loot.js'
import { PIT, pitFight, pitPrize } from '../game/arena.js'
import { Panel, Gold, Ico, Mob, Bar } from './bits.jsx'
import { Chest } from './Chest.jsx'
import { sfx } from '../sfx.js'

const close = () => set({ panel: null }), H = () => G.hero
const pay = n => { if (H().gold < n) { toast('Не хватает золота', 'warn'); sfx('miss'); return false } H().gold -= n; sfx('coin'); return true }
const today = () => new Date().toDateString()
const xp = n => { const up = R.gainXp(H(), n); if (up) { sfx('level'); toast(`Новый уровень: ${H().lvl}`, 'good') } }
const STAT = { str: 'сила', dex: 'ловкость', con: 'выносливость', int: 'интеллект', wis: 'мудрость', cha: 'обаяние', hp: 'здоровье', mp: 'мана', ac: 'защита', hit: 'меткость', crit: 'шанс крита', gold: '% золота с врагов', evade: 'уклонение' }
export const fx = m => Object.entries(m).map(([k, v]) => `+${v}${k === 'gold' ? '' : ' '}${STAT[k] || k}`).join(', ')
const left = b => Math.max(0, Math.ceil((b.until - Date.now()) / 60000))
export function Boon({ h }) { const b = R.buffOn(h); return b ? <p className="boon"><b>{b.name}</b>: {fx(b.m)}, ещё {left(b)} мин.</p> : <p className="hint">Сейчас на вас нет городских усилений. Новое заменит старое.</p> }
export const buff = (name, m, min = 30) => { R.giveBuff(H(), name, m, min); commit(); toast(`${name}: ${fx(m)} на ${min} мин.`, 'good') }

// ─── Арена: распорядитель боёв ───
export function Pit({ h }) {
  const done = h.pit || 0, d = R.derive(h), low = h.hp < d.hp * .5
  return <Panel title="Распорядитель Громобой" onClose={close}><p>«Песчаная лестница! Семь бойцов, один чемпион. Проиграешь — встанешь и попробуешь снова. Здесь не грабят, здесь смотрят!»</p>
    <Bar v={h.hp} max={d.hp} kind="hp" label="Здоровье" />{low && <p className="hint warn">Вы ранены. Подлечитесь в таверне, прежде чем выходить на песок.</p>}
    <ol className="list pit">{PIT.map((p, i) => { const won = i < done, open = i <= done; return <li key={i} className={'item' + (won ? ' won' : open ? ' next' : ' shut')}><Mob kind={p.kind} size={44} /><div><b>{i + 1}. {open ? p.name : '???'}</b><small>{open ? p.say : 'Сначала победите того, кто выше'}</small>{open && <small>Уровень {Math.max(1, h.lvl + p.d)}{p.elite ? ', сильный боец' : ''}{won ? ', побеждён' : ''}</small>}</div><div className="acts">{open && <button className={won ? '' : 'cta'} onClick={() => pitFight(i)}>{won ? 'Реванш' : <>На песок <Gold n={pitPrize(h, i)} /></>}</button>}</div></li> })}</ol>
    <p className="hint">{done >= PIT.length ? `Вы чемпион Старого Бора. Побед на песке: ${h.pitWins || 0}.` : `Пройдено ступеней: ${done} из ${PIT.length}. Награда распорядителя платится за первую победу над каждым бойцом.`} Поединки с живыми игроками: подойдите к ним на арене.</p></Panel>
}

// ─── Пекарня «Тёплый каравай» ───
const BAKE = [['kalach', 'Медовый калач', 'Тёплый, липкий, с маком', { hp: 12 }, 1], ['cherry', 'Вишнёвый пирог', 'Рука не дрожит, глаз видит', { hit: 1 }, 1.2], ['rye', 'Ржаной каравай', 'Плотный, как кольчуга', { ac: 1 }, 1.2], ['cinna', 'Булка с корицей', 'Голова ясная, мысли быстрые', { mp: 10 }, 1], ['ginger', 'Пряник «Удача пекаря»', 'Монеты сами липнут к рукам', { gold: 15 }, 1.5], ['pie', 'Пирог «Три начинки»', 'Всего понемногу', { hp: 6, hit: 1, mp: 4 }, 2]]
export function Bakery({ h }) {
  const base = 6 + h.lvl * 3
  return <Panel title="Пекарня «Тёплый каравай»" onClose={close}><p>Пекарша Малуша вытирает муку о передник: «Свежее, из печи. Съешь сейчас, силы на полчаса».</p><button className="mg-open bake" onClick={() => set({ panel: { id: 'bake' } })}><b>Испечь самому</b><small>Вынуть каравай, пока корка золотая. Три золотых — сила на час</small></button><p className="purse"><Gold n={h.gold} /></p><Boon h={h} />
    <ul className="list">{BAKE.map(([id, n, t, m, k]) => { const c = Math.round(base * k); return <li key={id} className="item"><div><b>{n}</b><small>{t}. {fx(m)}</small></div><div className="acts"><button disabled={h.gold < c} onClick={() => pay(c) && buff(n, m)}><Gold n={c} /></button></div></li> })}</ul></Panel>
}

// ─── Баня «Берёзовый пар» ───
export function Banya({ h }) {
  const d = R.derive(h), c = 8 + h.lvl * 3, cold = h.banya === today()
  const steam = () => { if (!pay(c)) return; const q = H(); q.hp = d.hp; q.mp = d.mp; sfx('heal'); buff('Распаренный', { hp: 8 + h.lvl, evade: 1 }, 40) }
  const plunge = () => { const q = H(); q.mp = Math.max(q.mp, d.mp); q.banya = today(); sfx('heal'); commit(); toast('Бр-р! Голова ясная, мана полна', 'good') }
  return <Panel title="Баня «Берёзовый пар»" onClose={close}><p>Банщик Ерофей поддаёт пару: «Веник дубовый, березовый, можжевеловый. Хворь выгоняем, бодрость загоняем».</p><Bar v={h.hp} max={d.hp} kind="hp" label="Здоровье" /><Bar v={h.mp} max={d.mp} kind="mp" label="Мана" /><p className="purse"><Gold n={h.gold} /></p><Boon h={h} />
    <ul className="list"><li className="item"><div><b>Попариться с веником</b><small>Полностью лечит. Потом 40 минут: +{8 + h.lvl} здоровья и уклонение</small></div><div className="acts"><button disabled={h.gold < c} onClick={steam}><Gold n={c} /></button></div></li>
      <li className="item"><div><b>Нырнуть в ледяную купель</b><small>Бесплатно, раз в день. Мана до полной</small></div><div className="acts"><button disabled={cold} onClick={plunge}>{cold ? 'Завтра' : 'Нырнуть'}</button></div></li></ul></Panel>
}

// ─── Гадалка мадам Зарина: три карты раз в день ───
const OMENS = [['Сокол', 'Ваш удар найдёт цель', { hit: 2 }], ['Башня', 'Стены вокруг вас крепки', { ac: 2 }], ['Звезда', 'Удача ищет вас глазами', { crit: 1 }], ['Монета', 'Золото само идёт в руки', { gold: 25 }], ['Медведь', 'Сила в жилах', { str: 2, hp: 10 }], ['Сова', 'Видите то, что скрыто', { wis: 2, int: 2 }], ['Лиса', 'Вас не поймать', { dex: 2, evade: 1 }], ['Сердце', 'Вас любят даже враги', { cha: 2, hp: 14 }]]
export function Fate({ h }) {
  const used = h.fate?.d === today(), c = 10 + h.lvl * 2, [deck, setDeck] = useState(() => [...OMENS].sort(() => Math.random() - .5).slice(0, 3)), [pick, setPick] = useState(used ? h.fate.i : null), [paid, setPaid] = useState(used)
  const turn = i => { if (pick !== null || !paid) return; const o = deck[i]; setPick(i); H().fate = { d: today(), i, n: o[0] }; sfx('crit'); buff(`Карта «${o[0]}»`, o[2], 60) }
  return <Panel title="Шатёр мадам Зарины" onClose={close}><p>«Карты не врут, деточка. Врут люди, которые их тасуют. Я — не тасую».</p><Boon h={h} />
    {used && pick === null ? <p className="hint">Сегодня карты уже сказали своё: «{h.fate.n}». Приходите завтра.</p> : <>
      {!paid && <p><button className="cta" disabled={h.gold < c} onClick={() => pay(c) && setPaid(true)}>Позолотить ручку <Gold n={c} /></button></p>}
      <div className="cards3">{deck.map((o, i) => <button key={i} className={'fcard' + (pick === i ? ' open' : pick !== null ? ' dim' : '')} disabled={!paid || pick !== null} onClick={() => turn(i)} aria-label={pick === i ? o[0] : 'Карта рубашкой вверх'}>{pick === i ? <><b>{o[0]}</b><small>{o[1]}</small><small>{fx(o[2])}</small></> : <span>✦</span>}</button>)}</div>
      {paid && pick === null && <p className="hint">Выберите одну карту. Её сила будет с вами час.</p>}{pick !== null && <p className="hint">Сила карты с вами час. Следующий расклад завтра.</p>}</>}</Panel>
}

// ─── Обсерватория: поймать падающую звезду ───
export function Sky({ h }) {
  const done = h.sky === today(), [st, setSt] = useState(done ? 'done' : 'idle'), [tries, setTries] = useState(3), [comet, setComet] = useState(null), t = useRef(), stars = useRef(Array.from({ length: 46 }, () => [Math.random() * 100, Math.random() * 100, Math.random() < .2 ? 3 : 2, Math.random() * 3]))
  useEffect(() => () => clearTimeout(t.current), [])
  const fly = n => { if (n <= 0) { setSt('miss'); H().sky = today(); commit(); return } setComet(null); t.current = setTimeout(() => { setComet({ x: 10 + Math.random() * 70, y: 8 + Math.random() * 55, k: Math.random() }); t.current = setTimeout(() => { setTries(q => { fly(q - 1); return q - 1 }) }, 1100) }, 700 + Math.random() * 1600) }
  const start = () => { H().sky = today(); commit(); setSt('watch'); setTries(3); fly(3) }
  const catchIt = () => { if (!comet || st !== 'watch') return; clearTimeout(t.current); setComet(null); setSt('won'); const q = H(); q.sky = today(); const g = 20 + q.lvl * 8; q.gold += g; xp(30 + q.lvl * 14); sfx('crit'); buff('Под счастливой звездой', { crit: 1, hit: 1 }, 45); toast(`Звезда поймана! +${g} золота`, 'good') }
  return <Panel title="Обсерватория звездочёта Ильмара" onClose={close}><p>«Раз в ночь над городом падает звезда. Кто успеет её заметить, того она запомнит. Смотрите в окуляр и жмите, как только увидите».</p><Boon h={h} />
    <div className={'obsky' + (st === 'watch' ? ' live' : '')}>{stars.current.map(([x, y, s, d], i) => <i key={i} className="st" style={{ left: x + '%', top: y + '%', width: s, height: s, animationDelay: d + 's' }} />)}{comet && <button className="comet" style={{ left: comet.x + '%', top: comet.y + '%' }} onPointerDown={catchIt} aria-label="Падающая звезда" />}</div>
    {st === 'idle' && <p><button className="cta" onClick={start}>Прильнуть к окуляру</button></p>}
    {st === 'watch' && <p className="hint">Смотрите внимательно… Звёзд осталось: {tries}</p>}
    {st === 'won' && <p className="boon">Поймали! Ильмар записывает ваше имя в звёздную книгу.</p>}
    {st === 'miss' && <p className="hint">Звёзды упали мимо. Небо не обижается, приходите завтра.</p>}
    {st === 'done' && <p className="hint">Сегодняшняя звезда уже упала. Следующая будет завтра.</p>}</Panel>
}

// ─── Игорный дом «Счастливая кость»: кто выбросит больше на d20 ───
export function Dice({ h }) {
  const top = 30 + h.lvl * 20, bets = [...new Set([10, Math.round(top / 4), Math.round(top / 2), top])], [bet, setBet] = useState(bets[0]), [roll, setRoll] = useState(null), [spin, setSpin] = useState(false), [run, setRun] = useState(h.diceRun || { w: 0, l: 0 })
  const go = () => { if (spin || !pay(bet)) return; setSpin(true); let k = 0; const me = R.rnd(1, 20), him = R.rnd(1, 20), iv = setInterval(() => { setRoll({ me: R.rnd(1, 20), him: R.rnd(1, 20), live: 1 }); if (++k > 12) { clearInterval(iv); finish(me, him) } }, 70) }
  const finish = (me, him) => { const q = H(); let win = 0, say; if (me === 20 && him !== 20) { win = bet * 3; say = 'Двадцать! Яков роняет трубку. Ставка втрое!' } else if (me > him) { win = bet * 2; say = 'Ваша кость выше. Ставка вдвое!' } else if (me === him) { say = 'Равные кости. По правилам дома ничья — в пользу дома.' } else say = me === 1 ? 'Единица… Яков сочувственно кивает и забирает монеты.' : 'Кость Якова выше.'
    q.gold += win; const r = { w: run.w + (win > 0), l: run.l + !win }; q.diceRun = r; setRun(r); sfx(win ? 'coin' : 'miss'); commit(); setRoll({ me, him, say, win }); setSpin(false) }
  return <Panel title="Игорный дом «Счастливая кость»" onClose={close}><p>Кривой Яков катает кость между пальцами: «Правила простые. Бросаем по разу. У кого больше — тот прав. Двадцать платит втрое».</p><p className="purse"><Gold n={h.gold} /></p>
    <div className="dicebox"><div><small>Вы</small><b className={roll?.live ? 'spin' : roll && roll.me === 20 ? 'nat' : ''}>{roll ? roll.me : '?'}</b></div><span>против</span><div><small>Яков</small><b className={roll?.live ? 'spin' : ''}>{roll ? roll.him : '?'}</b></div></div>
    {roll?.say && <p className={roll.win ? 'boon' : 'hint'}>{roll.say}{roll.win ? ` +${roll.win}` : ''}</p>}
    <div className="bets" role="group" aria-label="Ставка">{bets.map(b => <button key={b} className={b === bet ? 'on' : ''} onClick={() => setBet(b)} disabled={spin}><Gold n={b} /></button>)}</div>
    <p><button className="cta" disabled={spin || h.gold < bet} onClick={go}>{spin ? 'Кости летят…' : 'Бросить кость'}</button></p><p className="hint">За столом: побед {run.w}, проигрышей {run.l}. Дом всегда немного богаче гостей.</p><button className="skybtn" onClick={() => set({ panel: { id: 'dicecraft' } })}><span><b>Мастер костей Фортунат</b><small>Соберёт вам кость на заказ: форма, камень, огонь, руны</small></span></button></Panel>
}

// ─── Дом-музей коллекционера Евсея ───
export const SHOW = [['wolf', 'Волчья витрина', [['wolffang', 3], ['wolfhide', 5]]], ['spider', 'Паучий угол', [['silk', 5], ['spidereye', 2]]], ['orc', 'Орочья стена', [['tusk', 4], ['iron', 4]]], ['bone', 'Костяной зал', [['bone', 6], ['ghoulclaw', 2]]], ['fire', 'Огненный шкаф', [['coal', 3], ['imphorn', 2], ['bead', 2]]], ['ice', 'Ледяная витрина', [['iceshard', 4], ['snowhide', 2]]], ['sea', 'Морской сундук', [['shell', 3], ['oldcoin', 2], ['pearl', 1]]], ['tsar', 'Царский стол', [['seal', 1], ['crest', 2], ['flagcloth', 2]]], ['dragon', 'Драконья реликвия', [['scale', 3], ['dragontear', 1]]]]
export function Museum({ h }) {
  const got = h.museum || [], [, upd] = useState(0)
  const give = (id, need) => { const q = H(); for (const [m, n] of need) if (L.count(q, m) < n) return; for (const [m, n] of need) L.add(q, m, -n); q.museum = [...(q.museum || []), id]; const n = need.reduce((a, [, k]) => a + k, 0), g = n * (12 + q.lvl * 3); q.gold += g; xp(n * (8 + q.lvl * 4)); q.pots.hp++; sfx('level'); commit(); toast(`Экспонат в витрине! +${g} золота и зелье`, 'good'); upd(x => x + 1) }
  const slain = Object.entries(h.slain || {}).sort((a, b) => b[1] - a[1]).slice(0, 6), all = Object.values(h.slain || {}).reduce((a, b) => a + b, 0)
  return <Panel title="Дом-музей Евсея Пыльного" onClose={close}><p>«Каждая вещь — это история. Принесите мне историю, и я заплачу за неё больше, чем любой лавочник. И повешу под стекло, с вашим именем!»</p>
    <h3>Заказы коллекционера</h3><ul className="list">{SHOW.map(([id, n, need]) => { const has = got.includes(id), ok = need.every(([m, k]) => L.count(h, m) >= k); return <li key={id} className={'item' + (has ? ' won' : '')}><div><b>{n}{has ? ' — в витрине' : ''}</b><small>{need.map(([m, k]) => `${L.MATS[m]?.name || m} ${Math.min(L.count(h, m), k)}/${k}`).join(', ')}</small></div><div className="acts">{!has && <button disabled={!ok} onClick={() => give(id, need)}>Отдать</button>}</div></li> })}</ul>
    <h3>Ваши трофеи</h3><p className="hint">Повержено врагов: {all}. Великих врагов: {(h.felled || []).length}. Дуэлей выиграно: {h.duels?.w || 0}. Ступеней арены: {h.pit || 0} из {PIT.length}. Экспонатов: {got.length} из {SHOW.length}.</p>
    {slain.length > 0 && <ul className="roster">{slain.map(([k, n]) => <li key={k}><span><Mob kind={k} size={28} /> {R.MOBS[k]?.name || k}</span><span>{n}</span></li>)}</ul>}</Panel>
}

// ─── Дом часовщика Тика: угадать код из четырёх рун ───
const RUNES = ['☼', '☾', '✦', '❖', '♆'], seed = s => { let x = 0; for (const c of s) x = (x * 31 + c.charCodeAt(0)) | 0; return () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff }
export function Clock({ h }) {
  const day = today(), code = (() => { const r = seed(day + h.name); return [0, 1, 2, 3].map(() => Math.floor(r() * 5)) })(), saved = h.clock?.d === day ? h.clock : { d: day, tries: [], won: 0 }
  const [cur, setCur] = useState([0, 0, 0, 0]), [st, setSt] = useState(saved), max = 8, over = st.won || st.tries.length >= max
  const score = g => { let a = 0, b = 0; const c1 = [], g1 = []; g.forEach((v, i) => { if (v === code[i]) a++; else { c1.push(code[i]); g1.push(v) } }); for (const v of g1) { const k = c1.indexOf(v); if (k >= 0) { b++; c1.splice(k, 1) } } return [a, b] }
  const tryIt = () => { if (over) return; const [a, b] = score(cur), s2 = { ...st, tries: [...st.tries, [cur, a, b]] }; if (a === 4) { s2.won = 1; prize() } else sfx(a ? 'key' : 'miss'); setSt(s2); H().clock = s2; commit() }
  const prize = () => { const q = H(), g = 60 + q.lvl * 25, it = R.makeItem(q.lvl + 1, R.rnd(2, 3), R.lootBase(q.cls)), got = { title: 'Сундук часовщика открыт!', xp: 40 + q.lvl * 20, gold: g, items: [] }; q.gold += g; if (q.inv.length < R.BAG) { q.inv.push(it); got.items.push(it) } else { q.gold += R.sellPrice(it); got.full = true } const up = R.gainXp(q, got.xp); if (up) got.level = q.lvl; sfx('level'); commit(); setTimeout(() => { set({ panel: null, loot: got }) }, 900) }
  return <Panel title="Дом часовщика Тика" onClose={close}><p>«Мой сундук открывается кодом из четырёх рун. Код меняется каждую полночь. Зелёная лампа — руна на своём месте. Жёлтая — руна есть, но стоит не там. Восемь попыток, и не трогайте маятник!»</p>
    <div className="dials">{cur.map((v, i) => <div key={i} className="dial"><button disabled={over} onClick={() => setCur(c => c.map((x, j) => j === i ? (x + 4) % 5 : x))} aria-label="Предыдущая руна">▲</button><b>{RUNES[v]}</b><button disabled={over} onClick={() => setCur(c => c.map((x, j) => j === i ? (x + 1) % 5 : x))} aria-label="Следующая руна">▼</button></div>)}</div>
    <p><button className="cta" disabled={over} onClick={tryIt}>Повернуть ключ ({max - st.tries.length})</button></p>
    <ol className="tries">{st.tries.map(([g, a, b], i) => <li key={i}><span>{g.map(v => RUNES[v]).join(' ')}</span><span>{Array.from({ length: a }, (_, k) => <i key={'a' + k} className="lamp g" />)}{Array.from({ length: b }, (_, k) => <i key={'b' + k} className="lamp y" />)}{!a && !b && <small>пусто</small>}</span></li>)}</ol>
    {st.won ? <p className="boon">Щёлк! Сундук открыт. Новый код будет завтра.</p> : st.tries.length >= max ? <p className="hint">Маятник замер. Код был: {code.map(v => RUNES[v]).join(' ')}. Завтра новый.</p> : null}</Panel>
}

// ─── Комната героя в Саду: кровать, дневник, зеркало, сундук ───
const DIARY = ['«Весна. Мама сшила одеяло из старых плащей. Каждая заплатка — чей-то поход».', '«Ходил к межевому камню за воротами. Там стёрто имя и написано: Уйду ненадолго. Вернусь королём. Кто так пишет на камнях?»', '«Царь Ереван проезжал по улице. Смотрел мимо всех, будто кого-то искал».', '«Завтра пойду смотреть, что за полем. Только до опушки. Честно».']
export function HomeBed({ h }) {
  const d = R.derive(h), wait = Math.max(0, (h.bedT || 0) - Date.now()), full = h.hp >= d.hp && h.mp >= d.mp, sleep = () => { const q = H(); q.hp = d.hp; q.mp = d.mp; q.bedT = Date.now() + 15 * 60000; sfx('heal'); commit(); toast('Вы выспались дома. За окном всё ещё Старый Бор', 'good'); close() }
  return <Panel title="Ваша кровать" onClose={close}><p>Матрас набит соломой, зато своей. Здесь вы просыпаетесь каждый раз.</p><Bar v={h.hp} max={d.hp} kind="hp" label="Здоровье" /><Bar v={h.mp} max={d.mp} kind="mp" label="Мана" /><p><button className="cta" disabled={!!wait || full} onClick={sleep}>{full ? 'Вы полны сил' : wait ? `Сон не идёт, ещё ${Math.ceil(wait / 60000)} мин.` : 'Поспать'}</button></p><p className="hint">Дома лечат бесплатно, но уснуть получается раз в четверть часа.</p></Panel>
}
export function Wake({ h }) {
  const p = use(s => s.panel), d = R.derive(h), [, upd] = useState(0), now = Date.now(), k = p?.d
  if (k === 'bed') { const wait = Math.max(0, (h.bedT || 0) - now), full = h.hp >= d.hp && h.mp >= d.mp
    const sleep = () => { const q = H(); q.hp = d.hp; q.mp = d.mp; q.bedT = Date.now() + 15 * 60000; sfx('heal'); commit(); toast('Вы выспались в своей кровати. Сад за окном шептал до утра', 'good'); close() }
    return <Panel title="Ваша кровать" onClose={close}><p>Лоскутное одеяло пахнет домом. Подушка ещё помнит, как вы на ней проснулись. За окном светится то, чего в Старом Бору не было.</p><Bar v={h.hp} max={d.hp} kind="hp" label="Здоровье" /><Bar v={h.mp} max={d.mp} kind="mp" label="Мана" /><p><button className="cta" disabled={!!wait || full} onClick={sleep}>{full ? 'Вы полны сил' : wait ? `Сон не идёт, ещё ${Math.ceil(wait / 60000)} мин.` : 'Поспать'}</button></p><p className="hint">Свой дом лечит бесплатно, но уснуть получается раз в четверть часа.</p></Panel> }
  if (k === 'diary') return <Panel title="Ваш дневник" onClose={close}><p className="hint">Ваш почерк. Чернила выцвели, как будто прошли годы.</p>{DIARY.map((t, i) => <p key={i} className="lookt">{t}</p>)}<p className="lookt" style={{ color: 'var(--verd)' }}>Последняя страница исписана чужой рукой, мелко, будто чешуёй: «Ты здесь уже был. Сорок один раз. В этот раз дойди до конца».</p></Panel>
  if (k === 'mirror') { const used = h.mirror === today(), look = () => { H().mirror = today(); buff('Знакомое лицо', { wis: 1, hit: 1 }, 30); upd(x => x + 1) }
    return <Panel title="Зеркало" onClose={close}><p>Из зеркала на вас смотрит ваше лицо. Чуть старше, чем вы помните. На миг зрачки вытягиваются в щёлки, как у змеи, и снова становятся круглыми.</p><Boon h={h} />{used ? <p className="hint">Сегодня вы уже смотрели себе в глаза. Хватит.</p> : <p><button className="cta" onClick={look}>Не отводить взгляд</button></p>}</Panel> }
  if (k === 'chest') { const done = h.homeChest, open = () => { const q = H(); if (q.homeChest) return; q.homeChest = 1; const g = 40 + q.lvl * 10; q.gold += g; q.pots.hp += 3; q.pots.mp += 2; sfx('level'); commit(); toast(`В сундуке ваши запасы: ${g} золота, 3 зелья здоровья и 2 маны`, 'good'); upd(x => x + 1) }
    return <Chest h={h} gift={!done && <div className="errand"><div><b>На дне ваша старая заначка</b><small>Золото и зелья, спрятанные от мамы</small></div><button className="cta" onClick={open}>Забрать</button></div>} /> }
  return null
}

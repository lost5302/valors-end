// Истории с выбором: расспросы, поворот, варианты, дополнительные шаги
import assert from 'node:assert/strict'
import * as TL from '../src/game/tales.js'
import { S } from '../src/store.js'
const H = () => ({ name: 'Тест', lvl: 6, gold: 0, tales: {}, intro: 9 })
const run = (h, id) => { const t = TL.byId[id]; for (;;) { const q = TL.step(h, t); if (!q) break; for (let i = 0; i < q.n; i++) TL.bump(h, q.ev, q.ev.startsWith('find:') ? 'k' + i : q.ev.startsWith('ask:') ? q.ev.slice(4) : undefined) } }
// все истории первого острова: у каждого шага есть цель, у расспросов есть ответ, у выбора есть спасибо
for (const id of ['day', 'hundred', 'mill', 'honey', 'mail', 'wolf', 'lamps', 'web', 'shroom', 'banner']) {
  const t = TL.byId[id]; assert.ok(t, id)
  for (const q of t.steps) { assert.ok(q.goal, id); if (q.ev.startsWith('ask:')) assert.ok(q.say, id + ' ' + q.ev) }
  for (const o of t.pick || []) { assert.ok(o.k && o.t && o.q && o.thanks && o.after, id + ' ' + o.k); for (const q of o.more || []) assert.ok(q.goal) }
  for (const o of t.pick || [{}]) {
    const h = H(); h.tales.wolf = { done: 1, c: 'spare' }; h.tales.mill = { done: 1, c: 'go' }; if (id === 'wolf' || id === 'mill') delete h.tales[id]
    assert.equal(TL.state(h, id), 'new'); TL.start(h, id); run(h, id); assert.equal(TL.state(h, id), 'full', id)
    if (t.pick) { assert.ok(TL.deciding(h, id)); assert.equal(TL.finish(h, id), null); assert.ok(TL.lines(h, t)[0].length > 20); const r = TL.choose(h, id, o.k); assert.ok(r, id + o.k); if (r.more) { assert.equal(TL.state(h, id), 'on'); run(h, id); assert.equal(TL.state(h, id), 'full'); assert.ok(!TL.deciding(h, id)); const f = TL.finish(h, id); assert.ok(f.thanks.length > 20) } else assert.ok(r.thanks.length > 20, id) }
    else assert.ok(TL.finish(h, id).thanks)
    assert.equal(TL.state(h, id), 'done'); assert.equal(TL.chose(h, id), o.k); assert.ok(TL.lines(h, t).length)
  }
}
// у каждой истории свой id: иначе две истории делят одну запись
{ const ids = TL.TALES.map(t => t.id); assert.equal(new Set(ids).size, ids.length, ids.filter((x, i) => ids.indexOf(x) !== i).join()) }
// расспрос: ответ даёт только тот, кого надо спросить, и только на своём шаге
{ const h = H(); TL.start(h, 'day'); assert.ok(TL.clue(h, 'borin')); assert.equal(TL.clue(h, 'g1'), null); TL.bump(h, 'ask:borin', 'borin'); assert.ok(TL.clue(h, 'g1')); assert.equal(TL.clue(h, 'borin'), null) }
// день открывается после обучения
{ const h = H(); h.intro = 3; assert.equal(TL.state(h, 'day'), 'lock'); h.intro = 9; assert.equal(TL.state(h, 'day'), 'new'); delete h.intro; assert.equal(TL.state(h, 'day'), 'new') }
// старик в городе даёт «Вычеркнутый день», на поле — свою историю
S.loc = 'town'; assert.equal(TL.byWho.starik.id, 'day'); S.loc = 'field'; assert.equal(TL.byWho.starik.id, 'madman'); S.loc = 'in_tavern'; assert.equal(TL.byWho.starik.id, 'day'); S.loc = 'town'
// последствия: Грум помнит мельника и волков
{ const h = H(); h.tales.mill = { done: 1, c: 'go' }; h.tales.wolf = { done: 1, c: 'spare' }; TL.start(h, 'banner'); run(h, 'banner'); assert.match(TL.lines(h, TL.byId.banner)[0], /волки/); TL.choose(h, 'banner', 'talk'); run(h, 'banner'); assert.match(TL.finish(h, 'banner').thanks, /Добрав/) }
// старая запись без выбора продолжает работать
{ const h = H(); h.tales.mill = { i: 1, k: 0, seen: [] }; assert.equal(TL.state(h, 'mill'), 'on'); h.tales.web = { done: 1 }; assert.ok(TL.lines(h, TL.byId.web).length) }
console.log('Истории с выбором: ок, вариантов', ['day', 'mill', 'honey', 'mail', 'wolf', 'lamps', 'web', 'shroom', 'banner'].reduce((a, id) => a + (TL.byId[id].pick?.length || 1), 0))

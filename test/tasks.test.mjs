// Книжка заданий: у каждого дела есть лицо, порядок и закрепки
import assert from 'node:assert'
import * as TL from '../src/game/tales.js'
import * as TK from '../src/game/tasks.js'
const hero = tales => ({ lvl: 16, tales, board: { did: { to: 0, x: [] }, on: [], list: [] } }), on = id => [id, { i: 0, k: 0, seen: [] }]
for (const t of TL.TALES) for (let i = 0; i <= t.steps.length; i++) { const x = TK.list(hero({ [t.id]: { i, k: 0, seen: [] } }), 'town')[0]; assert(x.face, t.id + ' без лица'); assert(x.goal && x.name, t.id); assert(TK.LAND[x.land] && TK.LAND[x.home], t.id + ' край ' + x.land) }
const h = hero(Object.fromEntries(['mill', 'day', 'p_nail'].map(on)))
assert.equal(TK.list(h, 'town')[0].id, 't:day'); assert.equal(TK.list(h, 'forest')[0].id, 't:mill'); assert.equal(TK.list(h, 'port')[0].id, 't:p_nail')
TK.pin(h, 't:mill'); assert.equal(TK.list(h, 'town')[0].id, 't:mill'); TK.pin(h, 't:day'); TK.pin(h, 't:p_nail'); assert.deepEqual(h.pins, ['t:p_nail', 't:day']); TK.pin(h, 't:day'); assert.deepEqual(h.pins, ['t:p_nail'])
assert.equal(TK.hop('town', 'sea'), 'forest'); assert.equal(TK.hop('garden', 'port'), 'field'); assert.equal(TK.hop('forest', 'sea'), 'port')
assert.equal(TK.done(hero({ mill: { done: 1 } }))[0].name, TL.byId.mill.name)
console.log('Книжка заданий: ок')

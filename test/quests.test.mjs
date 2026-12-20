// Доска заданий: листовки у всех одни, выполняет каждый сам. Выполнил — у себя больше не увидишь, а у друга и новичка осталось
import assert from 'node:assert'
import * as Q from '../src/game/quests.js'
import { newHero } from '../src/game/rules.js'
const M = 60e3, T0 = Q.EVERY * 2e6, me = newHero('Павло', 'human', 'warrior'), pal = newHero('Друг', 'elf', 'mage'); Q.tickBoard(me, T0); Q.tickBoard(pal, T0)
const sig = h => h.board.list.map(s => [s.no, s.id, s.n].join()).sort().join(' '); assert.equal(me.board.list.length, 4); assert.equal(sig(me), sig(pal), 'доска у друзей одинаковая')
assert(!Q.tickBoard(me, T0 + 5 * M)) // до срока ничего не меняется
const s = me.board.list[0], g = me.gold; assert(Q.take(me, s.u)); assert(!Q.claim(me, s.u)); s.k = s.n; assert(Q.claim(me, s.u)); assert.equal(me.gold, g + s.gold); assert(!Q.claim(me, s.u)); assert(Q.isDone(me.board, s.no))
const friend = pal.board.list.find(x => x.no === s.no); assert(friend && !Q.isDone(pal.board, s.no), 'у друга задание осталось'); for (let i = 1; i < 60; i++) { Q.tickBoard(me, T0 + i * 10 * M); Q.tickBoard(pal, T0 + i * 10 * M); assert(!me.board.list.some(x => x.no === s.no), 'выполненное не вернулось'); assert(pal.board.list.some(x => x.no === s.no)) }
assert(Q.take(pal, friend.u)); const f2 = pal.board.list.find(x => x.no === s.no); f2.k = f2.n; assert(Q.claim(pal, f2.u)) // и друг может его закрыть
const late = newHero('Новичок', 'orc', 'rogue'); Q.tickBoard(late, T0 + 9e5 * M); assert(late.board.list.some(x => x.no === s.no), 'новичок начинает с тех же листовок')
// старая доска: взятые задания и прогресс сохраняются
const old = newHero('С', 'human', 'priest'); old.board = { list: [{ u: 'z', id: 'wolf', n: 4, k: 2, on: true, gold: 5, xp: 5, t: 0, tilt: 0, skin: 0 }, { u: 'y', id: 'slime', n: 3, k: 0, on: false, gold: 5, xp: 5, t: 0, tilt: 0, skin: 0 }], hist: [], last: {}, done: 3, next: 0 }; Q.tickBoard(old, T0); const w = old.board.list.find(x => x.on); assert(w.id === 'wolf' && w.k === 2 && w.n === 4 && old.board.done === 3)
// долгая игра: доска не пустеет, повторов на ней нет, все виды встречаются
const h = newHero('Д', 'dwarf', 'warrior'), seen = new Set(); for (let i = 0; i < 700; i++) { h.lvl = 1 + (i / 40 | 0); Q.tickBoard(h, T0 + i * 10 * M); assert(h.board.list.length <= Q.SLOTS && h.board.list.length > 0); assert.equal(new Set(h.board.list.map(x => x.id)).size, h.board.list.length); h.board.list.forEach(x => { seen.add(x.id); assert(x.n >= 1 && x.gold > 0 && x.xp > 0) }); const u = h.board.list.find(x => !x.on); if (i % 2 === 0 && u && Q.take(h, u.u)) { u.k = u.n; Q.claim(h, u.u) } } assert.equal(seen.size, Q.POOL.length); assert(h.board.did.x.length < 80, 'память о выполненном не растёт')
const b = newHero('x', 'elf', 'mage'); Q.tickBoard(b, T0); b.board.list = [{ u: 't', id: 'talk', n: 3, k: 0, on: true, gold: 1, xp: 1 }]; Q.bump(b, 'talk', 1, 'a'); Q.bump(b, 'talk', 1, 'a'); Q.bump(b, 'talk', 1, 'b'); assert.equal(b.board.list[0].k, 2)
console.log(`Доска: ${Q.POOL.length} видов заданий, у друзей одинаковая, каждый выполняет сам`)

import assert from 'node:assert'
import { makeDialogue } from '../src/game/dialogue.js'
import { STORIES, CASES, MOOD } from '../src/game/stories.js'
import { TOWNSFOLK, STANDING, INSIDE } from '../src/game/talk.js'
const all = [...TOWNSFOLK, ...STANDING, ...Object.values(INSIDE).flat()]
for (const p of all) { assert(CASES[p.id] && MOOD[p.id], p.id); for (const [i, c] of STORIES[p.id].entries()) assert.equal(c.length, 6, p.id + i) }
let mem = null; const store = { get: () => mem && JSON.parse(mem), set: m => { mem = JSON.stringify(m) } }
let D = makeDialogue(store); const seen = new Set(), by = {}; let fail = 0, dup = 0
const h = { name: 'Павло', bosses: 0, deaths: 0, lvl: 1, kills: 0, clan: null }
for (let i = 0; i < 4000; i++) {
  if (i % 500 === 499) D = makeDialogue(store) // как после перезагрузки страницы
  if (i % 40 === 0) { h.kills++; if (i % 200 === 0) h.lvl++; if (i % 900 === 0) h.bosses++ }
  const a = all[Math.random() * all.length | 0], b = all.filter(x => x !== a)[Math.random() * (all.length - 1) | 0], c = D.compose(a, b, h, i % 4 === 0)
  if (!c) { fail++; continue } const t = c.lines.map(l => l[1]).join('|'); if (seen.has(t)) dup++; seen.add(t); by[c.kind] = (by[c.kind] || 0) + 1
  assert(c.lines.length >= 2 && c.lines.every(l => typeof l[1] === 'string' && l[1].length > 1 && l[1].length < 130), JSON.stringify(c.lines)); assert(!/undefined|NaN|\{b\}|\[object/.test(t), t)
  if (process.argv[2] && i < +process.argv[2]) { console.log(`\n[${c.kind}] ${a.n} и ${b.n}`); for (const [w, s] of c.lines) console.log(`  ${w === 2 ? '(третий)' : w ? b.n : a.n}: ${s}`) }
  c.finish()
}
assert.equal(dup, 0); console.log(`4000 разговоров подряд: повторов ${dup}, не собралось ${fail}. Виды:`, JSON.stringify(by), 'память', (mem.length / 1024 | 0) + ' КБ')

// Музыка: такты сходятся по длине, мелодия дружит с аккордами, каждому месту и бою нашлась своя тема
import assert from 'node:assert/strict'
import * as M from '../src/music/score.js'
import * as Y from '../src/music/synth.js'
let rep = []
for (const k of M.KEYS) {
  const t = M.TRACKS[k]; for (const f of new Set(t.form.toUpperCase())) { const cs = t.ch[f].split(' '), bs = t.mel[f].split('|'); assert.equal(cs.length, bs.length, `${k} ${f}: тактов ${bs.length}, аккордов ${cs.length}`)
    let ok = 0, all = 0; bs.forEach((b, i) => { const ns = M.parse(t.sc, b), sum = ns.reduce((s, n) => s + n.l, 0); assert.equal(sum, t.m, `${k} ${f}${i + 1}: «${b.trim()}» длится ${sum}, а такт ${t.m}`); const c = M.chord(t.sc, cs[i].split('-')[0]).map(x => ((x % 12) + 12) % 12); for (const n of ns) if (n.n !== null && (n.at === 0 || n.l >= 3)) { all++; if (c.includes(((n.n % 12) + 12) % 12)) ok++ } })
    const p = all ? ok / all : 1; rep.push([k + f, Math.round(p * 100)]); assert.ok(p >= .68, `${k} ${f}: в аккорд попадает только ${Math.round(p * 100)}% опорных нот`) }
  for (const l of t.lay) { assert.ok(Y.INST.includes(l.i) || Y.DRUMS.includes(l.i), k + ' ' + l.i); if (l.pat && l.k !== 'arp') assert.equal(l.pat.length, t.m, `${k} ${l.i} рисунок`); if (l.k === 'arp') assert.equal(t.m % l.pat.length, 0, `${k} ${l.i} перебор ${l.pat}`) }
  for (let b = 0; b < M.length(t); b++) { const e = M.bar(t, b, 2); assert.ok(e.length > 0 && e.length < 60, `${k} такт ${b}: нот ${e.length}`); for (const n of e) assert.ok(n.n >= 24 && n.n <= 100 && n.d > 0, `${k} ${n.i} ${n.n}`) }
}
console.log('опорные ноты в аккорде, хуже всех:', rep.sort((a, b) => a[1] - b[1]).slice(0, 8).join(' '))
console.log('Музыка: ок, тем', M.KEYS.length)
// все записанные ноты живые: ни пустоты, ни NaN (одна такая нота глушит весь звук), и у каждой темы посчитана громкость
import { GAIN } from '../src/music/gains.js'
import * as K from '../src/music/pick.js'
{ const seen = new Set(); let sec = 0; for (const k of M.KEYS) { assert.ok(GAIN[k] > .2 && GAIN[k] < 3, k); for (let b = 0; b < M.length(M.TRACKS[k]); b++) for (const e of M.bar(M.TRACKS[k], b, 2)) seen.add(e.i + '|' + Y.base(e.i, e.n)) }
  for (const s of seen) { const [n, b] = s.split('|'), a = Y.sample(n, +b); let m = 0; for (const x of a) { if (!Number.isFinite(x)) assert.fail('битая нота ' + s); m = Math.max(m, Math.abs(x)) } assert.ok(m > .02 && m <= 1, s + ' ' + m); sec += a.length / Y.SR; Y.forget() } console.log('записанных нот', seen.size, 'секунд', Math.round(sec)) }
// у каждого места и боя есть тема, и темы не пропадают без дела
{ const used = new Set(['title', 'story', 'dead', 'fish', 'stars', 'arena', 'deep0', 'deep1', 'deep2', 'deep3', 'deep4']); const loc = ['town', 'forest', 'field', 'garden', 'port', 'sea_deck', ...['mayak', 'market', 'horn', 'grave', 'reef', 's1', 's5', 'abyss'].map(i => 'isle_' + i), 'dungeon', 'vil_x', 'in_wake', 'in_home', 'in_tavern', 'in_guild', 'in_smith', 'in_alchemy', 'in_craft', 'in_arena', ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => 'in_a' + i), ...['mill', 'hunt', 'sut', 'chap'].map(i => 'in_l_' + i), ...['tree', 'blade', 'scale', 'oils', 'guild'].map(i => 'in_g_' + i), ...['tavern', 'sail', 'forge', 'maps', 'customs', 'lost', 'smoke'].map(i => 'in_p_' + i)]
  for (const l of loc) for (const night of [false, true]) for (const zone of [undefined, 'wolf', 'cv_a', 'nest', 'hulks', 'grave']) for (const theme of l === 'dungeon' ? ['crypt', 'nest', 'forge', 'ice', 'temple', 'fungal', 'castle', 'mine', 'clock', 'dragon'] : ['']) { const k = K.ambient({ loc: l, night, zone, theme }); assert.ok(M.TRACKS[k], l + ' ' + k); used.add(k); for (const [kind, boss, snake] of [['wolf'], ['kingbone', 1], ['ssaera', 1, 1], ['dragon', 1], ['drownking', 1], ['baron', 1], ['cobra', 0, 1], ['drowned']]) { const f = K.battle({ loc: l, kind, boss, snake, theme }); assert.ok(M.TRACKS[f], f); used.add(f) } } for (const p of ['river', 'sail', 'storm', 'fight', 'night']) used.add(K.voyage(p)); assert.deepEqual(M.KEYS.filter(k => !used.has(k)), []) }
console.log('Музыка: у каждого места своя')

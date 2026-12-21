// Мини-боссы поля: свой вид врага, облик, движения и добыча берутся по образцу похожего врага
import { MOBS } from './rules.js'
import { LOOT } from './loot.js'
import { MOVES } from './moves.js'
import { addCreature } from './voxel.js'
import { MINIBOSSES } from './sidequests.js'
const LB = { houndking: 'alpha', smuggler: 'ataman', charred: 'ataman', dreameater: 'elflord', belladonna: 'elflord', ravenmother: 'countess', spearghost: 'captain', quartermaster: 'captain', undertaker: 'countess', millwife: 'countess', headless: 'captain', rockgnawer: 'foreman', tollman: 'captain' }
for (const [k, b] of Object.entries(MINIBOSSES)) {
  MOBS[k] = { ...b.mob }; MOVES[k] = MOVES[b.base] || MOVES.knight; addCreature(k, b.look)
  const l = LOOT[LB[k]] || LOOT[b.base]; if (l) LOOT[k] = { ...l, p: Math.max(l.p || 12, 40) }
}
export const ready = true

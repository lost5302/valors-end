// Особые ходы больших змей: укус, хвост, ядовитый дождь, взгляд, удушье кольцами и сброс кожи на половине здоровья.
// Движок спрашивает план перед ходом врага и рассказывает, что из этого вышло.
import { sfx, buzz } from '../sfx.js'
import { G, E } from './engine.js'
import * as R from './rules.js'
import { parseFx } from './moves.js'
import { S } from '../store.js'
import { seaPlan, seaPhase } from '../sea/bosses.js'
const BIG = k => k === 'ssaera' || k === 'oldskin'
const PLAN = {
  tail: { title: 'удар хвостом', mv: c => ['ana_tail', `arc ${c} x2.1`, 'rocks #14383c #8a7e60 x1.2', `ring ${c} @.1 x2`], hit: st => { st.chill = Math.max(st.chill || 0, 1); return 'Земля уходит из-под ног' } },
  rain: { title: 'ядовитый дождь', mv: () => ['ana_rain', 'rain #8be05a #c8ff9a #f0ffc0 x1.6', 'cloud #8be05a #c8ff9a #3f7a2c @.1 x1.4'], hit: st => { st.poison = 4; return 'Яд прожигает плащ' } },
}
// что сделает змея в этот ход
export function plan(m, st, co) {
  if (!BIG(m.kind)) return co ? null : seaPlan(m, st); const t = st.turn || 0, c = m.kind === 'oldskin' ? '#f0e8d0' : m.shed ? '#ffd04a' : '#3ff0d8'; if (st.heavy) return m.kind === 'ssaera' ? { id: 'coil', title: 'удушье', hit: q => { q.coil = 2; return 'Кольца сомкнулись! Обороняйтесь, чтобы вырваться' } } : null
  if (t % 3 !== 1) return null; const l = m.kind === 'oldskin' ? ['tail', 'rain'] : ['gaze', 'tail', 'rain'], id = l[((t / 3) | 0) % l.length]; if (id === 'gaze') return { id }; void co; return { id, ...PLAN[id], mv: PLAN[id].mv(c) }
}
// взгляд вместо удара: кто атакует в свой следующий ход, окаменеет
export async function gaze(m) { const st = G.bs; st.gaze = 1; if (!S.battle?.co) { st.turn = (st.turn || 0) + 1; if (st.turn % 3 === 2) st.heavy = 1 } E.bset({ st: { ...st }, say: 'Ссаэра смотрит вам в глаза. Ударите сейчас и окаменеете! Закройтесь или выпейте зелье' }); const a = m.rig.play('ana_gaze'); sfx('warp'); buzz('heavy'); await a.hit; for (const f of ['ring #e8fff4 x1.6', 'ring #3ff0d8 @.1 x2.2']) E.fx().play({ ...parseFx(f), x: G.bh[0], z: G.bh[1], dx: 0, dz: 1, ang: 0 }); await a.done }
// после действия героя: взгляд и кольца. true — герой окаменел и пропускает ход
export async function acted(a, r) {
  const st = G.bs; let stone = false; if (st.gaze) { st.gaze = 0; if (a.mult) { stone = true; E.hero().flash('#c8d4cc'); E.fx().play({ ...parseFx('spikes #a8b4b0 #e8f8f0 #6a7a74 x1.1'), x: G.bh[0], z: G.bh[1], dx: 0, dz: 1, ang: 0 }); E.pop(G.bh, 'окаменели', 'crit'); sfx('hurt'); E.shake(.5); E.bset({ st: { ...st }, say: 'Вы встретились с ней взглядом. Камень сковал вас на ход' }); await E.wait(700) } else { E.pop(G.bh, 'не смотрите!', 'heal'); E.bset({ st: { ...st }, say: 'Вы отвели глаза. Взгляд скользнул мимо' }); await E.wait(350) } }
  if (st.coil > 0) { if (a.id === 'guard' && r.ok) { st.coil = 0; E.pop(G.bh, 'вырвались!', 'heal'); sfx('heal'); E.bset({ st: { ...st }, say: 'Вы упёрлись локтями и выскользнули из колец' }); await E.wait(350) } else if (a.mult && r.ok) { st.coil--; E.bset({ st: { ...st }, say: st.coil ? 'Удар! Кольца ослабли' : 'Удар! Кольца разжались' }); await E.wait(300) } } return stone
}
// кольца душат в начале хода героя
export async function squeeze() { const st = G.bs, h = G.hero; if (!(st.coil > 0) || h.hp <= 1) return; const n = Math.max(2, Math.round(R.derive(h).hp * .07)); h.hp = Math.max(1, h.hp - n); G.hurt = true; E.hero().flash('#3ff0d8'); E.hero().play('hit'); E.pop(G.bh, '−' + n, 'burn'); E.shake(.25); sfx('hurt'); E.bset({ st: { ...st }, say: `Кольца сжимаются: ${n} урона. Обороняйтесь, чтобы вырваться` }); await E.wait(380) }
// половина здоровья: змея сбрасывает кожу
export async function shed(m) {
  const mob = m.st; if (await seaPhase(m)) return; if (m.kind !== 'ssaera' || m.shed || !mob || mob.hp <= 0 || mob.hp > mob.max * .5) return; m.shed = 1; const p = m.g.position, st = G.bs; E.bset({ say: 'Чешуя трескается от головы до хвоста…' }); E.shake(1); sfx('door'); buzz('heavy'); const a = m.rig.play('ana_shed'); await a.hit; m.rig.gold?.(1); m.rig.flash('#fff0b0'); E.shake(1.1); sfx('crit')
  for (const f of ['petals #c8d0a0 #f0f8c8 #8a9a6a x2.4', 'pillar #ffd04a #fff6d0 #ffffff x2', 'ring #ffe08a x2.6', 'ring #ffffff @.15 x3']) E.fx().play({ ...parseFx(f), x: p.x, z: p.z, dx: 0, dz: 1, ang: 0 }); G.W.emit?.(p.x, 1.6, p.z, ['#ffd04a', '#fff6d0', '#c8d0a0'], 90, { v: 5, up: 4, g: 2, size: .18, life: 1.4, spread: 1.4 })
  for (const k of ['burn', 'venom', 'bleed', 'slow', 'weak', 'mark', 'sunder', 'stun']) st[k] = 0; st.heavy = 0; mob.hit += 1; mob.k *= 1.06; if (!S.battle?.co) mob.hp = Math.min(mob.max, Math.round(mob.hp + mob.max * .08)); await a.done; E.pop([p.x, p.z], 'новая кожа', 'heal'); E.bset({ mob: { ...mob }, st: { ...st }, say: 'Ссаэра сбросила кожу! Раны исчезли, она стала быстрее' }); await E.wait(700)
}

// в группе взгляд падает сразу на всех
export const wide = (m, rd) => BIG(m.kind) && plan(m, { turn: rd }, 1)?.id === 'gaze'

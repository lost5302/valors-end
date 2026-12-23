// Жизнь города: горожане ходят по улицам, ищут собеседника, гуляют вдвоём, заходят в дома и замечают игрока.
import { heroRig, prop, voxMat } from './voxel.js'
import { greet } from './talk.js'
import { makeDialogue } from './dialogue.js'
const rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), pick = a => a[Math.floor(Math.random() * a.length)]
const KEY = 'ashbones:talk'
// память разговоров переживает перезагрузку страницы
export const Talk = makeDialogue({ get() { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } }, set(m) { try { localStorage.setItem(KEY, JSON.stringify(m)) } catch { } } })
// Перекрёстки города и связи между ними
export const NODES = [[.7, -12], [0, -7], [-4.3, -3.9], [4.3, -3.9], [-9, -3.9], [9, -3.9], [-12, -4], [12, -4], [-4.7, .8], [4.7, .8], [-3.6, 4.7], [3.6, 4.7], [-4.5, 9.1], [4.5, 9.1], [-13, 9], [13, 9], [0, 9.7], [0, 5], [0, 16], [0, 25], [-11.5, 25], [11.5, 25], [2.3, 35], [-11.5, 35], [11.5, 35], [0, 47], [-7.6, 47.8], [7, 47.4], [-2.3, 35]]
export const EDGES = [[0, 1], [1, 2], [1, 3], [2, 4], [4, 6], [3, 5], [5, 7], [2, 8], [8, 10], [3, 9], [9, 11], [10, 12], [11, 13], [12, 14], [13, 15], [12, 16], [13, 16], [10, 17], [11, 17], [17, 16], [16, 18], [18, 19], [19, 20], [19, 21], [19, 22], [22, 24], [19, 28], [28, 23], [28, 25], [22, 25], [25, 26], [25, 27]]
const CITY_DOORS = { 6: [-12, -5.6], 7: [12, -5.6], 14: [-13, 7.5], 15: [13, 7.5] }

// Чем занят каждый житель: действие, предмет [что, на чём, место, поворот], особое место
const T3 = (x, y, z) => [x, y, z]
export const JOBS = {
  marta: { carry: 'tray', hold: [['tray', 'torso', T3(0, .42, .62)]] }, osip: { do: 'lamp', tool: [['pole', 'aR', 0, 2.5]], at: 'lamp' }, gunda: { do: 'hammer', tool: [['hammer', 'aR', 0, 1.5]], fx: ['#ffd26a', '#c9c2cc'] }, lir: { do: 'lute', hold: [['lute', 'torso', T3(.05, .28, .36), [0, 0, -1.05]]], fx: ['#e27fb0', '#7fd0ff', '#ffd26a'] },
  brom: { carry: 'carry', do: 'carry', hold: [['barrel', 'torso', T3(-.04, 1.5, 0)]] }, agata: { do: 'magic', tool: [['orb', 'torso', T3(0, .62, .72)]], fx: ['#e27fb0', '#f7b8d8'] }, timka: { do: 'hop' }, zoya: { do: 'hop' }, prokop: { do: 'fish', tool: [['rod', 'aR', 0, 1.15]], at: 'water' }, vesna: { do: 'sew', tool: [['needle', 'torso', T3(0, .34, .5)]] },
  kuzma: { do: 'write', tool: [['book', 'torso', T3(-.05, .36, .48), [.5, 0, 0]], ['quill', 'aR', 0, 1.2]] }, holger: { do: 'train', tool: [['pick', 'aR', 0, 1.2]], fx: ['#e8e4d8'] }, una: { do: 'wave', hold: [['bag', 'torso', T3(-.5, -.1, .05)]] }, fekla: { do: 'sew', hold: [['needle', 'torso', T3(0, .34, .5)]] }, ratmir: { do: 'train', tool: [['pick', 'aR', 0, 1.2]] }, aksinya: { do: 'write', hold: [['book', 'torso', T3(-.05, .36, .48), [.5, 0, 0]], ['quill', 'aR', 0, 1.2]], fixed: 1 }, miron: { do: 'shake', tool: [['flask', 'aR', 0, 1.7]], fx: ['#8be08f', '#c8ffc8'] },
  g1: { do: 'guard', hold: [['spear', 'aR', 0, .35]] }, g2: { do: 'guard', hold: [['spear', 'aR', 0, .35]] }, iva: { do: 'sew', hold: [['tray', 'torso', T3(0, .3, .6)]] }, gor: { do: 'juggle', juggle: 1 },
  malusha: { do: 'wipe', tool: [['rag', 'aR', 0, 1.1]] }, ponchik: { do: 'stir', fixed: 1 }, ermolai: { do: 'drink', sit: 1, hold: [['cup', 'aR', 0, 1.1]] }, erofey: { do: 'sweep', hold: [['broom', 'aR', 0, .5]] }, sila: { do: 'drink', sit: 1, hold: [['cup', 'aR', 0, 1.1]] }, nyura: { do: 'drink', sit: 1, hold: [['cup', 'aR', 0, 1.1]] }, zarina: { do: 'magic', sit: 1, fx: ['#b08af0', '#e0b0ff'] }, prohor: { do: 'think' }, ilmar: { do: 'think' }, lunya: { do: 'write', sit: 1, hold: [['book', 'torso', T3(-.05, .36, .48), [.5, 0, 0]], ['quill', 'aR', 0, 1.2]] }, yakov: { do: 'shake', hold: [['cup', 'aR', 0, 1.1]] }, fortun: { do: 'cross', sit: 1 }, pika: { do: 'think', sit: 1, hold: [['cards', 'aL', 0, 1.1]] }, senka: { do: 'drink', sit: 1, hold: [['cup', 'aR', 0, 1.1]] }, evsey: { do: 'write', hold: [['book', 'torso', T3(-.05, .36, .48), [.5, 0, 0]], ['quill', 'aR', 0, 1.2]], fixed: 1 }, sonya: { do: 'hop' }, tik: { do: 'write', sit: 1, hold: [['book', 'torso', T3(-.05, .36, .48), [.5, 0, 0]], ['quill', 'aR', 0, 1.2]] }, gorn: { do: 'hammer', hold: [['hammer', 'aR', 0, 1.5]], fx: ['#ffd26a', '#ff8a2e', '#fff'], fixed: 1 }, bran: { do: 'think' }, yasna: { do: 'stir', hold: [['ladle', 'aR', 0, 1.2]], fx: ['#7fe0a8', '#c8ffd8'], fixed: 1 }, vedana: { do: 'write', sit: 1, hold: [['book', 'torso', T3(-.05, .36, .48), [.5, 0, 0]], ['quill', 'aR', 0, 1.2]] }, ogneya: { do: 'magic', fx: ['#ff8a3a', '#ffd26a'] }, tur: { do: 'train', tool: [['spear', 'aR', 0, 1.2]] }, lada: { do: 'sew', sit: 1, hold: [['needle', 'torso', T3(0, .34, .5)]] }, stepan: { do: 'stir', hold: [['ladle', 'aR', 0, 1.2]] }, borin: { do: 'wipe', tool: [['rag', 'aR', 0, 1.1], ['cup', 'aL', 0, .9]] }, ryk: { do: 'drink', sit: 1, hold: [['cup', 'aR', 0, 1.1]] }, ella: { do: 'sing', fx: ['#e27fb0', '#ffd26a'] }, oleg: { do: 'drink', sit: 1, hold: [['cup', 'aR', 0, 1.1]] }, nix: { do: 'cross', sit: 1 }, mira: { do: 'wipe', tool: [['cup', 'aR', 0, 1.1]] }, puzyr: { do: 'drink', sit: 1, hold: [['cup', 'aR', 0, 1.1]] }, veles: { do: 'cross', sit: 1 }, tia: { do: 'drink', sit: 1, hold: [['cup', 'aR', 0, 1.1]] }, bugai: { do: 'drink', hold: [['cup', 'aR', 0, 1.1]] }, lans: { do: 'drink', sit: 1, hold: [['cup', 'aR', 0, 1.1]] }, harda: { do: 'cross', hold: [['hammer', 'aR', 0, 1.6]] }, pip: { do: 'anvil', hold: [['hammer', 'aR', 0, 1.5]], fx: ['#ffd26a', '#ff8a2e', '#fff'], fixed: 1 },
  zhdan: { do: 'think', hold: [['bag', 'torso', T3(-.5, -.1, .05)]] }, grusha: { do: 'hop' }, som: { do: 'fish', fixed: 1, hold: [['rod', 'aR', 0, 1.15]] }, ruta: { do: 'magic', fx: ['#ffd26a', '#f0c860'] }, yara: { do: 'guard', hold: [['spear', 'aR', 0, .35]] }, tikhon: { do: 'sweep', hold: [['broom', 'aR', 0, .5]] }, mirel: {}, shnyr: { do: 'stir', hold: [['ladle', 'aR', 0, 1.2]], fx: ['#7fe0c8', '#c8ffe8'], fixed: 1 }, grum: { do: 'cross' },
  lukerya: { do: 'dig', hold: [['bag', 'torso', T3(-.5, -.1, .05)]] }, pankrat: { do: 'think', hold: [['pole', 'aR', 0, .35]] }, mitro: { do: 'juggle', juggle: 1, hold: [['bag', 'torso', T3(0, .1, -.5)]] },
  dozor: { do: 'guard', hold: [['spear', 'aR', 0, .35]] }, otton: { do: 'write', hold: [['book', 'torso', T3(-.05, .36, .48), [.5, 0, 0]], ['quill', 'aR', 0, 1.2]], fixed: 1 }, filka: { do: 'cross' }, veya: { do: 'shake', hold: [['flask', 'aR', 0, 1.7]], fx: ['#ff8a9a', '#ffd0d8'] }, grishka: { do: 'hop' }, stesha: { do: 'stir', hold: [['ladle', 'aR', 0, 1.2]], fx: ['#f0d9a0', '#ffffff'], fixed: 1 }, ignat: { do: 'dig' }, roland: { do: 'guard', hold: [['shield', 'aL', 0, 1.1]] }, gavrila: { do: 'think', hold: [['cards', 'aL', 0, 1.1]] }, jean: { do: 'think', hold: [['cards', 'aL', 0, 1.1]] }, kseniya: { do: 'cross' }, torbik: { do: 'think', hold: [['pick', 'aR', 0, 1.2]] }, rada: { do: 'sing', fx: ['#ffb04a', '#ffe08a'] }, pantelei: { do: 'wave', hold: [['bag', 'torso', T3(-.5, -.1, .05)]] }, starik: { do: 'magic', fx: ['#e0b44c', '#ffffff'] }, timofei: { hold: [['crutch', 'aR', 0, .35]] },
  h_north: { do: 'guard', hold: [['flag', 'aR', 0, .25]] }, h_drake: { do: 'guard', hold: [['flag', 'aR', 0, .25]] }, h_crown: { do: 'guard', hold: [['flag', 'aR', 0, .25]] }, matrena: { do: 'stir', hold: [['ladle', 'aR', 0, 1.2]], fx: ['#8fe8ff', '#ffffff'], fixed: 1 }, bard: { do: 'lute', hold: [['lute', 'torso', T3(.05, .28, .36), [0, 0, -1.05]]], fx: ['#e27fb0', '#7fd0ff', '#ffd26a'] }, librarian: { do: 'write', hold: [['book', 'torso', T3(-.05, .36, .48), [.5, 0, 0]]] }, yegor: { do: 'think' }, sprocket: { do: 'hammer', hold: [['hammer', 'aR', 0, 1.5]], fx: ['#ffe08a', '#8affd0'] }, zhmykh: { do: 'juggle', juggle: 1 }, defector: { do: 'cough' },
  selen: { do: 'shake', hold: [['flask', 'aR', 0, 1.7]], fx: ['#8be08f', '#7fd0ff'] }, fedot: { do: 'cough' }, savva: { do: 'write', hold: [['book', 'torso', T3(-.05, .36, .48), [.5, 0, 0]], ['quill', 'aR', 0, 1.2]], fixed: 1 }, dara: { do: 'think' }, krug: { do: 'drink', sit: 1, hold: [['cup', 'aR', 0, 1.1]] },
}
const LAMPS = [[-5.6, -5.8], [5.6, -5.8], [-5.8, 5.8], [5.8, 5.8], [-2.4, -13.2], [2.4, -13.2]], PERIOD = { hammer: .667, anvil: .714, lute: .5, magic: .35, shake: .4, sing: .55, train: 1.33 }
const toYaw = d => [0, Math.PI, Math.PI / 2, -Math.PI / 2][d]
function equip(rig, job) {
  const put = list => (list || []).map(([name, j, at, rot]) => { const m = prop(name); m.castShadow = true; if (j === 'torso') { m.position.set(...at); if (rot) m.rotation.set(...rot); rig.j.torso.add(m); return m } return rig.hold(m, j, rot ?? 1.1) })
  rig.tools = put(job.tool); put(job.hold); if (job.juggle) rig.balls = [0, 1, 2].map(() => { const m = prop('turnip'); rig.j.torso.add(m); return m }); if (job.sit) rig.seat = true; rig.carry = job.carry
}

// призраки полупрозрачны и чуть светятся
const ghostMat = (() => { let m; return () => { if (m) return m; m = voxMat(.75); m.transparent = true; m.opacity = .55; return m } })()
export function haunt(g) { g.traverse(o => { if (o.isMesh && o.material?.vertexColors) { o.material = ghostMat(); o.castShadow = false } }) }
export function makeFolk(W, walkers, standers, net = { NODES, EDGES, DOORS: CITY_DOORS }) {
  const { NODES, EDGES, DOORS } = net, hail = net.greet || greet, heard = [], chat = net.chats && (() => { const o = net.chats.map((_, i) => i).filter(i => !heard.includes(i)); if (!o.length) return null; const i = pick(o); heard.push(i); if (heard.length > net.chats.length - 4) heard.shift(); return { lines: net.chats[i].map((t, k) => [k % 2, t]), finish() { } } }), next = i => EDGES.flatMap(([a, b]) => a === i ? [b] : b === i ? [a] : [])
  const all = [], convs = []
  const add = (p, x, z, o = {}) => { const job = JOBS[p.id] || {}, rig = heroRig(p.race, p.cls || 'folk', { ...p.look, nowep: 1 }), g = rig.g; equip(rig, job); if (p.look.ghost || p.ghost) haunt(g); W.add(g, x, 0, z); rig.yaw = rig.yawT = toYaw(o.dir ?? 0); const f = { p, g, rig, job, busy: 0, tick: 0, pos: g.position, dir: o.dir ?? 0, wait: rnd(0, 4), cool: rnd(.5, 5), greetT: rnd(0, 6), bark: rnd(8, 40), hop: 0, tone: 0, say: '', sayT: 0, step: 0, sp: p.look.kid ? 2.5 : rnd(1.25, 1.75), ...o }; all.push(f); return f }
  walkers.forEach((p, i) => { const n = net.start ? net.start[i] : (i * 5 + 3) % NODES.length; add(p, NODES[n][0] + rnd(-.4, .4), NODES[n][1] + rnd(-.4, .4), { node: n }) })
  standers.forEach(s => add(s.p, s.x, s.z, { stand: true, dir: s.dir || 0, home: s.dir || 0, spot: s.spot }))
  const say = (f, t, tone = 0) => { f.say = t; f.tone = tone; f.sayT = 1.8 + t.length * .052; if (/[!]/.test(t)) f.hop = .42 }
  const face = (f, q) => { const dx = q.x - f.pos.x, dz = q.z - f.pos.z; const a = Math.atan2(dx, dz); f.dir = Math.abs(dx) > Math.abs(dz) * .8 ? (dx > 0 ? 2 : 3) : dz > 0 ? 0 : 1; if (f.job.fixed || f.job.sit) { let d = a - toYaw(f.home); d = Math.atan2(Math.sin(d), Math.cos(d)); f.rig.gaze = Math.max(-1.1, Math.min(1.1, d)) } else f.rig.face(a) }
  const choose = f => {
    if (DOORS[f.node] && Math.random() < .55 && !f.justOut) { f.to = DOORS[f.node]; f.enter = true; return }
    f.justOut = false; let o = next(f.node).filter(n => n !== f.prev); if (!o.length) o = next(f.node)
    // чаще всего идут туда, где есть с кем поговорить
    const pal = Math.random() < .5 && f.cool < 4 && all.filter(q => q !== f && !q.conv && !q.hidden && q.cool < 4).sort((p, q) => dist(p.pos, f.pos) - dist(q.pos, f.pos))[0], near = n => Math.hypot(NODES[n][0] - pal.pos.x, NODES[n][1] - pal.pos.z)
    const n = pal ? o.sort((p, q) => near(p) - near(q))[0] : pick(o); f.prev = f.node; f.node = n; f.to = [NODES[n][0] + rnd(-.45, .45), NODES[n][1] + rnd(-.45, .45)]
  }
  const nearest = f => NODES.reduce((m, n, i) => Math.hypot(n[0] - f.pos.x, n[1] - f.pos.z) < Math.hypot(NODES[m][0] - f.pos.x, NODES[m][1] - f.pos.z) ? i : m, 0)
  // прогулка вдвоём: один ведёт по улицам, второй держится рядом
  const stroll = (f, dt) => {
    const { a, b } = f.conv, step = (x, z, sp) => { const dx = x - f.pos.x, dz = z - f.pos.z, l = Math.hypot(dx, dz); if (l < .08) return false; const s = Math.min(l, sp * dt), nx = f.pos.x + dx / l * s, nz = f.pos.z + dz / l * s; if (W.blocked(nx, nz, .25)) return false; f.pos.x = nx; f.pos.z = nz; f.rig.face(Math.atan2(dx, dz)); f.dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 2 : 3) : dz > 0 ? 0 : 1; return true }
    if (f === a) { if (!f.to) { const o = next(f.node).filter(n => n !== f.prev), n = pick(o.length ? o : next(f.node)); f.prev = f.node; f.node = n; f.to = [...NODES[n]] } if (dist(a.pos, b.pos) > 2.4) return false; if (!step(...f.to, 1.05)) { if (Math.hypot(f.to[0] - f.pos.x, f.to[1] - f.pos.z) > .2) f.node = nearest(f); f.to = null } return true }
    const side = a.dir < 2 ? [1.15, 0] : [0, 1.05], s = (a.dir < 2 ? b.pos.x < a.pos.x : b.pos.z < a.pos.z) ? -1 : 1; return dist(a.pos, b.pos) > 1.25 || !!a.to ? step(a.pos.x + side[0] * s, a.pos.z + side[1] * s, 1.7) : false
  }
  // дошёл до места: поработать, постоять или идти дальше
  const arrive = f => {
    const J = f.job; f.busy = 0; let spot = null; if (J.at === 'water') spot = Math.hypot(f.pos.x, f.pos.z) < 5.6 && [0, 0]; else if (J.at === 'lamp') spot = LAMPS.find(l => Math.hypot(l[0] - f.pos.x, l[1] - f.pos.z) < 2.6)
    if (J.do && J.do !== 'carry' && (J.at ? spot : Math.random() < .6)) { f.busy = f.wait = J.at ? rnd(7, 13) : f.p.look.kid ? rnd(1.5, 3) : rnd(4, 9); if (spot) f.rig.face(Math.atan2(spot[0] - f.pos.x, spot[1] - f.pos.z)); else if (Math.random() < .6) f.rig.face(rnd(-1, 1)) } else f.wait = Math.random() < .4 ? rnd(.6, 2.5) : .05
  }
  const F = {
    all, convs, partner: null, say,
    near(h) { let b = null, d = 1.9; for (const f of all) { if (f.hidden) continue; const q = dist(f.pos, h) - (f.spot ? .4 : 0); if (q < d) { d = q; b = f } } return b },
    update(dt, h, hero) {
      for (const f of all) {
        f.cool -= dt; f.greetT -= dt; f.bark -= dt; if (f.say && (f.sayT -= dt) <= 0) f.say = ''
        if (f.hidden) { if ((f.hidden -= dt) <= 0) { f.hidden = 0; f.g.visible = true; f.justOut = true; f.to = [...NODES[f.node]]; f.wait = 0 } continue }
        const d = dist(f.pos, h); let moving = false
        if (F.partner === f) face(f, h)
        else if (f.conv) { /* ведёт беседу */ }
        else {
          if (hero && d < 2.4 && f.greetT <= 0) { f.greetT = rnd(28, 55); if (!f.say) { face(f, h); f.wait = Math.max(f.wait, 3.2); say(f, hail(hero, f.p.says)) } }
          else if (f.bark <= 0) { f.bark = rnd(35, 90); const t = !f.say && d < 13 && !all.some(q => q.say && dist(q.pos, f.pos) < 5) && (net.chats ? pick(f.p.says) : Talk.bark(f.p)); if (t) say(f, t) }
          if (f.stand) { if (d > 3.2 && !f.say) { f.dir = f.home; f.rig.dir(f.home); f.rig.gaze = 0 } } else if (f.wait > 0) { f.wait -= dt; if (f.wait <= 0 && !f.to) choose(f) }
          else if (!f.to) choose(f)
          else {
            const dx = f.to[0] - f.pos.x, dz = f.to[1] - f.pos.z, l = Math.hypot(dx, dz)
            if (l < .12) { f.to = null; if (f.enter) { f.enter = false; f.hidden = rnd(6, 18); f.g.visible = false; f.say = '' } else arrive(f) }
            else if (hero && d < .95 && dx * (h.x - f.pos.x) + dz * (h.z - f.pos.z) > 0) f.wait = .6
            else { const s = Math.min(l, f.sp * dt); f.pos.x += (dx / l) * s; f.pos.z += (dz / l) * s; f.rig.face(Math.atan2(dx, dz)); moving = true }
          }
        }
        if (f.conv?.walk) moving = stroll(f, dt)
        const g = f.rig; f.g.visible = d < 26 && (hero || d > 3.4); if (!f.g.visible) continue
        f.busy -= dt; const work = f.stand ? !!f.job.do : f.busy > 0 && !f.conv && F.partner !== f && !moving && f.wait > 0; g.task = work ? f.job.do : null; for (const m of g.tools) m.visible = work
        if (f.hop > 0) { if (f.hop > .4 && !g.act && !g.seat && !f.job.carry) g.talk = Math.max(g.talk || 0, .5); f.hop -= dt } if (f.say && f.sayT > .4) g.talk = .25; g.listen = !!f.conv && !f.say
        g.update(dt, moving ? (f.conv?.walk ? 1.2 : f.sp * 1.15) : 0); if (g.gaze) g.j.head.rotation.y += (g.gaze - g.j.head.rotation.y) * .5
        if (g.balls) g.balls.forEach((m, i) => { const k = (g.t * 1.1 + i / 3) % 1, s = (Math.floor(g.t * 1.1 + i / 3) + i) % 2 ? 1 : -1; m.position.set(s * (k - .5) * .7, .5 + Math.sin(k * Math.PI) * 1.15, .55); m.rotation.x = g.t * 6; m.visible = work })
        // искры от молота, ноты от лютни, пузырьки от зелья
        if (work && f.job.fx && d < 13 && W.emit) { const T = PERIOD[f.job.do] || .5, k = Math.floor(g.t / T + (f.job.do === 'hammer' ? .4 : .32)); if (k !== f.tick) { f.tick = k; const hit = f.job.do === 'hammer' || f.job.do === 'anvil', y = hit ? (f.job.do === 'anvil' ? .95 : .12) : 1.5, a = g.yaw; W.emit(f.pos.x + Math.sin(a) * .75, y, f.pos.z + Math.cos(a) * .75, f.job.fx, hit ? 7 : 1, hit ? { v: 1.6, up: 2.2, size: .06, life: .45 } : { v: .25, up: .9, g: -.4, size: .11, life: 1.3 }) } }
      }
      // двое рядом и оба свободны: завязывается разговор
      if (convs.length < (W.inside ? 2 : 5)) for (let i = 0; i < all.length; i++) {
        const a = all[i], free = q => !q.conv && !q.hidden && !q.enter && F.partner !== q; if (!free(a) || a.cool > 0) continue
        const b = all.filter((q, j) => j !== i && free(q) && q.cool <= 0 && dist(a.pos, q.pos) < (a.stand && q.stand ? 6 : 2.8)).sort((p, q) => dist(p.pos, a.pos) - dist(q.pos, a.pos))[0]; if (!b) continue
        const [x, y] = Math.random() < .5 ? [a, b] : [b, a], near = dist(a.pos, h) < 10, d = chat ? chat() : Talk.compose(x.p, y.p, hero, near); if (!d) { a.cool = 5; continue }
        const c = { a: x, b: y, d, i: -1, t: .35, walk: !x.stand && !y.stand && Math.random() < .4 }; a.conv = b.conv = c; a.say = b.say = ''; if (c.walk) { x.to = null; x.wait = 0 } convs.push(c); break
      }
      for (let k = convs.length - 1; k >= 0; k--) {
        const c = convs[k], { a, b } = c, stop = () => { for (const f of [a, b]) { f.conv = null; f.cool = W.inside ? rnd(2, 6) : rnd(5, 14); f.wait = f.stand ? 0 : rnd(.3, 1.4); if (c.walk) { f.to = null; f.node = nearest(f) } } convs.splice(k, 1) }
        if (F.partner === a || F.partner === b) { a.say = b.say = ''; stop(); continue }
        if (!c.walk) {
          face(a, b.pos); face(b, a.pos)
          const gap = dist(a.pos, b.pos); if (gap < 1.4) for (const [f, q] of [[a, b], [b, a]]) if (!f.stand) { const s = (f.pos.x === q.pos.x ? (f === a ? 1 : -1) : f.pos.x > q.pos.x ? 1 : -1) * dt * 1.2, nx = f.pos.x + s; if (!W.blocked(nx, f.pos.z, .3)) f.pos.x = nx; else if (!W.blocked(f.pos.x, f.pos.z + Math.abs(s), .3)) f.pos.z += Math.abs(s) }
        }
        if ((c.t -= dt) > 0) continue
        const L = c.d.lines[++c.i]; if (!L) { c.d.finish(); stop(); continue }
        let f = L[0] === 1 ? b : a
        if (L[0] === 2) { // вмешивается прохожий, если он рядом
          f = all.filter(q => q !== a && q !== b && !q.conv && !q.hidden && !q.enter && dist(q.pos, a.pos) < 6).sort((p, q) => dist(p.pos, a.pos) - dist(q.pos, a.pos))[0]; if (!f) { c.t = 0; continue }
          face(f, a.pos); f.wait = Math.max(f.wait, 3)
        }
        a.say = b.say = ''; say(f, L[1], L[0]); c.t = f.sayT + .3
      }
    },
  }
  return F
}

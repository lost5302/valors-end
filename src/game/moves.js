// Чем и как бьёт каждый враг. a — обычный удар, c — критический, d — как уклоняется, x — как погибает.
import { SIG } from './relics.js'
import { SNAKE_MOVES } from './serpents.js'
import { kindOf } from './arms.js'
// Первое слово — движение модели (voxel.js), дальше эффекты (fx.js): «имя цвета @задержка xразмер».
const M = (a, c, d, x = 'die') => ({ a, c, d, x })
export const MOVES = {
  // Лес
  slime: M(['slap', 'splash #4fb97c #9fe8b8 x.6'], ['crush', 'splash #4fb97c #9fe8b8 #d8ffe4 x1.3', 'ring #9fe8b8'], ['flat'], 'melt'),
  bigslime: M(['crush', 'splash #3f9fa0 #8fe0e0', 'ring #8fe0e0'], ['engulf', 'splash #3f9fa0 #8fe0e0 #e0ffff x1.8', 'bubble #8fe0e0 @.15 x1.2'], ['flat'], 'melt'),
  goblin: M(['stab', 'cut #fff3c0 x.7'], ['ambush', 'cut #ffe08a x.8', 'cut #ff9a6a @.14 x.9', 'cut #ff5a4a @.28 x1.1'], ['duck', 'backflip']),
  wolf: M(['bite', 'bite #ffffff #e8dfd0'], ['pounce', 'claw #ffffff #ffb0a0', 'claw #ffffff #ff6a5a @.26 m'], ['hopback'], 'fall'),
  alpha: M(['bite', 'bite #ffffff #bfe0ff x1.2'], ['pounce', 'claw #e8f8ff #8fd0ff x1.4', 'claw #ffffff #5ab0ff @.26 m x1.5', 'ring #bfe0ff @.26'], ['hopback'], 'fall'),
  spider: M(['fangs', 'bite #f0d0e0 #c65a8a x.8'], ['webshot', 'web #f4f0ff x1', 'bite #ff9ac0 #c65a8a @.3'], ['skitter'], 'flip'),
  spinner: M(['leap', 'bite #ffffff #d8c0f0 x1.1', 'ring #d8c0f0'], ['webshot', 'web #ffffff x1.6', 'web #d8c0f0 @.14 x1.2', 'cut #ff5a7a @.34 x1.2'], ['skitter'], 'flip'),
  orc: M(['chop', 'arc #ffe9c0'], ['leapchop', 'arc #ffb070 x1.4', 'ring #d8a070 x1.2', 'rocks #7a5a44 #a07a5a'], ['sidestep', 'lean']),
  orcbow: M(['bow'], ['volley', 'cut #ffe08a @.1 x.7', 'cut #ffe08a @.24 x.7'], ['roll', 'sidestep']),
  orcsham: M(['cast'], ['summon', 'pillar #ff7a2e #ffd65a #fff0b0', 'ring #ff8a2e'], ['sidestep', 'blink']),
  warlord: M(['chop', 'arc #ffd98a x1.3'], ['spin', 'arc #ffe9a0 x1.7', 'arc #ff8a5a @.16 m x1.8', 'ring #ff9a5a @.2 x1.6', 'rocks #5a4034 #8a6248 @.2'], ['sidestep', 'lean'], 'kneel'),
  dummy: M(['slap'], ['slap'], ['sway'], 'sway'),
  // Склеп
  skeleton: M(['slash', 'arc #e8e0d0'], ['doubleslash', 'arc #ffffff x1.2', 'arc #bfe0ff @.02 m x1.3', 'spikes #e8dfc4 #cfc3a0 x.9'], ['lean', 'sidestep'], 'crumble'),
  archer: M(['bow'], ['volley', 'rain #bfe8ff #7fd0ff', 'cut #bfe8ff @.12 x.7'], ['roll', 'lean'], 'crumble'),
  ghoul: M(['claws', 'claw #d8ffe0 #86a598 x.8'], ['grab', 'bite #d8ffe0 #8a2f2f x1.2', 'drain #c8203a #ff6a6a @.1'], ['duck', 'sidestep']),
  bat: M(['dive', 'bite #ffffff #d0a0c0 x.6'], ['swirl', 'swarm #3a2436 #6b4560 #ffcf4a', 'claw #ffd0e8 #c05a8a @.2 x.8'], ['flyup'], 'drop'),
  kingbone: M(['chop', 'arc #ffe9a0 x1.4'], ['spin', 'arc #fff0b0 x1.9', 'spikes #f0e8d0 #cfc3a0 #e0b44c x1.6', 'ring #ffe08a x1.6'], ['lean'], 'crumble'),
  // Паучье логово
  weaver: M(['leap', 'bite #e0c8ff #b06ae0 x.9'], ['webshot', 'web #e8d8ff x1.2', 'bolt #b06ae0 #f0d8ff @.2'], ['skitter'], 'flip'),
  venom: M(['fangs', 'splash #b8ff5a #7fd03a x.5'], ['webshot', 'cloud #b8ff5a #7fd03a #5a8a2c', 'splash #b8ff5a #e8ffb0 x.9'], ['skitter'], 'flip'),
  grub: M(['slap', 'bite #f4ecd2 #b8a070 x.7'], ['curl', 'ring #d9cfae x1.2', 'rocks #c7ba92 #8a7f5a'], ['flat'], 'melt'),
  cocoon: M(['headbutt', 'ring #e8e0d0 x.6'], ['puff', 'swarm #b8ff5a #3a4a2c #7fa83a', 'web #f4f0ff @.1'], ['lean', 'duck'], 'crumble'),
  broodqueen: M(['fangs', 'bite #ffd0e0 #e2607f x1.5'], ['leap', 'web #ffe0f0 x2', 'swarm #e2607f #5a1f44 #b8ff5a @.1 x1.3', 'ring #e2607f x1.7'], ['skitter'], 'flip'),
  // Пепельная кузня
  imp: M(['thrust', 'cut #ffb04a x.8'], ['ambush', 'cut #ffe08a x.8', 'cut #ff8a2e @.14', 'pillar #ff7a2e #ffd65a @.3 x.6'], ['backflip', 'duck']),
  ember: M(['burst'], ['orbit', 'rain #ff8a2e #ffd65a #fff0b0 x1.2', 'ring #ff7a2e @.2'], ['phase'], 'fizzle'),
  hound: M(['bite', 'bite #ffd08a #ff7a2e'], ['pounce', 'claw #ffe9a0 #ff7a2e x1.1', 'claw #fff0b0 #ff5a2e @.26 m x1.2', 'pillar #ff7a2e #ffd65a @.3 x.6'], ['hopback'], 'fall'),
  cultist: M(['cast'], ['summon', 'drain #ffb04a #ff6a3a', 'bolt #ff8a2e #ffe9a0', 'ring #772d3a @.1'], ['blink', 'sidestep']),
  ashlord: M(['chop', 'arc #ff9a4a x1.4'], ['slam', 'pillar #ff5a1e #ff9a3a #ffe08a x1.5', 'ring #ff7a2e x2', 'rocks #3a2226 #ff8a2e'], ['lean'], 'kneel'),
  // Ледяные чертоги
  frostbone: M(['slash', 'arc #cfefff'], ['slam', 'spikes #bfeaff #8fd0f0 #ffffff', 'ring #bfeaff'], ['lean', 'sidestep'], 'crumble'),
  frostwolf: M(['bite', 'bite #ffffff #8fd0f0'], ['pounce', 'claw #ffffff #8fd8f5 x1.1', 'claw #ffffff #5ad0ff @.26 m', 'spikes #d8f4ff #8fd0f0 @.3 x.7'], ['hopback'], 'fall'),
  shard: M(['burst'], ['orbit', 'rain #e8fbff #8fd8f5 #5ab8e8 x1.1', 'spikes #d8f4ff #8fd0f0 @.2 x.8'], ['phase'], 'fizzle'),
  snowman: M(['slam', 'ring #ffffff x.9'], ['summon', 'boulder #ffffff #dfeaf2', 'ring #ffffff @.22 x1.4'], ['lean', 'duck'], 'melt'),
  frostgiant: M(['chop', 'arc #d8f4ff x1.5'], ['slam', 'spikes #e8fbff #8fd0f0 #5ab8e8 x1.9', 'ring #d8f6ff x2', 'rocks #8fb8d4 #ffffff'], ['lean'], 'kneel'),
  // Затопленный храм
  drowned: M(['thrust', 'cut #bff0e8'], ['grab', 'bubble #9fe0f0', 'drain #62d3b0 #bff0e8 @.15'], ['sidestep', 'duck']),
  crab: M(['pinch', 'bite #ffd0b8 #d0583c x.8'], ['spincrab', 'arc #ffb090 x1.1', 'cut #ffe0c8 @.1', 'cut #ff8a6a @.22 m'], ['skitter'], 'flip'),
  medusa: M(['zap'], ['discharge', 'bolt #bfe8ff #ffffff', 'bolt #7fb8f0 #ffffff @.14', 'ring #bfe8ff'], ['flyup'], 'melt'),
  deepslime: M(['slap', 'splash #3f86c0 #9fd0ff x.6'], ['crush', 'wave #3f86c0 #7fc0f0 #e8fbff', 'ring #9fd0ff'], ['flat'], 'melt'),
  abyss: M(['thrust', 'cut #bff0e8 x1.4'], ['summon', 'tentacles #3f7a86 #62d3b0 x1.4', 'wave #1f6a80 #62d3b0 #e8fffa @.1 x1.3'], ['sidestep'], 'kneel'),
  // Грибные пещеры
  sporeling: M(['headbutt', 'cloud #e8c8a0 #c0483c x.5'], ['puff', 'cloud #ff9a8a #f3e8d0 #c0483c x1.2', 'ring #ffb0a0'], ['duck', 'sidestep']),
  snapper: M(['chomp', 'bite #f4ecd2 #c94870'], ['whip', 'arc #8fc05a x1.2', 'bite #fff0d0 #e2305a @.22 x1.7'], ['sway'], 'melt'),
  moldslime: M(['slap', 'splash #a68ad0 #d8c8f0 x.6'], ['crush', 'cloud #a68ad0 #d8c8f0 #6a4a9a', 'splash #a68ad0 #f0e8ff'], ['flat'], 'melt'),
  shaman: M(['cast'], ['summon', 'bolt #c8ff5a #ffffff', 'bolt #9fe05a #f0ffc0 @.12', 'cloud #9fe05a #5f8a3a @.1 x.7'], ['blink', 'duck']),
  // Поле битвы
  bandit: M(['slash', 'cut #ffe9c0'], ['ambush', 'cut #ffe08a x.8', 'cut #ff9a6a @.14 x.9', 'cut #ff5a4a @.28 x1.1'], ['sidestep', 'duck']), crossbow: M(['bow'], ['volley', 'cut #ffe08a @.1 x.7', 'cut #ffe08a @.24 x.7'], ['roll', 'lean']),
  ataman: M(['chop', 'arc #ffd98a x1.2'], ['leapchop', 'arc #ff9a5a x1.5', 'ring #d8a070 x1.5', 'rocks #7a5a44 #a07a5a'], ['sidestep', 'lean'], 'kneel'),
  darkelf: M(['stab', 'cut #d8b0ff', 'splash #8be05a #c8ff9a x.3'], ['flurry', 'cut #b06af0 x.9', 'cut #e8d0ff @.12 m', 'cut #b06af0 @.24 x1.1', 'cut #8be05a @.36 m'], ['backflip', 'blink', 'lean']), witch: M(['cast'], ['summon', 'bolt #b06af0 #f0d8ff', 'spikes #6a3a9a #b06af0 #e8d0ff x.9', 'ring #b06af0'], ['blink']),
  elflord: M(['doubleslash', 'cut #d8b0ff x1.2', 'cut #b06af0 @.1 m x1.2'], ['summon', 'swarm #2a1840 #b06af0 #8be05a x1.2', 'arc #d8b0ff @.16 x1.7', 'ring #b06af0 @.2 x1.6'], ['blink', 'backflip'], 'kneel'),
  vampire: M(['claws', 'claw #ffd0d8 #c8203a x.8'], ['grab', 'bite #ffffff #c8203a x1.2', 'drain #c8203a #ff6a6a @.1'], ['blink', 'lean']), vampiress: M(['thrust', 'cut #ff9ab0'], ['spin', 'arc #ff5a7a x1.2', 'drain #c8203a #ff9ab0 @.12', 'petals #c8203a #ff5a7a #5a0a1a @.1'], ['blink', 'backflip']),
  countess: M(['thrust', 'cut #ff9ab0 x1.3'], ['summon', 'swarm #2a0a14 #c8203a #5a1a2a x1.4', 'drain #c8203a #ff6a6a', 'ring #c8203a @.1 x1.7'], ['blink'], 'kneel'),
  knight: M(['slash', 'arc #e8f0ff'], ['bash', 'ring #ffffff x1.1', 'cut #ffe9a0 @.14 x1.3', 'rocks #8a8494 #c8c0d0'], ['sidestep', 'lean'], 'kneel'), herald: M(['thrust', 'cut #ff8a8a'], ['warcry', 'ring #e2304a x1.5', 'pillar #c8203a #ff8a6a #ffd0b0 x.7'], ['sidestep'], 'kneel'),
  captain: M(['chop', 'arc #fff0c0 x1.3'], ['doubleslash', 'arc #ffffff x1.6', 'arc #ffd98a @.08 m x1.7', 'ring #ffe9a0 @.1 x1.6'], ['sidestep', 'lean'], 'kneel'),
  // Вороний замок
  mimic: M(['bite', 'bite #ffffff #c98a4a x1.1'], ['engulf', 'bite #ffffff #e2304a x1.7', 'splash #c8203a #ffd04a x.8'], ['hopback'], 'fizzle'),
  baron: M(['slash', 'arc #ff9ab0 x1.5'], ['spin', 'arc #e2304a x1.9', 'swarm #1a1018 #3a1420 #c8203a x1.5', 'drain #c8203a #ff6a6a @.2', 'ring #e2304a x1.8'], ['blink'], 'kneel'),
  // Провал
  miner: M(['chop', 'rocks #8a7a6a #5a4a3a x.6'], ['leapchop', 'rocks #8a7a6a #7fd0ff', 'ring #c8b8a0 x1.2'], ['duck', 'lean']), kobold: M(['stab', 'cut #ffe08a x.7'], ['throw', 'boulder #8a7a6a #a89a8a x.7'], ['backflip', 'roll']), stonerat: M(['bite', 'bite #ffffff #a89a8a x.8'], ['pounce', 'claw #ffffff #a89a8a', 'rocks #8a8494 #5f5864 @.2 x.7'], ['hopback'], 'fall'),
  foreman: M(['chop', 'ring #c8b8a0 x1.1'], ['slam', 'ring #ffd98a x1.9', 'rocks #8a7a6a #5a4a3a #7fd0ff x1.3'], ['lean'], 'kneel'),
  automat: M(['slash', 'arc #ffd98a'], ['whirl', 'arc #ffe9a0 x1.4', 'cut #fff0c0 @.1', 'cut #ffb04a @.2 m', 'cut #fff0c0 @.3'], ['lean'], 'crumble'), cogspider: M(['fangs', 'bite #ffe9a0 #c98a4a x.9'], ['leap', 'cut #fff0c0', 'cut #ffd98a @.1 m', 'bolt #ffe08a #ffffff @.2 x.7'], ['skitter'], 'flip'), golem: M(['slam', 'rocks #7a7486 #5f5864'], ['headbutt', 'pillar #6ad0ff #c8f0ff #ffffff x.9', 'ring #6ad0ff x1.5', 'rocks #7a7486 #6ad0ff'], ['lean'], 'crumble'),
  overseer: M(['chop', 'arc #ffd98a x1.4'], ['whirl', 'cloud #f0f0f0 #c8c8d0 #ffffff x1.3', 'arc #ffe9a0 x1.8', 'pillar #ff8a2e #ffd65a @.2'], ['lean'], 'crumble'),
  drakeling: M(['bite', 'bite #ffe08a #ff7a2e'], ['pounce', 'claw #ffe9a0 #ff7a2e x1.1', 'pillar #ff7a2e #ffd65a @.3 x.8'], ['hopback', 'flyup'], 'fall'), chanter: M(['cast'], ['pray', 'pillar #ffb04a #ffe08a #ffffff', 'ring #ffb04a', 'bolt #ffe08a #ffffff @.2'], ['blink', 'sidestep']), ashguard: M(['slash', 'arc #ffb08a'], ['slam', 'ring #ff8a4a x1.4', 'rocks #3a3034 #ff7a2e'], ['sidestep', 'lean'], 'kneel'),
  confessor: M(['cast'], ['summon', 'pillar #ffe08a #ffffff #ffb04a x1.5', 'rain #ffb04a #ffe9a0 @.1', 'ring #ffe08a x1.6'], ['blink'], 'kneel'),
  dragon: M(['bite', 'bite #ffffff #ff8a2e x1.9', 'ring #ffb04a x1.2'], ['crush', 'pillar #ff4a1e #ff9a3a #ffe08a x2', 'rain #ff8a2e #ffd65a #fff0b0 x1.6', 'ring #ff7a2e x2.2', 'rocks #3a2226 #ff8a2e'], ['hopback'], 'fall'),
  oldroot: M(['slam', 'rocks #6a4f34 #7fa84a', 'ring #9fc06a'], ['summon', 'spikes #6a4f34 #8a6a44 #7fa84a x1.8', 'cloud #7fa84a #c8ff5a @.15'], ['sway'], 'kneel'),
}
Object.assign(MOVES, SNAKE_MOVES)
const L = { mage: '#ff8a2e #ffd65a #fff0b0', priest: '#ffe9a0 #ffffff #ffd65a', ranger: '#e8dcc0 #9ad0b8' }
// Критические удары героя зависят от оружия, у магов и жрецов чары зависят от класса
export function heroCrit(cls, weapon, spell) {
  if (!spell && SIG[weapon]?.crit) return SIG[weapon].crit
  if (spell && cls === 'mage') return ['summon', `pillar ${L.mage} x1.3`, `rain ${L.mage} @.1`, 'ring #ff8a2e x1.4']
  if (spell && cls === 'priest') return ['summon', `pillar ${L.priest} x1.3`, 'bolt #fff0b0 #ffffff @.1', 'ring #ffe9a0 x1.4']
  return {
    katana: ['iai', 'cut #ffffff @.3 x1.7', 'cut #ff9ac0 @.36 m x1.7', 'cut #ffffff @.42 x1.3', 'petals #ff9ac0 #ffd0e0 #f06a9a @.3'],
    sword: ['doubleslash', 'arc #fff0b0 x1.2', 'cut #ffffff @.04 x1.3', 'cut #ffd65a @.1 m x1.3'], axe: ['leapchop', 'arc #ffd08a x1.3', 'ring #ffd08a x1.3', 'rocks #6a5a52 #a89080'], dagger: ['ambush', 'cut #d8ffe8 x.8', 'cut #9fe8b8 @.14 m x.9', 'cut #ffffff @.28 x1.1'],
    mace: ['slam', 'ring #ffe9a0 x1.3', 'pillar #ffe9a0 #ffffff @.04 x.7', 'rocks #8a8494 #c8c0d0'], staff: ['spin', 'arc #bfe0ff x1.2', 'bolt #bfe0ff #ffffff @.1'], bow: ['volley', `rain ${L.ranger}`, 'cut #e8ffe8 @.2 x.9'],
  }[kindOf(weapon)] || ['doubleslash', 'cut #ffffff']
}
export const HERO_DODGE = { warrior: ['sidestep', 'duck', 'lean'], rogue: ['backflip', 'lean', 'roll'], mage: ['blink', 'sidestep'], priest: ['sidestep', 'duck'], ranger: ['roll', 'backflip', 'sidestep'] }
export const parseFx = s => { const [n, ...o] = s.split(' '); return { n, c: o.filter(x => x[0] === '#'), at: +(o.find(x => x[0] === '@') || '@0').slice(1), s: +(o.find(x => /^x[\d.]/.test(x)) || 'x1').slice(1), mir: o.includes('m') } }

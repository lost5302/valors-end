// Приёмы и заклинания. Каждый принадлежит одному классу: другой класс его ни выучить, ни применить не может.
import { kindOf } from './arms.js'
import { WEAR, fitsWear } from './wear.js'
// tab: hit — варианты удара, art — умения и чары. dc — насколько трудно попасть сверх брони врага, mult — сила, mp — мана, cd — ходов перезарядки
// fx: weak слабость, burn огонь, venom яд, bleed кровь, chill холод, stunN оглушение с шансом N%, sunder ломает броню, mark метка, drain лечит, manaN возвращает ману, execN сильнее по раненым
// v: [движение, эффекты…], shot — цвета снаряда, self — приём на себя
const A = (id, name, tab, dc, mult, mp, note, o) => ({ id, name, tab, dc, mult, mp, note, cd: 0, n: 1, fx: [], cat: tab === 'hit' ? 'hit' : 'skill', ...o })
const FIRE = ['#ff8a2e', '#ffd65a'], ICE = ['#8fd8f5', '#ffffff'], VOLT = ['#b8a0ff', '#ffffff'], ARC = ['#c173e0', '#f0d0ff'], HOLY = ['#ffe9a0', '#ffffff'], ARROW = ['#e8dcc0', '#9ad0b8'], KNIFE = ['#d8e4ec', '#ffffff']
export const SKILLS = {
  warrior: [
    A('hit', 'Прямой удар', 'hit', 0, 1, 0, 'надёжно', { base: 1, ico: 'sword', v: ['slash', 'arc #ffffff'] }),
    A('spin', 'Кручёный удар', 'hit', 3, 1.45, 0, 'сильно, но труднее попасть', { base: 1, cd: 1, ico: 'spin', v: ['spin', 'arc #ffe9a0 x1.2', 'arc #ffffff @.12 m x1.2'] }),
    A('feint', 'Финт', 'hit', -3, .7, 0, 'ставит метку: враг получает больше урона', { fx: ['mark'], cd: 2, ico: 'eye', v: ['doubleslash', 'cut #bfe0ff x.8'] }),
    A('bash', 'Удар плечом', 'hit', 1, .8, 0, 'может оглушить', { fx: ['stun45'], cd: 2, ico: 'fist', v: ['bash', 'ring #ffffff x.8', 'rocks #8a8494 #c8c0d0'] }),
    A('skill', 'Рассекающий удар', 'art', 1, 1.5, 5, 'ослабляет врага', { base: 1, fx: ['weak'], ico: 'cleave', v: ['chop', 'arc #ff9a6a x1.3', 'cut #ffd0a0 x1.1'] }),
    A('cry', 'Боевой клич', 'art', 0, 0, 5, 'ваш урон +35% на 3 хода', { self: { rage: 3 }, cd: 4, ico: 'horn', v: ['warcry', 'ring #ff7a4a x1.6', 'ring #ffd08a @.15 x1.2'] }),
    A('iron', 'Несокрушимый', 'art', 0, 0, 6, 'щит поглощает урон, броня +3', { self: { ward: 1.2, guard: 3 }, cd: 4, ico: 'shield', v: ['brace', 'ring #9ad0ff x1.1', 'bubble #bfe0ff x.9'] }),
    A('quake', 'Раскол земли', 'art', 2, 1.8, 8, 'ломает броню врага', { fx: ['sunder'], cd: 2, ico: 'quake', v: ['slam', 'rocks #6a5a52 #a89080 #ff9a5a', 'ring #ffb070 x1.6', 'spikes #7a6a60 #5a4a44 x1.1'] }),
    A('power', 'Казнь', 'art', 5, 2.9, 10, 'огромный урон, сильнее по раненым', { base: 1, cat: 'power', fx: ['exec30'], cd: 1, ico: 'axe', v: ['leapchop', 'arc #ff6a4a x1.5', 'cut #ffffff x1.3', 'ring #ff8a5a'] }),
    A('whirl', 'Стальной вихрь', 'art', 3, .95, 13, 'три удара подряд, кровь', { n: 3, fx: ['bleed'], cd: 3, cat: 'power', ico: 'whirl', v: ['whirl', 'arc #ffffff x1.4', 'arc #ff9a7a @.14 m x1.5', 'arc #ffe9a0 @.28 x1.6', 'ring #ffd0a0 @.28 x1.5'] }),
  ],
  rogue: [
    A('hit', 'Выпад', 'hit', 0, 1, 0, 'быстро и точно', { base: 1, ico: 'dagger', v: ['stab', 'cut #ffffff x.7'] }),
    A('fan', 'Двойной порез', 'hit', 2, .68, 0, 'два удара', { base: 1, n: 2, cd: 1, ico: 'cleave', v: ['doubleslash', 'cut #d8ffe8 x.9', 'cut #9fe8b8 @.14 m x.9'] }),
    A('sand', 'Песок в глаза', 'hit', -2, .45, 0, 'ослепляет: враг мажет', { fx: ['weak'], cd: 2, ico: 'sand', v: ['throw', 'cloud #d8c08a #b09a6c x.7'] }),
    A('throw', 'Бросок ножа', 'hit', -1, .9, 0, 'издалека, пускает кровь', { fx: ['bleed'], cd: 2, shot: KNIFE, ico: 'knife', v: ['throw', 'cut #ffffff x.6'] }),
    A('skill', 'Удар в спину', 'art', 2, 1.8, 5, 'крит на 18–20', { base: 1, crit: 18, ico: 'back', v: ['ambush', 'cut #d8ffe8 x.9', 'cut #9fe8b8 @.12 m x.9'] }),
    A('viper', 'Гадючий яд', 'art', 1, 1.2, 6, 'травит на 4 хода', { fx: ['venom'], cd: 1, ico: 'venom', v: ['stab', 'splash #8be05a #c8ff9a x.8', 'cloud #7fd03a #b8ff5a x.6'] }),
    A('vanish', 'Исчезнуть', 'art', 0, 0, 6, 'враг почти не попадает, следующий удар +70%', { self: { stealth: 2 }, cd: 4, ico: 'smoke', v: ['fade', 'cloud #4a4258 #7a6f88 #2c2536 x1.1'] }),
    A('rupture', 'Вскрытие', 'art', 2, 1.45, 7, 'глубокая рана: кровь на 4 хода', { fx: ['bleed2'], cd: 2, ico: 'blood', v: ['thrust', 'cut #e2304a x1.4', 'splash #c8203a #e2304a #ff9ac0 x.8'] }),
    A('power', 'Танец клинков', 'art', 5, 1.05, 10, 'три стремительных удара', { base: 1, cat: 'power', n: 3, cd: 1, ico: 'whirl', v: ['flurry', 'cut #ffffff', 'cut #9fe8b8 @.12 m', 'cut #d8ffe8 @.24 x1.3', 'arc #ffffff @.1 x1.2'] }),
    A('death', 'Метка смерти', 'art', 4, 2, 12, 'вдвое сильнее, если враг при смерти', { fx: ['exec100', 'mark'], cd: 3, cat: 'power', ico: 'skull', v: ['ambush', 'cut #c173e0 x1.4', 'cut #ffffff @.12 m x1.5', 'swarm #2c2536 #c173e0 #7a3a9a @.1', 'bolt #c173e0 #ffffff @.2'] }),
  ],
  mage: [
    A('hit', 'Искра', 'hit', 0, 1, 0, 'простая магия без маны', { base: 1, shot: FIRE, ico: 'spark', v: ['cast', 'splash #ffd65a #ff8a2e x.4'] }),
    A('frost', 'Ледяной шип', 'hit', 1, .85, 1, 'холод: враг хуже попадает', { base: 1, fx: ['chill'], shot: ICE, ico: 'ice', v: ['cast', 'spikes #d8f4ff #8fd0f0 x.6'] }),
    A('arc', 'Дуга молнии', 'hit', 3, 1.4, 2, 'крит на 18–20', { crit: 18, ico: 'bolt', cd: 1, far: 1, v: ['zapcast', 'bolt #b8a0ff #ffffff x.9'] }),
    A('missile', 'Чародейские стрелы', 'hit', -4, .4, 3, 'три снаряда, почти не промахиваются', { n: 3, shot: ARC, shots: 3, cd: 1, ico: 'arcane', v: ['volleycast', 'splash #c173e0 #f0d0ff x.5'] }),
    A('skill', 'Огненная стрела', 'art', 1, 1.6, 6, 'поджигает на 3 хода', { base: 1, fx: ['burn'], shot: FIRE, ico: 'fire', v: ['cast', 'pillar #ff8a2e #ffd65a x.6', 'splash #ff8a2e #ffd65a'] }),
    A('cage', 'Ледяная клетка', 'art', 2, 1.2, 8, 'часто лишает врага хода', { fx: ['stun65', 'chill'], cd: 3, far: 1, ico: 'cage', v: ['summon', 'spikes #e8fbff #8fd0f0 #5ab8e8 x1.2', 'bubble #bfeaff @.1'] }),
    A('icearmor', 'Ледяной доспех', 'art', 0, 0, 7, 'щит поглощает урон', { self: { ward: 1.6 }, cd: 4, ico: 'shield', v: ['pray', 'bubble #8fd8f5', 'ring #bfeaff x1.2'] }),
    A('siphon', 'Похищение маны', 'art', 1, .9, 0, 'возвращает 12 маны', { fx: ['mana12'], cd: 3, far: 1, ico: 'siphon', v: ['summon', 'drain #4a7fcd #8fb8ff', 'swarm #4a7fcd #bfe0ff x.8'] }),
    A('power', 'Метеор', 'art', 5, 3.4, 13, 'огромный урон', { base: 1, cat: 'power', cd: 1, shot: FIRE, big: 1, ico: 'meteor', v: ['meteor', 'pillar #ff5a1e #ff9a3a #ffe08a x1.2', 'ring #ff8a2e x1.6', 'rocks #3a2226 #ff8a2e'] }),
    A('storm', 'Гроза', 'art', 3, 1.2, 16, 'три молнии с неба', { n: 3, cat: 'power', cd: 3, far: 1, crit: 19, ico: 'storm', v: ['summon', 'bolt #b8a0ff #ffffff x1.1', 'bolt #ffffff #b8a0ff @.16 x1.1', 'bolt #d8c8ff #ffffff @.32 x1.2', 'ring #b8a0ff @.32 x1.7'] }),
  ],
  priest: [
    A('hit', 'Удар верой', 'hit', 0, 1, 0, 'надёжно', { base: 1, ico: 'mace', v: ['slash', 'arc #fff0c0'] }),
    A('light', 'Искра света', 'hit', -2, .85, 0, 'издалека, легко попасть', { base: 1, shot: HOLY, ico: 'spark', v: ['cast', 'splash #ffe9a0 #ffffff x.5'] }),
    A('heavy', 'Тяжёлый замах', 'hit', 4, 1.6, 0, 'может оглушить', { fx: ['stun30'], cd: 2, ico: 'quake', v: ['slam', 'ring #ffe9a0 x1.2', 'rocks #8a8494 #c8c0d0'] }),
    A('piety', 'Благочестие', 'hit', 0, .8, 0, 'удар лечит вас', { fx: ['drain'], cd: 2, ico: 'hands', v: ['slash', 'arc #9fffd0', 'drain #9fffd0 #ffffff x.7'] }),
    A('skill', 'Кара света', 'art', 1, 1.4, 6, 'лечит на половину урона', { base: 1, fx: ['drain'], shot: HOLY, ico: 'sun', v: ['cast', 'pillar #ffe9a0 #ffffff x.7'] }),
    A('heal', 'Исцеление', 'art', 0, 0, 8, 'возвращает треть здоровья, снимает яд и огонь', { self: { heal: .34, clean: 1 }, cd: 2, ico: 'con', v: ['pray', 'pillar #9fffd0 #ffffff #ffe9a0 x.9', 'ring #9fffd0'] }),
    A('faith', 'Щит веры', 'art', 0, 0, 7, 'щит поглощает урон, броня +2', { self: { ward: 1.3, guard: 2 }, cd: 4, ico: 'shield', v: ['pray', 'bubble #ffe9a0', 'ring #ffe9a0 x1.2'] }),
    A('sunfire', 'Солнечный огонь', 'art', 1, 1.35, 7, 'жжёт 3 хода', { fx: ['burn'], cd: 1, far: 1, ico: 'fire', v: ['summon', 'rain #ffe08a #ffb04a', 'pillar #ffb04a #ffe9a0 @.1 x.7'] }),
    A('judge', 'Приговор', 'art', 3, 1.9, 10, 'оглушает, ставит метку', { fx: ['stun45', 'mark'], cd: 3, far: 1, ico: 'judge', v: ['summon', 'bolt #ffe9a0 #ffffff x1.2', 'ring #ffe9a0 x1.4'] }),
    A('power', 'Гнев небес', 'art', 5, 2.8, 12, 'огромный урон', { base: 1, cat: 'power', cd: 1, far: 1, ico: 'wrath', v: ['summon', 'pillar #ffe9a0 #ffffff #ffd65a x1.5', 'ring #ffffff x1.8', 'bolt #fff0b0 #ffffff @.12'] }),
  ],
  ranger: [
    A('hit', 'Прямой выстрел', 'hit', 0, 1, 0, 'надёжно', { base: 1, need: 'bow', shot: ARROW, ico: 'bow', v: ['bow', 'cut #ffffff x.5'] }),
    A('aimed', 'Точно в цель', 'hit', 3, 1.5, 0, 'долго целится, крит на 18–20', { base: 1, need: 'bow', crit: 18, cd: 1, shot: ARROW, ico: 'eye', v: ['aim', 'cut #ffe08a x1.1', 'ring #ffe08a x.7'] }),
    A('quick', 'Беглый огонь', 'hit', 1, .62, 0, 'две быстрые стрелы', { need: 'bow', n: 2, shots: 2, cd: 1, shot: ARROW, ico: 'arrows', v: ['volley', 'cut #ffffff x.5', 'cut #ffffff @.15 m x.5'] }),
    A('legs', 'Выстрел по ногам', 'hit', 0, .7, 0, 'враг хромает и мажет', { need: 'bow', fx: ['chill'], cd: 2, shot: ARROW, ico: 'boot', v: ['bow', 'splash #c8203a #ff9a8a x.5'] }),
    A('knife', 'Удар клинком', 'hit', 0, 1.1, 0, 'если в руках не лук', { base: 1, need: '!bow', ico: 'dagger', v: ['stab', 'cut #ffffff x.7'] }),
    A('skill', 'Двойной выстрел', 'art', 2, .9, 5, 'две стрелы разом', { base: 1, need: 'bow', n: 2, shots: 2, shot: ARROW, ico: 'arrows', v: ['volley', 'cut #9ad0b8 x.8', 'cut #ffffff @.15 m x.8'] }),
    A('firearrow', 'Горящая стрела', 'art', 1, 1.3, 6, 'поджигает на 3 хода', { need: 'bow', fx: ['burn'], cd: 1, shot: FIRE, ico: 'fire', v: ['bow', 'pillar #ff8a2e #ffd65a x.6', 'splash #ff8a2e #ffd65a x.7'] }),
    A('venomarrow', 'Ядовитая стрела', 'art', 1, 1.15, 6, 'травит на 4 хода', { need: 'bow', fx: ['venom'], cd: 1, shot: ['#8be05a', '#c8ff9a'], ico: 'venom', v: ['bow', 'cloud #7fd03a #b8ff5a x.7'] }),
    A('hunt', 'Метка охотника', 'art', 0, 0, 4, 'враг получает +35% урона 4 хода', { self: { mark: 4 }, cd: 5, onFoe: 1, ico: 'judge', v: ['warcry', 'ring #ff6a5a x1.1', 'cut #ff6a5a x.7', 'cut #ff6a5a m x.7'] }),
    A('camo', 'Слиться с лесом', 'art', 0, 0, 5, 'враг почти не попадает, следующий выстрел +70%', { self: { stealth: 2 }, cd: 4, ico: 'leaf', v: ['fade', 'cloud #4f8a48 #7fa84a #2f5a3a x1.1'] }),
    A('power', 'Выстрел в сердце', 'art', 6, 3.1, 11, 'огромный урон', { base: 1, need: 'bow', cat: 'power', cd: 1, shot: ['#e8dcc0', '#ff9a8a'], ico: 'heart', v: ['aim', 'cut #ff5a6a x1.6', 'splash #c8203a #ff9ac0', 'ring #ff8a9a'] }),
    A('rain', 'Град стрел', 'art', 2, .75, 14, 'четыре попадания с неба', { need: 'bow', n: 4, far: 1, cat: 'power', cd: 3, ico: 'storm', v: ['skyshot', 'rain #e8dcc0 #9ad0b8 x1.2', 'rain #d8cfb6 #9ad0b8 @.18 x1.1', 'ring #9ad0b8 @.2 x1.4'] }),
  ],
}
// ─── Приёмы двух созвездий: открываются, только когда у героя зажжены оба созвездия пары ───
export const HYBRID = {
  hy0: { name: 'Егерь', sign: 'Вепрь', pair: ['warrior', 'ranger'], col: '#e8c070', text: 'Сила воина и чутьё следопыта: капканы, рогатина, зов зверя.' },
  hy1: { name: 'Сумеречный ловчий', sign: 'Сова', pair: ['ranger', 'rogue'], col: '#a8b8ff', text: 'Стрелы из темноты и сети: враг не видит, откуда смерть.' },
  hy2: { name: 'Инквизитор', sign: 'Весы', pair: ['rogue', 'priest'], col: '#f0a0c8', text: 'Нож в одной руке, молитва в другой. Каждый удар — приговор.' },
  hy3: { name: 'Оракул', sign: 'Око', pair: ['priest', 'mage'], col: '#c8e8ff', text: 'Видит ход врага наперёд. Звёзды падают, куда он укажет.' },
  hy4: { name: 'Рунный рыцарь', sign: 'Молот', pair: ['mage', 'warrior'], col: '#b0a0ff', text: 'Руны на стали: клинок бьёт громом и холодом.' },
}
const RUNE = ['#a8b8ff', '#ffffff'], STARF = ['#fff6d0', '#c8e8ff']
Object.assign(SKILLS, {
  hy0: [
    A('hy_boar', 'Рогатина', 'hit', 1, 1.25, 0, 'насквозь: кровь и шанс оглушить', { fx: ['bleed', 'stun25'], cd: 2, ico: 'axe', v: ['thrust', 'cut #ffd08a x1.3', 'splash #8a1424 #e2304a x.7', 'ring #e8c070 x.8'] }),
    A('hy_trap', 'Капкан', 'art', -1, .8, 5, 'враг хромает и мажет, метка на 3 хода', { fx: ['chill', 'mark'], cd: 3, ico: 'boot', v: ['throw', 'spikes #8a8494 #c8c0d0 x.8', 'ring #e8c070 x.7'] }),
    A('hy_beast', 'Зов вепря', 'art', 2, .85, 12, 'три удара как стадо, ломают броню', { n: 3, fx: ['sunder'], cd: 3, cat: 'power', ico: 'horn', v: ['leapchop', 'rocks #6a5440 #8a7a5a x1.2', 'arc #e8c070 @.12 x1.4', 'ring #ffd08a @.2 x1.6'] }),
  ],
  hy1: [
    A('hy_shade', 'Теневая стрела', 'hit', 1, 1.15, 0, 'летит из темноты, крит на 17–20', { crit: 17, cd: 1, shot: ['#3a2a5a', '#a8b8ff'], ico: 'arrows', v: ['throw', 'swarm #2a1440 #a8b8ff x.6', 'cut #a8b8ff x.9'] }),
    A('hy_net', 'Сеть ловчего', 'art', -2, .4, 5, 'опутывает: враг слабее и медленнее', { fx: ['weak', 'chill'], cd: 3, ico: 'cage', v: ['throw', 'web #e8e0f4 x1.1'] }),
    A('hy_owl', 'Совиный налёт', 'art', 2, .7, 11, 'три удара из ночи, яд', { n: 3, fx: ['venom'], cd: 3, cat: 'power', ico: 'eye', v: ['ambush', 'petals #a8b8ff #e8e0f4 #ffffff x1.2', 'cut #a8b8ff @.1 x1.2', 'cut #ffffff @.2 m x1.3'] }),
  ],
  hy2: [
    A('hy_confess', 'Исповедь клинком', 'hit', 1, 1.1, 0, 'ставит метку и лечит вас', { fx: ['mark', 'drain'], cd: 2, ico: 'judge', v: ['stab', 'cut #f0a0c8 x1.1', 'stars #ffe08a #ffffff x.6'] }),
    A('hy_verdict', 'Приговор', 'art', 3, 2.2, 9, 'огромный урон по раненым', { fx: ['exec50'], cd: 2, cat: 'power', ico: 'wrath', v: ['leapchop', 'pillar #ffe08a #fff6d0 #ffffff', 'cut #f0a0c8 @.1 x1.5', 'ring #ffe08a @.15 x1.6'] }),
    A('hy_veil', 'Святая тень', 'art', 0, 0, 6, 'враг почти не попадает, а вас бережёт щит', { self: { stealth: 2, ward: .7 }, cd: 4, ico: 'smoke', v: ['fade', 'cloud #4a3a58 #f0a0c8 #ffe08a x1.1'] }),
  ],
  hy3: [
    A('hy_star', 'Падающая звезда', 'art', 1, 1.6, 7, 'поджигает и может оглушить', { fx: ['burn', 'stun30'], cd: 2, far: 1, ico: 'meteor', v: ['meteor', 'pillar #fff6d0 #c8e8ff #ffffff x1.1', 'stars #ffe08a #c8e8ff #ffffff @.1 x1.4', 'ring #c8e8ff @.15 x1.5'] }),
    A('hy_omen', 'Знамение', 'art', 0, 0, 4, 'враг получает +35% урона 4 хода, вы целы', { self: { mark: 4, heal: .12 }, onFoe: 1, cd: 4, ico: 'eye', v: ['cast', 'voideye #c8e8ff #ffe08a #ffffff x1.2'] }),
    A('hy_halo', 'Ореол', 'art', 0, 0, 7, 'щит света и ярость: урон +35%', { self: { ward: 1, rage: 2 }, cd: 5, ico: 'sun', v: ['pray', 'ring #fff6d0 x1.4', 'stars #ffe08a #ffffff @.1 x1.2', 'bubble #c8e8ff x.9'] }),
  ],
  hy4: [
    A('hy_rune', 'Рунный удар', 'hit', 1, 1.2, 0, 'холод и раскол брони', { fx: ['chill', 'sunder'], cd: 2, ico: 'sword', v: ['slash', 'runes #a8b8ff #ffffff #b0a0ff', 'cut #b0a0ff x1.2'] }),
    A('hy_thunder', 'Громовой молот', 'art', 2, 1.9, 9, 'гром оглушает, руны жгут', { fx: ['stun45', 'burn'], cd: 2, cat: 'power', ico: 'bolt', v: ['slam', 'chain #ffe85a #ffffff #b0a0ff x1.3', 'ring #b0a0ff @.1 x1.8', 'rocks #3a3448 #b0a0ff @.1'] }),
    A('hy_aegis', 'Рунная эгида', 'art', 0, 0, 7, 'большой щит и броня +3', { self: { ward: 1.5, guard: 3 }, cd: 4, ico: 'shield', v: ['brace', 'runes #b0a0ff #ffffff #a8b8ff x1.3', 'bubble #b0a0ff x1'] }),
  ],
})
// ─── Приёмы мастерства: звёзды внешних созвездий, по четыре на класс ───
SKILLS.warrior.push(
  A('m_rend', 'Рваная рана', 'hit', 1, 1.3, 0, 'глубокая кровь и раскол брони', { fx: ['bleed2', 'sunder'], cd: 2, ico: 'blood', v: ['chop', 'cut #ff4a3a x1.3', 'splash #a01020 #ff6a6a x.8'] }),
  A('m_bulwark', 'Стена щитов', 'art', 0, 0, 9, 'огромный щит и броня +4', { self: { ward: 2, guard: 4 }, cd: 5, ico: 'shield', v: ['brace', 'ring #c8d8ff x1.4', 'bubble #9ad0ff x1.1'] }),
  A('m_earth', 'Землетрясение', 'art', 2, 1.3, 14, 'два толчка: оглушают и ломают броню', { n: 2, fx: ['stun45', 'sunder'], cd: 3, cat: 'power', ico: 'quake', v: ['slam', 'rocks #6a5a52 #a89080 #ff9a5a x1.3', 'ring #ffb070 x1.8', 'spikes #7a6a60 #5a4a44 @.12 x1.3'] }),
  A('m_titan', 'Удар титана', 'art', 6, 3.6, 15, 'чудовищный удар, сильнее по раненым', { fx: ['exec50'], cd: 2, cat: 'power', ico: 'axe', v: ['leapchop', 'pillar #ff8a5a #ffe08a x1', 'arc #ffffff x1.6', 'ring #ff6a4a x1.8'] }))
SKILLS.ranger.push(
  A('m_pierce', 'Пробивная стрела', 'hit', 2, 1.35, 0, 'пробивает броню', { need: 'bow', fx: ['sunder'], cd: 1, shot: ARROW, ico: 'arrows', v: ['aim', 'cut #ffffff x1.2', 'spikes #c8c0d0 x.6'] }),
  A('m_frostarrow', 'Ледяная стрела', 'art', 1, 1.3, 6, 'холод и шанс заморозить', { need: 'bow', fx: ['chill', 'stun25'], cd: 2, shot: ICE, ico: 'ice', v: ['bow', 'spikes #d8f4ff #8fd0f0 x.8', 'frost #4ad8ff #ffffff x.8'] }),
  A('m_stag', 'Зов белого оленя', 'art', 0, 0, 8, 'лечит четверть здоровья, урон +35%', { self: { heal: .25, rage: 2 }, cd: 5, ico: 'leaf', v: ['warcry', 'ring #8fe08a x1.4', 'petals #8fe08a #e8ffe0 x1'] }),
  A('m_comet', 'Стрела-комета', 'art', 4, 3.3, 14, 'огненный выстрел с неба', { need: 'bow', fx: ['burn'], cd: 2, cat: 'power', shot: FIRE, ico: 'meteor', v: ['skyshot', 'pillar #ff8a2e #ffe08a x1.1', 'ring #ffd65a x1.6', 'embers #ff8a4a #ffd08a x1.2'] }))
SKILLS.rogue.push(
  A('m_web', 'Паутина', 'hit', -2, .5, 0, 'опутывает: враг слабее и медленнее', { fx: ['weak', 'chill'], cd: 2, ico: 'cage', v: ['throw', 'web #e8e0f4 x1'] }),
  A('m_shadowstep', 'Шаг сквозь тень', 'art', 0, 0, 6, 'враг почти не попадает, урон +35%', { self: { stealth: 2, rage: 1 }, cd: 4, ico: 'smoke', v: ['fade', 'cloud #2c2536 #6a5a88 x1.1', 'swarm #2c2536 #c98aff x.8'] }),
  A('m_bite', 'Укус паука', 'art', 1, 1.1, 8, 'два укуса: яд и кровь', { n: 2, fx: ['venom', 'bleed'], cd: 2, ico: 'venom', v: ['flurry', 'splash #8be05a #c8ff9a x.8', 'cut #ffffff @.12 m'] }),
  A('m_thousand', 'Тысяча порезов', 'art', 3, .7, 15, 'пять стремительных ударов, кровь', { n: 5, fx: ['bleed'], cd: 3, cat: 'power', ico: 'whirl', v: ['flurry', 'cut #ffffff', 'cut #c98aff @.08 m', 'cut #ffffff @.16', 'cut #c98aff @.24 m', 'arc #ffffff @.3 x1.4'] }))
SKILLS.priest.push(
  A('m_smite', 'Святой молот', 'hit', 2, 1.4, 0, 'может оглушить', { fx: ['stun30'], cd: 2, ico: 'mace', v: ['slam', 'ring #ffe9a0 x1.3', 'pillar #fff0c0 x.6'] }),
  A('m_renew', 'Обновление', 'art', 0, 0, 12, 'возвращает почти половину здоровья и снимает яд', { self: { heal: .45, clean: 1 }, cd: 4, ico: 'con', v: ['pray', 'pillar #9fffd0 #ffffff x1.2', 'ring #9fffd0 x1.4'] }),
  A('m_beacon', 'Свет маяка', 'art', 0, 1, 7, 'слепит: метка и слабость', { fx: ['mark', 'weak'], far: 1, cd: 3, ico: 'sun', v: ['summon', 'pillar #ffe08a #ffffff x1.3', 'ring #ffe08a x1.5'] }),
  A('m_dawn', 'Рассвет', 'art', 4, 3, 15, 'огонь солнца лечит вас', { fx: ['burn', 'drain'], far: 1, cd: 2, cat: 'power', ico: 'wrath', v: ['summon', 'pillar #ffe9a0 #ffffff #ffd65a x1.6', 'ring #ffffff x2', 'stars #ffe08a #ffffff @.12 x1.3'] }))
SKILLS.mage.push(
  A('m_flame', 'Струя пламени', 'hit', 1, 1.1, 2, 'поджигает', { fx: ['burn'], cd: 1, shot: FIRE, ico: 'fire', v: ['cast', 'embers #ff8a4a #ffd08a x.8'] }),
  A('m_blink', 'Скачок', 'art', 0, 0, 6, 'исчезаете и ставите щит', { self: { stealth: 1, ward: .8 }, cd: 4, ico: 'arcane', v: ['fade', 'swarm #c173e0 #f0d0ff x.9'] }),
  A('m_chain', 'Цепная молния', 'art', 2, .8, 11, 'три разряда, крит на 18–20', { n: 3, far: 1, crit: 18, cd: 2, ico: 'bolt', v: ['zapcast', 'chain #ffe85a #ffffff #b8a0ff x1.2', 'bolt #b8a0ff #ffffff @.15'] }),
  A('m_dragon', 'Дыхание дракона', 'art', 4, 3.8, 17, 'огненный шторм', { fx: ['burn'], cd: 2, cat: 'power', big: 1, ico: 'meteor', v: ['meteor', 'pillar #ff5a1e #ff9a3a #ffe08a x1.4', 'embers #ff8a4a #ffd08a x1.4', 'ring #ff8a2e x1.9'] }))
export const byId = Object.fromEntries(Object.entries(SKILLS).map(([c, l]) => [c, Object.fromEntries(l.map(a => [a.id, a]))]))
// что этот герой умеет: начальные приёмы и звёзды-умения своего класса
// созвездия, которые у героя открыты: своё и все, чьи врата зажжены
const HOME = c => c[0] + c[1] + '0,0', BASE5 = ['warrior', 'ranger', 'rogue', 'priest', 'mage']
export const attuned = h => BASE5.filter(c => c === h.cls || (h.tree || []).includes(HOME(c)) || (h.gates || []).includes(HOME(c)))
export const known = (h, starSkill) => { const t = h.tree || [], own = SKILLS[h.cls].filter(a => a.base || t.some(n => starSkill(n) === h.cls + ':' + a.id)), seen = new Set(own.map(a => a.id))
  for (const n of t) { const q = starSkill(n); if (!q) continue; const [c, id] = q.split(':'), a = c !== h.cls && byId[c]?.[id]; if (a && !a.base && !seen.has(id)) { seen.add(id); own.push(a) } } return own }
export const anySkill = id => { for (const c in byId) if (byId[c][id] && !byId[c][id].base) return byId[c][id] }
// каким оружием владеет класс; катана послушна всем
export const ARMS = { warrior: ['sword', 'axe', 'mace'], rogue: ['dagger', 'sword'], mage: ['staff'], priest: ['staff', 'mace'], ranger: ['bow', 'dagger'] }
export const canUse = (who, icon) => { const cls = typeof who === 'object' ? who.cls : who; if (WEAR[icon]) return fitsWear(cls, icon); if (icon === 'katana') return true; return (typeof who === 'object' ? attuned(who) : [cls]).some(c => ARMS[c].includes(kindOf(icon))) }

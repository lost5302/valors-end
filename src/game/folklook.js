// Лица горожан и лесных жителей: у женщин женская фигура и своя причёска, у мужчин стрижки разные, а не одна на всех
const SHE = new Set('Веста Малуша Нюра Луня Мадам Сонька Фёкла Лада Элла Никса Мира Тиа Харда Селена Ясна Баба Дара Огнея Ива Аксинья Марта Гунда Агата Зоя Весна Уна Груша Рута Яра Лукерья Мирель'.split(' '))
const HER = ['long', 'pony', 'bun', 'wavy', 'plait', 'halfup', 'bob', 'sideplait', 'crown', 'curlybob', 'waterfall', 'shag', 'ribbon', 'highpony'], GIRL = ['braids', 'twintails', 'spacebuns', 'bangs'], HIS = ['messy', 'short', 'side', 'curtain', 'slick', 'wolf', 'undercut', 'quiff'], LONG = new Set(['long', 'wavy', 'halfup', 'waterfall', 'shag', 'ribbon'])
const h = s => { let n = 7; for (const c of s) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n }
export function folkLook(name, race, look = {}) {
  const k = h(name), pick = l => l[k % l.length], she = look.fem || SHE.has(name.split(' ')[0])
  if (she) { const hs = look.hs || pick(look.kid ? GIRL : /^Баба|^Бабка/.test(name) ? ['bun', 'crown'] : HER); return { ...look, fem: 1, hs, beard: look.beard && !SHE.has(name.split(' ')[0]) ? 1 : 0, mohawk: 0, messy: 0, long: LONG.has(hs) ? 1 : 0, br: k % 3 ? 0 : 2, lip: look.lip, no: [0, 2, 4, 11][k % 4], ...(k % 4 === 0 && { fr: 1 }), ...(k % 5 === 0 && { bl: 1 }) } }
  if (look.hs || look.bald || look.hood || look.mohawk || race === 'orc') return look
  const extra = { br: [0, 1, 7, 0][k % 4], no: [0, 1, 3, 5, 9, 10][k % 6], fs: [0, 2, 0, 3][k % 4] }
  return race === 'human' || race === 'dwarf' ? { ...look, hs: look.long ? 'longback' : look.kid ? pick(['messy', 'short', 'curtain']) : pick(HIS), ...extra } : { ...look, hs: look.long === 0 ? pick(HIS) : pick(['longback', 'long', 'curtain', 'temple']), ...extra }
}

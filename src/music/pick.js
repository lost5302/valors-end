// Что должно звучать прямо сейчас. Чистая функция: на входе состояние игры, на выходе ключ темы.
const ROOMS = { in_wake: 'story', in_home: 'home', in_tavern: 'tavern', in_guild: 'guild', in_smith: 'smith', in_alchemy: 'shop', in_craft: 'smith', in_arena: 'guild', in_a1: 'shop', in_a4: 'home', in_a6: 'tavern', in_a8: 'clock', in_shelter: 'home', in_l_mill: 'home', in_l_hunt: 'shop', in_l_sut: 'crypt', in_l_chap: 'holy', in_g_blade: 'smith', in_g_craft: 'smith', in_g_tree: 'mystic', in_g_guild: 'guild', in_p_tavern: 'inn', in_p_forge: 'smith', in_p_lost: 'port_n', in_p_customs: 'clock', in_p_maps: 'mystic' }
const DARK = ['wolf', 'spider', 'swamp', 'camp', 'burnt'], DUN = { crypt: 'crypt', nest: 'cave', forge: 'forge', ice: 'ice', temple: 'drowned', fungal: 'fungal', castle: 'castle', mine: 'mine', clock: 'clock', dragon: 'lair' }
const ISLE = { abyss: 'abyss', horn: 'forge', jail: 'isle_d', grave: 'drowned', fort: 'isle_d', omut: 'woods', frost: 'ice', clock: 'clock', market: 'inn', s5: 'isle_d', s8: 'ice' }
const LORD = { drownking: 'crown', ssaera: 'mother', oldskin: 'mother', dragon: 'azarg', baron: 'baron' }, SEAF = /^(drowned|crab|seacap|portguard|medusa|deepslime|abyss)$/
export const ambient = ({ loc, zone, theme, night }) => {
  const N = night ? '_n' : ''
  if (loc === 'town') return 'town' + N; if (loc === 'forest') return DARK.includes(zone) ? 'woods' : 'forest' + N; if (loc === 'field') return zone?.startsWith?.('cv_') ? 'cave' : zone === 'grave' ? 'field_n' : 'field' + N
  if (loc === 'garden') return ['temple', 'nest', 'bed'].includes(zone) ? 'nest' : 'garden' + N; if (loc === 'port') return zone === 'hulks' ? 'port_n' : 'port' + N; if (loc === 'sea_deck') return 'sail'; if (loc?.startsWith?.('isle_')) return ISLE[loc.slice(5)] || (/^s\d/.test(loc.slice(5)) ? 'isle' + (night ? '_d' : '') : 'isle'); if (loc === 'dungeon') return DUN[theme] || 'crypt'; if (loc?.startsWith?.('vil_')) return 'village'
  return ROOMS[loc] || (loc?.startsWith('in_g_') ? 'den' : loc?.startsWith('in_p_') ? 'shop' : /^in_a\d/.test(loc) ? 'mystic' : loc?.startsWith('in_') ? 'shop' : 'town' + N)
}
export function battle({ loc, kind, boss, elite, duel, snake, theme }) {
  if (duel) return 'arena'; if (LORD[kind]) return LORD[kind]; if (boss) return 'boss'; if (snake) return 'bite'; if (loc === 'port' || loc === 'sea_deck' || loc?.startsWith?.('isle_') || SEAF.test(kind)) return 'salt'
  return elite || loc === 'field' || ['castle', 'mine', 'clock', 'dragon', 'crypt', 'forge'].includes(theme) ? 'steel' : 'fight'
}
export const voyage = ph => ({ river: 'river', board: 'sail', sail: 'sail', storm: 'storm', fight: 'salt', night: 'whale' }[ph] || 'sail')

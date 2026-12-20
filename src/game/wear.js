// Одежда первой земли по рисункам автора: 4 листа по 30 вещей. Первая буква после g — чей лист: w воин, m маг, r разбойник, f следопыт
// place: куда надевается, name и g — имя и род, q — 0 простое, 1 обычное, 2 хорошее (красивое чаще попадается среди редких)
const A = (slot, name, g, q = 1) => ({ slot, name, g, q }), B = (...a) => A('armor', ...a), H = (...a) => A('head', ...a), P = (...a) => A('hands', ...a), N = (...a) => A('legs', ...a), C = (...a) => A('cloak', ...a), M = (...a) => A('amulet', ...a)
export const WEAR = {
  gw_gambeson: B('стёганка', 'f', 1), gw_mail: B('кольчуга', 'f', 2), gw_barrel: B('бочка на лямках', 'f', 0), gw_studded: B('клёпаная куртка', 'f', 1), gw_scale: B('чешуйчатый доспех', 'm', 2), gw_linen: B('льняная рубаха', 'f', 0), gw_tabard: B('красная безрукавка', 'f', 0),
  gw_kettle: H('железная шляпа', 'f', 1), gw_greathelm: H('горшковый шлем', 'm', 2), gw_skullcap: H('клёпаный шлем', 'm', 1), gw_coif: H('стёганый чепец', 'm', 0), gw_visor: H('шлем с забралом', 'm', 2), gw_horned: H('рогатый шлем', 'm', 2),
  gw_pauldrons: C('железные наплечники', 'p', 2), gw_gauntlets: P('латные перчатки', 'p', 2), gw_mittens: P('рабочие рукавицы', 'p', 0), gw_splints: N('поножи из досок', 'p', 0), gw_greaves: N('латные поножи', 'p', 2),
  gw_dogtag: M('железный жетон', 'm', 0), gw_fang: M('клык на шнурке', 'm', 1), gw_copper: M('медная бляха', 'f', 0), gw_horseshoe: M('подкова на счастье', 'f', 1), gw_clawfur: M('коготь с мехом', 'm', 2), gw_runew: M('рунный камешек', 'm', 2), gw_nails: M('связка гвоздей', 'f', 0), gw_roundel: M('круглый щиток', 'm', 1), gw_shieldlet: M('гербовый щиток', 'm', 2), gw_keyw: M('ключ от сарая', 'm', 0), gw_locket: M('латунный медальон', 'm', 2), gw_bolt: M('болт на шнурке', 'm', 0),
  gm_bluerobe: B('синяя мантия', 'f', 2), gm_ropebrobe: B('ряса с верёвкой', 'f', 1), gm_shirt: B('рубаха с поясом', 'f', 0), gm_ragvest: B('рваная безрукавка', 'f', 0), gm_patchrobe: B('лоскутная мантия', 'f', 2), gm_greenshirt: B('зелёная рубаха', 'f', 0),
  gm_witchhat: H('шляпа звездочёта', 'f', 2), gm_brownhood: H('холщовый капюшон', 'm', 0), gm_greyhood: H('серый капюшон', 'm', 1),
  gm_greymantle: C('серая накидка', 'f', 2), gm_scarf: C('вишнёвый шарф', 'm', 1), gm_browncape: C('бурая пелерина', 'f', 0), gm_tealcape: C('пелерина с застёжкой', 'f', 2), gm_torncloak: C('дырявый плащ', 'm', 0), gm_darkcollar: C('ворот с бахромой', 'm', 1),
  gm_knit: P('вязаные варежки', 'p', 0), gm_sewn: P('перчатки с крестиками', 'p', 1), gm_beadcuffs: P('браслеты с бусинами', 'p', 2),
  gm_orb: M('стеклянный шарик', 'm', 2), gm_cross: M('деревянный крестик', 'm', 0), gm_shell: M('ракушка на нитке', 'f', 1), gm_runem: M('галька с руной', 'f', 1), gm_talon: M('куриная лапка', 'f', 0), gm_spiral: M('медная спираль', 'f', 1), gm_bell: M('тихий колокольчик', 'm', 1), gm_vial: M('пузырёк с зельем', 'm', 2), gm_pearl: M('жемчужное ожерелье', 'n', 2), gm_herbbag: M('ладанка с травами', 'f', 1), gm_twigs: M('плетёный оберег', 'm', 0), gm_star: M('медная звезда', 'f', 1),
  gr_furvest: B('меховой жилет', 'm', 2), gr_hidevest: B('жилет из шкур', 'm', 1), gr_leathervest: B('кожаный жилет', 'm', 2), gr_laceshirt: B('рубаха на шнуровке', 'f', 0), gr_apron: B('рабочий фартук', 'm', 0), gr_coat: B('длинный сюртук', 'm', 2), gr_patchvest: B('лоскутный жилет', 'm', 1),
  gr_darkhood: H('тёмный капюшон', 'm', 2), gr_bandana: H('красная косынка', 'f', 0), gr_leathercap: H('кожаный шлем', 'm', 1), gr_robinhat: H('зелёная шляпа', 'f', 2),
  gr_greyscarf: C('дымчатый шарф', 'm', 1), gr_camocloak: C('маскировочный плащ', 'm', 2), gr_furcollar: C('меховой воротник', 'm', 1), gr_greywrap: C('косая накидка', 'f', 0), gr_fingerless: P('перчатки без пальцев', 'p', 0), gr_studcuffs: P('наручи с шипами', 'p', 2), gr_archcuff: P('наруч лучника', 'm', 1),
  gr_fangr: M('клык на узелках', 'm', 1), gr_skull: M('череп зверька', 'm', 2), gr_coin: M('медный грош', 'm', 0), gr_batwing: M('крыло летучей мыши', 'n', 1), gr_keyr: M('ключ от сундука', 'm', 1), gr_woodcoin: M('деревянная монета', 'f', 0), gr_bones: M('ожерелье из косточек', 'n', 2), gr_blackfeather: M('чёрное перо', 'n', 1), gr_arrowhead: M('наконечник стрелы', 'm', 1), gr_wirering: M('проволочное кольцо', 'n', 0), gr_foxtail: M('лисий хвост', 'm', 2), gr_hook: M('рыболовный крючок', 'm', 0),
  gf_leaftunic: B('туника из листьев', 'f', 1), gf_hidetunic: B('запашная туника', 'f', 1), gf_barkarmor: B('доспех из коры', 'm', 2), gf_featherjack: B('куртка с перьями', 'f', 2), gf_reedshirt: B('рубаха из тростника', 'f', 0),
  gf_shroomhat: H('грибная шляпа', 'f', 2), gf_twigcrown: H('венок из веток', 'm', 0), gf_antlerhelm: H('олений шлем', 'm', 2), gf_leafhood: H('капюшон из листьев', 'm', 1), gf_strawhat: H('соломенная шляпа', 'f', 0),
  gf_greencloak: C('зелёный плащ', 'm', 2), gf_furmantle: C('меховая накидка', 'f', 2), gf_leafcape: C('пелерина из листьев', 'f', 1), gf_patchcloak: C('лоскутная накидка', 'f', 0), gf_twigcuffs: P('наручи из прутьев', 'p', 0), gf_wraps: P('холщовые обмотки', 'p', 0), gf_furmitts: P('варежки с мехом', 'p', 2), gf_barkshins: N('щитки из коры', 'p', 1),
  gf_oakleaf: M('дубовый лист', 'm', 0), gf_root: M('кривой корешок', 'm', 1), gf_feather: M('полосатое перо', 'n', 0), gf_antler: M('отросток рога', 'm', 1), gf_bonebeads: M('ожерелье из зубов', 'n', 2), gf_spiralstone: M('камень-улитка', 'm', 1), gf_snakecoin: M('змеиный медальон', 'm', 2), gf_shroom: M('сушёный грибок', 'm', 0), gf_horn: M('костяной рог', 'm', 1), gf_acorn: M('крупный жёлудь', 'm', 0), gf_clover: M('четырёхлистник', 'm', 2), gf_amber: M('янтарная капля', 'f', 2),
}
// вторая земля: c — чей лист; вещи мастерской (made) подходят всем; soft — ткань, даёт ману вместо здоровья
const X = (c, name, g, soft = 0, q = 1) => ({ slot: 'armor', name, g, q, c, soft }), Z = (name, g, soft = 0) => ({ slot: 'armor', name, g, q: 1, c: '', soft, made: 1 })
Object.assign(WEAR, {
  gx_ironguard: X('w', 'кираса заставы', 'f', 0, 2), gx_fallmail: X('w', 'кольчуга павших', 'f', 0, 0), gx_orderbrig: X('w', 'бригантина ордена', 'f'),
  gx_bloodrobe: X('m', 'мантия кровавой луны', 'f', 1, 2), gx_warlock: X('m', 'балахон чернокнижника', 'm', 1), gx_gravevest: X('m', 'риза погоста', 'f', 1, 0),
  gx_cutthroat: X('r', 'куртка головореза', 'f'), gx_hangcoat: X('r', 'сюртук висельника', 'm', 0, 0), gx_nightvest: X('r', 'жилет ночного охотника', 'm', 0, 2),
  gx_huntjack: X('f', 'кожанка егеря', 'f', 0, 0), gx_blackbark: X('f', 'доспех из чёрной коры', 'm', 0, 2), gx_duskwrap: X('f', 'туника сумрака', 'f'),
  gx_jacket: Z('кожаная куртка', 'f'), gx_silkr: Z('шёлковая мантия', 'f', 1), gx_orcpl: Z('орочий нагрудник', 'm'), gx_grubr: Z('мантия личинки', 'f', 1), gx_ashr: Z('мантия пепла', 'f', 1), gx_crabpl: Z('панцирная кираса', 'f'), gx_icepl: Z('ледяная кираса', 'f'), gx_moldr: Z('мантия спор', 'f', 1), gx_knightpl: Z('латы перебежчика', 'p'), gx_scalepl: Z('чешуйчатая кираса', 'f'), gx_hymnr: Z('мантия певчего', 'f', 1),
})
for (const k in WEAR) { WEAR[k].by = k[1]; if (k[1] === 'm') WEAR[k].soft = 1 }
// как выглядят безымянные кираса и мантия из старых сохранений
export const OLD_BODY = { armor: 'gx_ironguard', robe: 'gx_warlock' }
export const SHEET = { w: 'Воин', m: 'Маг', r: 'Разбойник', f: 'Следопыт', x: 'Поле битвы' }
// чей лист носит класс. Жрец носит вещи мага и воина, поножи и амулеты подходят всем
const FIT = { warrior: 'w', mage: 'm', priest: 'mw', rogue: 'r', ranger: 'f' }
export const fitsWear = (cls, id) => { const T = WEAR[id]; return !!T && (T.slot === 'amulet' || T.slot === 'legs' || T.made || (T.c ? FIT[cls].includes(T.c) : FIT[cls].includes(T.by))) }
export const wearOf = slot => Object.keys(WEAR).filter(k => WEAR[k].slot === slot)
// наборы на выбор при создании героя: тело и голова
export const START = { warrior: [['gw_linen', 'gw_coif'], ['gw_gambeson', 'gw_skullcap'], ['gw_barrel', 'gw_kettle']], mage: [['gm_bluerobe', 'gm_witchhat'], ['gm_ropebrobe', 'gm_brownhood'], ['gm_patchrobe', 'gm_greyhood']], priest: [['gm_shirt', 'gm_brownhood'], ['gm_ropebrobe', 'gm_greyhood'], ['gw_tabard', 'gw_coif']], rogue: [['gr_laceshirt', 'gr_bandana'], ['gr_patchvest', 'gr_darkhood'], ['gr_apron', 'gr_leathercap']], ranger: [['gf_leaftunic', 'gf_leafhood'], ['gf_reedshirt', 'gf_strawhat'], ['gf_hidetunic', 'gf_twigcrown']] }
const ODDS = [[5, 2, .6, .5, 1], [2.5, 3, 1.5, 1, 1], [.6, 2, 3.5, 4, 2]], PLACE = [['armor', 36], ['head', 22], ['cloak', 18], ['hands', 16], ['legs', 8]]
// случайная вещь: gen 'amulet' или что угодно из одежды; чужая попадается изредка, её можно продать или подарить
export function pickWear(gen, cls, rar, rand, land = 1) {
  if (land === 2) { const any = rand() < .12, l = Object.keys(WEAR).filter(k => WEAR[k].c && (any || fitsWear(cls, k))), w = l.map(k => ODDS[WEAR[k].q][rar]); let r = rand() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) < 0) return l[i]; return l.at(-1) }
  let slot = gen; if (gen !== 'amulet') { let r = rand() * 100; slot = 'armor'; for (const [s, w] of PLACE) if ((r -= w) < 0) { slot = s; break } }
  const any = rand() < .12, l = wearOf(slot).filter(k => WEAR[k].by !== 'x').filter(k => any || (slot === 'amulet' ? FIT[cls].includes(WEAR[k].by) || rand() < .3 : fitsWear(cls, k))), w = l.map(k => ODDS[WEAR[k].q][rar]); let r = rand() * w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < l.length; i++) if ((r -= w[i]) < 0) return l[i]; return l.at(-1) || START[cls][0][0]
}

// Рыбы: 9 водоёмов, 81 вид и хлам. Чистые данные, правила и сама борьба с рыбой (без экрана, поэтому её можно прогнать в тесте)
export const WATERS = {
  garden: { name: 'Заводи Сада', lvl: 5, top: '#2fb8a8', deep: '#0a2a34', bed: '#1a3a30' }, sea: { name: 'Море Утонувших Корон', lvl: 5, top: '#3aa39a', deep: '#0f3a4c', bed: '#b09c74' },
  river: { name: 'Тихая река', lvl: 1, top: '#4f9fb0', deep: '#163a4c', bed: '#8a7a54' }, lake: { name: 'Лесное озеро', lvl: 2, top: '#4a8fa8', deep: '#102c44', bed: '#5a6a4a' }, bog: { name: 'Гоблинские топи', lvl: 3, top: '#6a7f46', deep: '#1f2a18', bed: '#4a4028' }, town: { name: 'Городские фонтаны', lvl: 1, top: '#5fb0c4', deep: '#2a5a70', bed: '#8a8494' }, pond: { name: 'Деревенский пруд', lvl: 3, top: '#5aa8b0', deep: '#1c4a50', bed: '#6a7a4a' },
  lava: { name: 'Лава Пепельной кузни', lvl: 4, top: '#ffa83a', deep: '#7a1c10', bed: '#2a1418' }, ice: { name: 'Прорубь Ледяных чертогов', lvl: 4, top: '#a8dcf0', deep: '#1c4468', bed: '#d8ebf4' }, temple: { name: 'Вода Затопленного храма', lvl: 4, top: '#3aa0a8', deep: '#0c2c38', bed: '#4f706a' }, glow: { name: 'Светящиеся озёра пещер', lvl: 4, top: '#8a5ad0', deep: '#1c1038', bed: '#3a5a34' },
}
export const RAR = ['Обычная', 'Необычная', 'Редкая', 'Эпическая', 'Легендарная'], HEAL = [10, 16, 24, 36, 60], PRICE = [4, 11, 30, 85, 320]
export const BOON = { mp: '30% маны', rage: 'ярость на 3 хода в бою', ward: 'щит в бою', clean: 'снимает яд и огонь', gold: 'внутри бывают монеты' }
export const MOVE = { calm: 'спокойная', dart: 'рвётся рывками', zig: 'ходит зигзагом', dive: 'ныряет в глубину', heavy: 'тянет как лошадь', sly: 'обманывает', mad: 'бешеная' }
// id|имя|редкость|от-до см|повадка|форма|цвет,брюхо,плавник|узор|особенность|дар|что о ней говорят
const T = {
  river: `karas|Карась-работяга|0|10-32|calm|norm|b89a4a,e8d8a0,8a6a30|scale|||Встаёт раньше петухов. Клюёт из чувства долга.
plotva|Плотва-болтушка|0|9-28|dart|slim|a8b8c0,f0f4f4,c8503a|none|||Пока её тянешь, всё кажется, что она что-то рассказывает.
peskar|Пескарь-мыслитель|0|6-16|calm|slim|9a8a68,e0d4b4,7a6a4c|spot|||Знает, зачем течёт река. Не скажет.
uklej|Уклейка-искра|0|7-18|dart|slim|c8dce8,ffffff,8aa4b4|none|||Мелькнула, и нет её. А нет, вот она, на крючке.
okun|Окунь-задира|1|14-42|dart|norm|6a8a3a,e8dca0,d8502a|bar|spike||Дерётся даже с собственным отражением. Счёт равный.
golavl|Голавль-барин|1|20-60|calm|fat|7a848c,e8e0d0,b04a3a|scale|||Плывёт посередине реки и никому не уступает.
shuka|Щука-налётчица|2|40-115|dart|pike|5a7a3a,d8d8a0,8a4a2a|spot|fang||В животе нашли три пескаря и один сапог.
forel|Форель Тихой реки|2|22-58|zig|norm|b0886a,f8d8c0,e0705a|spot||clean|Чем чище вода, тем она громче смеётся над рыбаками.
osetr|Осётр-старожил|3|90-210|heavy|pike|5a6068,c8c8c0,3a4048|ridge|whisk||Помнит ещё прежнего короля. Отзывается о нём сдержанно.
pismo|Рыба-письмоносец|4|35-70|sly|norm|3f8f8a,f3ead2,e0b44c|scale|letter|mp|Во рту записка: «Меч старше короны». Почерк размыт.`,
  lake: `lesh|Лещ-подушка|0|18-55|calm|flat|b8a47a,f0e4c8,7a6a50|scale|||Плоский, мягкий и вечно сонный.
lin|Линь-лежебока|0|15-48|calm|fat|5a6a2a,c8b04a,3f4a20|none|||Его не ловят. Его уговаривают.
ersh|Ёрш-ворчун|0|6-17|zig|norm|8a7a5a,d8ccb0,5f5440|spot|spike||Колючий снаружи и колючий внутри.
karp|Зеркальный карп|1|25-80|heavy|fat|b07a3a,f0d090,7a4a24|mirror|||В чешуе видно своё лицо. Немного шире, чем хотелось бы.
sudak|Ночной судак|1|30-85|dart|pike|6a7a88,e8ecec,4a5664|bar|||Днём спит. Вы его разбудили, он это запомнит.
nalim|Скользкий налим|1|25-75|sly|eel|6a5a38,d0bc88,4a3e28|spot|whisk||Выскользнул из рук, из сети и из этой истории.
ugor|Угорь-молния|2|45-110|zig|eel|3a4a7a,f0e04a,2a3458|line|glow||Ударил током. Извинился. Ударил ещё раз.
som|Сом-тёзка|2|80-220|heavy|cat|4a4450,b8a8a0,3a3440|none|whisk||Рыбак Сом уверяет, что они не родственники.
luna|Лунный карп|3|40-85|zig|fat|c8d8f8,ffffff,8fa4e0|moon|glow|mp|Поднимается, только когда на него никто не смотрит.
ded|Дед Усач|4|180-320|heavy|cat|3f4a3a,c8c0a0,e0b44c|ridge|crown|ward|Хозяин озера. Отпустил больше рыбаков, чем рыбаки его.`,
  bog: `golov|Головастик-переросток|0|5-19|calm|tad|3f3a34,a8a080,2c2824|none|||Отказался взрослеть. Доволен.
vjun|Болотный вьюн|0|10-30|zig|eel|7a6a30,d8c070,5a4c20|line|||Завязался узлом, пока вы смотрели.
tina|Тинник|0|8-26|calm|fat|5a7a3a,a8b860,3f5a28|moss|||Наполовину рыба, наполовину водоросль. Спорит сам с собой.
zhaba|Рыба-жаба|1|12-34|calm|puff|6a7a34,d8d890,4a5a24|spot|||Квакает, если нажать. Иногда и так.
bych|Гоблинский бычок|1|9-25|mad|norm|7fa548,d8c878,5a3a24|bar|fang||Пытался украсть наживку вместе с удочкой.
piyav|Сытая пиявка|1|8-30|sly|eel|5a2a34,b05a60,3a1a22|none|||Она уже поужинала. Надеемся, что не вами.
zub|Топяной зубастик|2|30-80|dart|pike|4a5a2c,b8b070,8a3a2a|bar|fang|rage|Улыбается во весь рот. Ртов у него хватает.
koryaga|Рыба-коряга|2|40-100|heavy|pike|6a4f34,a08458,7fa84a|moss|||Вы дважды выбрасывали её обратно, думая, что это ветка.
ogon|Блуждающий огонёк|3|20-45|dive|angler|3a3450,8a7ab0,ffd65a|none|lamp|mp|Заманивал путников в топь. Теперь заманивает в уху.
hozyajka|Хозяйка топи|4|120-240|mad|cat|2f4a34,9ac060,c173e0|moss|crown|clean|Гоблины носят ей подарки. Вы унесли подарок у гоблинов.`,
  town: `meluz|Фонтанная мелюзга|0|3-9|dart|slim|8fd0e0,ffffff,5aa0b4|none|||Дети зовут её по именам. Имён сорок, рыбка одна.
puzan|Городской пузан|0|12-30|calm|fat|c8a070,f8e8c8,a07848|scale|||Питается булками Марты. По нему видно.
monet|Монетник|0|10-24|calm|norm|d0a040,fff0a8,9a7028|mirror||gold|Наглотался чужих желаний. Звенит.
golub|Рыба-голубь|1|14-28|zig|norm|8a8fa4,d8dce8,5f6478|bar|||Никто не видел, чтобы она летала. Никто и не спрашивал.
mytar|Рыба-мытарь|1|20-45|sly|norm|4a3a5a,c8b8d8,e0b44c|bar||gold|Кузьма утверждает, что она с ним на одной службе.
fonar|Фонарница|2|15-35|dive|angler|4a4a6a,a8a8d0,ffcf85|none|lamp||Осип считает её седьмым фонарём города.
zolot|Уставшая золотая рыбка|2|12-26|sly|fan|f0a030,ffe9a0,ff7a3a|scale||mp|Желания кончились ещё при прежнем короле. Может дать совет.
ten|Рыба-тень|3|30-60|mad|slim|241c30,5a4a78,c173e0|none|glow|rage|Плывёт следом за тем, у кого нет тени. Ищет чью-то.
korolf|Фонтанный король|4|50-90|heavy|fan|5a7fd8,f0f4ff,e0b44c|scale|crown|ward|Правит двумя фонтанами и одним ведром.`,
  pond: `domash|Домашний карасик|0|8-22|calm|norm|d0a860,fff0d0,a07a40|scale|||Плывёт к берегу, услышав шаги. Зря.
kuvsh|Кувшинница|0|7-18|calm|flat|6ab06a,f0f8d8,f7a8c8|none|||Прячется под листом и думает, что её не видно.
zerk|Прудовое зеркальце|1|10-24|dart|flat|b8d8e0,ffffff,8ab4c0|mirror|||Отражает небо, даже когда его нет.
koir|Алый кои|1|20-55|calm|fat|e04a3a,ffffff,f08a70|patch|||Приносит удачу. Себе не принёс.
koib|Синий кои|1|20-55|zig|fat|3f68c8,ffffff,8aa8f0|patch|||Плывёт против течения. В пруду это непросто.
tykva|Рыба-тыква|2|18-40|calm|puff|e88a2a,ffd08a,5a8a3a|ridge||clean|Выросла на грядке у берега. Так получилось.
kot|Рыба-кот|2|22-44|sly|norm|c8742f,f8e0c0,8a4a1c|bar|ears||Мурлычет. На рыбу не смотрит, ей неловко.
koig|Золотой кои|2|30-70|zig|fat|f0b430,fff4c8,e07a2a|patch||gold|Когда он проплывает, пруд на миг дороже города.
sakura|Рыба-сакура|3|25-50|zig|fan|f4acc8,ffffff,e06a9a|patch|petal|mp|Весной теряет лепестки. Осенью тоже, но грустнее.
drakk|Кои-дракон|4|90-180|mad|eel|d83a2a,ffe9a0,e0b44c|scale|horn|rage|Доплыл до вершины водопада, стал драконом, заскучал, вернулся.`,
  lava: `kilka|Угольная килька|0|4-11|dart|slim|3a2a30,ff7a2e,5a3a34|none|||Продаётся сразу копчёной.
shlak|Шлаковик|0|12-30|calm|fat|5a4a4c,a0705a,ff8a2e|crack|||Скрипит на зубах. Зубы обычно проигрывают.
iskr|Искрица|1|8-20|dart|slim|ff9a3a,fff0a8,ff5a1e|none|glow||Гаснет, если на неё обидеться.
pepel|Пепельный скат|1|30-70|dive|ray|6a5a60,c8b0a8,ff7a2e|spot|||Оставляет за собой след, как от погасшего костра.
perec|Перцовый окунь|2|16-38|mad|norm|c8301e,ffc24a,7a1a12|bar|spike|rage|Один укус, и вы готовы спорить с драконом.
nakov|Рыба-наковальня|2|35-75|heavy|flat|4a4a58,8a8fa0,2c2c38|none|||Гунда предлагала за неё настоящую наковальню.
magma|Магмовый угорь|3|60-140|zig|eel|7a1c10,ffd65a,ff6a2a|crack|fire|ward|Греет руки, если держать его очень издалека.
fenix|Рыба-феникс|4|55-110|mad|fan|ff5a1e,ffe9a0,ffd65a|scale|fire|clean|Съешь её, а утром она снова в реке. И смотрит с укором.`,
  ice: `snetok|Снеток-ледышка|0|4-12|dart|slim|c8e4f4,ffffff,8ab8d4|none|||Хрустит. Даже живой.
sosul|Сосулечник|0|10-28|calm|pike|a8d8f0,f0fcff,6aa8cc|none|ice||Висел вниз головой и считал себя украшением.
golec|Голец стужи|1|20-50|zig|norm|5a8ab0,f0a890,e8f4fa|spot|||Румяный от мороза, а не от стыда.
pingv|Рыба-пингвин|1|18-36|sly|fat|2a3040,ffffff,f0a53c|belly|||Очень просит никому не говорить, что она рыба.
hrust|Хрустальная щука|2|50-100|dart|pike|bfeaff,ffffff,7fc8f0|mirror|fang|ward|Сквозь неё видно дно и немного будущего.
medm|Морозная медуза|2|20-50|dive|squid|a8c8ff,f0f8ff,7fa0f0|none|glow||Не рыба. Но мы ей об этом не скажем.
siyan|Северное сияние|3|40-80|zig|fan|4fd0a8,c8a8ff,7fa8ff|aurora|glow|mp|Когда её вынимают, в зале становится темнее.
kitenok|Ледяной китёнок|4|200-380|heavy|whale|4a7ab0,e8f4ff,3a5f8f|belly|crown|ward|Не мог уместиться в прорубь. Уместился.`,
  temple: `anchous|Храмовый анчоус|0|5-13|dart|slim|5a9a98,d8f4f0,3a7a78|line|||Ходят строем. Молятся хором. На вкус солёные.
krev|Креветка-послушница|0|4-12|calm|shrimp|e8907a,ffd0c0,c86a54|bar|||Дала обет молчания. Нарушать его нечем.
krabo|Краб-отшельник|1|8-24|sly|crab|c8603c,ffb090,8a3a24|none|||Живёт в чужом шлеме. Платит за жильё щипками.
konek|Морской конёк-страж|1|10-26|zig|horse|e0b44c,fff0c8,b07a2a|ridge|||Охранял алтарь. Отвлёкся на червяка.
monsk|Скат-монета|2|35-80|dive|ray|c8a84a,fff0b0,8a6f28|mirror||gold|На спине профиль короля. Король просит себя не есть.
kalm|Кальмар-писец|2|40-95|sly|squid|8a5a9a,e8c8f0,5a3a6a|spot||mp|Записал весь ваш поединок. В своей версии он победил.
udil|Жрец-удильщик|3|45-90|dive|angler|1f3a44,62d3b0,9fffe0|none|lamp|clean|Ловит рыбаков на фонарик. Сегодня день наоборот.
levi|Малый левиафан|4|250-480|mad|eel|1f5a6a,9ff0d8,62d3b0|scale|horn|ward|Малый. Большой смотрел и не одобрил.`,
  sea: `mr_kilka|Килька-попутчица|0|6-14|dart|school|a8c8d8,f4f8fa,6a8a9a|line|||Плывёт туда же, куда все. Куда все, не знает.
mr_bych|Бычок-причальник|0|10-24|calm|norm|8a7450,e0d0a8,5a4a34|spot|||Живёт под досками. Знает все разговоры порта.
mr_kambal|Камбала вверх дном|0|20-50|calm|flat|a08a60,f0e8d8,6a5a3c|spot|||Единственная в порту, кому перевёрнутые дома кажутся правильными.
mr_skumb|Скумбрия-гонец|1|20-45|dart|slim|3a7a9a,e8f4f4,1f4a64|bar|||Очень спешит. Письмо, правда, забыла.
mr_mors|Морской ёж-сосед|1|8-18|sly|puff|3a2a4a,8a6a9a,1c1428|dots|spike||Не рыба. Обижается, когда об этом напоминают.
mr_treska|Треска-плакальщица|1|40-110|heavy|cat|9a8a6a,f0e4cc,6a5c44|scale|whisk||Ходит за кораблями и вздыхает так, что слышно на палубе.
mr_ugor|Угорь из якорной цепи|2|50-120|zig|eel|3a4048,a8b0b8,20242a|line|fang||Считает себя звеном. Кузнец его понимает.
mr_skat|Скат-простыня|2|60-150|heavy|ray|5a7a8a,e8f0f0,3a5260|mirror||clean|Авдотья трижды пыталась его постирать.
mr_mechn|Рыба-меч без рукояти|2|120-260|mad|pike|5a6a8a,e0e8f0,2a3448|none|spike|rage|Ищет рукоять. На вас смотрит с надеждой.
mr_fonar|Фонарщик глубин|3|40-90|sly|puff|2a2438,6a5a8a,8affe8|none|glow|mp|Зажигает огонёк, чтобы вы подошли ближе. Работает на всех.
mr_korol|Королевская сельдь|3|180-400|zig|eel|c8d0e0,ffffff,e0403a|mirror|crown|gold|На голове корона. Чья, не говорит и глаз не поднимает.
mr_utro|Рыба Вчерашнего Дня|4|90-200|sly|norm|e8d8a0,fffbe0,d8602a|mirror|glow|ward|Её уже ловили семь раз. Каждый раз первый.
mr_pugov|Пуговичная рыбка|0|4-14|calm|flat|c88a5a,f0dcc0,8a5a34|dots|||С двумя дырочками посередине. Кнопка просит вернуть, если что.
mr_iskra|Светлая мелочь|0|2-7|zig|school|8affe8,ffffff,3fd8cc|none|glow||Живёт там, где солнца не бывает. Не знает, что оно бывает.
mr_konek|Конёк-почтальон|1|12-30|zig|horse|e0a05a,fff0d0,b0703a|ridge|||Носит письма между затонувшими кораблями. Все письма начинаются со слова «когда».
mr_okno|Оконница|1|20-45|calm|flat|ffd08a,fff6d8,c8863a|bar|glow||Днём висит за чужим стеклом вместо занавески. Подсматривает из вежливости.
mr_osmin|Осьминог-кок|2|40-110|sly|squid|c85a4a,ffd0b0,8a3428|spot|||Восемь рук, и все заняты. На крючок взял девятой.
mr_monet|Монетный лещ|2|30-70|calm|flat|d8b04a,fff0b0,9a7420|mirror||gold|Чешуя старой чеканки. Лавочники берут его на зуб.
mr_zvon|Звонарь|2|35-80|heavy|fat|a8863a,f0dca0,6a5220|scale|||Плавает внутри колокола. Когда нервничает, слышно на берегу.
mr_ostov|Рыба-остов|2|90-190|dart|pike|d8d0bc,ffffff,8a8474|crack|fang||Её давно съели. Ей никто не сказал.
mr_fata|Рыба-фата|3|60-140|zig|fan|e8e0f8,ffffff,b8a8e0|aurora|glow|clean|Плывёт медленно и торжественно. За ней тихо, как в храме.
mr_kapit|Сом-капитан|3|160-320|heavy|cat|4a4a5a,a8a8b8,2a2a38|moss|whisk|ward|Живёт в каюте «Терпения». На стук не выходит.
mr_akula|Немая акула|3|200-420|mad|pike|3a4a5a,c8d4dc,1c2834|none|fang|rage|Хотела что-то сказать. Раскрыла рот, и все уплыли.`,
  garden: `ilka|Илистая змейка|0|20-48|calm|eel|5a7a4a,c8d8a0,3a5a3a|line|||Живёт в иле и считает, что ил — это море.
lotka|Лотосная мальва|0|10-26|dart|slim|e07aa8,f8e0ec,a04a7a|spot|||Прячется под кувшинками и пахнет, как они.
chesh|Чешуйчатый ёрш|0|8-20|zig|norm|6a8a6a,d8e0c0,3a5a4a|scale|spike||Колется, как маленький змей. Обижается, как большой.
skinf|Шкурница|1|30-70|sly|eel|b8c08a,f0f0d0,7a845a|ridge|||Сбрасывает кожу прямо на крючке. Вытащите пустую — значит, перехитрила.
glowa|Бирюзовый вьюн|1|25-60|zig|eel|2fb8a8,b8fff0,1a7a70|line|glow||Светится, когда злится. А злится всегда.
nagka|Нага-малютка|2|40-95|dart|eel|3a6a5a,e8d8a0,d8b04a|spot|fang|rage|Маленькая, но уже с короной из плавников. Шипит на рыбака.
lilyk|Кувшинковый карп|2|35-80|heavy|fat|e0b84a,fff0c0,a07a2a|mirror||mp|Носит на спине лист кувшинки. Кувшинка не против.
mothr|Дочь Матери Кож|3|90-180|mad|eel|d8b04a,fff0c0,8a6a1a|ridge|crown|ward|Золотая. Смотрит на вас так, будто вы уже встречались. Сорок один раз.
echo|Эхо-сом|3|80-200|heavy|cat|3a4a5a,a8b8c0,2a3440|none|whisk|clean|Повторяет последнее, что сказал рыбак. Только хуже.
coil|Великий Змей Заводей|4|200-380|mad|eel|1f5a50,8affe0,ffd04a|ridge|glow|ward|Свернулся кольцом на дне ещё до того, как здесь вырос Сад. Отпускает только тех, кто держит ритм.`,
  glow: `sporm|Споровый малёк|0|4-12|calm|tad|e8c8a0,fff4e0,b08a60|spot|||Чихните, и их станет вдвое больше.
lisich|Рыба-лисичка|0|8-20|dart|norm|f0a03a,ffe0a0,c8702a|none|||Прикидывается грибом. Грибники в ярости.
svetl|Светлячковая стайка|1|3-8|zig|school|d8ff7a,ffffff,9fe05a|none|glow||Считается за одну рыбу. Они не возражают.
pled|Моховой плед|1|40-90|heavy|ray|4f7a3a,a8c87a,3a5a2c|moss|||Тёплый. Мягкий. Обиделся.
muho|Мухоморный шар|2|14-30|sly|puff|d0342c,ffffff,f3e8d0|dots|spike|rage|Есть можно. Один раз точно можно.
sonn|Сонный конёк|2|12-28|dive|horse|a68ad0,f0e8ff,7a5ab0|none||mp|Заснул на крючке. Пришлось ждать.
zvezd|Звезда пещер|3|18-40|mad|star|ffe27a,fff8d0,ff9ac0|none|glow|clean|Упала с неба, провалилась под землю, освоилась.
spyash|Спящий под грибницей|4|150-300|heavy|whale|4a3a7a,c8a8ff,8ae8ff|aurora|crown|ward|Вся пещера растёт у него на спине. Он не против.`,
}
export const JUNK = { boot: ['Старый сапог', 'Левый. Где-то по лесу хромает его хозяин.'], bucket: ['Дырявое ведро', 'Воду не держит, зато держит характер.'], weed: ['Клубок тины', 'На ощупь как похлёбка в таверне.'], wig: ['Чей-то парик', 'Высох и смотрит с упрёком.'], spoon: ['Серебряная ложка', 'С монограммой. Кто-то ел суп прямо в реке.'], edict: ['Размокший указ Царя', 'Разобрать можно только слово «запрещается».'], doll: ['Кукла без головы', 'Лучше положить обратно. Не получается, вернулась.'], helm: ['Ржавый шлем', 'Внутри жил пескарь. Съехал без предупреждения.'], bones: ['Рыба «Не доплыла»', 'Голова, хвост и честный взгляд. Остальное съели по дороге наверх.'], bow: ['Крючок с бантиком', 'Кто-то на глубине разогнул его и завязал бантиком. Аккуратно.'] }
export const FISH = {}
for (const w in T) for (const l of T[w].split('\n')) { const [id, name, rar, len, move, shape, col, pat, ex, boon, text] = l.split('|'), [a, b] = len.split('-').map(Number), r = +rar, [c, belly, fin] = col.split(',').map(x => '#' + x); FISH[id] = { id, name, w, rar: r, a, b, move, shape, c, belly, fin, pat, ex, boon, text, heal: HEAL[r], lvl: WATERS[w].lvl + (r > 2 ? r - 1 : 0), price: PRICE[r] * (1 + (WATERS[w].lvl - 1) * .25) | 0 } }
export const inWater = w => Object.values(FISH).filter(f => f.w === w)
// ─── Удочки ───
export const RODS = [{ name: 'Ивовый прут', cost: 0, zone: 0, line: 0, luck: 0, text: 'Верный. Гнётся от взгляда.' }, { name: 'Ореховая удочка', cost: 350, zone: .03, line: .12, luck: 4, text: 'Зона шире, леска крепче.' }, { name: 'Удочка с колокольчиком', cost: 1400, zone: .045, line: .2, luck: 8, text: 'Колокольчик звенит раньше, чем рыба передумает.' }, { name: 'Эльфийский шёлк', cost: 5200, zone: .07, line: .32, luck: 14, text: 'Леска поёт. Рыба заслушивается.' }, { name: 'Драконий ус', cost: 16000, zone: .1, line: .45, luck: 22, text: 'Не спрашивайте, как достали ус.' }]
export const rodOf = h => RODS[h.rod | 0] || RODS[0]
export const angler = h => { const n = Object.entries(h.log?.fish || {}).reduce((a, [id, v]) => a + (FISH[id] ? v[0] * (1 + FISH[id].rar * 2) : 0), 0); return 1 + Math.floor(Math.sqrt(n / 3)) }
// кого зацепили: cast 0..1 — насколько точен заброс
export function bite(w, h, cast, rnd = Math.random) {
  if (rnd() < .09 - cast * .05) return { junk: Object.keys(JUNK)[Math.floor(rnd() * Object.keys(JUNK).length)] }
  const luck = rodOf(h).luck + cast * 14 + Math.min(12, angler(h) * .6), ws = [52 - luck * .7, 27, 13 + luck * .35, 4.2 + luck * .2, .8 + luck * .075]; let x = rnd() * ws.reduce((a, b) => a + b), r = 0; while (x > ws[r] && r < 4) x -= ws[r++]
  const l = inWater(w), o = l.filter(f => f.rar === r), f = (o.length ? o : l.filter(f => f.rar < r))[Math.floor(rnd() * (o.length || l.filter(f => f.rar < r).length))], k = Math.pow(rnd(), 1.5) * .85 + cast * .15; return { f, cm: Math.round(f.a + (f.b - f.a) * k) }
}
// ─── Борьба. Рыба ходит влево-вправо (x от −1 до 1), игрок держит над ней луч. В луче рыба подтягивается, вне луча растёт натяжение лески ───
export class Fight {
  constructor(f, h, rnd = Math.random) {
    const R = rodOf(h), d = f ? f.rar : 0; this.f = f; this.r = rnd; this.x = (rnd() - .5) * .6; this.tx = this.x; this.vx = 0; this.z = 0; this.vz = 0; this.dist = 1; this.ten = .25; this.t = 0; this.top = .25; this.hid = 0; this.next = .8; this.hop = 3 + rnd() * 2.5; this.leap = null; this.good = 0; this.chest = null; this.got = false; this.cover = 0; this.chestAt = rnd() < .3 ? 2.5 + rnd() * 3 : 99
    this.half = .29 - d * .018 + R.zone; this.speed = .62 + d * .13; this.reel = .145 - d * .017 + R.line * .05; this.pull = (.26 + d * .05) * (1 - R.line * .6) * (1 - Math.min(.2, angler(h) * .01)); this.over = null; this.move = f ? f.move : 'calm'
  }
  swim(dt) {
    const m = this.move, r = this.r, sp = this.speed; let k = sp, kind = m
    if (m === 'mad') kind = ['dart', 'zig', 'dive', 'sly'][Math.floor(this.t / 2.6) % 4]
    if ((this.next -= dt) <= 0) {
      if (kind === 'dart') { this.tx = (r() * 2 - 1) * .92; this.burst = 1; this.next = .75 + r() * .9 } else if (kind === 'sly') { const away = this.x > 0 ? -1 : 1; if (!this.feint) { this.feint = away; this.tx = Math.max(-.9, Math.min(.9, this.x - away * .22)); this.next = .34 } else { this.tx = this.feint * (.35 + r() * .55); this.feint = 0; this.burst = 1; this.next = 1.3 + r() * .9 } } else if (kind === 'heavy') { this.tx = (this.tx > 0 ? -1 : 1) * (.6 + r() * .35); this.next = 1.9 + r() * 1.3 } else if (kind === 'dive') { this.tx = (r() * 2 - 1) * .85; this.next = 1.3 + r() * .8; if (r() < .55 && this.t > 2) this.hid = .85 } else { this.tx = (r() * 2 - 1) * .85; this.next = 1 + r() * 1.1 }
    }
    if (kind === 'zig') { this.tx = Math.sin(this.t * (1.05 + sp * .62)) * .7; k = sp * 1.7 } if (kind === 'heavy') k = sp * .68; if (this.burst) k = sp * (kind === 'sly' ? 1.75 : 2.6)
    const d = this.tx - this.x, v = Math.sign(d) * Math.min(Math.abs(d) * 6, k); this.vx += (v - this.vx) * Math.min(1, dt * 9); this.x = Math.max(-.97, Math.min(.97, this.x + this.vx * dt)); if (Math.abs(d) < .05) this.burst = 0; this.hid = Math.max(0, this.hid - dt)
  }
  // dir: −1, 0, 1 с клавиш; to: куда тянет палец, или null
  step(dt, dir = 0, to = null) {
    if (this.over) return; this.t += dt; this.swim(dt); const want = to !== null ? Math.max(-2.3, Math.min(2.3, (to - this.z) * 11)) : dir * 1.75; this.vz += (want - this.vz) * Math.min(1, dt * 14); this.z = Math.max(-1 + this.half * .6, Math.min(1 - this.half * .6, this.z + this.vz * dt))
    this.on = Math.abs(this.x - this.z) < this.half; const late = 1 + Math.max(0, this.t - 26) * .04
    if (this.on) { this.dist -= this.reel * (this.move === 'heavy' ? .95 : 1) * dt; this.ten -= .24 * dt; this.good += dt } else { this.ten += this.pull * (this.move === 'heavy' ? 1.04 : 1) * late * dt; this.dist = Math.min(1, this.dist + .035 * dt) }
    this.ten = Math.max(0, this.ten); this.top = Math.max(this.top, this.ten)
    if (this.leap) { if ((this.leap.t -= dt) < -.18) { this.leap = null; this.ten += .05 } } else if ((this.hop -= dt) < 0 && this.f) { this.leap = { t: 1 }; this.hop = 4.5 + this.r() * 3 }
    if (!this.chest && this.t > this.chestAt) { this.chest = { x: (this.r() * 2 - 1) * .8, t: 6 }; this.chestAt = 99 } if (this.chest && !this.got) { if ((this.chest.t -= dt) < 0) this.chest = null; else if (Math.abs(this.chest.x - this.z) < this.half) { if ((this.cover += dt) > 1.1) this.got = true } }
    if (this.dist <= 0) this.over = 'win'; else if (this.ten >= 1) this.over = 'snap'
  }
  // подсечка в прыжке: жать, когда кольцо сошлось
  tap() { const l = this.leap; if (!l || this.over) return null; this.leap = null; if (Math.abs(l.t) <= .2) { this.dist -= .17; this.ten = Math.max(0, this.ten - .2); if (this.dist <= 0) this.over = 'win'; return true } this.ten += .1; return false }
  get perfect() { return this.over === 'win' && this.top < .5 }
}

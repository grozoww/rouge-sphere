import type { BossId, EnemyId, GearSlot, PlanetId, Rarity, WeaponId } from '../core/types';
import type { Texts } from './en';
import { gearNames, join, plurals, type GearEffectTexts, type PlanetTexts, type StatTexts, type UpgradeTexts, type WeaponTexts } from './text';

const n = plurals('uk');
const SCALES = 'Бонус до шкоди враховується.';
const rarity: Record<Rarity, string> = { common: 'Звичайне', rare: 'Рідкісне', epic: 'Епічне', legendary: 'Легендарне' };
/** "Зброя" is feminine. */
const gunRarity: Record<Rarity, string> = { common: 'Звичайна', rare: 'Рідкісна', epic: 'Епічна', legendary: 'Легендарна' };
const slot: Record<GearSlot, string> = { helmet: 'Шолом', suit: 'Костюм', boots: 'Черевики', core: 'Ядро' };
const kindOf: Record<Rarity, Record<GearSlot, string>> = {
  common: { helmet: 'Звичайний шолом', suit: 'Звичайний костюм', boots: 'Звичайні черевики', core: 'Звичайне ядро' },
  rare: { helmet: 'Рідкісний шолом', suit: 'Рідкісний костюм', boots: 'Рідкісні черевики', core: 'Рідкісне ядро' },
  epic: { helmet: 'Епічний шолом', suit: 'Епічний костюм', boots: 'Епічні черевики', core: 'Епічне ядро' },
  legendary: { helmet: 'Легендарний шолом', suit: 'Легендарний костюм', boots: 'Легендарні черевики', core: 'Легендарне ядро' },
};
const enemy: Record<EnemyId, string> = {
  grub: 'Личинка', spitter: 'Плювака', hopper: 'Стрибун', brute: 'Громило', dasher: 'Таран', bomber: 'Підривник',
  shielder: 'Щитоносець', burrower: 'Землерий', broodmother: 'Мати виводку', floater: 'Літун',
  boss_hive: 'Матріарх вулика', boss_magma: 'Магматичний колос', boss_frost: 'Крижаний змій',
  goblin: 'Різдвяний гоблін', snowman: 'Сніговик', present: 'Подарунок із таймером', yulecat: 'Йольський кіт', wraith: 'Крижаний привид', krampus: 'Крампус', icegolem: 'Крижаний голем',
  boss_humbug: 'Барон Дурниця',
  mask: 'Маска храму', sentinel: 'Кам’яний вартовий', totem: 'Тотем', boss_titan: 'Титан храму',
  rat: 'Склеповий щур', archer: 'Мертвий арбалетник', gargoyle: 'Гаргуйля', knight: 'Чорний лицар', boss_king: 'Проклятий король',
};
const planets: PlanetTexts = {
  mossara: { name: 'Моссара', tagline: 'Джунглі, що дихають', about: 'Сяйливі гриби, теплий туман і вулик, який тебе вже помітив.' },
  ruinara: { name: 'Руїнара', tagline: 'Поглинутий храм', about: 'Джунглі забрали це місто назад. Деякі статуї лише сплять.' },
  cindral: { name: 'Сіндрал', tagline: 'Тріснута піч', about: 'Чорний базальт над розплавленим ядром. Дивись під ноги.' },
  glacius: { name: 'Глаціус', tagline: 'Мовчазний уламок', about: 'Кристали й мертве світло. Крига тонка, і під нею хтось плаває.' },
  arkholm: { name: 'Аркгольм', tagline: 'Останній замок', about: 'Король украв світло й замкнув брами. Його варта ніколи не спить, бо вона мертва.' },
  yulheim: { name: 'Юльгайм', tagline: 'Найдовша ніч', about: 'Хтось украв подарунки. Санта послав по них найкращих ельфів. Обережно, гаряче какао.' },
};
const weapons: WeaponTexts = {
  blaster: { name: 'Зоряний бластер', about: () => 'Надійні згустки плазми. Точний, рівний, ніколи не підводить.' },
  scatter: { name: 'Картечна паща', about: () => 'Широкий залп дробу відкидає натовп назад. Зблизька смертельно небезпечна.' },
  pulse: { name: 'Імпульсний голкомет', about: () => 'Потік дрібних зарядів. Дуже швидкий, трохи неточний.' },
  rail: { name: 'Рейковий спис', about: () => 'Повільний і важкий. Промінь б’є миттєво й проходить крізь усіх ворогів на лінії.' },
  arc: { name: 'Дугова котушка', about: ({ weapons: { arc } }) => `Блискавка сама знаходить ціль і перескакує ще на ${arc.jumps}, понад будь-яким укриттям. Шанс шоку ${arc.shock}.` },
  launcher: { name: 'Бум-труба', about: ({ weapons: { launcher } }) => `Ракети вибухають у радіусі ${launcher.radius} м: від влучання або наприкінці польоту.` },
  flamer: { name: 'Драконячий плювок', about: () => 'Короткий конус вогню проходить крізь усе й підпалює.' },
  disc: { name: 'Диск-бумеранг', about: () => 'Ріже ворогів дорогою туди і ще раз дорогою назад до тебе.' },
  snowball: { name: 'Сніжкостріл', about: ({ weapons: { snowball } }) => `Ліпить і пускає сніжки. ${snowball.chill} з них холодять: ворог сповільнюється, а після кількох влучань замерзає наскрізь.` },
  icicle: { name: 'Крижаний лук', about: ({ weapons: { icicle } }) => `Довгі, гострі, швидкі бурульки. Кожна пробиває ворогів наскрізь (${icicle.pierce}) і застрягає в наступному.` },
  cane: { name: 'Цукеркова тростина', about: () => 'Дві тростини розлітаються виделкою, ріжуть натовп і повертаються до тебе.' },
  gift: { name: 'Подарункова мортира', about: ({ weapons: { gift } }) => `Закидає подарунок через будь-яку перешкоду. Він падає на ціль і вибухає в радіусі ${gift.radius} м.` },
};
const upgrades: UpgradeTexts = {
  overcharge: { name: 'Перезаряджені комірки' },
  cycler: { name: 'Швидкий затвор', about: () => 'Зброя швидше холоне й перезаряджається.' },
  hide: { name: 'Товста шкура' },
  knit: { name: 'Повільне загоєння' },
  plating: { name: 'Бронекостюм' },
  boots: { name: 'Легкий крок' },
  optics: { name: 'Гостра оптика' },
  springs: { name: 'Тугі пружини' },
  tractor: { name: 'Притягальне поле' },
  scavenger: { name: 'Лахмітник' },
  barrels: { name: 'Гарячі стволи' },
  luck: { name: 'Щаслива зірка', about: () => 'Карти й спорядження частіше бувають рідкісними.' },
  edge: { name: 'Гостра грань' },
  burst: { name: 'Широкий вибух', about: ({ upgrades: { burst } }) => `Діє на зброю: ${join(burst.weapons, 'і')}. А також на радіус вибухів і аур від покращень та спорядження.` },
  drill: { name: 'Свердла', about: ({ upgrades: { drill } }) => `Постріли пробивають ще 1 ворога. ${drill.arc ? 'Дугова котушка натомість робить зайвий стрибок. ' : ''}І так пробивають усіх: ${join(drill.endless, 'і')}.` },
  leech: { name: 'Котушка-п’явка', about: ({ upgrades: { leech } }) => `Не більше ${leech.cap} здоров’я за секунду.` },
  incendiary: { name: 'Запальні кулі', about: ({ upgrades: { incendiary: u } }) => `Постріли підпалюють ворогів із шансом ${u.chance}. Кожен повтор додає ${u.chance}.` },
  shockwave: { name: 'Звуковий ривок', about: ({ upgrades: { shockwave: u } }) => `Наприкінці ривка всі в радіусі ${u.radius} м отримують ${u.damage} шкоди й відлітають. Кожен повтор додає ${u.damage}. ${SCALES}` },
  thorns: { name: 'Зла броня', about: ({ upgrades: { thorns: u } }) => `Коли ворог б’є тебе, усі в радіусі ${u.radius} м отримують ${u.damage} шкоди. Кожен повтор додає ${u.damage}. ${SCALES}` },
  streak: { name: 'Кривавий азарт', about: ({ upgrades: { streak: u } }) => `Кожне вбивство дає ${u.perKill} швидкості бігу та стрільби на ${u.time} с, рахується до ${u.kills} вбивств. Кожен повтор додає ${u.perKill} за вбивство.` },
  homing: { name: 'Чипи наведення', about: ({ upgrades: { homing } }) => `Постріли завертають до найближчого ворога. Повтор подвоює швидкість повороту. Не діє на зброю: ${join(homing.not, 'і')}.` },
  split: { name: 'Роздільний патронник', about: ({ upgrades: { split: u } }) => `Усі снаряди пострілу разом завдають на ${u.bonus} більше базової шкоди.${u.arc ? ' Дугова котушка отримує шкоду, але не снаряд.' : ''}` },
  volatile: { name: 'Нестабільні заряди', about: ({ upgrades: { volatile: u } }) => `Кожен ${u.every}-й постріл вибухає в радіусі ${u.radius} м зі шкодою цього пострілу. Кожен повтор: на 1 постріл раніше. ${u.rockets ? 'Ракети' : 'Подарунки'} натомість отримують стільки ж радіуса.` },
  drone: { name: 'Дрон на орбіті', about: ({ upgrades: { drone: u } }) => `Дрон кружляє поруч і стріляє в найближчого ворога в радіусі ${u.range} м: ${u.damage} шкоди кожні ${u.period} с. Кожен повтор додає дрона. ${SCALES}` },
  wildfire: { name: 'Лісова пожежа', about: ({ upgrades: { wildfire: u } }) => `Ворог, що горить, помираючи, вибухає: ${u.damage} шкоди в радіусі ${u.radius} м, і вогонь іде далі. Повтор подвоює шкоду. ${SCALES}` },
  chill: { name: 'Поле холоду', about: ({ upgrades: { chill: u } }) => `Вороги в радіусі ${u.radius} м сповільнені й отримують ${u.dps} шкоди за секунду. Через ${u.after} с усередині вони замерзають на ${u.frozen} с, окрім босів. Кожен повтор додає ${u.dps} шкоди та ${u.perStack} м. ${SCALES}` },
  execute: { name: 'Останнє попередження', about: ({ upgrades: { execute: u } }) => `Твої влучання добивають ворогів, у яких менше ніж ${u.below} здоров’я. Окрім босів. З повтором поріг ${u.below2}.` },
  storm: { name: 'Грозові крити', about: ({ upgrades: { storm: u } }) => `Крити б’ють блискавкою по ворогах поруч: цілей ${u.targets}, радіус ${u.radius} м, ${u.share} шкоди удару. Кожен повтор додає ціль.` },
  glass: { name: 'Скляне серце' },
};
const gearEffects: GearEffectTexts = {
  scrap_rush: ({ gear: { scrap_rush: g } }) => `Кожен підібраний брухт дає ${g.perScrap} скорострільності на ${g.time} с, до ${g.max}.`,
  berserk: ({ gear: { berserk: g } }) => `Що менше здоров’я, то сильніший удар: до ${g.max} шкоди зверху.`,
  second_wind: ({ gear: { second_wind: g } }) => `Раз за хвилю смертельний удар лишає тобі ${g.hp} здоров’я та невразливість на ${g.immune} с.`,
  frost_shell: ({ gear: { frost_shell: g } }) => `Коли ворог б’є тебе, усі в радіусі ${g.radius} м отримують ${g.damage} шкоди й сповільнюються на ${g.slow} с. Перезарядка ${g.cooldown} с. ${SCALES}`,
  ember_trail: ({ gear: { ember_trail: g } }) => `За тобою лишається вогняний слід на ${g.time} с: ${g.dps} шкоди за секунду. ${SCALES}`,
  phase_soles: ({ gear: { phase_soles: g } }) => `Кожне вбивство скорочує перезарядку ривка на ${g.refund} с.`,
  nova: ({ gear: { nova: g } }) => `Кожні ${g.period} с імпульс завдає ворогам у радіусі ${g.radius} м ${g.damage} шкоди. ${SCALES}`,
  quickdraw: ({ gear: { quickdraw: g } }) => `Зміна зброї дає ${g.damage} шкоди на ${g.time} с.`,
};
const stats: StatTexts = {
  maxHp: 'Макс. здоров’я', regen: 'Відновлення', armor: 'Броня', moveSpeed: 'Швидкість бігу', dashCooldown: 'Перезарядка ривка', damage: 'Шкода', fireRate: 'Скорострільність',
  critChance: 'Шанс криту', critDamage: 'Шкода криту', projectileCount: 'Дод. снаряди', pierce: 'Пробиття', projectileSpeed: 'Швидкість снарядів', area: 'Радіус вибуху',
  lifesteal: 'Вампіризм', pickupRadius: 'Радіус підбору', scrapGain: 'Здобич брухту', luck: 'Удача',
};
const bonus: StatTexts = {
  maxHp: 'до макс. здоров’я', regen: 'здоров’я за секунду', armor: 'до захисту від шкоди', moveSpeed: 'до швидкості бігу', dashCooldown: 'до перезарядки ривка', damage: 'до шкоди', fireRate: 'до скорострільності',
  critChance: 'до шансу криту', critDamage: 'до шкоди криту', projectileCount: 'снаряд', pierce: 'до пробиття', projectileSpeed: 'до швидкості снарядів', area: 'до розміру вибухів',
  lifesteal: 'завданої шкоди повертається здоров’ям', pickupRadius: 'до радіуса підбору', scrapGain: 'до здобичі брухту', luck: 'до удачі',
};
const waves = (w: number) => `${w} ${n(w, 'хвиля', 'хвилі', 'хвиль')}`;

export const uk: Texts = {
  decimal: ',',
  units: { perSecond: '/с', speed: ' м/с', metres: ' м', seconds: ' с' },
  inline: (label) => label.toLowerCase(),
  rarity, slot, enemy, planets, weapons, upgrades,
  feed: {
    heat: { name: 'Пострілів до перегріву', about: 'Дай охолонути завчасно: після перегріву чекати довше.' },
    clip: { name: 'Магазин', about: 'Перезаряджається, коли порожній. У руках чи за спиною.' },
    charge: { name: 'Заряди', about: 'Відновлюються самі.' },
  },
  gear: {
    name: gearNames({
      nouns: {
        visor: ['m', 'візор'], dome: ['m', 'купол'], fishbowl: ['m', 'акваріум'], crown: ['f', 'корона'],
        suit: ['m', 'костюм'], carapace: ['m', 'панцир'], shell: ['f', 'оболонка'], harness: ['f', 'збруя'],
        boots: ['pl', 'черевики'], treads: ['pl', 'гусениці'], stompers: ['pl', 'топтуни'], skippers: ['pl', 'стрибунці'],
        core: ['n', 'ядро'], reactor: ['m', 'реактор'], cell: ['f', 'комірка'], heart: ['n', 'серце'],
      },
      prefixes: {
        worn: ['Потертий', 'Потерта', 'Потерте', 'Потерті'], patched: ['Залатаний', 'Залатана', 'Залатане', 'Залатані'], dented: ['Пом’ятий', 'Пом’ята', 'Пом’яте', 'Пом’яті'],
        issue: ['Казенний', 'Казенна', 'Казенне', 'Казенні'], spare: ['Запасний', 'Запасна', 'Запасне', 'Запасні'],
        tuned: ['Налаштований', 'Налаштована', 'Налаштоване', 'Налаштовані'], polished: ['Полірований', 'Полірована', 'Поліроване', 'Поліровані'],
        scout: ['Розвідницький', 'Розвідницька', 'Розвідницьке', 'Розвідницькі'], reinforced: ['Посилений', 'Посилена', 'Посилене', 'Посилені'], charged: ['Заряджений', 'Заряджена', 'Заряджене', 'Заряджені'],
        void: ['Бездонний', 'Бездонна', 'Бездонне', 'Бездонні'], prism: ['Призматичний', 'Призматична', 'Призматичне', 'Призматичні'], gravity: ['Гравітаційний', 'Гравітаційна', 'Гравітаційне', 'Гравітаційні'],
        phantom: ['Примарний', 'Примарна', 'Примарне', 'Примарні'], comet: ['Кометний', 'Кометна', 'Кометне', 'Кометні'],
        singularity: ['Сингулярний', 'Сингулярна', 'Сингулярне', 'Сингулярні'], starborn: ['Зоренароджений', 'Зоренароджена', 'Зоренароджене', 'Зоренароджені'],
        eclipse: ['Затемнений', 'Затемнена', 'Затемнене', 'Затемнені'], supernova: ['Надновий', 'Наднова', 'Наднове', 'Наднові'], eternal: ['Вічний', 'Вічна', 'Вічне', 'Вічні'],
      },
      effects: {
        scrap_rush: 'сороки', berserk: 'люті', second_wind: 'другого подиху', frost_shell: 'чорної криги',
        ember_trail: 'жарин', phase_soles: 'миті', nova: 'спалаху', quickdraw: 'швидкої руки',
      },
    }),
    kind: (r, s) => kindOf[r][s],
    effects: gearEffects,
  },
  stats, bonus,

  ui: {
    on: 'Увімк', off: 'Вимк', back: 'Назад', close: 'Закрити', done: 'Готово', settings: 'Налаштування', controls: 'Керування', inventory: 'Інвентар', pause: 'Пауза', dash: 'Ривок',
    fullscreen: 'Повний екран', coop: 'Кооператив', kills: 'Вбивства', damage: 'Шкода',
    level: (lv) => `Рів. ${lv}`,
    taken: (now, max) => `Взято ${now} з ${max}`,
    gun: (r, lv) => `${gunRarity[r]}, рівень ${lv}`,
    upgrade: (r, now, max) => `${rarity[r]}, взято ${now} з ${max}`,
    player: (i) => `Гравець ${i}`,
    noPad: 'Немає геймпада. Натисни на ньому кнопку.',
  },
  menu: {
    play: 'Грати', locked: 'Закрито', holidayUntil: 'До 1 березня', waves,
    clearFirst: (p: PlanetId) => `Спершу ${planets[p].name}`,
    facts: (boss: BossId, strength) => `Бос: ${enemy[boss]}. Сила ворогів ×${strength}.`,
  },
  settings: {
    language: 'Мова', sound: 'Звук', combat: 'Бій', picture: 'Картинка',
    master: 'Загальна гучність', sfx: 'Ефекти', music: 'Музика',
    autoFire: 'Автострільба', autoFireHint: 'Стріляє, навіть якщо не тримати кнопку', autoAim: 'Автоприціл', autoAimHint: 'Цілиться в найближчого ворога, а не за мишею',
    damageNumbers: 'Цифри шкоди', vibration: 'Вібрація', vibrationHint: 'Віддача геймпада й телефона',
    quality: 'Якість', qualityHint: 'Знизь, якщо гра гальмує', low: 'Низька', medium: 'Середня', high: 'Висока',
    cameraZoom: 'Відстань камери', screenShake: 'Тремтіння екрана', showFps: 'Лічильник FPS',
    fullscreenHint: 'Клавіша F вмикає та вимикає', fullscreenRefused: 'Браузеру потрібен клік або клавіша F',
    reset: 'Скинути налаштування',
  },
  controls: {
    mouse: 'Клавіатура', mouseNote: 'У меню працюють стрілки та Enter.',
    gamepad: 'Геймпад', gamepadNote: 'Будь-який геймпад типу Xbox. Натисни кнопку, щоб він прокинувся.',
    touch: 'Сенсор', touchNote: 'Стіки з’являються там, де ти ставиш пальці.',
    move: 'Біг', aim: 'Приціл', fire: 'Вогонь', dash: 'Ривок крізь небезпеку', switchGun: 'Змінити зброю', reload: 'Перезарядити завчасно', tapAgain: 'Торкнись зброї в руках', gear: 'Спорядження і стати', debug: 'Панель налагодження',
    nextGun: 'Наступна або попередня зброя', menus: 'Вибір і назад у меню', reroll: 'Інші карти, розібрати річ',
    aimFire: 'Приціл і вогонь', nearest: 'Цілитися в найближчого ворога',
    mouseMove: 'Рухай', holdLeft: 'Тримай ліву', wheel: 'Коліщатко', leftThumb: 'Лівий палець', rightThumb: 'Правий палець', thumbOff: 'Забери правий палець', bigButton: 'Велика кнопка', tapGun: 'Торкнись зброї', topRight: 'Праворуч угорі',
  },
  pause: {
    title: 'Пауза', resume: 'Продовжити', restart: 'Почати спочатку', quit: 'Вийти в меню', loseRun: 'Кинути забіг?', debug: 'Панель налагодження',
    where: (p, wave, total) => `${planets[p].name}, хвиля ${wave} з ${total}`,
    run: (time, kills) => `Час ${time}, вбивств: ${kills}`,
    padLost: 'лишився без геймпада. Натисни кнопку на ньому або на іншому.',
  },
  lobby: {
    start: 'Почати', rules: 'Від двох до чотирьох гравців на одному екрані. Клавіатура з мишею підходить для гри вдвох.', needTwo: 'Для кооперативу потрібно щонайменше двоє гравців.',
    keyboard: 'Клавіатура й миша', gamepad: 'Геймпад', leave: 'Вийти', or: 'або', toJoin: 'щоб увійти',
    landing: (p) => `Місце висадки: ${planets[p].name}.`,
    padGone: 'Геймпад від’єднався.', padUnknown: 'Браузер не знає розкладки цього геймпада. Спробуй інший браузер або геймпад типу Xbox.',
    full: 'Усі чотири місця зайняті.', keyboardForTwo: 'З клавіатурою можна грати лише вдвох.',
    keyboardOut: 'Утрьох і вчотирьох кожному потрібен геймпад. Спершу прибери клавіатуру: натисни Esc.',
  },
  hud: {
    wave: (w, total) => `Хвиля ${w}/${total}`,
    putOn: 'вже на тобі', blocked: 'Блок', isDown: 'Впав', youAreDown: 'Тебе збили з ніг', helpComes: 'Напарник поруч допоможе встати.',
    mate: (i, down, dist) => `Г${i} ${!down ? dist : dist ? `потрібна допомога, ${dist}` : 'потрібна допомога'}`,
    waveStart: (w) => `Хвиля ${w}`, ofTotal: (total) => `з ${total}`, finalWave: 'Остання хвиля', waveCleared: 'Хвилю відбито',
    santa: 'Санта вже летить', santaHint: 'Його бомби б’ють лише монстрів',
  },
  goals: {
    beacons: (count) => `Запали ${count} маяки`, cells: (count) => `Віднеси ${count} батареї до станції`,
    signs: 'Ставай на знаки в тому порядку, як вони спалахують', plates: (count) => `Натисни всі ${count} плити разом`, carryStone: 'Неси на плиту', wrong: 'Не той знак', watch: 'Дивись порядок ще раз',
    light: (count) => `Проведи світло через усі ${count} дзеркала до брами`, turnMirror: 'Стій тут, щоб повернути дзеркало', shut: 'Брама зачинена', darkMirror: 'Світло має торкнутися кожного дзеркала',
    shipHere: 'Твій корабель прилетів', shipRun: 'Біжи до нього, поки є скрині', horde: 'Їх стає більше', hordeMost: 'Сюди йде вся планета', shipGo: 'Мерщій на корабель', carry: 'Неси до станції', throwIt: 'кинути', stand: 'Стань у коло', poor: 'Не вистачає',
    altar: { blood: 'Вівтар крові', duel: 'Вівтар двобою', greed: 'Вівтар жадібності', trade: 'Вівтар обміну' },
    offer: {
      blood: (hp) => `Забирає ${hp} здоров’я, дає скриню`, duel: (elites) => `Нападуть ${elites} елітні, у кожного скриня`,
      greed: (crowd) => `Ворогів більше на ${crowd}, але після хвилі ще одна картка`, trade: (scrap) => `Коштує ${scrap} брухту, дає скриню`,
    },
  },
  reward: {
    again: 'Після цієї картки вибереш ще одну.',
    pick: 'Вибери одне', cleared: (w) => `Хвилю ${w} відбито`, clearedOf: (w, total) => `Хвилю ${w} з ${total} відбито.`, nothing: 'Цього разу вибирати нічого.',
    ready: 'Готово', waiting: 'Інші ще вибирають.',
    full: 'Усі три слоти зайняті', replace: (w: WeaponId) => `Нова зброя: ${weapons[w].name}. Що вона замінить? Стара зникне назавжди.`, toCards: 'Назад до карт',
    reroll: 'Інші карти', skip: 'Пропустити', next: 'Далі',
    of: (now, max) => `${now} з ${max}`, levelUp: (from, to) => `Рівень ${from} → ${to}`, newGun: 'Нова зброя',
    change: (from, to) => `${from} → ${to}`, rate: 'Пострілів за секунду', range: 'Дальність',
  },
  inventory: {
    wearing: 'Одягнено', weapons: 'Зброя', upgrades: 'Покращення', stats: 'Стати', bag: (now, max) => `Сумка ${now}/${max}`,
    empty: 'Порожньо', freeSlot: 'Вільний слот', gunsDrop: 'Зброю дають після хвиль', gearDrops: 'Спорядження падає з еліти, босів і зі скринь.', noUpgrades: 'Одне на вибір після кожної хвилі.',
    insteadOf: (item) => `Замість: ${item}`, same: 'Ті самі стати', loses: (effect) => `Зникне: ${effect}`,
    beforeBonuses: 'шкоди без бонусів', perSecond: 'пострілів за секунду', range: 'дальність',
    clickOff: 'Клік: зняти', padOff: 'A: зняти', clickSwap: 'Клік: замінити, X: розібрати', padSwap: 'A: замінити, X: розібрати', clickWear: 'Клік: одягнути, X: розібрати', padWear: 'A: одягнути, X: розібрати',
    mouseNote: 'Клік: одягнути. X або права кнопка: розібрати на брухт.', padNote: 'A: одягнути, X: розібрати.', touchNote: 'Торкнись речі, щоб порівняти.',
    takeOff: 'Зняти', use: 'Взяти', swap: 'Замінити', equip: 'Одягнути', scrap: 'Розібрати', reallyScrap: 'Точно?', scrapItem: (item) => `Розібрати: ${item}`,
    bagFull: 'Сумка повна. Спершу розбери щось.', confirmScrap: (item) => `Розібрати: ${item}? Натисни ще раз.`, scrapped: (item, scrap) => `${item}: отримано брухту ${scrap}.`,
    chip: (name, stacks) => `${name}, взято ${stacks}`,
  },
  results: {
    menu: 'Головне меню', again: 'Грати ще', retry: 'Ще раз', soFar: 'Забіг на цю мить',
    time: 'Час', waves: 'Хвиль відбито', dealt: 'Завдано шкоди', damageTaken: 'Отримано шкоди', scrap: 'Знайдено брухту', downs: 'Падінь', revives: 'Підняв інших',
    cleared: (p) => `${planets[p].name}: перемога`, clearedLine: (b) => `Боса здолано: ${enemy[b]}. Костюм полагоджено, спорядження лишається з тобою.`,
    flyTo: (p) => `Далі: ${planets[p].name}`, next: (p) => `Далі: ${planets[p].name}`,
    nextFacts: (w, b, strength) => `${waves(w)}. Бос: ${enemy[b]}. Сила ворогів ×${strength}.`,
    won: 'Усі планети вільні', wonLine: (b) => `Останнього боса здолано: ${enemy[b]}. У системі тихо.`,
    wonHoliday: 'Свято врятовано', wonHolidayLine: (b) => `Боса здолано: ${enemy[b]}. Подарунки знову в дорозі. З Новим роком!`,
    died: 'Поразка', diedTeam: 'Уся команда полягла',
    diedToBoss: (b, p) => `${planets[p].name}. Перемога за босом: ${enemy[b]}.`,
    diedToWave: (w, total, p) => `${planets[p].name}. Забіг скінчився на хвилі ${w} з ${total}.`,
  },
};

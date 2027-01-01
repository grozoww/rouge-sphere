import type { BossId, EnemyId, GearSlot, PlanetId, Rarity, WeaponId } from '../core/types';
import type { Texts } from './en';
import { gearNames, join, plurals, type GearEffectTexts, type PlanetTexts, type StatTexts, type UpgradeTexts, type WeaponTexts } from './text';

const n = plurals('ru');
const SCALES = 'Бонус к урону учитывается.';
/** Of a weapon or an upgrade, both are neuter. */
const rarity: Record<Rarity, string> = { common: 'Обычное', rare: 'Редкое', epic: 'Эпическое', legendary: 'Легендарное' };
const slot: Record<GearSlot, string> = { helmet: 'Шлем', suit: 'Костюм', boots: 'Ботинки', core: 'Ядро' };
const kindOf: Record<Rarity, Record<GearSlot, string>> = {
  common: { helmet: 'Обычный шлем', suit: 'Обычный костюм', boots: 'Обычные ботинки', core: 'Обычное ядро' },
  rare: { helmet: 'Редкий шлем', suit: 'Редкий костюм', boots: 'Редкие ботинки', core: 'Редкое ядро' },
  epic: { helmet: 'Эпический шлем', suit: 'Эпический костюм', boots: 'Эпические ботинки', core: 'Эпическое ядро' },
  legendary: { helmet: 'Легендарный шлем', suit: 'Легендарный костюм', boots: 'Легендарные ботинки', core: 'Легендарное ядро' },
};
const enemy: Record<EnemyId, string> = {
  grub: 'Личинка', spitter: 'Плевун', hopper: 'Прыгун', brute: 'Громила', dasher: 'Таран', bomber: 'Подрывник',
  shielder: 'Щитоносец', burrower: 'Землерой', broodmother: 'Мать выводка', floater: 'Летун',
  boss_hive: 'Матриарх улья', boss_magma: 'Магматический колосс', boss_frost: 'Ледяной змей',
  goblin: 'Рождественский гоблин', snowman: 'Снеговик', present: 'Тикающий подарок', yulecat: 'Йольский кот', wraith: 'Ледяной призрак', krampus: 'Крампус', icegolem: 'Ледяной голем',
  boss_humbug: 'Барон Вздор',
  mask: 'Маска храма', sentinel: 'Каменный страж', totem: 'Тотем', boss_titan: 'Титан храма',
  rat: 'Склепная крыса', archer: 'Мёртвый арбалетчик', gargoyle: 'Горгулья', knight: 'Чёрный рыцарь', boss_king: 'Проклятый король',
};
const planets: PlanetTexts = {
  mossara: { name: 'Моссара', tagline: 'Дышащие джунгли', about: 'Светящиеся грибы, тёплый туман и улей, который тебя уже заметил.' },
  ruinara: { name: 'Руинара', tagline: 'Поглощённый храм', about: 'Джунгли забрали этот город назад. Некоторые статуи только спят.' },
  cindral: { name: 'Синдрал', tagline: 'Треснувшая печь', about: 'Чёрный базальт над расплавленным ядром. Смотри под ноги.' },
  glacius: { name: 'Глациус', tagline: 'Безмолвный осколок', about: 'Кристаллы и мёртвый свет. Лёд тонкий, и под ним кто-то плавает.' },
  arkholm: { name: 'Аркхольм', tagline: 'Последний замок', about: 'Король украл свет и запер ворота. Его стража никогда не спит, потому что она мертва.' },
  yulheim: { name: 'Юльхейм', tagline: 'Самая длинная ночь', about: 'Кто-то украл подарки. Санта отправил за ними лучших эльфов. Осторожно, горячее какао.' },
};
const weapons: WeaponTexts = {
  blaster: { name: 'Звёздный бластер', about: () => 'Надёжные сгустки плазмы. Точный, ровный, никогда не подводит.' },
  scatter: { name: 'Картечная пасть', about: () => 'Широкий залп дроби отбрасывает толпу назад. Вблизи смертельно опасна.' },
  pulse: { name: 'Импульсный игломёт', about: () => 'Поток мелких зарядов. Очень быстрый, немного неточный.' },
  rail: { name: 'Рельсовое копьё', about: () => 'Медленное и тяжёлое. Луч бьёт мгновенно и проходит сквозь всех врагов на линии.' },
  arc: { name: 'Дуговая катушка', about: ({ weapons: { arc } }) => `Молния сама находит цель и перескакивает ещё на ${arc.jumps}, поверх любых укрытий. Шанс шока ${arc.shock}.` },
  launcher: { name: 'Бум-труба', about: ({ weapons: { launcher } }) => `Ракеты взрываются в радиусе ${launcher.radius} м: при попадании или в конце полёта.` },
  flamer: { name: 'Драконий плевок', about: () => 'Короткий конус огня проходит сквозь всё и поджигает.' },
  disc: { name: 'Диск-бумеранг', about: () => 'Режет врагов на пути туда и ещё раз на пути обратно к тебе.' },
  snowball: { name: 'Снежкострел', about: ({ weapons: { snowball } }) => `Лепит и пускает снежки. ${snowball.chill} из них холодят: враг замедляется, а после нескольких попаданий замерзает насмерть.` },
  icicle: { name: 'Ледяной лук', about: ({ weapons: { icicle } }) => `Длинные, острые, быстрые сосульки. Каждая пробивает врагов насквозь (${icicle.pierce}) и застревает в следующем.` },
  cane: { name: 'Леденцовая трость', about: () => 'Две трости разлетаются вилкой, режут толпу и возвращаются к тебе.' },
  gift: { name: 'Подарочная мортира', about: ({ weapons: { gift } }) => `Закидывает подарок через любое препятствие. Он падает на цель и взрывается в радиусе ${gift.radius} м.` },
};
const upgrades: UpgradeTexts = {
  overcharge: { name: 'Перезаряженные ячейки' },
  cycler: { name: 'Быстрый затвор', about: () => 'Оружие быстрее остывает и перезаряжается.' },
  hide: { name: 'Толстая шкура' },
  knit: { name: 'Медленная штопка' },
  plating: { name: 'Бронекостюм' },
  boots: { name: 'Лёгкий шаг' },
  optics: { name: 'Острая оптика' },
  springs: { name: 'Тугие пружины' },
  tractor: { name: 'Притягивающее поле' },
  scavenger: { name: 'Старьёвщик' },
  barrels: { name: 'Горячие стволы' },
  luck: { name: 'Счастливая звезда', about: () => 'Карты и снаряжение чаще бывают редкими.' },
  edge: { name: 'Острая грань' },
  burst: { name: 'Широкий взрыв', about: ({ upgrades: { burst } }) => `Действует на оружие: ${join(burst.weapons, 'и')}. И на радиус взрывов и аур от улучшений и снаряжения.` },
  drill: { name: 'Свёрла', about: ({ upgrades: { drill } }) => `Выстрелы пробивают ещё 1 врага. ${drill.arc ? 'Дуговая катушка вместо этого делает лишний прыжок. ' : ''}И так пробивают всех: ${join(drill.endless, 'и')}.` },
  leech: { name: 'Катушка-пиявка', about: ({ upgrades: { leech } }) => `Не больше ${leech.cap} здоровья в секунду.` },
  incendiary: { name: 'Зажигательные пули', about: ({ upgrades: { incendiary: u } }) => `Выстрелы поджигают врагов с шансом ${u.chance}. Каждый повтор добавляет ${u.chance}.` },
  shockwave: { name: 'Звуковой рывок', about: ({ upgrades: { shockwave: u } }) => `В конце рывка все в радиусе ${u.radius} м получают ${u.damage} урона и отлетают. Каждый повтор добавляет ${u.damage}. ${SCALES}` },
  thorns: { name: 'Злая броня', about: ({ upgrades: { thorns: u } }) => `Когда враг бьёт тебя, все в радиусе ${u.radius} м получают ${u.damage} урона. Каждый повтор добавляет ${u.damage}. ${SCALES}` },
  streak: { name: 'Кровавый азарт', about: ({ upgrades: { streak: u } }) => `Каждое убийство даёт ${u.perKill} скорости бега и стрельбы на ${u.time} с, считается до ${u.kills} убийств. Каждый повтор добавляет ${u.perKill} за убийство.` },
  homing: { name: 'Чипы наведения', about: ({ upgrades: { homing } }) => `Выстрелы сворачивают к ближайшему врагу. Повтор удваивает скорость поворота. Не действует на оружие: ${join(homing.not, 'и')}.` },
  split: { name: 'Раздельный патронник', about: ({ upgrades: { split: u } }) => `Все снаряды выстрела вместе наносят на ${u.bonus} больше базового урона.${u.arc ? ' Дуговая катушка получает урон, но не снаряд.' : ''}` },
  volatile: { name: 'Нестабильные заряды', about: ({ upgrades: { volatile: u } }) => `Каждый ${u.every}-й выстрел взрывается в радиусе ${u.radius} м с уроном этого выстрела. Каждый повтор: на 1 выстрел раньше. ${u.rockets ? 'Ракеты' : 'Подарки'} вместо этого получают столько же радиуса.` },
  drone: { name: 'Дрон на орбите', about: ({ upgrades: { drone: u } }) => `Дрон кружит рядом и стреляет в ближайшего врага в радиусе ${u.range} м: ${u.damage} урона каждые ${u.period} с. Каждый повтор добавляет дрона. ${SCALES}` },
  wildfire: { name: 'Лесной пожар', about: ({ upgrades: { wildfire: u } }) => `Горящий враг, умирая, взрывается: ${u.damage} урона в радиусе ${u.radius} м, и огонь идёт дальше. Повтор удваивает урон. ${SCALES}` },
  chill: { name: 'Поле холода', about: ({ upgrades: { chill: u } }) => `Враги в радиусе ${u.radius} м замедлены и получают ${u.dps} урона в секунду. Через ${u.after} с внутри они замерзают на ${u.frozen} с, кроме боссов. Каждый повтор добавляет ${u.dps} урона и ${u.perStack} м. ${SCALES}` },
  execute: { name: 'Последнее предупреждение', about: ({ upgrades: { execute: u } }) => `Твои попадания добивают врагов, у которых меньше ${u.below} здоровья. Кроме боссов. С повтором порог ${u.below2}.` },
  storm: { name: 'Грозовые криты', about: ({ upgrades: { storm: u } }) => `Криты бьют молнией по врагам рядом: целей ${u.targets}, радиус ${u.radius} м, ${u.share} урона удара. Каждый повтор добавляет цель.` },
  glass: { name: 'Стеклянное сердце' },
};
const gearEffects: GearEffectTexts = {
  scrap_rush: ({ gear: { scrap_rush: g } }) => `Каждый подобранный лом даёт ${g.perScrap} скорострельности на ${g.time} с, до ${g.max}.`,
  berserk: ({ gear: { berserk: g } }) => `Чем меньше здоровья, тем сильнее удар: до ${g.max} урона сверху.`,
  second_wind: ({ gear: { second_wind: g } }) => `Раз за волну смертельный удар оставляет тебе ${g.hp} здоровья и неуязвимость на ${g.immune} с.`,
  frost_shell: ({ gear: { frost_shell: g } }) => `Когда враг бьёт тебя, все в радиусе ${g.radius} м получают ${g.damage} урона и замедляются на ${g.slow} с. Перезарядка ${g.cooldown} с. ${SCALES}`,
  ember_trail: ({ gear: { ember_trail: g } }) => `За тобой остаётся горящий след на ${g.time} с: ${g.dps} урона в секунду. ${SCALES}`,
  phase_soles: ({ gear: { phase_soles: g } }) => `Каждое убийство сокращает перезарядку рывка на ${g.refund} с.`,
  nova: ({ gear: { nova: g } }) => `Каждые ${g.period} с импульс наносит врагам в радиусе ${g.radius} м ${g.damage} урона. ${SCALES}`,
  quickdraw: ({ gear: { quickdraw: g } }) => `Смена оружия даёт ${g.damage} урона на ${g.time} с.`,
};
const stats: StatTexts = {
  maxHp: 'Макс. здоровье', regen: 'Восстановление', armor: 'Броня', moveSpeed: 'Скорость бега', dashCooldown: 'Перезарядка рывка', damage: 'Урон', fireRate: 'Скорострельность',
  critChance: 'Шанс крита', critDamage: 'Урон крита', projectileCount: 'Доп. снаряды', pierce: 'Пробитие', projectileSpeed: 'Скорость снарядов', area: 'Радиус взрыва',
  lifesteal: 'Вампиризм', pickupRadius: 'Радиус подбора', scrapGain: 'Добыча лома', luck: 'Удача',
};
const bonus: StatTexts = {
  maxHp: 'к макс. здоровью', regen: 'здоровья в секунду', armor: 'к защите от урона', moveSpeed: 'к скорости бега', dashCooldown: 'к перезарядке рывка', damage: 'к урону', fireRate: 'к скорострельности',
  critChance: 'к шансу крита', critDamage: 'к урону крита', projectileCount: 'снаряд', pierce: 'к пробитию', projectileSpeed: 'к скорости снарядов', area: 'к размеру взрывов',
  lifesteal: 'нанесённого урона возвращается здоровьем', pickupRadius: 'к радиусу подбора', scrapGain: 'к добыче лома', luck: 'к удаче',
};
const waves = (w: number) => `${w} ${n(w, 'волна', 'волны', 'волн')}`;

export const ru: Texts = {
  decimal: ',',
  units: { perSecond: '/с', speed: ' м/с', metres: ' м', seconds: ' с' },
  inline: (label) => label.toLowerCase(),
  rarity, slot, enemy, planets, weapons, upgrades,
  feed: {
    heat: { name: 'Выстрелов до перегрева', about: 'Дай остыть заранее: после перегрева ждать дольше.' },
    clip: { name: 'Магазин', about: 'Перезаряжается, когда пуст. В руках или за спиной.' },
    charge: { name: 'Заряды', about: 'Восстанавливаются сами.' },
  },
  gear: {
    name: gearNames({
      nouns: {
        visor: ['m', 'визор'], dome: ['m', 'купол'], fishbowl: ['m', 'аквариум'], crown: ['f', 'корона'],
        suit: ['m', 'костюм'], carapace: ['m', 'панцирь'], shell: ['f', 'оболочка'], harness: ['f', 'сбруя'],
        boots: ['pl', 'ботинки'], treads: ['pl', 'гусеницы'], stompers: ['pl', 'топтуны'], skippers: ['pl', 'попрыгуны'],
        core: ['n', 'ядро'], reactor: ['m', 'реактор'], cell: ['f', 'ячейка'], heart: ['n', 'сердце'],
      },
      prefixes: {
        worn: ['Потёртый', 'Потёртая', 'Потёртое', 'Потёртые'], patched: ['Залатанный', 'Залатанная', 'Залатанное', 'Залатанные'], dented: ['Помятый', 'Помятая', 'Помятое', 'Помятые'],
        issue: ['Казённый', 'Казённая', 'Казённое', 'Казённые'], spare: ['Запасной', 'Запасная', 'Запасное', 'Запасные'],
        tuned: ['Настроенный', 'Настроенная', 'Настроенное', 'Настроенные'], polished: ['Полированный', 'Полированная', 'Полированное', 'Полированные'],
        scout: ['Разведывательный', 'Разведывательная', 'Разведывательное', 'Разведывательные'], reinforced: ['Усиленный', 'Усиленная', 'Усиленное', 'Усиленные'], charged: ['Заряженный', 'Заряженная', 'Заряженное', 'Заряженные'],
        void: ['Бездонный', 'Бездонная', 'Бездонное', 'Бездонные'], prism: ['Призматический', 'Призматическая', 'Призматическое', 'Призматические'], gravity: ['Гравитационный', 'Гравитационная', 'Гравитационное', 'Гравитационные'],
        phantom: ['Призрачный', 'Призрачная', 'Призрачное', 'Призрачные'], comet: ['Кометный', 'Кометная', 'Кометное', 'Кометные'],
        singularity: ['Сингулярный', 'Сингулярная', 'Сингулярное', 'Сингулярные'], starborn: ['Звездорождённый', 'Звездорождённая', 'Звездорождённое', 'Звездорождённые'],
        eclipse: ['Затмевающий', 'Затмевающая', 'Затмевающее', 'Затмевающие'], supernova: ['Сверхновый', 'Сверхновая', 'Сверхновое', 'Сверхновые'], eternal: ['Вечный', 'Вечная', 'Вечное', 'Вечные'],
      },
      effects: {
        scrap_rush: 'сороки', berserk: 'ярости', second_wind: 'второго дыхания', frost_shell: 'чёрного льда',
        ember_trail: 'углей', phase_soles: 'мгновения', nova: 'вспышки', quickdraw: 'быстрой руки',
      },
    }),
    kind: (r, s) => kindOf[r][s],
    effects: gearEffects,
  },
  stats, bonus,

  ui: {
    on: 'Вкл', off: 'Выкл', back: 'Назад', close: 'Закрыть', done: 'Готово', settings: 'Настройки', controls: 'Управление', inventory: 'Инвентарь', pause: 'Пауза', dash: 'Рывок',
    fullscreen: 'Полный экран', coop: 'Кооператив', kills: 'Убийства', damage: 'Урон',
    level: (lv) => `Ур. ${lv}`,
    taken: (now, max) => `Взято ${now} из ${max}`,
    gun: (r, lv) => `${rarity[r]}, уровень ${lv}`,
    upgrade: (r, now, max) => `${rarity[r]}, взято ${now} из ${max}`,
    player: (i) => `Игрок ${i}`,
    noPad: 'Нет геймпада. Нажми на нём кнопку.',
  },
  menu: {
    play: 'Играть', locked: 'Закрыто', holidayUntil: 'До 1 марта', waves,
    clearFirst: (p: PlanetId) => `Сначала ${planets[p].name}`,
    facts: (boss: BossId, strength) => `Босс: ${enemy[boss]}. Сила врагов ×${strength}.`,
  },
  settings: {
    language: 'Язык', sound: 'Звук', combat: 'Бой', picture: 'Картинка',
    master: 'Общая громкость', sfx: 'Эффекты', music: 'Музыка',
    autoFire: 'Автострельба', autoFireHint: 'Стреляет, даже если не держать кнопку', autoAim: 'Автоприцел', autoAimHint: 'Целится в ближайшего врага, а не по мыши',
    damageNumbers: 'Цифры урона', vibration: 'Вибрация', vibrationHint: 'Отдача геймпада и телефона',
    quality: 'Качество', qualityHint: 'Снизь, если игра тормозит', low: 'Низкое', medium: 'Среднее', high: 'Высокое',
    cameraZoom: 'Дальность камеры', screenShake: 'Тряска экрана', showFps: 'Счётчик FPS',
    fullscreenHint: 'Клавиша F включает и выключает', fullscreenRefused: 'Браузеру нужен клик или клавиша F',
    reset: 'Сбросить настройки',
  },
  controls: {
    mouse: 'Клавиатура', mouseNote: 'В меню работают стрелки и Enter.',
    gamepad: 'Геймпад', gamepadNote: 'Любой геймпад типа Xbox. Нажми кнопку, чтобы он проснулся.',
    touch: 'Сенсор', touchNote: 'Стики появляются там, где ты ставишь пальцы.',
    move: 'Бег', aim: 'Прицел', fire: 'Огонь', dash: 'Рывок сквозь опасность', switchGun: 'Сменить оружие', reload: 'Перезарядить заранее', tapAgain: 'Нажми на оружие в руках', gear: 'Снаряжение и статы', debug: 'Панель отладки',
    nextGun: 'Следующее или прошлое оружие', menus: 'Выбор и назад в меню', reroll: 'Сменить карты, разобрать вещь',
    aimFire: 'Прицел и огонь', nearest: 'Целиться в ближайшего врага',
    mouseMove: 'Двигай', holdLeft: 'Держи левую', wheel: 'Колесо', leftThumb: 'Левый палец', rightThumb: 'Правый палец', thumbOff: 'Убери правый палец', bigButton: 'Большая кнопка', tapGun: 'Нажми на оружие', topRight: 'Справа сверху',
  },
  pause: {
    title: 'Пауза', resume: 'Продолжить', restart: 'Начать заново', quit: 'Выйти в меню', loseRun: 'Бросить забег?', debug: 'Панель отладки',
    where: (p, wave, total) => `${planets[p].name}, волна ${wave} из ${total}`,
    run: (time, kills) => `Время ${time}, убийств: ${kills}`,
    padLost: 'остался без геймпада. Нажми кнопку на нём или на другом.',
  },
  lobby: {
    start: 'Начать', rules: 'От двух до четырёх игроков на одном экране. Клавиатура с мышью подходит для игры вдвоём.', needTwo: 'Для кооператива нужно хотя бы два игрока.',
    keyboard: 'Клавиатура и мышь', gamepad: 'Геймпад', leave: 'Выйти', or: 'или', toJoin: 'чтобы войти',
    landing: (p) => `Место высадки: ${planets[p].name}.`,
    padGone: 'Геймпад отключился.', padUnknown: 'Браузер не знает раскладку этого геймпада. Попробуй другой браузер или геймпад типа Xbox.',
    full: 'Все четыре места заняты.', keyboardForTwo: 'С клавиатурой можно играть только вдвоём.',
    keyboardOut: 'Втроём и вчетвером каждому нужен геймпад. Сначала убери клавиатуру: нажми Esc.',
  },
  hud: {
    wave: (w, total) => `Волна ${w}/${total}`,
    putOn: 'уже на тебе', blocked: 'Блок', isDown: 'Упал', youAreDown: 'Тебя сбили с ног', helpComes: 'Напарник рядом поможет встать.',
    mate: (i, down, dist) => `И${i} ${!down ? dist : dist ? `нужна помощь, ${dist}` : 'нужна помощь'}`,
    waveStart: (w) => `Волна ${w}`, ofTotal: (total) => `из ${total}`, finalWave: 'Последняя волна', waveCleared: 'Волна отбита',
    santa: 'Санта уже летит', santaHint: 'Его бомбы бьют только монстров',
  },
  goals: {
    beacons: (count) => `Зажги ${count} маяка`, cells: (count) => `Отнеси ${count} батареи к станции`,
    signs: 'Вставай на знаки в том порядке, как они вспыхивают', plates: (count) => `Нажми все ${count} плиты сразу`, carryStone: 'Неси на плиту', wrong: 'Не тот знак', watch: 'Смотри порядок ещё раз',
    light: (count) => `Проведи свет через все ${count} зеркала к воротам`, turnMirror: 'Стой здесь, чтобы повернуть зеркало', shut: 'Ворота закрыты', darkMirror: 'Свет должен коснуться каждого зеркала',
    shipHere: 'Твой корабль прилетел', shipRun: 'Беги к нему, пока есть сундуки', horde: 'Их становится больше', hordeMost: 'Сюда идёт вся планета', shipGo: 'Скорее на корабль', carry: 'Неси к станции', throwIt: 'бросить', stand: 'Встань в круг', poor: 'Не хватает',
    altar: { blood: 'Алтарь крови', duel: 'Алтарь дуэли', greed: 'Алтарь жадности', trade: 'Алтарь обмена' },
    offer: {
      blood: (hp) => `Забирает ${hp} здоровья, даёт сундук`, duel: (elites) => `Нападут ${elites} элитных, у каждого сундук`,
      greed: (crowd) => `Врагов больше на ${crowd}, но после волны ещё одна карта`, trade: (scrap) => `Стоит ${scrap} лома, даёт сундук`,
    },
  },
  reward: {
    again: 'После этой карты выберешь ещё одну.',
    pick: 'Выбери одно', cleared: (w) => `Волна ${w} отбита`, clearedOf: (w, total) => `Волна ${w} из ${total} отбита.`, nothing: 'В этот раз выбирать нечего.',
    ready: 'Готово', waiting: 'Остальные ещё выбирают.',
    full: 'Все три слота заняты', replace: (w: WeaponId) => `Новое оружие: ${weapons[w].name}. Что оно заменит? Старое пропадёт навсегда.`, toCards: 'Назад к картам',
    reroll: 'Другие карты', skip: 'Пропустить', next: 'Дальше',
    of: (now, max) => `${now} из ${max}`, levelUp: (from, to) => `Уровень ${from} → ${to}`, newGun: 'Новое оружие',
    change: (from, to) => `${from} → ${to}`, rate: 'Выстрелов в секунду', range: 'Дальность',
  },
  inventory: {
    wearing: 'Надето', weapons: 'Оружие', upgrades: 'Улучшения', stats: 'Статы', bag: (now, max) => `Сумка ${now}/${max}`,
    empty: 'Пусто', freeSlot: 'Свободный слот', gunsDrop: 'Оружие дают после волн', gearDrops: 'Снаряжение падает с элиты, боссов и из сундуков.', noUpgrades: 'Одно на выбор после каждой волны.',
    insteadOf: (item) => `Вместо: ${item}`, same: 'Те же статы', loses: (effect) => `Пропадёт: ${effect}`,
    beforeBonuses: 'урона без бонусов', perSecond: 'выстрелов в секунду', range: 'дальность',
    clickOff: 'Клик: снять', padOff: 'A: снять', clickSwap: 'Клик: заменить, X: разобрать', padSwap: 'A: заменить, X: разобрать', clickWear: 'Клик: надеть, X: разобрать', padWear: 'A: надеть, X: разобрать',
    mouseNote: 'Клик: надеть. X или правая кнопка: разобрать на лом.', padNote: 'A: надеть, X: разобрать.', touchNote: 'Нажми на вещь, чтобы сравнить.',
    takeOff: 'Снять', use: 'Взять', swap: 'Заменить', equip: 'Надеть', scrap: 'Разобрать', reallyScrap: 'Точно?', scrapItem: (item) => `Разобрать: ${item}`,
    bagFull: 'Сумка полная. Сначала разбери что-нибудь.', confirmScrap: (item) => `Разобрать: ${item}? Нажми ещё раз.`, scrapped: (item, scrap) => `${item}: получено лома ${scrap}.`,
    chip: (name, stacks) => `${name}, взято ${stacks}`,
  },
  results: {
    menu: 'Главное меню', again: 'Играть ещё', retry: 'Ещё раз', soFar: 'Забег на этот момент',
    time: 'Время', waves: 'Волн отбито', dealt: 'Нанесено урона', damageTaken: 'Получено урона', scrap: 'Найдено лома', downs: 'Падений', revives: 'Поднял других',
    cleared: (p) => `${planets[p].name}: победа`, clearedLine: (b) => `Босс повержен: ${enemy[b]}. Костюм починен, снаряжение остаётся с тобой.`,
    flyTo: (p) => `Дальше: ${planets[p].name}`, next: (p) => `Дальше: ${planets[p].name}`,
    nextFacts: (w, b, strength) => `${waves(w)}. Босс: ${enemy[b]}. Сила врагов ×${strength}.`,
    won: 'Все планеты свободны', wonLine: (b) => `Последний босс повержен: ${enemy[b]}. В системе тихо.`,
    wonHoliday: 'Праздник спасён', wonHolidayLine: (b) => `${enemy[b]} повержен, и подарки снова в пути. С Новым годом!`,
    died: 'Поражение', diedTeam: 'Вся команда пала',
    diedToBoss: (b, p) => `${planets[p].name}. Победа за боссом: ${enemy[b]}.`,
    diedToWave: (w, total, p) => `${planets[p].name}. Забег закончился на волне ${w} из ${total}.`,
  },
};

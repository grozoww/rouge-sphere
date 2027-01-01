/** English. The other languages have the same shape, so the compiler finds a missing text. */
import type { BossId, EnemyId, GearSlot, PlanetId, Rarity, WeaponId } from '../core/types';
import { gearNames, join, plurals, type GearEffectTexts, type PlanetTexts, type StatTexts, type UpgradeTexts, type WeaponTexts } from './text';

const n = plurals('en');
const SCALES = 'Your damage bonus applies.';
const rarity: Record<Rarity, string> = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
const slot: Record<GearSlot, string> = { helmet: 'Helmet', suit: 'Suit', boots: 'Boots', core: 'Core' };
const enemy: Record<EnemyId, string> = {
  grub: 'Grub', spitter: 'Spitter', hopper: 'Hopper', brute: 'Brute', dasher: 'Dasher', bomber: 'Bomber',
  shielder: 'Shielder', burrower: 'Burrower', broodmother: 'Broodmother', floater: 'Floater',
  boss_hive: 'Hive Matriarch', boss_magma: 'Magma Colossus', boss_frost: 'Frost Wyrm',
  goblin: 'Yule Goblin', snowman: 'Snowman', present: 'Ticking Present', yulecat: 'Yule Cat', wraith: 'Frost Wraith', krampus: 'Krampus', icegolem: 'Ice Golem',
  boss_humbug: 'Baron Humbug',
  mask: 'Temple Mask', sentinel: 'Stone Sentinel', totem: 'Totem', boss_titan: 'Temple Titan',
  rat: 'Crypt Rat', archer: 'Dead Archer', gargoyle: 'Gargoyle', knight: 'Black Knight', boss_king: 'Cursed King',
};
/** For the start of a sentence. The Baron is a person, the others are creatures. */
const theBoss = (id: BossId) => (id === 'boss_humbug' ? '' : 'The ') + enemy[id];

const planets: PlanetTexts = {
  mossara: { name: 'Mossara', tagline: 'The Breathing Jungle', about: 'Glowing fungus, warm fog, and a hive that has noticed you.' },
  ruinara: { name: 'Ruinara', tagline: 'The Swallowed Temple', about: 'The jungle took this city back. Some of the statues are only asleep.' },
  cindral: { name: 'Cindral', tagline: 'The Cracked Furnace', about: 'Black basalt over a molten core. Watch where you step.' },
  glacius: { name: 'Glacius', tagline: 'The Silent Shard', about: 'Crystal and dead light. The ice is thin, and something swims below.' },
  arkholm: { name: 'Arkholm', tagline: 'The Last Castle', about: 'The king stole the light and shut the gates. His guards never sleep, because they are dead.' },
  yulheim: { name: 'Yulheim', tagline: 'The Longest Night', about: 'Somebody stole the presents. Santa sends his best elves to get them back. Mind the hot cocoa.' },
};
const weapons: WeaponTexts = {
  blaster: { name: 'Star Blaster', about: () => 'Reliable plasma bolts. Accurate, steady, never lets you down.' },
  scatter: { name: 'Scatter Maw', about: () => 'A wide blast of pellets that shoves the swarm back. Deadly up close.' },
  pulse: { name: 'Pulse Needler', about: () => 'A stream of tiny bolts. Very fast, a little wild.' },
  rail: { name: 'Rail Lance', about: () => 'Slow and heavy. The beam is instant and passes through every enemy in line.' },
  arc: { name: 'Arc Coil', about: ({ weapons: { arc } }) => `Lightning finds a target by itself, then jumps to ${arc.jumps} more, over any cover. ${arc.shock} chance to shock.` },
  launcher: { name: 'Boom Tube', about: ({ weapons: { launcher } }) => `Rockets that blow up in a ${launcher.radius} m circle, on impact or at the end of the flight.` },
  flamer: { name: 'Dragon Spit', about: () => 'A short cone of fire that goes through everything and sets it alight.' },
  disc: { name: 'Boomer Disc', about: () => 'Cuts through enemies on the way out and again on the way back to you.' },
  snowball: { name: 'Snowball Popper', about: ({ weapons: { snowball } }) => `Packs and fires snowballs. ${snowball.chill} of them chill: a cold enemy is slow, and one that is hit often enough freezes solid.` },
  icicle: { name: 'Icicle Bow', about: ({ weapons: { icicle } }) => `Long, sharp and fast. Every icicle goes through ${icicle.pierce} enemies and stops in the next.` },
  cane: { name: 'Candy Cane', about: () => 'Two hooked canes spin out in a fork, cut through the crowd and come back to you.' },
  gift: { name: 'Present Mortar', about: ({ weapons: { gift } }) => `Lobs a present over every obstacle. It lands on the target and blows up in a ${gift.radius} m circle.` },
};
const upgrades: UpgradeTexts = {
  overcharge: { name: 'Overcharged Cells' },
  cycler: { name: 'Rapid Cycler', about: () => 'Weapons also cool and reload faster.' },
  hide: { name: 'Thick Hide' },
  knit: { name: 'Slow Knit' },
  plating: { name: 'Plated Suit' },
  boots: { name: 'Light Step' },
  optics: { name: 'Keen Optics' },
  springs: { name: 'Coiled Springs' },
  tractor: { name: 'Tractor Field' },
  scavenger: { name: 'Scavenger' },
  barrels: { name: 'Hot Barrels' },
  luck: { name: 'Lucky Star', about: () => 'Better rarities on cards and gear.' },
  edge: { name: 'Sharp Edge' },
  burst: { name: 'Wide Burst', about: ({ upgrades: { burst } }) => `Affects ${join(burst.weapons, 'and')}, and the reach of blasts and auras from upgrades and gear.` },
  drill: { name: 'Drill Tips', about: ({ upgrades: { drill } }) => `Shots go through 1 more enemy. ${drill.arc ? 'Arc Coil jumps once more instead. ' : ''}${join(drill.endless, 'and')} already ${drill.endless.length > 1 ? 'go' : 'goes'} through everything.` },
  leech: { name: 'Leech Coil', about: ({ upgrades: { leech } }) => `At most ${leech.cap} health per second.` },
  incendiary: { name: 'Incendiary Tips', about: ({ upgrades: { incendiary: u } }) => `Shots have a ${u.chance} chance to set enemies on fire. Each stack adds ${u.chance}.` },
  shockwave: { name: 'Sonic Dash', about: ({ upgrades: { shockwave: u } }) => `The end of a dash hits everything within ${u.radius} m for ${u.damage} damage and throws it back. Each stack adds ${u.damage}. ${SCALES}` },
  thorns: { name: 'Spite Plating', about: ({ upgrades: { thorns: u } }) => `When an enemy hits you, everything within ${u.radius} m takes ${u.damage} damage. Each stack adds ${u.damage}. ${SCALES}` },
  streak: { name: 'Blood Rush', about: ({ upgrades: { streak: u } }) => `Each kill gives ${u.perKill} move speed and fire rate for ${u.time} s, up to ${u.kills} kills. Each stack adds ${u.perKill} per kill.` },
  homing: { name: 'Seeker Chips', about: ({ upgrades: { homing } }) => `Shots bend toward the nearest enemy. The second stack doubles the turn rate. Not for ${join(homing.not, 'and')}.` },
  split: { name: 'Split Chamber', about: ({ upgrades: { split: u } }) => `All projectiles of a shot together deal ${u.bonus} more base damage.${u.arc ? ' Arc Coil gets the damage without the projectile.' : ''}` },
  volatile: { name: 'Volatile Rounds', about: ({ upgrades: { volatile: u } }) => `Every ${u.every}th shot explodes in a ${u.radius} m blast with the damage of the shot. Each stack needs 1 shot less. ${u.rockets ? 'Rockets' : 'Presents'} get that much more radius instead.` },
  drone: { name: 'Orbit Drone', about: ({ upgrades: { drone: u } }) => `A drone circles you and shoots the nearest enemy within ${u.range} m for ${u.damage} damage every ${u.period} s. Each stack adds a drone. ${SCALES}` },
  wildfire: { name: 'Wildfire', about: ({ upgrades: { wildfire: u } }) => `A burning enemy bursts when it dies: ${u.damage} damage within ${u.radius} m, and the fire spreads. The second stack doubles the damage. ${SCALES}` },
  chill: { name: 'Cold Field', about: ({ upgrades: { chill: u } }) => `Enemies within ${u.radius} m are slowed and take ${u.dps} damage per second. After ${u.after} s inside they freeze solid for ${u.frozen} s, except bosses. Each stack adds ${u.dps} damage and ${u.perStack} m. ${SCALES}` },
  execute: { name: 'Final Notice', about: ({ upgrades: { execute: u } }) => `Your hits finish off enemies below ${u.below} health. Not bosses. The second stack makes it ${u.below2}.` },
  storm: { name: 'Storm Crits', about: ({ upgrades: { storm: u } }) => `Critical hits throw lightning at ${u.targets} enemies within ${u.radius} m for ${u.share} of the hit. Each stack adds a target.` },
  glass: { name: 'Glass Heart' },
};
const gearEffects: GearEffectTexts = {
  scrap_rush: ({ gear: { scrap_rush: g } }) => `Each scrap pickup gives ${g.perScrap} fire rate for ${g.time} s, up to ${g.max}.`,
  berserk: ({ gear: { berserk: g } }) => `The less health you have, the harder you hit: up to ${g.max} more damage.`,
  second_wind: ({ gear: { second_wind: g } }) => `Once per wave a deadly hit leaves you at ${g.hp} health and immune for ${g.immune} s.`,
  frost_shell: ({ gear: { frost_shell: g } }) => `When an enemy hits you, everything within ${g.radius} m takes ${g.damage} damage and is slowed for ${g.slow} s. ${g.cooldown} s cooldown. ${SCALES}`,
  ember_trail: ({ gear: { ember_trail: g } }) => `You leave a burning trail for ${g.time} s: ${g.dps} damage per second. ${SCALES}`,
  phase_soles: ({ gear: { phase_soles: g } }) => `Each kill takes ${g.refund} s off the dash cooldown.`,
  nova: ({ gear: { nova: g } }) => `Every ${g.period} s a pulse hits enemies within ${g.radius} m for ${g.damage} damage. ${SCALES}`,
  quickdraw: ({ gear: { quickdraw: g } }) => `Switching weapons gives ${g.damage} more damage for ${g.time} s.`,
};
/** Names in the stat list. */
const stats: StatTexts = {
  maxHp: 'Max health', regen: 'Regeneration', armor: 'Armor', moveSpeed: 'Move speed', dashCooldown: 'Dash cooldown', damage: 'Damage', fireRate: 'Fire rate',
  critChance: 'Crit chance', critDamage: 'Crit damage', projectileCount: 'Extra shots', pierce: 'Pierce', projectileSpeed: 'Shot speed', area: 'Blast area',
  lifesteal: 'Lifesteal', pickupRadius: 'Pickup range', scrapGain: 'Scrap gain', luck: 'Luck',
};
/** What follows "+15%" on a card. */
const bonus: StatTexts = {
  maxHp: 'max health', regen: 'health per second', armor: 'damage reduction', moveSpeed: 'move speed', dashCooldown: 'dash cooldown', damage: 'damage', fireRate: 'fire rate',
  critChance: 'crit chance', critDamage: 'crit damage', projectileCount: 'projectile', pierce: 'pierce', projectileSpeed: 'projectile speed', area: 'area size',
  lifesteal: 'of damage dealt returns as health', pickupRadius: 'pickup radius', scrapGain: 'scrap', luck: 'luck',
};

export const en = {
  decimal: '.',
  units: { perSecond: '/s', speed: ' m/s', metres: ' m', seconds: ' s' },
  /** A label in the middle of a line. */
  inline: (label: string) => label.toLowerCase(),

  rarity, slot, enemy,
  planets,
  weapons,
  /** What limits a weapon: how the number of shots is called, and the rule. */
  feed: {
    heat: { name: 'Shots to overheat', about: 'Let it cool before it is too hot: overheating takes longer.' },
    clip: { name: 'Magazine', about: 'It reloads when it is empty. In your hands or on your back.' },
    charge: { name: 'Charges', about: 'They come back by themselves.' },
  },
  upgrades,
  gear: {
    name: gearNames({
      nouns: {
        visor: ['n', 'Visor'], dome: ['n', 'Dome'], fishbowl: ['n', 'Fishbowl'], crown: ['n', 'Crown'],
        suit: ['n', 'Suit'], carapace: ['n', 'Carapace'], shell: ['n', 'Shell'], harness: ['n', 'Harness'],
        boots: ['pl', 'Boots'], treads: ['pl', 'Treads'], stompers: ['pl', 'Stompers'], skippers: ['pl', 'Skippers'],
        core: ['n', 'Core'], reactor: ['n', 'Reactor'], cell: ['n', 'Cell'], heart: ['n', 'Heart'],
      },
      prefixes: {
        worn: 'Worn', patched: 'Patched', dented: 'Dented', issue: 'Issue', spare: 'Spare',
        tuned: 'Tuned', polished: 'Polished', scout: 'Scout', reinforced: 'Reinforced', charged: 'Charged',
        void: 'Void', prism: 'Prism', gravity: 'Gravity', phantom: 'Phantom', comet: 'Comet',
        singularity: 'Singularity', starborn: 'Starborn', eclipse: 'Eclipse', supernova: 'Supernova', eternal: 'Eternal',
      },
      effects: {
        scrap_rush: 'of the Magpie', berserk: 'of Fury', second_wind: 'of the Second Wind', frost_shell: 'of Black Ice',
        ember_trail: 'of Embers', phase_soles: 'of the Blink', nova: 'of the Nova', quickdraw: 'of the Quickdraw',
      },
    }),
    /** "Epic helmet" */
    kind: (r: Rarity, s: GearSlot) => `${rarity[r]} ${slot[s].toLowerCase()}`,
    effects: gearEffects,
  },
  stats,
  bonus,

  ui: {
    on: 'On', off: 'Off', back: 'Back', close: 'Close', done: 'Done', settings: 'Settings', controls: 'Controls', inventory: 'Inventory', pause: 'Pause', dash: 'Dash',
    fullscreen: 'Fullscreen', coop: 'Co-op', kills: 'Kills', damage: 'Damage',
    level: (lv: number) => `Lv ${lv}`,
    /** "3 of 5 taken" */
    taken: (now: number, max: number) => `${now} of ${max} taken`,
    gun: (r: Rarity, lv: number) => `${rarity[r]}, level ${lv}`,
    upgrade: (r: Rarity, now: number, max: number) => `${rarity[r]}, ${now} of ${max} taken`,
    player: (i: number) => `Player ${i}`,
    noPad: 'No gamepad. Press a button on one.',
  },
  menu: {
    play: 'Play', locked: 'Locked', holidayUntil: 'Until March 1',
    waves: (w: number) => `${w} ${n(w, 'wave', 'waves')}`,
    clearFirst: (p: PlanetId) => `Clear ${planets[p].name}`,
    facts: (boss: BossId, strength: string) => `Boss: ${enemy[boss]}. Enemy strength ×${strength}.`,
  },
  settings: {
    language: 'Language', sound: 'Sound', combat: 'Combat', picture: 'Picture',
    master: 'Master volume', sfx: 'Effects', music: 'Music',
    autoFire: 'Auto fire', autoFireHint: 'Shoots without holding the button', autoAim: 'Auto aim', autoAimHint: 'Aims at the nearest enemy, not the mouse',
    damageNumbers: 'Damage numbers', vibration: 'Vibration', vibrationHint: 'Gamepad rumble and phone buzz',
    quality: 'Quality', qualityHint: 'Lower it if the game stutters', low: 'Low', medium: 'Medium', high: 'High',
    cameraZoom: 'Camera distance', screenShake: 'Screen shake', showFps: 'FPS counter',
    fullscreenHint: 'F turns it on and off at any time', fullscreenRefused: 'The browser wants a click or the F key for this',
    reset: 'Reset to defaults',
  },
  controls: {
    mouse: 'Keyboard', mouseNote: 'Menus also work with arrow keys and Enter.',
    gamepad: 'Gamepad', gamepadNote: 'Any Xbox style pad. Press a button to wake it up.',
    touch: 'Touch', touchNote: 'The sticks appear where your thumbs land.',
    move: 'Move', aim: 'Aim', fire: 'Fire', dash: 'Dash through danger', switchGun: 'Switch weapon', reload: 'Reload early', tapAgain: 'Tap the weapon in your hands', gear: 'Gear and stats', debug: 'Debug panel',
    nextGun: 'Next or previous weapon', menus: 'Select and back in menus', reroll: 'Reroll cards, scrap gear',
    aimFire: 'Aim and fire', nearest: 'Aim at the nearest enemy',
    mouseMove: 'Move', holdLeft: 'Hold left', wheel: 'Wheel', leftThumb: 'Left thumb', rightThumb: 'Right thumb', thumbOff: 'Right thumb off', bigButton: 'Big button', tapGun: 'Tap a weapon', topRight: 'Top right',
  },
  pause: {
    title: 'Paused', resume: 'Resume', restart: 'Restart run', quit: 'Quit to menu', loseRun: 'Lose this run?', debug: 'Debug panel',
    where: (p: PlanetId, wave: number, total: number) => `${planets[p].name}, wave ${wave} of ${total}`,
    run: (time: string, kills: string) => `${time} on the clock, ${kills} kills`,
    padLost: 'lost the gamepad. Press a button on it, or on another one.',
  },
  lobby: {
    start: 'Start', rules: 'Two to four players on one screen. The keyboard with the mouse can play in a game for two.', needTwo: 'A co-op game needs at least two players.',
    keyboard: 'Keyboard and mouse', gamepad: 'Gamepad', leave: 'Leave', or: 'or', toJoin: 'to join',
    landing: (p: PlanetId) => `Landing on ${planets[p].name}.`,
    padGone: 'A gamepad was disconnected.', padUnknown: 'The browser does not know the button layout of this gamepad. Try another browser or an Xbox style pad.',
    full: 'All four places are taken.', keyboardForTwo: 'The keyboard can only join a game for two.',
    keyboardOut: 'Three or four players need a gamepad each. Take the keyboard out first: press Esc.',
  },
  hud: {
    wave: (w: number, total: number) => `Wave ${w}/${total}`,
    putOn: 'put on', blocked: 'Blocked', isDown: 'Down', youAreDown: 'You are down', helpComes: 'A teammate next to you gets you up.',
    /** Over an arrow to a teammate. */
    mate: (i: number, down: boolean, dist?: string) => `P${i} ${!down ? dist : dist ? `down, ${dist}` : 'needs help'}`,
    waveStart: (w: number) => `Wave ${w}`, ofTotal: (total: number) => `of ${total}`, finalWave: 'Final wave', waveCleared: 'Wave cleared',
    santa: 'Santa is coming', santaHint: 'His bombs hurt only monsters',
  },
  /** Map goals and altars. The numbers come from objectives/data.ts. */
  goals: {
    beacons: (count: number) => `Light ${count} beacons`, cells: (count: number) => `Carry ${count} cells to the dock`,
    signs: 'Step on the signs in the order they flash', plates: (count: number) => `Press all ${count} plates at once`, carryStone: 'Bring it to a plate', wrong: 'Wrong sign', watch: 'Watch the order again',
    light: (count: number) => `Lead the light over all ${count} mirrors to the gate`, turnMirror: 'Stand here to turn the mirror', shut: 'The gate stays shut', darkMirror: 'The light must touch every mirror',
    shipHere: 'Your ship is here', shipRun: 'Run to it before the chests are gone', horde: 'More of them are coming', hordeMost: 'The whole planet is coming', shipGo: 'Get to the ship', carry: 'Bring it to the dock', throwIt: 'throw it', stand: 'Stand in the circle', poor: 'Not enough',
    altar: { blood: 'Blood altar', duel: 'Duel altar', greed: 'Greed altar', trade: 'Trade altar' },
    offer: {
      blood: (hp: number) => `Costs ${hp} health, gives a chest`, duel: (elites: number) => `${elites} elites attack, each with a chest`,
      greed: (crowd: string) => `${crowd} more enemies, and one more card after the wave`, trade: (scrap: number) => `Costs ${scrap} scrap, gives a chest`,
    },
  },
  reward: {
    again: 'You get one more card after this one.',
    pick: 'Pick one', cleared: (w: number) => `Wave ${w} cleared`, clearedOf: (w: number, total: number) => `Wave ${w} of ${total} cleared.`, nothing: 'Nothing to pick this time.',
    ready: 'Ready', waiting: 'The others are still picking.',
    full: 'All three slots are full', replace: (w: WeaponId) => `Which weapon does the ${weapons[w].name} replace? It is gone for good.`, toCards: 'Back to the cards',
    reroll: 'Reroll', skip: 'Skip', next: 'Continue',
    of: (now: number, max: number) => `${now} of ${max}`, levelUp: (from: number, to: number) => `Level ${from} to ${to}`, newGun: 'New weapon',
    change: (from: string, to: string) => `${from} to ${to}`, rate: 'Shots per second', range: 'Range',
  },
  inventory: {
    wearing: 'Wearing', weapons: 'Weapons', upgrades: 'Upgrades', stats: 'Stats', bag: (now: number, max: number) => `Bag ${now}/${max}`,
    empty: 'Empty', freeSlot: 'Free slot', gunsDrop: 'Weapons drop after waves', gearDrops: 'Elites, bosses and chests drop gear.', noUpgrades: 'You pick one after every wave.',
    insteadOf: (item: string) => `Instead of ${item}`, same: 'Same stats', loses: (effect: string) => `Loses: ${effect}`,
    beforeBonuses: 'damage before bonuses', perSecond: 'shots per second', range: 'range',
    clickOff: 'Click to take off', padOff: 'A to take off', clickSwap: 'Click to swap, X to scrap', padSwap: 'A to swap, X to scrap', clickWear: 'Click to wear, X to scrap', padWear: 'A to wear, X to scrap',
    mouseNote: 'Click to wear. X or right click scraps an item.', padNote: 'A to wear, X to scrap.', touchNote: 'Tap an item to compare it.',
    takeOff: 'Take off', use: 'Use', swap: 'Swap', equip: 'Equip', scrap: 'Scrap', reallyScrap: 'Really scrap?', scrapItem: (item: string) => `Scrap ${item}`,
    bagFull: 'The bag is full. Scrap something first.', confirmScrap: (item: string) => `Scrap ${item}? Press again to confirm.`, scrapped: (item: string, scrap: string) => `${item} scrapped for ${scrap}.`,
    chip: (name: string, stacks: number) => `${name}, ${stacks} taken`,
  },
  results: {
    menu: 'Main menu', again: 'Play again', retry: 'Try again', soFar: 'This run so far',
    time: 'Time', waves: 'Waves cleared', dealt: 'Damage dealt', damageTaken: 'Damage taken', scrap: 'Scrap found', downs: 'Went down', revives: 'Helped up',
    cleared: (p: PlanetId) => `${planets[p].name} cleared`, clearedLine: (b: BossId) => `${theBoss(b)} is down. Your suit is repaired and your gear comes with you.`,
    flyTo: (p: PlanetId) => `Fly to ${planets[p].name}`, next: (p: PlanetId) => `Next: ${planets[p].name}`,
    nextFacts: (waves: number, b: BossId, strength: string) => `${waves} waves. Boss: ${enemy[b]}. Enemy strength ×${strength}.`,
    won: 'All planets cleared', wonLine: (b: BossId) => `${theBoss(b)} was the last one. The system is quiet.`,
    wonHoliday: 'The holidays are saved', wonHolidayLine: (b: BossId) => `${theBoss(b)} is down and the presents are on their way again. Happy New Year!`,
    died: 'You died', diedTeam: 'Everybody is down',
    diedToBoss: (b: BossId, p: PlanetId, team: boolean) => `${theBoss(b)} got ${team ? 'all of you' : 'you'} on ${planets[p].name}.`,
    diedToWave: (w: number, total: number, p: PlanetId, team: boolean) => `Wave ${w} of ${total} on ${planets[p].name} got ${team ? 'all of you' : 'you'}.`,
  },
};
export type Texts = typeof en;

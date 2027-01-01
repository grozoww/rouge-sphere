import type { BossId, EnemyId, PlanetId } from '../core/types';

export interface EnemyDef {
  hp: number;
  /** m/s */
  speed: number;
  /** Main attack, before planet scaling. */
  damage: number;
  radius: number;
  /** Model height in metres; also sizes the fallback box. */
  height: number;
  /** Radians per second. */
  turn: number;
  /** 0 = flies away from every hit, 1 = immovable. */
  knockResist: number;
  /** Price in the wave budget. */
  cost: number;
  /** Relative chance to be bought by the wave spawner. */
  weight: number;
  /** Accent for telegraphs, shots and bursts. */
  color: string;
  /** Ignores obstacles and ground units. */
  flies?: boolean;
  /** Share of the planet's hp factor it gets, default 1. Swarm types stay soft, so later planets can send many. */
  hpShare?: number;
  /** Shows a health bar once damaged. */
  bar?: boolean;
}

/** Model parts that cast shadows below high quality: each caster is drawn twice. Bosses cast with every solid part. */
export const SHADOW_PARTS: ReadonlySet<string> = new Set(['body', 'shield', 'sac']);

export const DEFS: Record<EnemyId, EnemyDef> = {
  grub:        { hp: 14,   speed: 4.6, damage: 8,  radius: 0.45, height: 0.6, turn: 9,   knockResist: 0,    cost: 1, weight: 10, color: '#ff4fae', hpShare: 0.4 },
  spitter:     { hp: 26,   speed: 3.4, damage: 13, radius: 0.55, height: 1.4, turn: 6,   knockResist: 0.1,  cost: 2, weight: 5,  color: '#9dff3c' },
  hopper:      { hp: 30,   speed: 3.6, damage: 14, radius: 0.6,  height: 1.1, turn: 7,   knockResist: 0.1,  cost: 2, weight: 5,  color: '#ffb347', hpShare: 0.6 },
  brute:       { hp: 120,  speed: 2.5, damage: 26, radius: 1.05, height: 2.6, turn: 3.2, knockResist: 0.85, cost: 6, weight: 2,  color: '#ff5a3c', bar: true },
  dasher:      { hp: 36,   speed: 4.2, damage: 18, radius: 0.6,  height: 1.2, turn: 7,   knockResist: 0.25, cost: 3, weight: 4,  color: '#ff4d6d' },
  bomber:      { hp: 18,   speed: 5.2, damage: 28, radius: 0.55, height: 1.2, turn: 8,   knockResist: 0,    cost: 2, weight: 4,  color: '#ff8c2e' },
  shielder:    { hp: 60,   speed: 2.8, damage: 16, radius: 0.8,  height: 1.8, turn: 1.0, knockResist: 0.6,  cost: 4, weight: 3,  color: '#6fd3ff', bar: true },
  burrower:    { hp: 45,   speed: 6.4, damage: 15, radius: 0.7,  height: 1.8, turn: 6,   knockResist: 0.7,  cost: 3, weight: 3,  color: '#e0a060' },
  broodmother: { hp: 110,  speed: 2.2, damage: 10, radius: 1.1,  height: 2.2, turn: 3,   knockResist: 0.7,  cost: 7, weight: 1.6, color: '#e56bff', bar: true },
  floater:     { hp: 40,   speed: 4.0, damage: 18, radius: 0.65, height: 1.4, turn: 5,   knockResist: 0.2,  cost: 3, weight: 3,  color: '#c77dff', flies: true },
  // the holiday planet
  goblin:      { hp: 15,   speed: 4.8, damage: 8,  radius: 0.42, height: 0.95, turn: 9,  knockResist: 0,    cost: 1, weight: 10, color: '#ff5a3c', hpShare: 0.5 },
  snowman:     { hp: 30,   speed: 2.9, damage: 12, radius: 0.6,  height: 1.75, turn: 5,  knockResist: 0.15, cost: 2, weight: 5,  color: '#ff7a4a' },
  present:     { hp: 20,   speed: 5.2, damage: 27, radius: 0.55, height: 1.15, turn: 8,  knockResist: 0,    cost: 2, weight: 4,  color: '#ff4fc0' },
  yulecat:     { hp: 40,   speed: 5.0, damage: 17, radius: 0.7,  height: 1.45, turn: 7,  knockResist: 0.2,  cost: 3, weight: 4,  color: '#ffb020' },
  wraith:      { hp: 38,   speed: 3.8, damage: 13, radius: 0.6,  height: 1.7, turn: 5,   knockResist: 0.2,  cost: 3, weight: 3,  color: '#a070ff', flies: true },
  krampus:     { hp: 95,   speed: 3.8, damage: 22, radius: 0.85, height: 2.4, turn: 6,   knockResist: 0.6,  cost: 5, weight: 2.4, color: '#ff2f3c', bar: true },
  icegolem:    { hp: 135,  speed: 2.3, damage: 26, radius: 1.1,  height: 2.7, turn: 3,   knockResist: 0.9,  cost: 6, weight: 2,  color: '#3a7cff', bar: true },
  // the temple planet
  mask:        { hp: 32,   speed: 4.2, damage: 15, radius: 0.6,  height: 1.5, turn: 6,   knockResist: 0.2,  cost: 3, weight: 4,  color: '#ff5a8a', flies: true },
  sentinel:    { hp: 100,  speed: 3.1, damage: 22, radius: 0.85, height: 2.3, turn: 3.6, knockResist: 0.85, cost: 5, weight: 3,  color: '#35ffd0', bar: true },
  totem:       { hp: 58,   speed: 2.2, damage: 11, radius: 0.6,  height: 2,   turn: 3,   knockResist: 0.7,  cost: 4, weight: 3,  color: '#ff9a3c' },
  // the castle planet
  rat:         { hp: 13,   speed: 5.2, damage: 8,  radius: 0.42, height: 0.62, turn: 10, knockResist: 0,    cost: 1, weight: 10, color: '#a674ff', hpShare: 0.35 },
  archer:      { hp: 32,   speed: 3.2, damage: 13, radius: 0.55, height: 1.85, turn: 6,  knockResist: 0.1,  cost: 3, weight: 5,  color: '#ff5a6e' },
  gargoyle:    { hp: 58,   speed: 4.4, damage: 15, radius: 0.75, height: 1.8, turn: 5,   knockResist: 0.5,  cost: 4, weight: 3.5, color: '#c77dff', flies: true },
  knight:      { hp: 125,  speed: 2.9, damage: 19, radius: 0.95, height: 2.45, turn: 3.4, knockResist: 0.85, cost: 6, weight: 2.4, color: '#ff4d5e', bar: true },
  boss_hive:   { hp: 2000, speed: 2.6, damage: 24, radius: 2.0,  height: 5,   turn: 2.4, knockResist: 1,    cost: 0, weight: 0,  color: '#a8ff3c' },
  boss_magma:  { hp: 2200, speed: 2.3, damage: 26, radius: 2.1,  height: 5.5, turn: 2,   knockResist: 1,    cost: 0, weight: 0,  color: '#ff6a1f' },
  boss_frost:  { hp: 2400, speed: 3.0, damage: 26, radius: 1.9,  height: 5,   turn: 2.6, knockResist: 1,    cost: 0, weight: 0,  color: '#7fe0ff' },
  boss_humbug: { hp: 2150, speed: 2.6, damage: 25, radius: 2.0,  height: 5.2, turn: 2.4, knockResist: 1,    cost: 0, weight: 0,  color: '#c050ff' },
  boss_titan:  { hp: 1900, speed: 2.2, damage: 25, radius: 2.1,  height: 5.6, turn: 2,   knockResist: 1,    cost: 0, weight: 0,  color: '#ff9a4a' },
  boss_king:   { hp: 2400, speed: 2.7, damage: 26, radius: 2.0,  height: 5.7, turn: 2.4, knockResist: 1,    cost: 0, weight: 0,  color: '#ffd76a' },
};

/** Attack shapes and timings. Seconds and metres. */
export const TUNE = {
  grub: { reach: 0.35, windup: 0.28, recover: 0.75 },
  spitter: { near: 6.5, far: 10.5, windup: 0.6, cooldown: 2.7, speed: 11, arc: 3.6, splash: 1.7, lead: 0.45 },
  hopper: { min: 2.2, max: 8.5, crouch: 0.45, air: 0.8, peak: 3.6, splash: 1.7, recover: 0.65, cooldown: 1.5 },
  brute: { range: 3.1, windup: 0.95, reach: 1.8, splash: 3.0, recover: 0.8, cooldown: 0.9 },
  dasher: { range: 10.5, windup: 0.7, speed: 17, length: 13, recover: 0.55, stun: 1.5, cooldown: 1.4 },
  bomber: { trigger: 2.1, fuse: 0.75, splash: 2.8, deathFuse: 0.35, enemyDamage: 45 },
  shielder: { range: 2.5, windup: 0.55, splash: 1.7, reach: 1.5, recover: 0.9, cooldown: 1.1, arc: 1.05, guard: 0.35, broken: 1.6 },
  burrower: { popRange: 5, minUnder: 1.1, maxUnder: 2.4, farPop: 15, warn: 0.75, splash: 1.6, stay: 3.4, volley: 1.05, shotSpeed: 10, shotRange: 13, sink: 0.45 },
  broodmother: { near: 8.5, far: 13, windup: 0.9, cooldown: 5.2, births: 3, maxChildren: 6, orbCooldown: 3, orbSpeed: 6.5, orbRange: 15 },
  floater: { orbit: 7.5, charge: 1.15, lock: 0.35, length: 13, width: 0.45, cooldown: 3.8 },
  goblin: { reach: 0.4, windup: 0.26, recover: 0.7 },
  snowman: { near: 6.5, far: 11, windup: 0.6, cooldown: 3, speed: 12, arc: 3, splash: 1.5, lead: 0.5, balls: 2, gap: 0.38 },
  present: { trigger: 2.1, fuse: 0.8, splash: 2.8, deathFuse: 0.35, enemyDamage: 45, wake: 8, nap: 5 },
  yulecat: { max: 10, crouch: 0.6, air: 0.65, peak: 2.4, splash: 1.7, recover: 0.6, cooldown: 2.4, orbit: 7 },
  wraith: { near: 6, far: 9.5, windup: 0.8, cooldown: 3.2, shards: 3, arc: 0.5, speed: 9.5, range: 14 },
  krampus: { range: 11, windup: 0.75, speed: 16, length: 13.5, recover: 0.6, stun: 1.6, cooldown: 1.8, again: 0.5 },
  icegolem: { range: 3.3, windup: 1.0, reach: 1.9, splash: 3.0, recover: 0.9, cooldown: 1.2, ring: { damage: 13, speed: 6.5, max: 8, slow: 0.6 } },
  mask: { range: 10, windup: 0.75, speed: 15, length: 14, recover: 0.5, stun: 1, cooldown: 2.2 },
  /** Stands like a statue: wakes when somebody is this near, or after `nap`. */
  sentinel: { wake: 6.5, nap: 9, rise: 0.5, range: 2.8, windup: 0.8, reach: 1.7, splash: 2.6, recover: 0.75, cooldown: 0.9 },
  /** One head after the other shoots a ring; the next ring is turned by half a gap. */
  totem: { near: 5.5, far: 9.5, windup: 0.8, gap: 0.65, heads: 3, shots: 7, speed: 6.5, range: 12, cooldown: 3.4 },
  rat: { reach: 0.35, windup: 0.24, recover: 0.7 },
  /** The line on the ground shows the shot. It stops turning `lock` seconds before. */
  archer: { near: 7, far: 11.5, windup: 1.0, lock: 0.4, length: 12, speed: 22, range: 17, cooldown: 2.8 },
  /** A statue like the sentinel, then it flies up and drops. */
  gargoyle: { wake: 7.5, nap: 9, rise: 0.5, max: 10, crouch: 0.55, air: 0.85, peak: 4.2, splash: 2, recover: 1.1, cooldown: 2.6, orbit: 7, ring: { damage: 8, speed: 7, max: 5, slow: 0 } },
  /** The blow runs on in a straight line. */
  knight: { range: 6.5, windup: 0.9, lock: 0.4, length: 9, width: 0.85, recover: 0.85, cooldown: 1.4 },
  boss_hive: { rest: 1.5, contact: 14, barrage: 6, barrage2: 10, births: 4, births2: 6, maxChildren: 10, rush: { aim: 0.65, lock: 0.45, again: 2.0, speed: 14, length: 17 }, lobDamage: 14, lobSplash: 2 },
  boss_magma: { rest: 1.5, contact: 14, slam: { warn: 1.0, radius: 4.2, rings: 2, rings2: 3, gap: 0.75, speed: 8.5, max: 17, damage: 16, slow: 0 }, bombs: { count: 6, count2: 10, warn: 0.8, damage: 18, splash: 2.3, flight: 1.35, arc: 7.5, gap: 0.26 }, fireWarn: 0.9, fireTime: 1.9, fireArc: 1.9, fireArc2: 2.9, fireDamage: 9, fireRange: 11 },
  boss_humbug: {
    rest: 1.4, contact: 14,
    gifts: { count: 6, count2: 10, warn: 0.75, damage: 17, splash: 2.2, flight: 1.3, arc: 7, gap: 0.26 },
    slam: { warn: 1.0, radius: 4.2, rings: 2, rings2: 3, gap: 0.8, speed: 8, max: 16, damage: 15, slow: 0.65 },
    rush: { aim: 0.65, lock: 0.45, again: 2.0, speed: 14, length: 17 },
    coal: { warn: 0.65, warnNext: 0.55, volleys: 3, volleys2: 5, shots: 6, arc: 1.4, damage: 11, speed: 12, range: 19 },
    sack: { warn: 1, bombs: 2, bombs2: 3, births: 4, births2: 5, maxChildren: 10 },
  },
  boss_titan: {
    rest: 1.5, contact: 14,
    slam: { warn: 1.05, radius: 4.4, rings: 1, rings2: 2, gap: 0.85, speed: 8, max: 16, damage: 15, slow: 0 },
    rocks: { count: 5, count2: 8, warn: 0.8, damage: 15, splash: 2.4, flight: 1.4, arc: 8, gap: 0.3 },
    /** A star of cracks: stand between two of them. */
    cracks: { warn: 1.05, again: 0.95, rows: 1, rows2: 2, rays: 5, rays2: 6, length: 16, width: 0.75, damage: 16 },
  },
  boss_king: {
    rest: 1.4, contact: 15,
    rush: { aim: 0.65, lock: 0.45, again: 1.9, speed: 15, length: 17 },
    slam: { warn: 1.0, radius: 4.3, rings: 2, rings2: 3, gap: 0.8, speed: 8.5, max: 16, damage: 15, slow: 0 },
    /** The stolen light: rays that turn around him. Run with them, or dash through one. */
    rays: { warn: 1.15, time: 3.2, time2: 4, count: 3, count2: 4, turn: 0.55, length: 16, width: 0.5, damage: 14 },
    guard: { warn: 1, archers: 1, archers2: 2, births: 4, births2: 6, maxChildren: 9 },
  },
  boss_frost: { rest: 1.4, contact: 14, fan: { warn: 0.65, warnNext: 0.55, volleys: 3, volleys2: 5, shots: 7, arc: 1.5, damage: 11, speed: 13, range: 20 }, diveIn: 0.7, diveSpeed: 9, diveMax: 2.6, burstWarn: 1.0, burstRadius: 4, novaWarn: 1.5, novaRadius: 7.5, novaDamage: 18, novaSlow: 0.5, novaSlowTime: 2.5 },
} as const;

/** Enemies that blow up, and how. */
export interface BombTune { trigger: number; fuse: number; splash: number; deathFuse: number; enemyDamage: number }
export const BOMBS: Partial<Record<EnemyId, BombTune>> = { bomber: TUNE.bomber, present: TUNE.present };

export const ELITE = { hp: 2.6, damage: 1.3, size: 1.35, speed: 1.05, glow: '#ffb020' } as const;

export const STATUS = {
  burn: { time: 3, minDps: 5, hitShare: 0.4 },
  poison: { time: 4, minDps: 3, hitShare: 0.15, maxStacks: 5 },
  freeze: { time: 2.2, slow: 0.55, bossSlow: 0.85, hitsToFreeze: 5, frozen: 1.1, immune: 3.5 },
  shock: { time: 3, bonus: 1.25 },
  tick: 0.5,
} as const;

export const EMERGE_TIME = 0.9;
export const DEATH_TIME = 0.32;

/** hp follows planet.difficulty (swarm types only in part), damage 40% of it. Bosses ignore the wave factor. */
export const scaleHp = (difficulty: number, wave: number, boss: boolean, share = 1) => (1 + (difficulty - 1) * share) * (boss ? 1 : 1 + 0.08 * Math.max(0, wave - 1));
export const scaleDamage = (difficulty: number, wave: number, boss: boolean) => (1 + (difficulty - 1) * 0.4) * (boss ? 1 : 1 + 0.02 * Math.max(0, wave - 1));

type PerPlanet = Record<PlanetId, { base: number; perWave: number }>;
const perWave = (t: PerPlanet, planet: PlanetId, wave: number) => Math.round(t[planet].base + t[planet].perWave * (wave - 1));

/** Every player after the first adds this share. Bosses grow the most: a whole team shoots at one body. */
export const TEAM = { count: 0.35, hp: 0.25, bossHp: 0.75 } as const;
export const teamScale = (players: number, share: number) => 1 + share * (players - 1);

export const WAVES = {
  minDist: 14,
  maxDist: 24,
  maxAlive: 60,
  /** Enemies that may appear by birth on top of maxAlive. */
  addsAlive: 75,
  /**
   * How many should be alive at once. A new group (`groupShare` of the crowd) comes as soon as there is room for it,
   * so groups overlap. A slow player gets the next one after `groupTimeout` anyway, up to `overflow` times the crowd.
   */
  crowd: { mossara: { base: 13, perWave: 2.4 }, ruinara: { base: 16, perWave: 2 }, cindral: { base: 27, perWave: 1.5 }, glacius: { base: 42, perWave: 2.5 }, arkholm: { base: 25, perWave: 2 }, yulheim: { base: 12, perWave: 3 } } satisfies PerPlanet,
  groupShare: 0.4,
  overflow: 1.3,
  groupTimeout: 9,
  groupGap: 1.4,
  spawnGap: 0.16,
  bossDelay: 1.2,
  /** Planets with walls: nobody appears where the way to a player is longer than this. */
  maxWalk: 38,
  /** Extra groups of a map goal: this part comes from the roster of the wave, the rest is swarm. */
  extraRoster: 0.35,
  /** While a map goal is open, never more alive than this many times the crowd (or `pressure`, if that is higher), and never more than `maxAlive`. */
  goalCrowd: 1.3,
  /** Extra groups at full fury: part of the roster, part of elites, and how much smaller the groups and the gaps between them get: a steady stream. */
  fury: { roster: 0.75, elites: 0.22, split: 0.5, haste: 0.6 },
  /** Stragglers hunt the player when at most this many are left. */
  hunters: 3,
  /** ...or this many seconds after the last spawn, however many are left. */
  huntAfter: 14,
  budget: { mossara: { base: 34, perWave: 11 }, ruinara: { base: 34, perWave: 10 }, cindral: { base: 36, perWave: 10 }, glacius: { base: 34, perWave: 7 }, arkholm: { base: 30, perWave: 7 }, yulheim: { base: 20, perWave: 13 } } satisfies PerPlanet,
  /** The swarm type of the planet (and hoppers where they live) on top of the budget: they make the crowd. None in boss waves. */
  swarm: { mossara: { base: 14, perWave: 9 }, ruinara: { base: 22, perWave: 6 }, cindral: { base: 48, perWave: 5 }, glacius: { base: 70, perWave: 3 }, arkholm: { base: 38, perWave: 4 }, yulheim: { base: 8, perWave: 8 } } satisfies PerPlanet,
  swarmHoppers: 0.15,
  bossBudgetShare: 0.35,
  bossGroups: 5,
} as const;

export const budgetFor = (planet: PlanetId, wave: number, total: number) =>
  Math.round(perWave(WAVES.budget, planet, wave) * (wave >= total ? WAVES.bossBudgetShare : 1));
export const swarmFor = (planet: PlanetId, wave: number, total: number) => (wave >= total ? 0 : perWave(WAVES.swarm, planet, wave));
export const crowdFor = (planet: PlanetId, wave: number) => perWave(WAVES.crowd, planet, wave);
/** How many roster entries are open: 2 in wave 1, all of them in the wave before the boss. */
export const openRoster = (rosterSize: number, wave: number, total: number) =>
  Math.min(rosterSize, 2 + Math.round(((rosterSize - 2) * (wave - 1)) / Math.max(1, total - 2)));
export const eliteChance = (wave: number, difficulty: number) => (wave < 2 ? 0 : Math.min(0.22, 0.03 * (wave - 1) + 0.03 * (difficulty - 1)));
/** Enemy types that are never bought more than this many times per wave. */
export const WAVE_LIMIT: Partial<Record<Exclude<EnemyId, BossId>, number>> = { broodmother: 2, brute: 6, dasher: 6, shielder: 6, floater: 4, burrower: 6, icegolem: 5, krampus: 5, wraith: 5, yulecat: 7, mask: 6, sentinel: 6, totem: 4, archer: 6, gargoyle: 5, knight: 4 };

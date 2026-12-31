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
  boss_hive:   { hp: 2000, speed: 2.6, damage: 24, radius: 2.0,  height: 5,   turn: 2.4, knockResist: 1,    cost: 0, weight: 0,  color: '#a8ff3c' },
  boss_magma:  { hp: 2200, speed: 2.3, damage: 26, radius: 2.1,  height: 5.5, turn: 2,   knockResist: 1,    cost: 0, weight: 0,  color: '#ff6a1f' },
  boss_frost:  { hp: 2400, speed: 3.0, damage: 26, radius: 1.9,  height: 5,   turn: 2.6, knockResist: 1,    cost: 0, weight: 0,  color: '#7fe0ff' },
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
  boss_hive: { rest: 1.5, contact: 14, barrage: 6, barrage2: 10, births: 4, births2: 6, maxChildren: 10, chargeAim: 0.65, chargeLock: 0.45, chargeAgain: 2.0, chargeSpeed: 14, chargeLength: 17, lobDamage: 14, lobSplash: 2 },
  boss_magma: { rest: 1.5, contact: 14, slamWarn: 1.0, slamRadius: 4.2, rings: 2, rings2: 3, ringGap: 0.75, ringSpeed: 8.5, ringMax: 17, ringDamage: 16, bombs: 6, bombs2: 10, bombDamage: 18, bombSplash: 2.3, fireWarn: 0.9, fireTime: 1.9, fireArc: 1.9, fireArc2: 2.9, fireDamage: 9, fireRange: 11 },
  boss_frost: { rest: 1.4, contact: 14, fanWarn: 0.65, fanWarnNext: 0.55, volleys: 3, volleys2: 5, shards: 7, fanArc: 1.5, shardDamage: 11, diveIn: 0.7, diveSpeed: 9, diveMax: 2.6, burstWarn: 1.0, burstRadius: 4, novaWarn: 1.5, novaRadius: 7.5, novaDamage: 18, novaSlow: 0.5, novaSlowTime: 2.5 },
} as const;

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
  crowd: { mossara: { base: 13, perWave: 2.4 }, cindral: { base: 27, perWave: 1.5 }, glacius: { base: 42, perWave: 2.5 } } satisfies PerPlanet,
  groupShare: 0.4,
  overflow: 1.3,
  groupTimeout: 9,
  groupGap: 1.4,
  spawnGap: 0.16,
  bossDelay: 1.2,
  /** Stragglers hunt the player when at most this many are left. */
  hunters: 3,
  /** ...or this many seconds after the last spawn, however many are left. */
  huntAfter: 14,
  budget: { mossara: { base: 34, perWave: 11 }, cindral: { base: 36, perWave: 10 }, glacius: { base: 34, perWave: 7 } } satisfies PerPlanet,
  /** Grubs (and hoppers where they live) on top of the budget: they make the crowd. None in boss waves. */
  swarm: { mossara: { base: 14, perWave: 9 }, cindral: { base: 48, perWave: 5 }, glacius: { base: 70, perWave: 3 } } satisfies PerPlanet,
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
export const WAVE_LIMIT: Partial<Record<Exclude<EnemyId, BossId>, number>> = { broodmother: 2, brute: 6, dasher: 6, shielder: 6, floater: 4, burrower: 6 };

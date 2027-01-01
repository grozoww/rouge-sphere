import { WAVES } from '../enemies/data';
import type { AltarKind, GoalKind, PlanetId } from '../core/types';

/** What a wave asks for. 'kill' is the plain wave: everybody must die. */
type WaveGoal = Exclude<GoalKind, 'ship'> | 'kill';

export const GOALS = {
  /** The first waves are for fighting only. From this one on the goals of the planet take turns until the boss. */
  from: 2,
  cycle: {
    mossara: ['beacons', 'cells', 'kill'],
    ruinara: ['signs', 'beacons', 'plates', 'kill'],
    cindral: ['cells', 'beacons', 'kill'],
    glacius: ['beacons', 'cells', 'kill'],
    arkholm: ['light', 'beacons', 'plates', 'kill'],
    yulheim: ['cells', 'beacons', 'kill'],
  } satisfies Record<PlanetId, readonly WaveGoal[]>,
} as const;

/** The goal of a wave. The ship comes after every boss, so the boss wave starts without one. */
export function goalFor(planet: PlanetId, wave: number, total: number): Exclude<GoalKind, 'ship'> | null {
  if (wave < GOALS.from || wave >= total) return null;
  const cycle = GOALS.cycle[planet], goal = cycle[(wave - GOALS.from) % cycle.length]!;
  return goal === 'kill' ? null : goal;
}
export const altarOn = (wave: number, total: number) => wave >= GOALS.from && wave < total;

/** Metres and seconds. `pressure`: how full the map is kept until the goal is reached, as a share of the usual crowd. */
export const BEACONS = {
  count: 3, radius: 4, time: 4, fade: 8, pressure: 0.7,
  /** Distance of every beacon from their common middle, which is this close to a player. */
  spread: 40, start: 10,
  /** What a lit beacon does around itself. */
  wave: { radius: 9, damage: 20, knockback: 12 }, heal: 0.08,
} as const;
export const CELLS = {
  count: 2, pressure: 0.7,
  dock: { min: 20, max: 30, radius: 2.8 },
  /** From the dock to each cell. */
  distance: 48,
} as const;
/** Cells and stones: how close to take one, and how it flies. */
export const CARGO = { grab: 1.4, throw: { distance: 10, time: 0.45, height: 2.6 } } as const;
export const SIGNS = {
  count: 4, pressure: 0.4, radius: 1.5,
  /** How far from a player the middle is. The signs stand `spread` from it: all of them fit on the screen. */
  start: [18, 32], spread: 6,
  /** The show waits until somebody is this close to the middle, so that nobody sees only the end of it. */
  watch: 14, jitter: 1.5, apart: 5.5,
  /** Seconds on a sign until it counts, so that running over it is no mistake. */
  time: 0.4,
  /** Seconds before the first flash and between two flashes, and until a lost player sees the rest again. */
  delay: 1.2, flash: 0.8, repeat: 5,
  /** A mistake calls this many of the swarm, and one more for every player. */
  anger: 3,
} as const;
export const PLATES = {
  count: 3, stones: 2, pressure: 0.4, radius: 1.5, clear: 2,
  start: 12, spread: 24, /** From the middle to each stone. */ distance: 26,
  /** Seconds that all of them have to stay down. */
  time: 0.8,
  /** Enemies that are this hard to push are heavy enough (EnemyDef.knockResist). */
  heavy: 0.7,
  /** Height of the slab in the model, and how far it goes down. */
  up: 0.2, sink: 0.14,
} as const;
export const LIGHT = {
  count: 3, pressure: 0.4, /** From this wave on there are more mirrors. */ more: { from: 5, count: 4 },
  /** So many mirrors are dark at first. */ dark: 2,
  /** Half of the first number is the least distance to a room: nobody starts inside of the puzzle. */
  start: [24, 40], /** From the middle to everything. */ spread: 6.6, clear: 1.6, jitter: 0.6,
  radius: 1.7, /** Seconds in the circle until the mirror turns to its next stop. */ time: 0.9,
  /** Seconds that the gate needs to open, and how high its bars go. */
  hold: 2, gate: 1.9, lift: 1.9,
  /** Seconds until a gate that the light reached too early says what is missing. */
  early: 1.8,
  /** Height of the light in the models, and how fast it runs to its next mirror, metres per second. */
  height: 1.6, speed: 60,
  burn: { damage: 5, every: 0.25, width: 0.4 },
} as const;
/** Who takes long at a goal gets a bigger crowd: from `after` seconds on it grows for `time` seconds, then it stays. */
export const GROWTH = { after: 40, time: 60, to: WAVES.goalCrowd } as const;
export const pressureAt = (start: number, seconds: number) =>
  start + (GROWTH.to - start) * Math.min(1, Math.max(0, (seconds - GROWTH.after) / GROWTH.time));
export const SHIP = {
  pressure: 0.7, delay: 2.2, distance: 80, radius: 3.5, time: 2, fade: 4,
  /** Where the ship floats next to the circle. */
  altitude: 2.2, aside: 7,
  heal: 0.3,
  chests: 3, /** Seconds until the next chest falls overboard. */ every: 11,
  /** Nobody should stay: in `full` seconds the crowd grows until the map is full. From `after` on the groups get tougher too, and every `step` seconds a roar says so. */
  horde: { full: 50, after: 10, step: 15, levels: 3 },
} as const;
/** `crowd`: how many are usual in this wave. */
export function hordeAt(seconds: number, crowd: number) {
  const { full, after, step, levels } = SHIP.horde, most = Math.max(SHIP.pressure, WAVES.maxAlive / crowd);
  return {
    pressure: SHIP.pressure + (most - SHIP.pressure) * Math.min(1, seconds / full),
    fury: Math.min(1, Math.max(0, (seconds - after) / (full - after))),
    level: Math.min(levels, Math.floor(seconds / step)),
  };
}
/** As in drops.ts: the worst rarity in a chest, as an index in RARITIES. */
export const GOAL_CHEST = 1;

export const ALTAR = {
  radius: 2.5, time: 1.8, fade: 1.5, min: 22, max: 42,
  /** Metres to the places of the goal. */
  apart: 14,
} as const;
export const OFFERS = {
  /** A part of the full health, never the last of it. */
  blood: { health: 0.3, color: '#ff4d5e' },
  duel: { elites: 2, color: '#ff9b2f' },
  greed: { crowd: 0.5, cards: 1, color: '#c77dff' },
  trade: { scrap: 30, perWave: 20, color: '#ffd23c' },
} satisfies Record<AltarKind, { color: string } & Record<string, number | string>>;
export const ALTAR_KINDS = Object.keys(OFFERS) as AltarKind[];

export const GOAL_COLOR: Record<GoalKind, string> = { beacons: '#35d6ff', cells: '#ffc53a', signs: '#ff9a4a', plates: '#ff7ac8', light: '#ffe08a', ship: '#7dffb0' };

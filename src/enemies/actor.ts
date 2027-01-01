import { Vector3 } from 'three';
import type { Enemy, EnemyId, PlayerSystem } from '../core/types';
import type { EnemyDef } from './data';

/** Internal, mutable side of `Enemy`. Tangent vectors are kept on the actor's tangent plane by the simulation. */
export interface Actor extends Enemy {
  radius: number; maxHp: number; alive: boolean; elite: boolean; targetable: boolean; poor: boolean;
  readonly def: EnemyDef;
  /** Damage and size multipliers (planet, wave, elite). */
  power: number;
  size: number;
  readonly fwd: Vector3;
  readonly vel: Vector3;
  readonly knock: Vector3;
  /** Direction locked by an attack. */
  readonly dir: Vector3;
  /** Point locked by an attack. */
  readonly target: Vector3;
  readonly from: Vector3;
  /** The player it hunts. `toPlayer` and `dist` belong to them. */
  prey: PlayerSystem;
  readonly toPlayer: Vector3;
  /** False while a wall is between it and its prey. Then `toPlayer` is the way around it, and `dist` so long that it only walks. */
  seen: boolean;
  /** Where it walks to around the wall, and seconds until it looks again. */
  readonly way: Vector3;
  wayT: number;
  dist: number;
  /** Seat of the player who hit it last, for kills by burning and poison. */
  by: number | undefined;

  state: string;
  /** Seconds in the current state. */
  t: number;
  cd: number;
  cd2: number;
  n: number;
  side: number;
  readonly seed: number;
  /** Players hit by the current attack, one bit per seat. */
  hits: number;
  /** An obstacle stopped it during the last step. */
  blockedByWall: boolean;
  phase: 1 | 2;
  lastAttack: string;
  owner: Actor | null;
  children: number;

  avoid: number;
  avoidT: number;
  stuck: number;

  burnT: number; burnDps: number;
  poisonT: number; poisonDps: number; poisonStacks: number;
  slowT: number; chill: number; frozenT: number; freezeImmuneT: number;
  shockT: number;
  dotT: number;

  // pose inputs, read by the renderer
  emerge: number;
  dying: number;
  /** Metres above the ground. */
  height: number;
  /** 0 = on the ground, 1 = completely under it. */
  sink: number;
  /** Metres walked, drives leg cycles. */
  walk: number;
  /** 0..1 wind-up and 0..1 strike, both eased by the brains. */
  wind: number;
  strike: number;
  flash: number;
  shieldHit: number;
}

export function makeActor(id: number, type: EnemyId, def: EnemyDef, boss: boolean, elite: boolean, seed: number, prey: PlayerSystem): Actor {
  return {
    id, type, def, boss, elite, seed, pos: new Vector3(), radius: def.radius, hp: 1, maxHp: 1, alive: true, targetable: true, poor: false, power: 1, size: 1,
    fwd: new Vector3(0, 0, 1), vel: new Vector3(), knock: new Vector3(), dir: new Vector3(), target: new Vector3(), from: new Vector3(), prey, toPlayer: new Vector3(), seen: true, way: new Vector3(), wayT: 0, dist: 0, by: undefined,
    state: 'chase', t: 0, cd: 0, cd2: 0, n: 0, side: seed < 0.5 ? -1 : 1, hits: 0, blockedByWall: false, phase: 1, lastAttack: '', owner: null, children: 0,
    avoid: 0, avoidT: seed * 0.12, stuck: 0,
    burnT: 0, burnDps: 0, poisonT: 0, poisonDps: 0, poisonStacks: 0, slowT: 0, chill: 0, frozenT: 0, freezeImmuneT: 0, shockT: 0, dotT: 0,
    emerge: 0, dying: 0, height: 0, sink: 0, walk: seed * 3, wind: 0, strike: 0, flash: 0, shieldHit: 0,
  };
}

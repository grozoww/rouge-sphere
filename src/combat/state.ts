import type { Vector3 } from 'three';
import type { Ctx, Enemy, ProjectileSpec, Stats, StatusKind } from '../core/types';
import { BASE_STATS } from './stats';

/** A projectile spec with extras only this folder uses. spawn() copies everything, so callers may reuse the object. */
export interface ShotSpec extends ProjectileSpec {
  /** The ctx of the player who fired it. */
  owner?: Ctx;
  /** Where the shot appears to come from; the hit test still starts at `pos`. */
  muzzle?: Vector3;
  /** May trigger on-hit upgrades. */
  proc?: boolean;
  /** Radius multiplier reached at the end of the flight. */
  grow?: number;
  /** Brightness of the glow, 0..1. Many shots side by side would add up to a white blob. */
  glow?: number;
  /** Flies back to the player at the end of its range and hits again. */
  returns?: boolean;
}

/** Things the four combat systems share but the public contract does not know. One per ctx. */
export interface CombatState {
  readonly stats: Stats;
  /** Temporary multipliers from effects, applied on top of stats. */
  readonly buffs: { speed: number; fireRate: number; damage: number };
  muzzle(out: Vector3): Vector3;
  recoil(amount: number): void;
  /** Heals without an event per call; used by lifesteal and regen. */
  mend(amount: number): void;
  refundDash(seconds: number): void;
  /** Full immunity, ground hazards included. */
  shield(seconds: number): void;
  afflict(status: StatusKind): void;
  /** `amount` is the full hit, `dealt` the hp it really removed. */
  onStrike(enemy: Enemy, amount: number, dealt: number, crit: boolean, proc: boolean): void;
  /** Called before the hit lands, so a hit that ignites and kills at once still counts as burning. */
  onIgnite(enemy: Enemy): void;
  /** True if an effect saved the player from death. */
  cheatDeath(): boolean;
  /** Status the next shot should carry when the weapon has none. */
  rollStatus(): StatusKind | undefined;
  /** Counts a trigger pull; returns the blast radius if this one should explode, else 0. */
  countShot(): number;
  homing(): number;
}
const nothing = () => {};
const states = new WeakMap<Ctx, CombatState>();

export function combat(ctx: Ctx): CombatState {
  let s = states.get(ctx);
  if (!s) {
    states.set(ctx, (s = {
      stats: { ...BASE_STATS },
      buffs: { speed: 1, fireRate: 1, damage: 1 },
      muzzle: (out) => out.copy(ctx.player.pos),
      recoil: nothing, mend: nothing, refundDash: nothing, shield: nothing, afflict: nothing, onStrike: nothing, onIgnite: nothing,
      cheatDeath: () => false,
      rollStatus: () => undefined,
      countShot: () => 0,
      homing: () => 0,
    }));
  }
  return s;
}

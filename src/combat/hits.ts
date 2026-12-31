import { Vector3 } from 'three';
import { directionTo, toTangent } from '../core/sphere';
import type { Ctx, DamageOpts, Enemy, StatusKind } from '../core/types';
import { combat } from './state';

/** Height of effects above the ground: chest level of small enemies. */
export const HIT_HEIGHT = 0.9;
export const raise = (pos: Vector3, out: Vector3, height = HIT_HEIGHT) => out.copy(pos).setLength(pos.length() + height);

export interface StrikeOpts extends DamageOpts { proc?: boolean }

/** Every hit of the player on an enemy goes through here. Returns the hp really removed. */
export function strike(ctx: Ctx, enemy: Enemy, amount: number, o: StrikeOpts): number {
  if (!enemy.alive) return 0;
  const before = enemy.hp;
  o.by = ctx.seat.index;
  if (o.status === 'burn') combat(ctx).onIgnite(enemy);
  const dealt = Math.min(before, ctx.enemies.damage(enemy, amount, o));
  if (dealt > 0) combat(ctx).onStrike(enemy, amount, dealt, !!o.crit, !!o.proc);
  return dealt;
}

const victims: Enemy[] = [], _push = new Vector3(), _at = new Vector3();
const opts: { by?: number; crit: boolean; knockback?: Vector3; status?: StatusKind; from?: Vector3; proc: boolean } = { crit: false, proc: false };

export interface BlastOpts { crit?: boolean; knockback?: number; status?: StatusKind; proc?: boolean; /** Enemies already hit; victims are added. */ skip?: Set<Enemy> }

/** Full damage to every enemy that touches the circle. No visuals. */
export function blast(ctx: Ctx, center: Vector3, radius: number, damage: number, o: BlastOpts = {}): number {
  ctx.enemies.query(center, radius, victims);
  let hits = 0;
  for (const e of victims) {
    if (o.skip?.has(e)) continue;
    o.skip?.add(e);
    opts.crit = !!o.crit; opts.status = o.status; opts.from = center; opts.proc = !!o.proc;
    opts.knockback = o.knockback ? directionTo(center, e.pos, _push).multiplyScalar(o.knockback) : undefined;
    if (strike(ctx, e, damage, opts) > 0) hits++;
  }
  return hits;
}

/** One target hit along `dir`; `at` is the point of impact. */
export function strikeAlong(ctx: Ctx, e: Enemy, damage: number, at: Vector3, dir: Vector3, knockback: number, crit: boolean, status: StatusKind | undefined, proc: boolean): number {
  opts.crit = crit; opts.status = status; opts.proc = proc;
  // a point well behind the impact, so shields see the direction of flight even at point-blank range
  opts.from = _at.copy(at).addScaledVector(_push.copy(dir).normalize(), -3);
  opts.knockback = knockback ? toTangent(_push.multiplyScalar(knockback), e.pos) : undefined;
  return strike(ctx, e, damage, opts);
}

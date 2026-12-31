import { surfaceDistance } from './sphere';
import type { Ctx, Seat } from './types';
import type { Vector3 } from 'three';

export const COOP = {
  maxPlayers: 4,
  /** The keyboard shares the screen with one gamepad at most. */
  keyboardPlayers: 2,
  /** Standing this close (metres) helps a downed teammate up. */
  helpRange: 2.6,
  /** Seconds one helper needs. */
  helpTime: 2.6,
  /** Seconds until a half finished help is lost again. */
  helpFade: 5,
  helpHp: 0.4,
  /** Health of everybody who was down when the wave ended. */
  waveHp: 0.5,
} as const;

/** Where the shake of `quake` can no longer be felt, metres. */
const QUAKE_REACH = 24;

/** Player nearest to a point. The ones who are down only count when nobody stands. */
export function nearestSeat(ctx: Ctx, pos: Vector3): Seat {
  let best = ctx.seats[0]!, score = -Infinity;
  for (const s of ctx.seats) {
    const p = s.ctx.player, near = p.pos.dot(pos) + (p.alive ? 1e6 : 0);
    if (near > score) { score = near; best = s; }
  }
  return best;
}
export function randomSeat(ctx: Ctx): Seat {
  if (ctx.seats.length === 1) return ctx.seats[0]!;
  const up = ctx.seats.filter((s) => s.ctx.player.alive);
  return ctx.rng.pick(up.length ? up : ctx.seats);
}

/** Shakes every camera, less with the distance of its player to `pos`. */
export function quake(ctx: Ctx, power: number, pos?: Vector3, reach = QUAKE_REACH) {
  for (const { ctx: c } of ctx.seats) {
    const near = pos ? 1 - surfaceDistance(pos, c.player.pos, ctx.world.radius) / reach : 1;
    if (near > 0) c.rig.shake(power * near);
  }
}

/** The same shake for everybody within `range` of `pos`. */
export function jolt(ctx: Ctx, power: number, pos: Vector3, range: number) {
  for (const { ctx: c } of ctx.seats) if (surfaceDistance(pos, c.player.pos, ctx.world.radius) < range) c.rig.shake(power);
}

/** Teammates next to a downed player bring them back. Two helpers are twice as fast. */
export function updateHelp(ctx: Ctx, dt: number) {
  if (ctx.seats.length < 2) return;
  for (const s of ctx.seats) {
    const p = s.ctx.player;
    if (p.alive) continue;
    let helpers = 0, helper: Seat | null = null;
    for (const o of ctx.seats) {
      if (!o.ctx.player.alive || surfaceDistance(o.ctx.player.pos, p.pos, ctx.world.radius) > COOP.helpRange) continue;
      helpers++;
      helper ??= o;
    }
    p.help = helpers ? p.help + (dt * helpers) / COOP.helpTime : Math.max(0, p.help - dt / COOP.helpFade);
    if (p.help < 1 || !helper) continue;
    helper.run.revives++;
    p.revive(COOP.helpHp);
    s.ctx.events.emit('player:revived', { by: helper.index });
  }
}
/** The wave is over: everybody gets up. */
export function reviveAll(ctx: Ctx) {
  for (const { ctx: c } of ctx.seats) {
    if (c.player.alive) continue;
    c.player.revive(COOP.waveHp);
    c.events.emit('player:revived', {});
  }
}

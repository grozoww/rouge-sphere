import { Vector3 } from 'three';
import { anyTangent, pointAt, randomAround, rotateTangent, surfaceDistance } from '../core/sphere';
import type { Ctx } from '../core/types';

const TRIES = 60, EDGE = 6;
const dir = new Vector3(), edge = new Vector3();

/** No pool under the middle or under the edge of a circle. */
function dry(ctx: Ctx, pos: Vector3, radius: number) {
  if (ctx.world.isHazard(pos)) return false;
  anyTangent(pos, dir);
  for (let i = 0; i < EDGE; i++) {
    if (ctx.world.isHazard(pointAt(pos, dir, radius, ctx.world.radius, edge))) return false;
    rotateTangent(dir, pos, (Math.PI * 2) / EDGE);
  }
  return true;
}

/**
 * A free place between `min` and `max` metres from `center`: no obstacle and no pool within `clear` metres, and `apart` metres away
 * from the points in `keep`. On a crowded planet it gives up the last wish first, then the distance.
 */
export function findPlace(ctx: Ctx, center: Vector3, min: number, max: number, clear: number, keep: readonly Vector3[] = [], apart = 0): Vector3 {
  const { rng, world } = ctx, R = world.radius, out = new Vector3();
  for (let i = 0; i < TRIES; i++) {
    const loose = i > TRIES / 2 ? 1 + i / TRIES : 1;
    randomAround(rng, center, min / loose, max * loose, R, out);
    world.collide(out, clear);
    if (dry(ctx, out, clear) && (loose > 1 || keep.every((p) => surfaceDistance(p, out, R) >= apart))) break;
  }
  return out;
}
/** The nearest of the rooms that are kept free for goals: not one of `taken`, and at least `min` metres from `home`. Null on open planets. */
function roomAt(ctx: Ctx, pos: Vector3, taken: readonly Vector3[], home = pos, min = 0): Vector3 | null {
  const R = ctx.world.radius;
  let best: Vector3 | null = null, near = Infinity;
  for (const room of ctx.world.rooms) {
    const d = surfaceDistance(room, pos, R);
    if (d >= near || surfaceDistance(room, home, R) < min || taken.some((t) => surfaceDistance(t, room, R) < 1)) continue;
    near = d; best = room;
  }
  return best;
}
/** One place for something big: in the middle of a room, or anywhere on an open planet. */
export function findSpot(ctx: Ctx, center: Vector3, min: number, max: number, clear: number): Vector3 {
  const open = findPlace(ctx, center, min, max, clear);
  return roomAt(ctx, open, [], center, min / 2)?.clone() ?? open;
}
/** Places far apart: everyone in its own room, or around a middle on an open planet. */
export function findFar(ctx: Ctx, center: Vector3, count: number, distance: number, clear: number): Vector3[] {
  const spots: Vector3[] = [];
  for (const p of findRing(ctx, center, count, distance, clear)) spots.push(roomAt(ctx, p, spots)?.clone() ?? p);
  return spots;
}
/** `count` points around `center`, evenly turned, each about `distance` away and free. `jitter`: how far off the exact place they may be. */
export function findRing(ctx: Ctx, center: Vector3, count: number, distance: number, clear: number, jitter = 7, apart = 0): Vector3[] {
  const turn = rotateTangent(anyTangent(center), center, ctx.rng.range(0, Math.PI * 2));
  const spots: Vector3[] = [];
  for (let i = 0; i < count; i++) {
    spots.push(findPlace(ctx, pointAt(center, turn, distance, ctx.world.radius), 0, jitter, clear, spots, apart));
    rotateTangent(turn, center, (Math.PI * 2) / count);
  }
  return spots;
}

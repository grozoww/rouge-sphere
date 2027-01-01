/** Where everything stands on a planet. Pure maths, no GPU objects, so it can be tested. */
import { Quaternion, Vector3 } from 'three';
import { Rng } from '../core/rng';
import { anyTangent, orient, randomAround, randomOnSphere, rotateTangent, surfaceDistance } from '../core/sphere';
import type { Obstacle } from '../core/types';
import { makeRooms, type Room } from './rooms';
import type { PoolShape, Theme } from './themes';

export const START_CLEAR = 7;
/** Free ground between two props. Wide enough for a brute, so nobody gets wedged. */
export const PROP_GAP = 2.4;
export const PROP_POOL_GAP = 0.8;
export const POOL_GAP = 5;
export const MAX_POOLS = 10;
/** Free ground in the middle of a room that is kept for goals. */
export const ROOM_CLEAR = 9.5;
/** Dry ground between a pool and a wall. */
export const WALL_POOL_GAP = 1.8;

export interface Pool {
  /** Unit vector to the middle. */
  dir: Vector3;
  /** Local axes for the polar angle; t2 = dir x t1. */
  t1: Vector3;
  t2: Vector3;
  radius: number;
  phase: [number, number, number];
  /** No point of the edge is further out than this. */
  reach: number;
  cosReach: number;
}
export interface PropPlacement { kind: number; pos: Vector3; quat: Quaternion; scale: number }
export interface Layout { props: PropPlacement[]; obstacles: Obstacle[]; pools: Pool[]; shape: PoolShape; /** Empty on open planets. */ rooms: Room[] }

export function poolEdge(pool: Pool, shape: PoolShape, angle: number): number {
  const [a2, a3, a5] = shape, [p2, p3, p5] = pool.phase;
  return pool.radius * (1 + a2 * Math.sin(2 * angle + p2) + a3 * Math.sin(3 * angle + p3) + a5 * Math.sin(5 * angle + p5));
}
/** Metres to the edge measured from the pool centre: negative inside. */
export function poolDistance(pool: Pool, shape: PoolShape, pos: Vector3, radius: number): number {
  const c = pos.dot(pool.dir) / pos.length();
  const along = Math.acos(Math.min(1, Math.max(-1, c))) * radius;
  return along - poolEdge(pool, shape, Math.atan2(pos.dot(pool.t2), pos.dot(pool.t1)));
}
export function inPool(pools: readonly Pool[], shape: PoolShape, pos: Vector3, radius: number): boolean {
  const len = pos.length();
  for (const p of pools) if (pos.dot(p.dir) > p.cosReach * len && poolDistance(p, shape, pos, radius) < 0) return true;
  return false;
}

function makePools(rng: Rng, theme: Theme, R: number, start: Vector3, walls: readonly Obstacle[], rooms: readonly Room[]): Pool[] {
  const { pools: [min, max], poolRadius, poolShape } = theme.layout;
  const want = rng.int(min, max), stretch = 1 + poolShape[0] + poolShape[1] + poolShape[2], pools: Pool[] = [];
  for (let tries = 0; pools.length < want && tries < 4000; tries++) {
    const dir = randomOnSphere(rng, 1), radius = rng.range(poolRadius[0], poolRadius[1]), reach = radius * stretch;
    if (dir.angleTo(start) * R < START_CLEAR + reach + 3) continue;
    if (pools.some((p) => dir.angleTo(p.dir) * R < p.reach + reach + POOL_GAP)) continue;
    if (walls.some((o) => dir.angleTo(o.pos) * R < o.radius + reach + WALL_POOL_GAP)) continue;
    if (rooms.some((r) => r.free && dir.angleTo(r.pos) * R < ROOM_CLEAR + reach || r.doors.some((d) => dir.angleTo(d) * R < reach + 4))) continue;
    const t1 = rotateTangent(anyTangent(dir), dir, rng.range(0, Math.PI * 2));
    const tau = Math.PI * 2;
    pools.push({ dir, t1, t2: new Vector3().crossVectors(dir, t1), radius, reach, cosReach: Math.cos(reach / R), phase: [rng.range(0, tau), rng.range(0, tau), rng.range(0, tau)] });
  }
  return pools;
}

/** `footprints[kind]` = base radius of the prop at scale 1. */
export function makeLayout(seed: number, theme: Theme, R: number, footprints: readonly number[]): Layout {
  const rng = new Rng(seed), start = new Vector3(0, 1, 0), startPos = new Vector3(0, R, 0);
  const { rooms, props, obstacles }: Pick<Layout, 'rooms' | 'props' | 'obstacles'> = theme.layout.rooms ? makeRooms(rng, theme.layout.rooms, R) : { rooms: [], props: [], obstacles: [] };
  const walls = props.length, pools = makePools(rng, theme, R, start, obstacles, rooms), shape = theme.layout.poolShape;
  const { areaPerProp, propWeights, scale } = theme.layout, want = Math.round((4 * Math.PI * R * R) / areaPerProp);
  const kinds = propWeights.map((_, i) => i);

  // most props grow in groves around a few centres; the glades stay almost empty and are the fighting arenas
  const groves = Array.from({ length: Math.round(want / 8) }, () => ({ pos: randomOnSphere(rng, R), kind: rng.weighted(kinds, (k) => propWeights[k]!) }));
  const glades = Array.from({ length: Math.round(want / 14) }, () => randomOnSphere(rng, R));

  for (let tries = 0; props.length - walls < want && tries < want * 60; tries++) {
    const grove = rng.chance(0.72) ? rng.pick(groves) : null;
    const pos = grove ? randomAround(rng, grove.pos, 0, 8.5, R) : randomOnSphere(rng, R);
    const kind = grove && rng.chance(0.6) ? grove.kind : rng.weighted(kinds, (k) => propWeights[k]!);
    // squared: many small ones, a few giants
    const u = rng.next(), size = scale[0] + (scale[1] - scale[0]) * u * u, radius = footprints[kind]! * size;
    const quat = orient(pos, rotateTangent(anyTangent(pos), pos, rng.range(0, Math.PI * 2)));
    if (surfaceDistance(pos, startPos, R) < START_CLEAR + radius) continue;
    if (rooms.some((r) => r.free && surfaceDistance(pos, r.pos, R) < ROOM_CLEAR + radius || r.doors.some((d) => surfaceDistance(pos, d, R) < 4.5 + radius))) continue;
    if (glades.some((g) => surfaceDistance(pos, g, R) < 6.5)) continue;
    if (obstacles.some((o) => surfaceDistance(pos, o.pos, R) < o.radius + radius + PROP_GAP)) continue;
    if (pools.some((p) => surfaceDistance(pos, p.dir, R) < p.reach + radius + PROP_POOL_GAP)) continue;
    props.push({ kind, pos, quat, scale: size });
    obstacles.push({ pos, radius });
  }
  return { props, obstacles, pools, shape, rooms };
}

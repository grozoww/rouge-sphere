import { Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { PLANETS } from '../src/core/planets';
import { PLANET_IDS } from '../src/core/types';
import { Rng } from '../src/core/rng';
import { anyTangent, directionTo, moveOnSphere, pointAt, randomAround, randomOnSphere, rotateTangent, surfaceDistance } from '../src/core/sphere';
import { ObstacleGrid } from '../src/world/collision';
import { Nav } from '../src/world/nav';
import { inPool, makeLayout, poolDistance, poolEdge, PROP_GAP, START_CLEAR } from '../src/world/layout';
import { THEMES } from '../src/world/themes';

const SEEDS = [1, 2, 3, 77, 4242];
/** At least as wide as the real models, so the tests cover the tight case. */
const FOOT = [1.05, 0.9, 1.05, 1.0, 0.9];

describe.each(PLANET_IDS)('%s', (id) => {
  const R = PLANETS[id].radius, theme = THEMES[id], start = new Vector3(0, R, 0);
  const layouts = SEEDS.map((s) => makeLayout(s, theme, R, FOOT));

  test('same seed gives the same layout, another seed a different one', () => {
    expect(makeLayout(1, theme, R, FOOT)).toEqual(layouts[0]);
    expect(layouts[1]!.obstacles[0]!.pos.distanceTo(layouts[0]!.obstacles[0]!.pos)).toBeGreaterThan(0.01);
  });

  test('props stand apart, on the surface, away from the start and from pools', () => {
    for (const { obstacles, props: all, pools, rooms } of layouts) {
      const props = all.filter((p) => theme.layout.propWeights[p.kind]! > 0), walls = obstacles.length - props.length;
      if (rooms.length) expect(walls).toBeGreaterThan(500); else { expect(walls).toBe(0); expect(props.length).toBe(all.length); }
      expect(obstacles.length).toBeGreaterThan(60);
      obstacles.forEach((a, n) => {
        const i = n - walls;
        if (i < 0) return;
        expect(a.pos.length()).toBeCloseTo(R, 5);
        expect(a.radius).toBeCloseTo(FOOT[props[i]!.kind]! * props[i]!.scale, 6);
        expect(surfaceDistance(a.pos, start, R) - a.radius).toBeGreaterThanOrEqual(START_CLEAR - 1e-6);
        let gap = Infinity;
        for (let j = 0; j < n; j++) gap = Math.min(gap, surfaceDistance(a.pos, obstacles[j]!.pos, R) - a.radius - obstacles[j]!.radius);
        expect(gap).toBeGreaterThanOrEqual(PROP_GAP - 1e-6);
        for (const p of pools) expect(surfaceDistance(a.pos, p.dir, R) - p.reach).toBeGreaterThan(a.radius);
      });
    }
  });

  test('6-10 pools, none near the start, isHazard follows the drawn edge', () => {
    for (const { pools, shape } of layouts) {
      expect(pools.length).toBeGreaterThanOrEqual(6);
      expect(pools.length).toBeLessThanOrEqual(10);
      for (const p of pools) {
        expect(surfaceDistance(p.dir, start, R) - p.reach).toBeGreaterThan(START_CLEAR);
        const center = p.dir.clone().multiplyScalar(R), dir = new Vector3();
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2, edge = poolEdge(p, shape, a);
          expect(edge).toBeLessThanOrEqual(p.reach + 1e-9);
          dir.copy(p.t1).multiplyScalar(Math.cos(a)).addScaledVector(p.t2, Math.sin(a));
          expect(inPool(pools, shape, pointAt(center, dir, edge - 0.02, R), R)).toBe(true);
          expect(inPool(pools, shape, pointAt(center, dir, edge + 0.02, R), R)).toBe(false);
          expect(poolDistance(p, shape, pointAt(center, dir, edge + 0.5, R), R)).toBeCloseTo(0.5, 4);
        }
      }
    }
  });

  test('collide always ends on the sphere and outside every obstacle', () => {
    const rng = new Rng(9);
    let worst = Infinity, offSphere = 0, wrong = 0, moved = 0;
    for (const { obstacles } of layouts) {
      const grid = new ObstacleGrid(obstacles, R), tries = Math.min(3000, 9e5 / obstacles.length);
      for (let n = 0; n < tries; n++) {
        const o = rng.pick(obstacles), body = rng.pick([0.3, 0.5, 0.6, 1.1, 2, 2.6, 4]);
        const pos = n % 3 ? randomAround(rng, o.pos, 0, o.radius + body, R) : randomOnSphere(rng, R), before = pos.clone();
        const inside = obstacles.some((x) => surfaceDistance(x.pos, before, R) < x.radius + body);
        if (grid.resolve(pos, body) !== inside) wrong++;
        offSphere = Math.max(offSphere, Math.abs(pos.length() - R));
        for (const x of obstacles) worst = Math.min(worst, surfaceDistance(x.pos, pos, R) - x.radius - body);
        if (!inside) moved = Math.max(moved, pos.distanceTo(before));
      }
    }
    expect(wrong).toBe(0);
    expect(moved).toBe(0);
    expect(offSphere).toBeLessThan(1e-9);
    expect(worst).toBeGreaterThanOrEqual(-1e-6);
  });
});

describe.each(['ruinara', 'arkholm'] as const)('rooms of %s', (id) => {
  const R = PLANETS[id].radius, plans = [1, 2, 3, 4, 5, 6].map((s) => makeLayout(s, THEMES[id], R, FOOT)), start = new Vector3(0, R, 0);
  const grids = new Map(plans.map((l) => [l, new ObstacleGrid(l.obstacles, R)]));
  const inWall = (l: (typeof plans)[number], p: Vector3, body: number) => grids.get(l)!.around(p).some((o) => o.pos.distanceTo(p) < o.radius + body);

  test('walls have no holes, doors are wide, and the goal rooms are free in the middle', () => {
    for (const l of plans) {
      const walled = l.rooms.filter((r) => r.walled), free = l.rooms.filter((r) => r.free);
      expect(walled.length).toBe(THEMES[id].layout.rooms!.count - THEMES[id].layout.rooms!.squares);
      expect(free.length).toBeGreaterThanOrEqual(8);
      for (const r of free) expect(inWall(l, r.pos, 7)).toBe(false);
      for (const r of walled) {
        expect(r.doors.length).toBeGreaterThanOrEqual(2);
        for (const d of r.doors) expect(inWall(l, d, 2.2)).toBe(false);
        // walk out of the room in every direction: only the doors let you through
        const dir = anyTangent(r.pos), p = new Vector3();
        for (let k = 0; k < 360; k++) {
          let hit = false;
          for (let m = 1; m < 24 && !hit; m += 0.3) hit = inWall(l, pointAt(r.pos, dir, m, R, p), 0.1);
          if (!hit) expect(Math.min(...r.doors.map((d) => directionTo(r.pos, d).angleTo(dir)))).toBeLessThan(0.45);
          rotateTangent(dir, r.pos, Math.PI / 180);
        }
      }
    }
  });
  test('every free place can be reached, and following the way gets there without touching a wall', () => {
    const rng = new Rng(4), pos = new Vector3(), way = new Vector3(), dir = new Vector3();
    for (const l of plans) {
      const grid = grids.get(l)!, nav = new Nav(grid, R);
      nav.flood([start]);
      for (let n = 0; n < 25; n++) {
        do randomOnSphere(rng, R, pos); while (inWall(l, pos, 1.1));
        const far = nav.distance(pos);
        expect(far).toBeGreaterThanOrEqual(surfaceDistance(pos, start, R) * 0.9 - 2);
        expect(far).toBeLessThan(330);
        let walked = 0;
        while (surfaceDistance(pos, start, R) > 1.5 && walked < 400) {
          if (!nav.next(pos, way)) break;
          moveOnSphere(pos, directionTo(pos, way, dir).multiplyScalar(6), 1 / 20, R);
          grid.resolve(pos, 0.6);
          walked += 0.3;
        }
        expect(surfaceDistance(pos, start, R)).toBeLessThan(2);
        expect(walked).toBeLessThan(far * 1.15 + 6);
      }
    }
  });
  test('of several targets it takes the nearest on foot, and sees through doors but not through walls', () => {
    const l = plans[0]!, nav = new Nav(grids.get(l)!, R), room = l.rooms.find((r) => r.free)!, door = room.doors[0]!;
    const outside = pointAt(door, directionTo(room.pos, door).applyAxisAngle(new Vector3().crossVectors(room.pos, door).normalize(), surfaceDistance(room.pos, door, R) / R), 2, R);
    nav.flood([start, outside]);
    expect(nav.target(room.pos)).toBe(1);
    expect(nav.clear(room.pos, outside)).toBe(true);
    expect(nav.clear(room.pos, l.rooms.find((r) => r !== room && r.walled)!.pos)).toBe(false);
  });
});

test('a body wedged between two close obstacles settles at once and can walk away', () => {
  const R = 28, a = new Vector3(0, R, 0), side = new Vector3(1, 0, 0), b = pointAt(a, side, 2.2, R), mid = pointAt(a, side, 1.1, R);
  const grid = new ObstacleGrid([{ pos: a, radius: 0.8 }, { pos: b, radius: 0.8 }], R), pos = mid.clone();
  expect(grid.resolve(pos, 0.5)).toBe(true);
  const settled = pos.clone();
  expect(grid.resolve(pos, 0.5)).toBe(false);
  expect(pos.distanceTo(settled)).toBe(0);
  const out = directionTo(mid, pos);
  for (let i = 0; i < 60; i++) { moveOnSphere(pos, out.setLength(5), 1 / 60, R, out); grid.resolve(pos, 0.5); }
  expect(surfaceDistance(pos, settled, R)).toBeGreaterThan(4.5);
});

test('a body dead on the centre of an obstacle is pushed out', () => {
  const R = 28, pos = new Vector3(3, 20, 8).setLength(R), grid = new ObstacleGrid([{ pos: pos.clone(), radius: 1 }], R), p = pos.clone();
  expect(grid.resolve(p, 0.5)).toBe(true);
  expect(surfaceDistance(p, pos, R)).toBeGreaterThanOrEqual(1.5 - 1e-6);
});

test('running straight on for a minute never gets a player stuck', () => {
  const { radius: R } = PLANETS.glacius, { obstacles } = makeLayout(5, THEMES.glacius, R, FOOT), grid = new ObstacleGrid(obstacles, R), rng = new Rng(3);
  for (let run = 0; run < 20; run++) {
    const pos = new Vector3(0, R, 0), vel = rotateTangent(anyTangent(pos), pos, rng.range(0, 6.28)).multiplyScalar(7), from = new Vector3();
    let travelled = 0;
    for (let i = 0; i < 3600; i++) {
      from.copy(pos);
      moveOnSphere(pos, vel, 1 / 60, R, vel);
      grid.resolve(pos, 0.5);
      vel.addScaledVector(pos, -vel.dot(pos) / (R * R)).setLength(7);
      travelled += surfaceDistance(from, pos, R);
    }
    expect(travelled).toBeGreaterThan(0.8 * 7 * 60);
  }
});

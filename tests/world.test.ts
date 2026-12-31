import { Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { PLANETS } from '../src/core/planets';
import { PLANET_IDS } from '../src/core/types';
import { Rng } from '../src/core/rng';
import { anyTangent, directionTo, moveOnSphere, pointAt, randomAround, randomOnSphere, rotateTangent, surfaceDistance } from '../src/core/sphere';
import { ObstacleGrid } from '../src/world/collision';
import { inPool, makeLayout, poolDistance, poolEdge, PROP_GAP, START_CLEAR } from '../src/world/layout';
import { THEMES } from '../src/world/themes';

const SEEDS = [1, 2, 3, 77, 4242];
/** At least as wide as the real models, so the tests cover the tight case. */
const FOOT = [1.05, 0.9, 1.05, 1.0];

describe.each(PLANET_IDS)('%s', (id) => {
  const R = PLANETS[id].radius, theme = THEMES[id], start = new Vector3(0, R, 0);
  const layouts = SEEDS.map((s) => makeLayout(s, theme, R, FOOT));

  test('same seed gives the same layout, another seed a different one', () => {
    expect(makeLayout(1, theme, R, FOOT)).toEqual(layouts[0]);
    expect(layouts[1]!.obstacles[0]!.pos.distanceTo(layouts[0]!.obstacles[0]!.pos)).toBeGreaterThan(0.01);
  });

  test('props stand apart, on the surface, away from the start and from pools', () => {
    for (const { obstacles, props, pools } of layouts) {
      expect(obstacles.length).toBeGreaterThan(60);
      expect(props.length).toBe(obstacles.length);
      obstacles.forEach((a, i) => {
        expect(a.pos.length()).toBeCloseTo(R, 5);
        expect(a.radius).toBeCloseTo(FOOT[props[i]!.kind]! * props[i]!.scale, 6);
        expect(surfaceDistance(a.pos, start, R) - a.radius).toBeGreaterThanOrEqual(START_CLEAR - 1e-6);
        for (let j = 0; j < i; j++) expect(surfaceDistance(a.pos, obstacles[j]!.pos, R) - a.radius - obstacles[j]!.radius).toBeGreaterThanOrEqual(PROP_GAP - 1e-6);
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
      const grid = new ObstacleGrid(obstacles, R);
      for (let n = 0; n < 3000; n++) {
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

import { Vector2, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { blocked } from '../src/core/aim';
import { deadzone } from '../src/core/input';
import { DEFAULT_SETTINGS, cleanSettings } from '../src/core/settings';
import { anyTangent, pointAt } from '../src/core/sphere';
import type { Ctx } from '../src/core/types';

test('dead zone: drift is ignored, full push is exactly 1, direction is kept', () => {
  expect(deadzone(new Vector2(0.1, -0.12)).length()).toBe(0);
  const v = deadzone(new Vector2(0.8, 0.6));
  expect(v.length()).toBeCloseTo(1, 6);
  expect(v.x / v.y).toBeCloseTo(0.8 / 0.6, 6);
  expect(deadzone(new Vector2(0.2, 0)).length()).toBeLessThan(0.05);
});

test('broken saved settings fall back value by value', () => {
  const clean = (v: unknown) => cleanSettings(v, DEFAULT_SETTINGS);
  for (const junk of [null, undefined, 5, 'x', [1]]) expect(clean(junk)).toEqual(DEFAULT_SETTINGS);
  expect(clean({ quality: 'ultra', master: 9, sfx: '1', cameraZoom: null, music: 0.25, autoAim: true, old: 1 }))
    .toEqual({ ...DEFAULT_SETTINGS, music: 0.25, autoAim: true });
});
test('a prop blocks the line of fire only when it stands between', () => {
  const R = 30, a = new Vector3(0, R, 0), dir = anyTangent(a), side = dir.clone().cross(a).normalize();
  const at = (d: number, s = 0) => pointAt(pointAt(a, dir, d, R), side, s, R);
  const ctx = (pos: Vector3) => ({ world: { radius: R, obstacles: [{ pos, radius: 1 }] } }) as unknown as Ctx;
  expect(blocked(ctx(at(5)), a, at(10))).toBe(true);
  expect(blocked(ctx(at(5, 2)), a, at(10))).toBe(false);
  expect(blocked(ctx(at(14)), a, at(10))).toBe(false);
  expect(blocked(ctx(pointAt(a, dir, -4, R)), a, at(10))).toBe(false);
});

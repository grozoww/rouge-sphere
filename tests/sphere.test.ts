import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { anyTangent, directionTo, moveOnSphere, pointAt, surfaceDistance } from '../src/core/sphere';

test('a full lap around the sphere returns to the start, with the heading kept', () => {
  const R = 28, pos = new Vector3(3, 20, 8).setLength(R), start = pos.clone(), vel = anyTangent(pos).multiplyScalar(7), v0 = vel.clone();
  const lap = (2 * Math.PI * R) / 7, n = 2000;
  for (let i = 0; i < n; i++) moveOnSphere(pos, vel, lap / n, R, vel);
  expect(pos.distanceTo(start)).toBeLessThan(1e-3);
  expect(vel.distanceTo(v0)).toBeLessThan(1e-3);
});
test('pointAt and surfaceDistance agree, directionTo points at the target', () => {
  const R = 30, a = new Vector3(0, R, 0), dir = anyTangent(a), b = pointAt(a, dir, 12, R);
  expect(surfaceDistance(a, b, R)).toBeCloseTo(12, 5);
  expect(directionTo(a, b).dot(dir)).toBeCloseTo(1, 5);
});

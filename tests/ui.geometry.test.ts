import { Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { nearestBox } from '../src/ui/focus';
import { behindPlanet, edgePoint } from '../src/ui/project';

describe('horizon', () => {
  const R = 28, cam = new Vector3(0, R + 17, 12);
  test('near ground is visible, the far side is not', () => {
    expect(behindPlanet(cam, new Vector3(0, R, 0), R)).toBe(false);
    expect(behindPlanet(cam, new Vector3(0, R + 1, -1), R)).toBe(false);
    expect(behindPlanet(cam, new Vector3(0, -R, 0), R)).toBe(true);
    expect(behindPlanet(cam, new Vector3(0, 0, -R), R)).toBe(true);
  });
  test('a tall thing shows over the horizon before its feet do', () => {
    const dir = new Vector3(0, Math.cos(1), -Math.sin(1));
    expect(behindPlanet(cam, dir.clone().multiplyScalar(R), R)).toBe(true);
    expect(behindPlanet(cam, dir.clone().multiplyScalar(R + 8), R)).toBe(false);
  });
});

test('edge pointers stay inside the frame', () => {
  const out = { x: 0, y: 0 }, inset = { x: 50, top: 100, bottom: 60 };
  for (let a = 0; a < Math.PI * 2; a += 0.1) {
    edgePoint(Math.sin(a), -Math.cos(a), 1280, 720, inset, out);
    expect(out.x).toBeGreaterThanOrEqual(50 - 1e-6);
    expect(out.x).toBeLessThanOrEqual(1230 + 1e-6);
    expect(out.y).toBeGreaterThanOrEqual(100 - 1e-6);
    expect(out.y).toBeLessThanOrEqual(660 + 1e-6);
  }
  expect(edgePoint(1, 0, 1280, 720, inset, out)).toEqual({ x: 1230, y: 360 });
});

test('arrow keys go to the control that is straight ahead', () => {
  const box = (x: number, y: number) => ({ left: x, right: x + 10, top: y, bottom: y + 10 });
  const from = box(0, 0), others = [box(20, 0), box(20, 20), box(0, 20), box(40, 0)];
  expect(nearestBox(from, others, 1, 0)).toBe(0);
  expect(nearestBox(from, others, 0, 1)).toBe(2);
  expect(nearestBox(from, others, -1, 0)).toBe(-1);
});

import { expect, test } from 'vitest';
import { Repeater, stickDirection } from '../src/ui/pad';

const count = (r: Repeater, dir: string, seconds: number) => {
  let n = 0;
  for (let i = 0; i < seconds * 60; i++) if (r.step(dir, 1 / 60)) n++;
  return n;
};

test('a short push moves the focus once, a held one repeats after a pause', () => {
  const r = new Repeater();
  expect(count(r, 'ArrowDown', 0.3)).toBe(1);
  expect(count(r, 'ArrowDown', 0.7)).toBeGreaterThanOrEqual(5);
  expect(count(r, 'ArrowDown', 1)).toBeLessThanOrEqual(10);
});
test('a new direction acts at once', () => {
  const r = new Repeater();
  count(r, 'ArrowDown', 0.1);
  expect(r.step('ArrowUp', 1 / 60)).toBe(true);
});
test('a stick still pushed from the fight does nothing until it is let go', () => {
  const r = new Repeater();
  r.block();
  expect(count(r, 'ArrowLeft', 2)).toBe(0);
  r.step('', 1 / 60);
  expect(r.step('ArrowLeft', 1 / 60)).toBe(true);
});
test('stick: up is positive y, the stronger axis wins, a shaky thumb keeps its direction', () => {
  expect(stickDirection(0, 1, '')).toBe('ArrowUp');
  expect(stickDirection(0.9, -0.5, '')).toBe('ArrowRight');
  expect(stickDirection(0.45, 0, '')).toBe('');
  expect(stickDirection(0.45, 0, 'ArrowRight')).toBe('ArrowRight');
});

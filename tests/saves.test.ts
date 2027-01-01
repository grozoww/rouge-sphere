import { afterEach, describe, expect, test, vi } from 'vitest';
import { EventBus } from '../src/core/events';
import { Game } from '../src/core/game';
import { PLANET_ORDER } from '../src/core/planets';
import type { Ctx } from '../src/core/types';

const unlocked = (saved: string | null) => {
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: () => {} });
  return new Game({ events: new EventBus(), seats: [] } as unknown as Ctx, () => {}).unlocked.filter((p) => PLANET_ORDER.includes(p));
};
afterEach(() => vi.unstubAllGlobals());

describe('saved planets', () => {
  test('a new player starts with the first one', () => expect(unlocked(null)).toEqual(['mossara']));
  test('a planet that joined the journey later is open for whoever was already past it', () => {
    expect(unlocked('["mossara"]')).toEqual(['mossara']);
    expect(unlocked('["mossara","cindral"]')).toEqual(['mossara', 'ruinara', 'cindral']);
    expect(unlocked('["mossara","cindral","glacius"]')).toEqual(['mossara', 'ruinara', 'cindral', 'glacius']);
    expect(unlocked('["arkholm"]')).toEqual(PLANET_ORDER);
  });
  test('broken or unknown saves do no harm', () => {
    expect(unlocked('{')).toEqual(['mossara']);
    expect(unlocked('["atlantis"]')).toEqual(['mossara']);
  });
});

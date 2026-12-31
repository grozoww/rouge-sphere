import { describe, expect, test } from 'vitest';
import type { RewardChoice, StatMod, WeaponInstance } from '../src/core/types';
import { STAT_ORDER, compareGear, formatBig, formatHit, formatStat, formatTime, glueUnits, modLines, needsSlot } from '../src/ui/format';

const gear = (...mods: StatMod[]) => ({ mods });
const text = (lines: { text: string; label: string; good: boolean }[]) => lines.map((l) => `${l.good ? 'good' : 'bad'} ${l.text} ${l.label}`);

describe('stat text', () => {
  test('every stat has its own unit', () => {
    expect(formatStat('maxHp', 119.6)).toBe('120');
    expect(formatStat('regen', 1.25)).toBe('1.3/s');
    expect(formatStat('armor', 0.125)).toBe('12.5%');
    expect(formatStat('moveSpeed', 7.5)).toBe('7.5 m/s');
    expect(formatStat('damage', 1.2)).toBe('120%');
    expect(formatStat('critDamage', 2)).toBe('200%');
    expect(formatStat('pierce', 0)).toBe('0');
    expect(formatStat('projectileCount', 2)).toBe('+2');
    expect(formatStat('dashCooldown', 1.85)).toBe('1.85 s');
  });
  test('all 17 stats are listed', () => expect(new Set(STAT_ORDER).size).toBe(17));
  test('a multiplier on a percent stat does not look like added points', () => {
    expect(text(modLines([{ stat: 'critChance', add: 0.05 }, { stat: 'critChance', mul: 0.15 }]))).toEqual(['good +5% Crit chance', 'good ×1.15 Crit chance']);
  });
  test('a shorter dash cooldown is good news', () => {
    expect(text(modLines([{ stat: 'dashCooldown', mul: -0.07 }]))).toEqual(['good -7% Dash cooldown']);
  });
});

describe('gear comparison', () => {
  test('shows what is gained and what is lost', () => {
    const next = gear({ stat: 'maxHp', add: 25 }, { stat: 'lifesteal', add: 0.01 }), now = gear({ stat: 'maxHp', add: 40 }, { stat: 'armor', add: 0.04 });
    expect(text(compareGear(next, now))).toEqual(['bad -15 Max health', 'bad -4% Armor', 'good +1% Lifesteal']);
  });
  test('equal stats are left out, also with float noise', () => {
    expect(compareGear(gear({ stat: 'damage', mul: 0.1 }, { stat: 'damage', mul: 0.2 }), gear({ stat: 'damage', mul: 0.3 }))).toEqual([]);
  });
  test('an empty slot counts as nothing', () => {
    expect(text(compareGear(gear({ stat: 'damage', mul: 0.08 }), null))).toEqual(['good +8% Damage']);
  });
  test('does not change the items', () => {
    const a = gear({ stat: 'maxHp', add: 25 }), b = gear({ stat: 'maxHp', add: 10 });
    compareGear(a, b);
    expect(a.mods[0]!.add).toBe(25);
    expect(b.mods[0]!.add).toBe(10);
  });
});

test('time and big numbers', () => {
  expect(formatTime(0)).toBe('0:00');
  expect(formatTime(65.9)).toBe('1:05');
  expect(formatTime(3725)).toBe('1:02:05');
  expect(formatBig(9999)).toBe('9999');
  expect(formatBig(12345)).toBe('12.3k');
  expect(formatBig(999960)).toBe('1M');
  expect(formatHit(0.2)).toBe('1');
  expect(glueUnits('a 2.8 m circle for 3 s, 5 more')).toBe('a 2.8\u00a0m circle for 3\u00a0s, 5 more');
});

test('a slot has to be chosen only for a new weapon with full slots', () => {
  const gun = {} as WeaponInstance;
  const card = (owned: WeaponInstance | null): RewardChoice => ({ kind: 'weapon', weapon: 'rail', rarity: 'rare', owned });
  expect(needsSlot(card(null), [gun, gun, gun])).toBe(true);
  expect(needsSlot(card(null), [gun, null, gun])).toBe(false);
  expect(needsSlot(card(gun), [gun, gun, gun])).toBe(false);
});

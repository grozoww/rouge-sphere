import type { StatKey, StatMod, Stats } from '../core/types';

export const BASE_STATS: Readonly<Stats> = {
  maxHp: 100, regen: 0, armor: 0, moveSpeed: 7.5, damage: 1, fireRate: 1, projectileSpeed: 1, area: 1, scrapGain: 1, luck: 1,
  projectileCount: 0, pierce: 0, critChance: 0.05, critDamage: 2, lifesteal: 0, pickupRadius: 3, dashCooldown: 2.5,
};

/** [min, max]. Wide enough that upgrades alone never reach them, so card texts stay true. */
export const STAT_LIMITS: Readonly<Record<StatKey, readonly [number, number]>> = {
  maxHp: [10, 2000], regen: [0, 40], armor: [0, 0.75], moveSpeed: [3, 14], damage: [0.1, 20], fireRate: [0.2, 4], projectileSpeed: [0.3, 3],
  area: [0.3, 3], scrapGain: [0, 6], luck: [0.1, 5], projectileCount: [0, 10], pierce: [0, 12], critChance: [0, 1], critDamage: [1, 8],
  lifesteal: [0, 0.2], pickupRadius: [1, 25], dashCooldown: [0.5, 10],
};
const KEYS = Object.keys(BASE_STATS) as StatKey[];

/** final = clamp((base + sum of adds) * (1 + sum of muls)). The order of the mods does not matter. */
export function computeStats(mods: Iterable<StatMod>, out: Stats = { ...BASE_STATS }): Stats {
  const add: Partial<Stats> = {}, mul: Partial<Stats> = {};
  for (const m of mods) {
    if (m.add) add[m.stat] = (add[m.stat] ?? 0) + m.add;
    if (m.mul) mul[m.stat] = (mul[m.stat] ?? 0) + m.mul;
  }
  for (const k of KEYS) {
    const [lo, hi] = STAT_LIMITS[k];
    // trims float noise such as 0.30000000000000004, which would depend on the order of the mods
    const v = Math.round((BASE_STATS[k] + (add[k] ?? 0)) * (1 + (mul[k] ?? 0)) * 1e6) / 1e6;
    out[k] = Math.min(hi, Math.max(lo, v));
  }
  return out;
}

const LABEL: Record<StatKey, string> = {
  maxHp: 'max health', regen: 'health per second', armor: 'damage reduction', moveSpeed: 'move speed', damage: 'damage', fireRate: 'fire rate',
  projectileSpeed: 'projectile speed', area: 'area size', scrapGain: 'scrap', luck: 'luck', projectileCount: 'projectile', pierce: 'pierce',
  critChance: 'crit chance', critDamage: 'crit damage', lifesteal: 'of damage dealt returns as health', pickupRadius: 'pickup radius', dashCooldown: 'dash cooldown',
};
const AS_PERCENT: ReadonlySet<StatKey> = new Set(['armor', 'critChance', 'critDamage', 'lifesteal']);
const num = (v: number) => String(Math.round(v * 10) / 10);
const signed = (v: number, unit = '') => `${v < 0 ? '-' : '+'}${num(Math.abs(v))}${unit}`;

export function describeMod(m: StatMod): string {
  const parts: string[] = [];
  if (m.add) parts.push(AS_PERCENT.has(m.stat) ? signed(m.add * 100, '%') : signed(m.add, m.stat === 'pickupRadius' ? ' m' : ''));
  if (m.mul) parts.push(signed(m.mul * 100, '%'));
  return `${parts.join(' and ')} ${LABEL[m.stat]}`;
}

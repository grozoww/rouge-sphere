import type { GearEffectId, GearNoun, GearPrefix, GearSlot, Rarity, StatKey } from '../core/types';

/** `value` is the common-rarity middle roll, rounded to `step`. */
export interface GearRoll { stat: StatKey; kind: 'add' | 'mul'; value: number; step: number }
const r = (stat: StatKey, kind: 'add' | 'mul', value: number, step: number): GearRoll => ({ stat, kind, value, step });

/** The first entry is always on the item. */
export const GEAR_ROLLS: Record<GearSlot, readonly GearRoll[]> = {
  helmet: [r('critChance', 'add', 0.04, 0.01), r('critDamage', 'add', 0.18, 0.01), r('luck', 'mul', 0.12, 0.01), r('pickupRadius', 'mul', 0.2, 0.01), r('projectileSpeed', 'mul', 0.12, 0.01), r('regen', 'add', 0.4, 0.1)],
  suit: [r('maxHp', 'add', 18, 1), r('armor', 'add', 0.04, 0.01), r('regen', 'add', 0.5, 0.1), r('lifesteal', 'add', 0.008, 0.001), r('scrapGain', 'mul', 0.12, 0.01)],
  boots: [r('moveSpeed', 'mul', 0.05, 0.01), r('dashCooldown', 'mul', -0.07, 0.01), r('armor', 'add', 0.03, 0.01), r('pickupRadius', 'mul', 0.2, 0.01), r('scrapGain', 'mul', 0.12, 0.01), r('maxHp', 'add', 10, 1)],
  core: [r('damage', 'mul', 0.08, 0.01), r('fireRate', 'mul', 0.06, 0.01), r('area', 'mul', 0.08, 0.01), r('critChance', 'add', 0.03, 0.01), r('projectileSpeed', 'mul', 0.12, 0.01), r('lifesteal', 'add', 0.006, 0.001)],
};
export const GEAR_RARITY: Record<Rarity, { mods: number; power: number; effectChance: number }> = {
  common: { mods: 1, power: 1, effectChance: 0 },
  rare: { mods: 2, power: 1.25, effectChance: 0 },
  epic: { mods: 3, power: 1.55, effectChance: 0.6 },
  legendary: { mods: 4, power: 1.95, effectChance: 1 },
};

/** Where an effect can appear. */
export const GEAR_EFFECTS: Record<GearEffectId, GearSlot> = {
  scrap_rush: 'helmet', berserk: 'helmet', second_wind: 'suit', frost_shell: 'suit', ember_trail: 'boots', phase_soles: 'boots', nova: 'core', quickdraw: 'core',
};

export const GEAR_PREFIX: Record<Rarity, readonly GearPrefix[]> = {
  common: ['worn', 'patched', 'dented', 'issue', 'spare'],
  rare: ['tuned', 'polished', 'scout', 'reinforced', 'charged'],
  epic: ['void', 'prism', 'gravity', 'phantom', 'comet'],
  legendary: ['singularity', 'starborn', 'eclipse', 'supernova', 'eternal'],
};
export const GEAR_NOUN: Record<GearSlot, readonly GearNoun[]> = {
  helmet: ['visor', 'dome', 'fishbowl', 'crown'],
  suit: ['suit', 'carapace', 'shell', 'harness'],
  boots: ['boots', 'treads', 'stompers', 'skippers'],
  core: ['core', 'reactor', 'cell', 'heart'],
};

import type { GearSlot, Rarity, StatKey } from '../core/types';
import { STATUS } from '../enemies/data';
import { FX } from './tuning';

export type EffectId = keyof typeof FX;
const SCALES = 'Your damage bonus applies.';
const pct = (v: number) => `${Math.round(v * 100)}%`;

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

export const GEAR_EFFECTS: Record<EffectId, { slot: GearSlot; title: string; text: string }> = {
  scrap_rush: { slot: 'helmet', title: 'of the Magpie', text: `Each scrap pickup gives ${pct(FX.scrap_rush.perScrap)} fire rate for ${FX.scrap_rush.time} s, up to ${pct(FX.scrap_rush.max)}.` },
  berserk: { slot: 'helmet', title: 'of Fury', text: `The less health you have, the harder you hit: up to ${pct(FX.berserk.max)} more damage.` },
  second_wind: { slot: 'suit', title: 'of the Second Wind', text: `Once per wave a deadly hit leaves you at ${pct(FX.second_wind.hp)} health and immune for ${FX.second_wind.immune} s.` },
  frost_shell: { slot: 'suit', title: 'of Black Ice', text: `When an enemy hits you, everything within ${FX.frost_shell.radius} m takes ${FX.frost_shell.damage} damage and is slowed for ${STATUS.freeze.time} s. ${FX.frost_shell.cooldown} s cooldown. ${SCALES}` },
  ember_trail: { slot: 'boots', title: 'of Embers', text: `You leave a burning trail for ${FX.ember_trail.time} s: ${FX.ember_trail.dps} damage per second. ${SCALES}` },
  phase_soles: { slot: 'boots', title: 'of the Blink', text: `Each kill takes ${FX.phase_soles.refund} s off the dash cooldown.` },
  nova: { slot: 'core', title: 'of the Nova', text: `Every ${FX.nova.period} s a pulse hits enemies within ${FX.nova.radius} m for ${FX.nova.damage} damage. ${SCALES}` },
  quickdraw: { slot: 'core', title: 'of the Quickdraw', text: `Switching weapons gives ${pct(FX.quickdraw.damage)} more damage for ${FX.quickdraw.time} s.` },
};

export const GEAR_PREFIX: Record<Rarity, readonly string[]> = {
  common: ['Worn', 'Patched', 'Dented', 'Issue', 'Spare'],
  rare: ['Tuned', 'Polished', 'Scout', 'Reinforced', 'Charged'],
  epic: ['Void', 'Prism', 'Gravity', 'Phantom', 'Comet'],
  legendary: ['Singularity', 'Starborn', 'Eclipse', 'Supernova', 'Eternal'],
};
export const GEAR_NOUN: Record<GearSlot, readonly string[]> = {
  helmet: ['Visor', 'Dome', 'Fishbowl', 'Crown'],
  suit: ['Suit', 'Carapace', 'Shell', 'Harness'],
  boots: ['Boots', 'Treads', 'Stompers', 'Skippers'],
  core: ['Core', 'Reactor', 'Cell', 'Heart'],
};

/** Small helpers for the language files. */
import type { GearEffectId, GearNoun, GearPrefix, PlanetId, StatKey, UpgradeId, WeaponId } from '../core/types';

/** Picks the right word for a count. `few` and `many` are only needed where a language has them: 2 хвилі, 5 хвиль. */
export function plurals(lang: string) {
  const rules = new Intl.PluralRules(lang);
  return (n: number, one: string, few: string, many = few) => {
    const form = rules.select(n);
    return form === 'one' ? one : form === 'few' ? few : many;
  };
}
/** "A, B and C" */
export const join = (words: readonly string[], and: string) => words.join(', ').replace(/, ([^,]*)$/, ` ${and} $1`);

type Gender = 'm' | 'f' | 'n' | 'pl';
/** One form for every noun, or masculine, feminine, neuter and plural. */
type Adjective = string | readonly [m: string, f: string, n: string, pl: string];
const FORM: Record<Gender, number> = { m: 0, f: 1, n: 2, pl: 3 };

/** Names of found gear are put together from three words, and in most languages the adjective follows the noun. */
export function gearNames(words: {
  nouns: Record<GearNoun, readonly [Gender, string]>;
  prefixes: Record<GearPrefix, Adjective>;
  effects: Record<GearEffectId, string>;
  /** Spanish and French: the adjective stands behind the noun. */
  adjectiveLast?: boolean;
}) {
  return (prefix: GearPrefix, noun: GearNoun, effect?: GearEffectId) => {
    const [gender, thing] = words.nouns[noun], p = words.prefixes[prefix], adjective = typeof p === 'string' ? p : p[FORM[gender]]!;
    return [...(words.adjectiveLast ? [thing, adjective] : [adjective, thing]), effect && words.effects[effect]].filter(Boolean).join(' ');
  };
}

/** Everything a card text may mention. The numbers are ready to print, see combat/texts.ts. */
export interface Facts {
  weapons: {
    arc: { jumps: number; shock: string };
    launcher: { radius: string };
    snowball: { chill: string };
    icicle: { pierce: number };
    gift: { radius: string };
  };
  upgrades: {
    burst: { weapons: readonly string[] };
    /** `endless`: weapons that go through everything anyway. `arc`: the Arc Coil can be found on this planet. */
    drill: { arc: boolean; endless: readonly string[] };
    leech: { cap: number };
    incendiary: { chance: string };
    shockwave: { radius: string; damage: number };
    thorns: { radius: string; damage: number };
    streak: { perKill: string; time: number; kills: number };
    homing: { not: readonly string[] };
    split: { bonus: string; arc: boolean };
    volatile: { every: number; radius: string; rockets: boolean };
    drone: { range: number; damage: number; period: string };
    wildfire: { damage: number; radius: string };
    chill: { radius: string; dps: number; after: string; frozen: string; perStack: number };
    execute: { below: string; below2: string };
    storm: { targets: number; radius: string; share: string };
  };
  gear: {
    scrap_rush: { perScrap: string; time: number; max: string };
    berserk: { max: string };
    second_wind: { hp: string; immune: string };
    frost_shell: { radius: number; damage: number; slow: string; cooldown: number };
    ember_trail: { time: number; dps: number };
    phase_soles: { refund: string };
    nova: { period: number; radius: number; damage: number };
    quickdraw: { damage: string; time: number };
  };
}

export type PlanetTexts = Record<PlanetId, { name: string; tagline: string; about: string }>;
export type WeaponTexts = Record<WeaponId, { name: string; about(f: Facts): string }>;
/** Cards that only change stats need no text: their numbers are written from the data. */
export type UpgradeTexts = Record<UpgradeId, { name: string; about?(f: Facts): string }>;
export type GearEffectTexts = Record<GearEffectId, (f: Facts) => string>;
export type StatTexts = Record<StatKey, string>;

import type { Rng } from '../core/rng';
import { RARITIES, type Rarity } from '../core/types';

const WEIGHT: Record<Rarity, number> = { common: 60, rare: 28, epic: 10, legendary: 2.5 };
const LUCK_POWER: Record<Rarity, number> = { common: 0, rare: 1, epic: 1.5, legendary: 2 };

/** Chance weight of a rarity; luck 1 is neutral, the best rarities gain the most from it. */
export const rarityWeight = (r: Rarity, luck: number) => WEIGHT[r] * Math.max(0.1, luck) ** LUCK_POWER[r];
export const rarityIndex = (r: Rarity) => RARITIES.indexOf(r);

export function rollRarity(rng: Rng, luck: number, from: readonly Rarity[] = RARITIES): Rarity {
  return rng.weighted(from, (r) => rarityWeight(r, luck));
}

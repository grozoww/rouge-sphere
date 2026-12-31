import type { EnemyId, GearSlot, Rarity } from '../core/types';

export const RARITY_NAME: Record<Rarity, string> = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
export const SLOT_NAME: Record<GearSlot, string> = { helmet: 'Helmet', suit: 'Suit', boots: 'Boots', core: 'Core' };
export const ENEMY_NAME: Record<EnemyId, string> = {
  grub: 'Grub', spitter: 'Spitter', hopper: 'Hopper', brute: 'Brute', dasher: 'Dasher', bomber: 'Bomber',
  shielder: 'Shielder', burrower: 'Burrower', broodmother: 'Broodmother', floater: 'Floater',
  boss_hive: 'Hive Matriarch', boss_magma: 'Magma Colossus', boss_frost: 'Frost Wyrm',
};

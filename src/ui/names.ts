import type { BossId, EnemyId, GearSlot, Rarity } from '../core/types';

export const RARITY_NAME: Record<Rarity, string> = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
export const SLOT_NAME: Record<GearSlot, string> = { helmet: 'Helmet', suit: 'Suit', boots: 'Boots', core: 'Core' };
export const ENEMY_NAME: Record<EnemyId, string> = {
  grub: 'Grub', spitter: 'Spitter', hopper: 'Hopper', brute: 'Brute', dasher: 'Dasher', bomber: 'Bomber',
  shielder: 'Shielder', burrower: 'Burrower', broodmother: 'Broodmother', floater: 'Floater',
  boss_hive: 'Hive Matriarch', boss_magma: 'Magma Colossus', boss_frost: 'Frost Wyrm',
  goblin: 'Yule Goblin', snowman: 'Snowman', present: 'Ticking Present', yulecat: 'Yule Cat', wraith: 'Frost Wraith', krampus: 'Krampus', icegolem: 'Ice Golem',
  boss_humbug: 'Baron Humbug',
};
/** For the start of a sentence. The Baron is a person, the others are creatures. */
export const theBoss = (id: BossId) => (id === 'boss_humbug' ? '' : 'The ') + ENEMY_NAME[id];

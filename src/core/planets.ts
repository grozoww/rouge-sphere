import type { PlanetDef, PlanetId } from './types';

export const PLANETS: Record<PlanetId, PlanetDef> = {
  mossara: {
    id: 'mossara', name: 'Mossara', tagline: 'The Breathing Jungle',
    description: 'Glowing fungus, warm fog, and a hive that has noticed you.',
    radius: 28, waves: 6, boss: 'boss_hive', difficulty: 1,
    roster: ['grub', 'spitter', 'hopper', 'bomber', 'broodmother'], color: '#6dff9c',
  },
  cindral: {
    id: 'cindral', name: 'Cindral', tagline: 'The Cracked Furnace',
    description: 'Black basalt over a molten core. Watch where you step.',
    radius: 32, waves: 7, boss: 'boss_magma', difficulty: 1.7,
    roster: ['grub', 'dasher', 'bomber', 'spitter', 'brute', 'burrower', 'floater'], color: '#ff7a3c',
  },
  glacius: {
    id: 'glacius', name: 'Glacius', tagline: 'The Silent Shard',
    description: 'Crystal and dead light. The ice is thin, and something swims below.',
    radius: 36, waves: 8, boss: 'boss_frost', difficulty: 2.6,
    roster: ['hopper', 'dasher', 'shielder', 'floater', 'burrower', 'brute', 'broodmother', 'spitter'], color: '#7fd4ff',
  },
};
export const PLANET_ORDER: PlanetId[] = ['mossara', 'cindral', 'glacius'];

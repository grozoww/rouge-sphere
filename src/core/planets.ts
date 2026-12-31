import { isWinter } from './season';
import type { PlanetDef, PlanetId, WeaponId } from './types';

const GUNS: readonly WeaponId[] = ['blaster', 'scatter', 'pulse', 'rail', 'arc', 'launcher', 'flamer', 'disc'];
const CAMPAIGN = { swarm: 'grub', weapons: GUNS, hero: 'player' } as const;

export const PLANETS: Record<PlanetId, PlanetDef> = {
  mossara: {
    ...CAMPAIGN,
    id: 'mossara', name: 'Mossara', tagline: 'The Breathing Jungle',
    description: 'Glowing fungus, warm fog, and a hive that has noticed you.',
    radius: 28, waves: 6, boss: 'boss_hive', difficulty: 1,
    roster: ['grub', 'spitter', 'hopper', 'bomber', 'broodmother'], color: '#6dff9c',
  },
  cindral: {
    ...CAMPAIGN,
    id: 'cindral', name: 'Cindral', tagline: 'The Cracked Furnace',
    description: 'Black basalt over a molten core. Watch where you step.',
    radius: 32, waves: 7, boss: 'boss_magma', difficulty: 1.7,
    roster: ['grub', 'dasher', 'bomber', 'spitter', 'brute', 'burrower', 'floater'], color: '#ff7a3c',
  },
  glacius: {
    ...CAMPAIGN,
    id: 'glacius', name: 'Glacius', tagline: 'The Silent Shard',
    description: 'Crystal and dead light. The ice is thin, and something swims below.',
    radius: 36, waves: 8, boss: 'boss_frost', difficulty: 2.6,
    roster: ['hopper', 'dasher', 'shielder', 'floater', 'burrower', 'brute', 'broodmother', 'spitter'], color: '#7fd4ff',
  },
  yulheim: {
    id: 'yulheim', name: 'Yulheim', tagline: 'The Longest Night',
    description: 'Somebody stole the presents. Santa sends his best elves to get them back. Mind the hot cocoa.',
    radius: 31, waves: 7, boss: 'boss_humbug', difficulty: 1.1,
    roster: ['goblin', 'snowman', 'present', 'yulecat', 'wraith', 'krampus', 'icegolem'], color: '#ff5f6a',
    swarm: 'goblin', weapons: ['snowball', 'icicle', 'cane', 'gift'], hero: 'player_elf', holiday: true,
  },
};
/** The campaign, in the order of the journey. */
export const PLANET_ORDER: PlanetId[] = ['mossara', 'cindral', 'glacius'];
/** Where the journey goes from here; nothing after the last planet and after the holiday planet. */
export function planetAfter(id: PlanetId): PlanetId | undefined {
  const i = PLANET_ORDER.indexOf(id);
  return i < 0 ? undefined : PLANET_ORDER[i + 1];
}
/** Planets outside the campaign that are open on this day. */
export const seasonalPlanets = (date: Date): PlanetId[] => (isWinter(date) ? (Object.keys(PLANETS) as PlanetId[]).filter((id) => PLANETS[id].holiday) : []);

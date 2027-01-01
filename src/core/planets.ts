import { isWinter } from './season';
import type { PlanetDef, PlanetId, WeaponId } from './types';

const GUNS: readonly WeaponId[] = ['blaster', 'scatter', 'pulse', 'rail', 'arc', 'launcher', 'flamer', 'disc'];
const CAMPAIGN = { swarm: 'grub', weapons: GUNS, hero: 'player' } as const;

export const PLANETS: Record<PlanetId, PlanetDef> = {
  mossara: {
    ...CAMPAIGN,
    id: 'mossara',
    radius: 28, waves: 6, boss: 'boss_hive', difficulty: 1,
    roster: ['grub', 'spitter', 'hopper', 'bomber', 'broodmother'], color: '#6dff9c',
  },
  ruinara: {
    ...CAMPAIGN,
    id: 'ruinara',
    radius: 46, waves: 7, boss: 'boss_titan', difficulty: 1.3,
    roster: ['grub', 'mask', 'sentinel', 'hopper', 'totem', 'spitter'], color: '#ffd166',
  },
  cindral: {
    ...CAMPAIGN,
    id: 'cindral',
    radius: 32, waves: 7, boss: 'boss_magma', difficulty: 1.7,
    roster: ['grub', 'dasher', 'bomber', 'spitter', 'brute', 'burrower', 'floater'], color: '#ff7a3c',
  },
  glacius: {
    ...CAMPAIGN,
    id: 'glacius',
    radius: 36, waves: 8, boss: 'boss_frost', difficulty: 2.6,
    roster: ['hopper', 'dasher', 'shielder', 'floater', 'burrower', 'brute', 'broodmother', 'spitter'], color: '#7fd4ff',
  },
  arkholm: {
    ...CAMPAIGN,
    id: 'arkholm',
    radius: 48, waves: 8, boss: 'boss_king', difficulty: 3,
    roster: ['rat', 'archer', 'shielder', 'gargoyle', 'bomber', 'knight'], color: '#b08cff',
    swarm: 'rat',
  },
  yulheim: {
    id: 'yulheim',
    radius: 31, waves: 7, boss: 'boss_humbug', difficulty: 1.1,
    roster: ['goblin', 'snowman', 'present', 'yulecat', 'wraith', 'krampus', 'icegolem'], color: '#ff5f6a',
    swarm: 'goblin', weapons: ['snowball', 'icicle', 'cane', 'gift'], hero: 'player_elf', holiday: true,
  },
};
/** The campaign, in the order of the journey. */
export const PLANET_ORDER: PlanetId[] = ['mossara', 'ruinara', 'cindral', 'glacius', 'arkholm'];
/** Where the journey goes from here; nothing after the last planet and after the holiday planet. */
export function planetAfter(id: PlanetId): PlanetId | undefined {
  const i = PLANET_ORDER.indexOf(id);
  return i < 0 ? undefined : PLANET_ORDER[i + 1];
}
/** Planets outside the campaign that are open on this day. */
export const seasonalPlanets = (date: Date): PlanetId[] => (isWinter(date) ? (Object.keys(PLANETS) as PlanetId[]).filter((id) => PLANETS[id].holiday) : []);

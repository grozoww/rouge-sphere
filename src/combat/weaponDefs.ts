import { WEAPON_IDS, type ProjectileSpec, type Rarity, type WeaponDef, type WeaponId, type WeaponInstance } from '../core/types';

export const MAX_WEAPON_LEVEL = 8;
export const LEVEL_BONUS = 0.2;
export const WEAPON_RARITY_MULT: Record<Rarity, number> = { common: 1, rare: 1.25, epic: 1.55, legendary: 1.95 };

/** Damage of one projectile before player stats. */
export const weaponDamage = (w: Pick<WeaponInstance, 'def' | 'rarity' | 'level'>) =>
  w.def.damage * WEAPON_RARITY_MULT[w.rarity] * (1 + LEVEL_BONUS * (w.level - 1));

/** What makes a weapon behave and feel different, next to the plain numbers in WeaponDef. */
export interface WeaponKit {
  mode: 'shot' | 'rail' | 'arc';
  look?: ProjectileSpec['look'];
  radius: number;
  scale?: number;
  /** Metres between projectiles that fly side by side. 0 = they share the cone given by def.spread. */
  gap: number;
  knockback: number;
  pierce?: number;
  explode?: number;
  homing?: number;
  /** Radius multiplier reached at the end of the flight. */
  grow?: number;
  returns?: boolean;
  /** Peak height of a lob, metres. It flies over everything and comes down on the target. */
  lob?: number;
  /** The projectile itself grows with the area stat. */
  sized?: boolean;
  /** Chance that a hit applies def.status. */
  statusChance?: number;
  /** Arc: jumps after the first target, reach of a jump, damage kept per jump. */
  jumps?: number; jumpRange?: number; jumpKeep?: number;
  shake: number;
  /** 0..1 visual kick of the gun */
  recoil: number;
}

export const ARC = { jumps: 3, jumpRange: 6, jumpKeep: 0.85, statusChance: 0.2 } as const;
const ROCKET_RADIUS = 2.8, GIFT_RADIUS = 3.1, ICICLE_PIERCE = 2, SNOW_CHILL = 0.35;

export const WEAPON_DEFS: Record<WeaponId, WeaponDef> = {
  blaster: {
    id: 'blaster', name: 'Star Blaster', description: 'Reliable plasma bolts. Accurate, steady, never lets you down.',
    damage: 9, fireRate: 5, projectiles: 1, spread: 0.03, speed: 38, range: 26, color: '#4fe3ff',
  },
  scatter: {
    id: 'scatter', name: 'Scatter Maw', description: 'A wide blast of pellets that shoves the swarm back. Deadly up close.',
    damage: 6.5, fireRate: 1.6, projectiles: 8, spread: 0.83, speed: 34, range: 11, color: '#ffb03b',
  },
  pulse: {
    id: 'pulse', name: 'Pulse Needler', description: 'A stream of tiny bolts. Very fast, a little wild.',
    damage: 3.6, fireRate: 14, projectiles: 1, spread: 0.16, speed: 42, range: 20, color: '#7dff6b',
  },
  rail: {
    id: 'rail', name: 'Rail Lance', description: 'Slow and heavy. The beam is instant and passes through every enemy in line.',
    damage: 50, fireRate: 0.95, projectiles: 1, spread: 0, speed: 200, range: 34, color: '#ff5df0',
  },
  arc: {
    id: 'arc', name: 'Arc Coil', description: `Lightning finds a target by itself, then jumps to ${ARC.jumps} more, over any cover. ${ARC.statusChance * 100}% chance to shock.`,
    damage: 8.5, fireRate: 3.5, projectiles: 1, spread: 0.9, speed: 200, range: 13, color: '#8f8cff', status: 'shock',
  },
  launcher: {
    id: 'launcher', name: 'Boom Tube', description: `Rockets that blow up in a ${ROCKET_RADIUS} m circle, on impact or at the end of the flight.`,
    damage: 25, fireRate: 1.25, projectiles: 1, spread: 0.02, speed: 21, range: 22, color: '#ff6a3d',
  },
  flamer: {
    id: 'flamer', name: 'Dragon Spit', description: 'A short cone of fire that goes through everything and sets it alight.',
    damage: 2.1, fireRate: 20, projectiles: 1, spread: 0.42, speed: 15, range: 7, color: '#ff8a2a', status: 'burn',
  },
  disc: {
    id: 'disc', name: 'Boomer Disc', description: 'Cuts through enemies on the way out and again on the way back to you.',
    damage: 15, fireRate: 1.5, projectiles: 1, spread: 0, speed: 24, range: 12, color: '#ffe14d',
  },
  snowball: {
    id: 'snowball', name: 'Snowball Popper', description: `Packs and fires snowballs. ${SNOW_CHILL * 100}% of them chill: a cold enemy is slow, and one that is hit often enough freezes solid.`,
    damage: 10, fireRate: 4.6, projectiles: 1, spread: 0.05, speed: 32, range: 24, color: '#9fe4ff', status: 'freeze',
  },
  icicle: {
    id: 'icicle', name: 'Icicle Bow', description: `Long, sharp and fast. Every icicle goes through ${ICICLE_PIERCE} enemies and stops in the next.`,
    damage: 24, fireRate: 2.1, projectiles: 1, spread: 0.01, speed: 46, range: 30, color: '#5fd0ff',
  },
  cane: {
    id: 'cane', name: 'Candy Cane', description: 'Two hooked canes spin out in a fork, cut through the crowd and come back to you.',
    damage: 11, fireRate: 1.45, projectiles: 2, spread: 0.3, speed: 22, range: 11, color: '#ff5a6a',
  },
  gift: {
    id: 'gift', name: 'Present Mortar', description: `Lobs a present over every obstacle. It lands on the target and blows up in a ${GIFT_RADIUS} m circle.`,
    damage: 34, fireRate: 1.1, projectiles: 1, spread: 0.04, speed: 17, range: 18, color: '#ffc23a',
  },
};

export const WEAPON_KITS: Record<WeaponId, WeaponKit> = {
  blaster: { mode: 'shot', look: 'bolt', radius: 0.28, scale: 1, gap: 0.3, knockback: 2, shake: 0, recoil: 0.35 },
  scatter: { mode: 'shot', look: 'bolt', radius: 0.22, scale: 0.75, gap: 0, knockback: 5, shake: 0.16, recoil: 1 },
  pulse: { mode: 'shot', look: 'bolt', radius: 0.2, scale: 0.6, gap: 0.15, knockback: 0.6, shake: 0, recoil: 0.18 },
  rail: { mode: 'rail', radius: 0.45, gap: 0.2, knockback: 7, shake: 0.28, recoil: 1 },
  arc: { mode: 'arc', radius: 0.4, gap: 0, knockback: 0, ...ARC, shake: 0, recoil: 0.2 },
  launcher: { mode: 'shot', look: 'rocket', radius: 0.32, gap: 0.35, knockback: 9, explode: ROCKET_RADIUS, shake: 0.12, recoil: 0.9 },
  flamer: { mode: 'shot', look: 'flame', sized: true, radius: 0.3, gap: 0, knockback: 0.3, pierce: Infinity, grow: 2.8, statusChance: 0.3, shake: 0, recoil: 0.06 },
  disc: { mode: 'shot', look: 'disc', sized: true, radius: 0.55, gap: 0.3, knockback: 3, pierce: Infinity, returns: true, shake: 0.05, recoil: 0.5 },
  snowball: { mode: 'shot', look: 'snow', radius: 0.3, gap: 0.3, knockback: 3, statusChance: SNOW_CHILL, shake: 0, recoil: 0.4 },
  icicle: { mode: 'shot', look: 'icicle', radius: 0.3, gap: 0.3, knockback: 3, pierce: ICICLE_PIERCE, shake: 0.03, recoil: 0.6 },
  cane: { mode: 'shot', look: 'cane', sized: true, radius: 0.55, gap: 0, knockback: 3, pierce: Infinity, returns: true, shake: 0.05, recoil: 0.5 },
  gift: { mode: 'shot', look: 'gift', radius: 0.36, gap: 0.4, knockback: 9, explode: GIFT_RADIUS, lob: 3.4, shake: 0.12, recoil: 0.9 },
};

const weaponsWhere = (test: (kit: WeaponKit) => boolean) => new Set(WEAPON_IDS.filter((id) => test(WEAPON_KITS[id])));
/** Which weapons get something out of a stat. Card texts and card rolls both use these. */
export const USES_AREA = weaponsWhere((k) => !!k.sized || !!k.explode || k.mode === 'arc');
export const USES_PIERCE = weaponsWhere((k) => k.mode === 'arc' || (k.mode === 'shot' && k.pierce !== Infinity && !k.lob));
export const USES_HOMING = weaponsWhere((k) => k.mode === 'shot' && !k.lob);

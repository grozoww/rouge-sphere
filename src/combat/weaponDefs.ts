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
const ROCKET_RADIUS = 2.8;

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
};

const weaponsWhere = (test: (kit: WeaponKit) => boolean) => new Set(WEAPON_IDS.filter((id) => test(WEAPON_KITS[id])));
/** Which weapons get something out of a stat. Card texts and card rolls both use these. */
export const USES_AREA = weaponsWhere((k) => !!k.sized || !!k.explode || k.mode === 'arc');
export const USES_PIERCE = weaponsWhere((k) => k.mode === 'arc' || (k.mode === 'shot' && k.pierce !== Infinity));
export const USES_HOMING = weaponsWhere((k) => k.mode === 'shot');

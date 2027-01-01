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
export const ROCKET_RADIUS = 2.8, GIFT_RADIUS = 3.1, ICICLE_PIERCE = 2, SNOW_CHILL = 0.35;

export const WEAPON_DEFS: Record<WeaponId, WeaponDef> = {
  blaster: {
    id: 'blaster',
    damage: 9, fireRate: 5, projectiles: 1, spread: 0.03, speed: 38, range: 26, color: '#4fe3ff',
    feed: { kind: 'heat', shots: 22, cool: 1.6, delay: 0.3, lock: 2.4 },
  },
  scatter: {
    id: 'scatter',
    damage: 6.5, fireRate: 1.6, projectiles: 8, spread: 0.83, speed: 34, range: 11, color: '#ffb03b',
    feed: { kind: 'clip', shots: 6, reload: 2.2 },
  },
  pulse: {
    id: 'pulse',
    damage: 3.6, fireRate: 14, projectiles: 1, spread: 0.16, speed: 42, range: 20, color: '#7dff6b',
    feed: { kind: 'heat', shots: 56, cool: 1.8, delay: 0.3, lock: 2.6 },
  },
  rail: {
    id: 'rail',
    damage: 50, fireRate: 0.95, projectiles: 1, spread: 0, speed: 200, range: 34, color: '#ff5df0',
    feed: { kind: 'charge', shots: 3, refill: 4.5, delay: 0, restart: 1 },
  },
  arc: {
    id: 'arc',
    damage: 8.5, fireRate: 3.5, projectiles: 1, spread: 0.9, speed: 200, range: 13, color: '#8f8cff', status: 'shock',
    feed: { kind: 'heat', shots: 14, cool: 1.5, delay: 0.35, lock: 2.2 },
  },
  launcher: {
    id: 'launcher',
    damage: 25, fireRate: 1.25, projectiles: 1, spread: 0.02, speed: 21, range: 22, color: '#ff6a3d',
    feed: { kind: 'clip', shots: 4, reload: 2.4 },
  },
  flamer: {
    id: 'flamer',
    damage: 2.1, fireRate: 20, projectiles: 1, spread: 0.42, speed: 15, range: 7, color: '#ff8a2a', status: 'burn',
    feed: { kind: 'charge', shots: 70, refill: 1.6, delay: 0.4, restart: 35 },
  },
  disc: {
    id: 'disc',
    damage: 15, fireRate: 1.5, projectiles: 1, spread: 0, speed: 24, range: 12, color: '#ffe14d',
    feed: { kind: 'charge', shots: 3, refill: 2.85, delay: 0, restart: 1 },
  },
  snowball: {
    id: 'snowball',
    damage: 10, fireRate: 4.6, projectiles: 1, spread: 0.05, speed: 32, range: 24, color: '#9fe4ff', status: 'freeze',
    feed: { kind: 'clip', shots: 20, reload: 1.8 },
  },
  icicle: {
    id: 'icicle',
    damage: 24, fireRate: 2.1, projectiles: 1, spread: 0.01, speed: 46, range: 30, color: '#5fd0ff',
    feed: { kind: 'clip', shots: 8, reload: 1.9 },
  },
  cane: {
    id: 'cane',
    damage: 11, fireRate: 1.45, projectiles: 2, spread: 0.3, speed: 22, range: 11, color: '#ff5a6a',
    feed: { kind: 'charge', shots: 3, refill: 2.85, delay: 0, restart: 1 },
  },
  gift: {
    id: 'gift',
    damage: 34, fireRate: 1.1, projectiles: 1, spread: 0.04, speed: 17, range: 18, color: '#ffc23a',
    feed: { kind: 'clip', shots: 4, reload: 2.5 },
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

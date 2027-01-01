/** Numbers of behaviour-changing upgrades and gear effects. Texts and logic both read them, so they cannot disagree. */
export const UP = {
  /** Extra damage of a whole shot per extra projectile, shared by all of its projectiles. */
  split: { bonus: 0.3 },
  volatile: { every: 7, radius: 2.4 },
  drone: { damage: 7, period: 0.8, range: 13, orbit: 1.9 },
  incendiary: { chance: 0.12 },
  wildfire: { damage: 14, radius: 4.5 },
  shockwave: { damage: 22, radius: 4, knockback: 10 },
  chill: { dps: 6, radius: 3.5, perStack: 1, tick: 0.5 },
  thorns: { damage: 24, radius: 3.5 },
  storm: { targets: 2, share: 0.4, radius: 6.5 },
  streak: { perKill: 0.02, kills: 10, time: 3 },
  homing: { turn: 1.8 },
  execute: { below: 0.1 },
} as const;

export const FX = {
  second_wind: { hp: 0.3, immune: 1.5 },
  frost_shell: { radius: 5, damage: 12, cooldown: 4 },
  scrap_rush: { perScrap: 0.03, max: 0.3, time: 4 },
  berserk: { max: 0.5 },
  ember_trail: { dps: 16, radius: 1.1, time: 2, gap: 1 },
  phase_soles: { refund: 0.3 },
  nova: { period: 8, damage: 36, radius: 5 },
  quickdraw: { damage: 0.35, time: 3 },
} as const;

export const PLAYER = {
  radius: 0.5,
  /** m/s^2 */
  accel: 95,
  dashSpeed: 27, dashTime: 0.17, dashImmune: 0.27,
  hitImmune: 0.45,
  /** Speed with an energy cell in the hands. */
  carrySpeed: 0.75,
  knockback: 9, knockbackDecay: 11,
  hazardTick: 0.5, hazardDamage: 5,
  /** burn / poison from enemy shots, per second at difficulty 1 */
  afflictDps: 4, afflictTime: 2.5,
  /** Nothing can hurt a player who just got up again, seconds. */
  reviveImmune: 2,
  /** Lifesteal heals at most this many hp per second. */
  lifestealCap: 8,
} as const;

export const LOOT = {
  bag: 12,
  waveHeal: 0.12,
  healthDrop: 16, healthChance: 0.035, lowHpChance: 0.1,
  salvage: { common: 8, rare: 18, epic: 40, legendary: 90 },
  rerollBase: 15, rerollPerWave: 5, rerollGrowth: 1.7,
  weaponCardChance: 0.35, weaponCardChanceUnarmed: 0.65,
  chestWeaponChance: 0.3,
} as const;

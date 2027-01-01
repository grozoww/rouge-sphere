import type { StatMod, UpgradeDef, UpgradeId } from '../core/types';

const up = (id: UpgradeId, rarity: UpgradeDef['rarity'], icon: UpgradeDef['icon'], maxStacks: number, mods: StatMod[] = []): UpgradeDef => ({ id, rarity, icon, maxStacks, mods });

/** The same cards on every planet. What they say depends on the weapons there, see texts.ts. */
export const UPGRADE_DEFS: readonly UpgradeDef[] = [
  up('overcharge', 'common', 'damage', 5, [{ stat: 'damage', mul: 0.15 }]),
  up('cycler', 'common', 'firerate', 5, [{ stat: 'fireRate', mul: 0.12 }]),
  up('hide', 'common', 'heart', 5, [{ stat: 'maxHp', add: 25 }]),
  up('knit', 'common', 'heart', 4, [{ stat: 'regen', add: 0.6 }]),
  up('plating', 'common', 'shield', 5, [{ stat: 'armor', add: 0.06 }]),
  up('boots', 'common', 'speed', 4, [{ stat: 'moveSpeed', mul: 0.07 }]),
  up('optics', 'common', 'crit', 5, [{ stat: 'critChance', add: 0.07 }]),
  up('springs', 'common', 'dash', 4, [{ stat: 'dashCooldown', mul: -0.12 }]),
  up('tractor', 'common', 'magnet', 3, [{ stat: 'pickupRadius', mul: 0.4 }, { stat: 'scrapGain', mul: 0.1 }]),
  up('scavenger', 'common', 'scrap', 3, [{ stat: 'scrapGain', mul: 0.25 }]),
  up('barrels', 'common', 'damage', 3, [{ stat: 'projectileSpeed', mul: 0.2 }, { stat: 'damage', mul: 0.06 }]),
  up('luck', 'rare', 'luck', 3, [{ stat: 'luck', mul: 0.25 }]),
  up('edge', 'rare', 'crit', 4, [{ stat: 'critDamage', add: 0.35 }]),
  up('burst', 'rare', 'area', 4, [{ stat: 'area', mul: 0.18 }]),
  up('drill', 'rare', 'pierce', 3, [{ stat: 'pierce', add: 1 }]),
  up('leech', 'rare', 'vampire', 3, [{ stat: 'lifesteal', add: 0.015 }]),
  up('incendiary', 'rare', 'fire', 3),
  up('shockwave', 'rare', 'dash', 3),
  up('thorns', 'rare', 'shield', 3),
  up('streak', 'rare', 'speed', 3),
  up('homing', 'rare', 'luck', 2),
  up('split', 'epic', 'multi', 3, [{ stat: 'projectileCount', add: 1 }]),
  up('volatile', 'epic', 'area', 4),
  up('drone', 'epic', 'drone', 4),
  up('wildfire', 'epic', 'fire', 2),
  up('chill', 'epic', 'ice', 3),
  up('execute', 'epic', 'crit', 2),
  up('storm', 'legendary', 'bolt', 3),
  up('glass', 'legendary', 'damage', 1, [{ stat: 'damage', mul: 0.6 }, { stat: 'maxHp', mul: -0.3 }]),
];
export const UPGRADE_BY_ID: ReadonlyMap<UpgradeId, UpgradeDef> = new Map(UPGRADE_DEFS.map((u) => [u.id, u]));

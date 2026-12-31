import { PLANETS } from '../core/planets';
import type { StatMod, UpgradeDef, WeaponId } from '../core/types';
import { STATUS } from '../enemies/data';
import { describeMod } from './stats';
import { PLAYER, UP } from './tuning';
import { USES_AREA, USES_HOMING, USES_PIERCE, WEAPON_DEFS, WEAPON_KITS } from './weaponDefs';

const SCALES = 'Your damage bonus applies.';
const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;

function up(id: string, name: string, rarity: UpgradeDef['rarity'], icon: UpgradeDef['icon'], maxStacks: number, mods: StatMod[], text = ''): UpgradeDef {
  const line = mods.map(describeMod).join(', ');
  return { id, name, rarity, icon, maxStacks, mods, description: [line && `${line}.`, text].filter(Boolean).join(' ') };
}

function build(weapons: readonly WeaponId[]): readonly UpgradeDef[] {
  const list = (test: (id: WeaponId) => boolean) => weapons.filter(test).map((id) => WEAPON_DEFS[id].name);
  /** "Rail Lance, Dragon Spit and Boomer Disc" */
  const names = (test: (id: WeaponId) => boolean) => list(test).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const arc = weapons.includes('arc'), lobs = (id: WeaponId) => !!WEAPON_KITS[id].lob, through = (id: WeaponId) => !USES_PIERCE.has(id) && !lobs(id);
  return [
    up('overcharge', 'Overcharged Cells', 'common', 'damage', 5, [{ stat: 'damage', mul: 0.15 }]),
    up('cycler', 'Rapid Cycler', 'common', 'firerate', 5, [{ stat: 'fireRate', mul: 0.12 }]),
    up('hide', 'Thick Hide', 'common', 'heart', 5, [{ stat: 'maxHp', add: 25 }]),
    up('knit', 'Slow Knit', 'common', 'heart', 4, [{ stat: 'regen', add: 0.6 }]),
    up('plating', 'Plated Suit', 'common', 'shield', 5, [{ stat: 'armor', add: 0.06 }]),
    up('boots', 'Light Step', 'common', 'speed', 4, [{ stat: 'moveSpeed', mul: 0.07 }]),
    up('optics', 'Keen Optics', 'common', 'crit', 5, [{ stat: 'critChance', add: 0.07 }]),
    up('springs', 'Coiled Springs', 'common', 'dash', 4, [{ stat: 'dashCooldown', mul: -0.12 }]),
    up('tractor', 'Tractor Field', 'common', 'magnet', 3, [{ stat: 'pickupRadius', mul: 0.4 }, { stat: 'scrapGain', mul: 0.1 }]),
    up('scavenger', 'Scavenger', 'common', 'scrap', 3, [{ stat: 'scrapGain', mul: 0.25 }]),
    up('barrels', 'Hot Barrels', 'common', 'damage', 3, [{ stat: 'projectileSpeed', mul: 0.2 }, { stat: 'damage', mul: 0.06 }]),
    up('luck', 'Lucky Star', 'rare', 'luck', 3, [{ stat: 'luck', mul: 0.25 }], 'Better rarities on cards and gear.'),
    up('edge', 'Sharp Edge', 'rare', 'crit', 4, [{ stat: 'critDamage', add: 0.35 }]),
    up('burst', 'Wide Burst', 'rare', 'area', 4, [{ stat: 'area', mul: 0.18 }], `Affects ${names((id) => USES_AREA.has(id))}, and the reach of blasts and auras from upgrades and gear.`),
    up('drill', 'Drill Tips', 'rare', 'pierce', 3, [{ stat: 'pierce', add: 1 }], `Shots go through 1 more enemy. ${arc ? `${WEAPON_DEFS.arc.name} jumps once more instead. ` : ''}${names(through)} already ${list(through).length > 1 ? 'go' : 'goes'} through everything.`),
    up('leech', 'Leech Coil', 'rare', 'vampire', 3, [{ stat: 'lifesteal', add: 0.015 }], `At most ${PLAYER.lifestealCap} health per second.`),
    up('incendiary', 'Incendiary Tips', 'rare', 'fire', 3, [], `Shots have a ${pct(UP.incendiary.chance)} chance to set enemies on fire. Each stack adds ${pct(UP.incendiary.chance)}.`),
    up('shockwave', 'Sonic Dash', 'rare', 'dash', 3, [], `The end of a dash hits everything within ${UP.shockwave.radius} m for ${UP.shockwave.damage} damage and throws it back. Each stack adds ${UP.shockwave.damage}. ${SCALES}`),
    up('thorns', 'Spite Plating', 'rare', 'shield', 3, [], `When an enemy hits you, everything within ${UP.thorns.radius} m takes ${UP.thorns.damage} damage. Each stack adds ${UP.thorns.damage}. ${SCALES}`),
    up('streak', 'Blood Rush', 'rare', 'speed', 3, [], `Each kill gives ${pct(UP.streak.perKill)} move speed and fire rate for ${UP.streak.time} s, up to ${UP.streak.kills} kills. Each stack adds ${pct(UP.streak.perKill)} per kill.`),
    up('homing', 'Seeker Chips', 'rare', 'luck', 2, [], `Shots bend toward the nearest enemy. The second stack doubles the turn rate. Not for ${names((id) => !USES_HOMING.has(id))}.`),
    up('split', 'Split Chamber', 'epic', 'multi', 3, [{ stat: 'projectileCount', add: 1 }], `All projectiles of a shot together deal ${pct(UP.split.bonus)} more base damage.${arc ? ` ${WEAPON_DEFS.arc.name} gets the damage without the projectile.` : ''}`),
    up('volatile', 'Volatile Rounds', 'epic', 'area', 4, [], `Every ${UP.volatile.every}th shot explodes in a ${UP.volatile.radius} m blast with the damage of the shot. Each stack needs 1 shot less. ${weapons.includes('launcher') ? 'Rockets' : 'Presents'} get that much more radius instead.`),
    up('drone', 'Orbit Drone', 'epic', 'drone', 4, [], `A drone circles you and shoots the nearest enemy within ${UP.drone.range} m for ${UP.drone.damage} damage every ${UP.drone.period} s. Each stack adds a drone. ${SCALES}`),
    up('wildfire', 'Wildfire', 'epic', 'fire', 2, [], `A burning enemy bursts when it dies: ${UP.wildfire.damage} damage within ${UP.wildfire.radius} m, and the fire spreads. The second stack doubles the damage. ${SCALES}`),
    up('chill', 'Cold Field', 'epic', 'ice', 3, [], `Enemies within ${UP.chill.radius} m are slowed and take ${UP.chill.dps} damage per second. After ${STATUS.freeze.hitsToFreeze * UP.chill.tick} s inside they freeze solid for ${STATUS.freeze.frozen} s, except bosses. Each stack adds ${UP.chill.dps} damage and ${UP.chill.perStack} m. ${SCALES}`),
    up('execute', 'Final Notice', 'epic', 'crit', 2, [], `Your hits finish off enemies below ${pct(UP.execute.below)} health. Not bosses. The second stack makes it ${pct(UP.execute.below * 2)}.`),
    up('storm', 'Storm Crits', 'legendary', 'bolt', 3, [], `Critical hits throw lightning at ${UP.storm.targets} enemies within ${UP.storm.radius} m for ${pct(UP.storm.share)} of the hit. Each stack adds a target.`),
    up('glass', 'Glass Heart', 'legendary', 'damage', 1, [{ stat: 'damage', mul: 0.6 }, { stat: 'maxHp', mul: -0.3 }]),
  ];
}
const built = new Map<readonly WeaponId[], readonly UpgradeDef[]>();
/** Every upgrade, described for the weapons of one planet. */
export function upgradesFor(weapons: readonly WeaponId[]): readonly UpgradeDef[] {
  let defs = built.get(weapons);
  if (!defs) built.set(weapons, (defs = build(weapons)));
  return defs;
}
export const UPGRADE_DEFS = upgradesFor(PLANETS.mossara.weapons);
export const UPGRADE_BY_ID: ReadonlyMap<string, UpgradeDef> = new Map(UPGRADE_DEFS.map((u) => [u.id, u]));

/** Names and descriptions of weapons, cards and gear. The words come from src/i18n, the numbers from the data, so they cannot disagree. */
import { num, t } from '../i18n';
import type { Facts } from '../i18n/text';
import type { GearEffectId, GearItem, StatKey, StatMod, UpgradeDef, WeaponId } from '../core/types';
import { STATUS } from '../enemies/data';
import { FX, PLAYER, UP } from './tuning';
import { ARC, GIFT_RADIUS, ICICLE_PIERCE, ROCKET_RADIUS, SNOW_CHILL, USES_AREA, USES_HOMING, USES_PIERCE, WEAPON_KITS } from './weaponDefs';

const pct = (v: number, digits = 1) => `${num(v * 100, digits)}%`;

/** `weapons`: what can be found on the planet. Cards name only those. */
function facts(weapons: readonly WeaponId[]): Facts {
  const names = (test: (id: WeaponId) => boolean) => weapons.filter(test).map((id) => t.weapons[id].name), arc = weapons.includes('arc');
  return {
    weapons: {
      arc: { jumps: ARC.jumps, shock: pct(ARC.statusChance) },
      launcher: { radius: num(ROCKET_RADIUS) },
      snowball: { chill: pct(SNOW_CHILL) },
      icicle: { pierce: ICICLE_PIERCE },
      gift: { radius: num(GIFT_RADIUS) },
    },
    upgrades: {
      burst: { weapons: names((id) => USES_AREA.has(id)) },
      drill: { arc, endless: names((id) => !USES_PIERCE.has(id) && !WEAPON_KITS[id].lob) },
      leech: { cap: PLAYER.lifestealCap },
      incendiary: { chance: pct(UP.incendiary.chance) },
      shockwave: { radius: num(UP.shockwave.radius), damage: UP.shockwave.damage },
      thorns: { radius: num(UP.thorns.radius), damage: UP.thorns.damage },
      streak: { perKill: pct(UP.streak.perKill), time: UP.streak.time, kills: UP.streak.kills },
      homing: { not: names((id) => !USES_HOMING.has(id)) },
      split: { bonus: pct(UP.split.bonus), arc },
      volatile: { every: UP.volatile.every, radius: num(UP.volatile.radius), rockets: weapons.includes('launcher') },
      drone: { range: UP.drone.range, damage: UP.drone.damage, period: num(UP.drone.period) },
      wildfire: { damage: UP.wildfire.damage, radius: num(UP.wildfire.radius) },
      chill: { radius: num(UP.chill.radius), dps: UP.chill.dps, after: num(STATUS.freeze.hitsToFreeze * UP.chill.tick), frozen: num(STATUS.freeze.frozen), perStack: UP.chill.perStack },
      execute: { below: pct(UP.execute.below), below2: pct(UP.execute.below * 2) },
      storm: { targets: UP.storm.targets, radius: num(UP.storm.radius), share: pct(UP.storm.share) },
    },
    gear: {
      scrap_rush: { perScrap: pct(FX.scrap_rush.perScrap), time: FX.scrap_rush.time, max: pct(FX.scrap_rush.max) },
      berserk: { max: pct(FX.berserk.max) },
      second_wind: { hp: pct(FX.second_wind.hp), immune: num(FX.second_wind.immune) },
      frost_shell: { radius: FX.frost_shell.radius, damage: FX.frost_shell.damage, slow: num(STATUS.freeze.time), cooldown: FX.frost_shell.cooldown },
      ember_trail: { time: FX.ember_trail.time, dps: FX.ember_trail.dps },
      phase_soles: { refund: num(FX.phase_soles.refund) },
      nova: { period: FX.nova.period, radius: FX.nova.radius, damage: FX.nova.damage },
      quickdraw: { damage: pct(FX.quickdraw.damage), time: FX.quickdraw.time },
    },
  };
}

const AS_PERCENT: ReadonlySet<StatKey> = new Set(['armor', 'critChance', 'critDamage', 'lifesteal']);
const signed = (v: number, unit = '') => `${v > 0 ? '+' : ''}${num(v)}${unit}`;
/** "+15% damage" */
function bonus({ stat, add, mul }: StatMod): string {
  const value = add ? (AS_PERCENT.has(stat) ? signed(add * 100, '%') : signed(add)) : signed((mul ?? 0) * 100, '%');
  return `${value} ${t.bonus[stat]}`;
}

export const weaponText = (id: WeaponId) => t.weapons[id].about(facts([]));
export const gearName = (g: GearItem) => t.gear.name(g.prefix, g.noun, g.effect);
export const gearEffect = (id: GearEffectId) => t.gear.effects[id](facts([]));
export function upgradeText({ id, mods }: UpgradeDef, weapons: readonly WeaponId[]): string {
  const line = (mods ?? []).map(bonus).join(', ');
  return [line && `${line}.`, t.upgrades[id].about?.(facts(weapons))].filter(Boolean).join(' ');
}

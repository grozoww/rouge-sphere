import type { Rng } from '../core/rng';
import { GEAR_SLOTS, type GearItem, type GearSlot, type Rarity, type StatMod } from '../core/types';
import { GEAR_EFFECTS, GEAR_NOUN, GEAR_PREFIX, GEAR_RARITY, GEAR_ROLLS, type EffectId } from './gearDefs';
import { rollRarity } from './rarity';

let nextUid = 1;

export function rollGearItem(rng: Rng, luck: number, rarity: Rarity = rollRarity(rng, luck), slot: GearSlot = rng.pick(GEAR_SLOTS)): GearItem {
  const spec = GEAR_RARITY[rarity];
  const [main, ...rest] = GEAR_ROLLS[slot];
  const rolls = [main!];
  while (rolls.length < spec.mods && rest.length) rolls.push(rest.splice(rng.int(0, rest.length - 1), 1)[0]!);
  const mods = rolls.map((r): StatMod => {
    const steps = Math.max(1, Math.round((Math.abs(r.value) * spec.power * rng.range(0.85, 1.15)) / r.step));
    const v = Math.sign(r.value) * Number((steps * r.step).toFixed(4));
    return r.kind === 'add' ? { stat: r.stat, add: v } : { stat: r.stat, mul: v };
  });
  const item: GearItem = { uid: nextUid++, slot, rarity, mods, name: `${rng.pick(GEAR_PREFIX[rarity])} ${rng.pick(GEAR_NOUN[slot])}` };
  if (rng.chance(spec.effectChance)) {
    const id = rng.pick((Object.keys(GEAR_EFFECTS) as EffectId[]).filter((e) => GEAR_EFFECTS[e].slot === slot));
    item.effectId = id;
    item.effect = GEAR_EFFECTS[id].text;
    item.name += ` ${GEAR_EFFECTS[id].title}`;
  }
  return item;
}

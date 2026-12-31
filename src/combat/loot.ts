import { RARITIES, type Ctx, type GearItem, type GearSlot, type LootSystem, type RewardChoice, type StatMod, type UpgradeDef, type WeaponId } from '../core/types';
import { Effects } from './effects';
import type { EffectId } from './gearDefs';
import { rollGearItem } from './gear';
import { BOSS_CHEST } from './drops';
import { rarityIndex, rollRarity } from './rarity';
import { combat } from './state';
import { computeStats } from './stats';
import { LOOT } from './tuning';
import { UPGRADE_BY_ID, upgradesFor } from './upgradeDefs';
import { MAX_WEAPON_LEVEL, USES_AREA, USES_HOMING, USES_PIERCE } from './weaponDefs';

/** Everything in effects.ts that is scaled by the area stat. */
const AREA_UPGRADES = ['shockwave', 'thorns', 'volatile', 'wildfire', 'chill', 'storm'];
const AREA_EFFECTS: ReadonlySet<string> = new Set<EffectId>(['frost_shell', 'ember_trail', 'nova']);

export function createLoot(ctx: Ctx): LootSystem {
  const C = combat(ctx), { stats } = C;
  const upgrades = new Map<string, number>(), bag: GearItem[] = [];
  const equipped: Record<GearSlot, GearItem | null> = { helmet: null, suit: null, boots: null, core: null };
  let rerolls = 0, scrapRest = 0, wavesCleared = 0;

  const stacks = (id: string) => upgrades.get(id) ?? 0;
  const effects = new Effects(ctx, stacks, (id) => Object.values(equipped).some((g) => g?.effectId === id));

  function* mods(): Generator<StatMod> {
    for (const [id, n] of upgrades) for (const m of UPGRADE_BY_ID.get(id)!.mods ?? []) yield { stat: m.stat, add: (m.add ?? 0) * n, mul: (m.mul ?? 0) * n };
    for (const g of Object.values(equipped)) if (g) yield* g.mods;
  }
  function changed() { l.recompute(); ctx.events.emit('loadout', {}); }

  /** Whole scrap now, the fraction is kept for later, so "+10% scrap" is exact in the long run. */
  function gainScrap(amount: number): number {
    scrapRest += amount * stats.scrapGain;
    const whole = Math.floor(scrapRest + 1e-9);
    scrapRest -= whole;
    l.scrap += whole;
    return whole;
  }
  function openChest(worst: number) {
    const rarity = rollRarity(ctx.rng, stats.luck, RARITIES.slice(Math.min(worst, 2)));
    const boss = worst >= BOSS_CHEST;
    if (boss || ctx.rng.chance(LOOT.chestWeaponChance)) {
      // a chest never pushes out a weapon the player chose: it only fills a free slot or levels one up
      const free = ctx.weapons.slots.includes(null), pool = weaponPool().filter((id) => free || owned(id));
      if (pool.length) { ctx.weapons.give(ctx.rng.pick(pool), rarity); if (!boss) return; }
    }
    l.addGear(rollGearItem(ctx.rng, stats.luck, rarity));
  }

  const owned = (id: WeaponId) => ctx.weapons.slots.find((s) => s?.def.id === id) ?? null;
  const anyGun = (test: ReadonlySet<WeaponId>) => ctx.weapons.slots.some((s) => s && test.has(s.def.id));
  /** False if the card would do nothing for the current build. */
  function helps(id: string): boolean {
    switch (id) {
      case 'burst': return anyGun(USES_AREA) || AREA_UPGRADES.some((u) => stacks(u) > 0) || Object.values(equipped).some((g) => g?.effectId && AREA_EFFECTS.has(g.effectId));
      case 'drill': return anyGun(USES_PIERCE);
      case 'homing': return anyGun(USES_HOMING);
      case 'wildfire': return stacks('incendiary') > 0 || ctx.weapons.slots.some((s) => s?.def.status === 'burn');
      default: return true;
    }
  }
  /** The cards of this planet: the same everywhere, but their texts name only weapons that can be found here. */
  const cards = () => upgradesFor(ctx.world.planet.weapons);
  const weaponPool = () => ctx.world.planet.weapons.filter((id) => (owned(id)?.level ?? 0) < MAX_WEAPON_LEVEL);

  function salvageValue(uid: number) {
    const i = bag.findIndex((g) => g.uid === uid);
    if (i >= 0) return LOOT.salvage[bag.splice(i, 1)[0]!.rarity];
    for (const slot of Object.keys(equipped) as GearSlot[]) {
      const g = equipped[slot];
      if (g?.uid === uid) { equipped[slot] = null; return LOOT.salvage[g.rarity]; }
    }
    return 0;
  }
  const weakest = () => bag.reduce((a, b) => (rarityIndex(b.rarity) < rarityIndex(a.rarity) ? b : a));

  const l: LootSystem = {
    scrap: 0,
    upgrades,
    get upgradeDefs() { return cards(); },
    equipped,
    bag,
    get rerollCost() { return Math.round((LOOT.rerollBase + LOOT.rerollPerWave * wavesCleared) * LOOT.rerollGrowth ** rerolls); },

    rollChoices(count = 3) {
      const out: RewardChoice[] = [], left = cards().filter((u) => stacks(u.id) < u.maxStacks), useful = left.filter((u) => helps(u.id)), dead = left.filter((u) => !helps(u.id)), guns = weaponPool();
      const weapon = () => {
        const id = guns.splice(ctx.rng.int(0, guns.length - 1), 1)[0]!;
        out.push({ kind: 'weapon', weapon: id, rarity: rollRarity(ctx.rng, stats.luck), owned: owned(id) });
      };
      const alone = ctx.weapons.slots.filter(Boolean).length < 2;
      if (guns.length && ctx.rng.chance(alone ? LOOT.weaponCardChanceUnarmed : LOOT.weaponCardChance)) weapon();
      const pick = (open: UpgradeDef[]) => {
        const rarity = rollRarity(ctx.rng, stats.luck, RARITIES.filter((r) => open.some((u) => u.rarity === r)));
        const upgrade: UpgradeDef = ctx.rng.pick(open.filter((u) => u.rarity === rarity));
        open.splice(open.indexOf(upgrade), 1);
        out.push({ kind: 'upgrade', upgrade, stacks: stacks(upgrade.id) });
      };
      while (out.length < count && useful.length) pick(useful);
      while (out.length < count && guns.length) weapon();
      while (out.length < count && dead.length) pick(dead);
      // the weapon card should not always be the first one
      for (let i = out.length - 1; i > 0; i--) { const j = ctx.rng.int(0, i); [out[i], out[j]] = [out[j]!, out[i]!]; }
      return out;
    },
    applyChoice(choice, replaceSlot) {
      if (choice.kind === 'upgrade') l.giveUpgrade(choice.upgrade.id);
      else ctx.weapons.give(choice.weapon, choice.rarity, replaceSlot);
    },
    reroll(count) {
      const cost = l.rerollCost;
      if (l.scrap < cost) return null;
      l.scrap -= cost;
      rerolls++;
      return l.rollChoices(count);
    },
    giveUpgrade(id) {
      const def = UPGRADE_BY_ID.get(id);
      if (!def || stacks(id) >= def.maxStacks) return;
      upgrades.set(id, stacks(id) + 1);
      changed();
    },

    rollGear: (rarity, slot) => rollGearItem(ctx.rng, stats.luck, rarity, slot),
    addGear(item) {
      if (!equipped[item.slot]) equipped[item.slot] = item;
      else {
        bag.push(item);
        while (bag.length > LOOT.bag) l.scrap += salvageValue(weakest().uid);
      }
      ctx.events.emit('gear:found', { item });
      changed();
    },
    equip(uid) {
      const i = bag.findIndex((g) => g.uid === uid);
      if (i < 0) return;
      const item = bag[i]!, old = equipped[item.slot];
      if (old) bag[i] = old; else bag.splice(i, 1);
      equipped[item.slot] = item;
      changed();
    },
    unequip(slot) {
      const item = equipped[slot];
      if (!item || bag.length >= LOOT.bag) return;
      equipped[slot] = null;
      bag.push(item);
      changed();
    },
    salvage(uid) {
      const value = salvageValue(uid);
      if (!value) return;
      l.scrap += value;
      changed();
    },

    gain(kind, amount, shared) {
      if (kind === 'scrap') return ctx.events.emit('pickup', { kind, amount: gainScrap(amount), shared });
      ctx.events.emit('pickup', { kind, amount, shared });
      if (kind === 'health') ctx.player.heal(amount); else openChest(amount);
    },

    recompute() {
      const { player } = ctx, share = player.hp / stats.maxHp;
      computeStats(mods(), stats);
      player.hp = Math.min(stats.maxHp, share * stats.maxHp);
    },
    reset() {
      l.scrap = rerolls = scrapRest = wavesCleared = 0;
      upgrades.clear();
      bag.length = 0;
      for (const s of Object.keys(equipped) as GearSlot[]) equipped[s] = null;
      effects.reset();
      changed();
    },
    update(dt) { effects.update(dt); },
    render(dt) { effects.render(dt); },
  };
  ctx.events.on('wave:start', () => { rerolls = 0; });
  ctx.events.on('wave:cleared', () => { wavesCleared++; ctx.player.heal(stats.maxHp * LOOT.waveHeal); });
  return l;
}

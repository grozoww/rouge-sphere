import { AUTO_AIM_RANGE } from '../src/core/aim';
import { describe, expect, test } from 'vitest';
import { GEAR_EFFECTS } from '../src/combat/gearDefs';
import { BASE_STATS, computeStats, STAT_LIMITS } from '../src/combat/stats';
import { UP } from '../src/combat/tuning';
import { upgradeText } from '../src/combat/texts';
import { UPGRADE_DEFS } from '../src/combat/upgradeDefs';
import { PLANETS } from '../src/core/planets';
import { STATUS } from '../src/enemies/data';
import { RARITIES, WEAPON_IDS, type Rarity, type StatKey, type StatMod, type UpgradeDef } from '../src/core/types';
import { fakeCtx } from './combat.fake';

const nameOf = (c: ReturnType<ReturnType<typeof fakeCtx>['ctx']['loot']['rollChoices']>[number]) => (c.kind === 'upgrade' ? c.upgrade.id : c.weapon);
const textOf = (u: UpgradeDef) => upgradeText(u, PLANETS.mossara.weapons);

describe('stats', () => {
  test('adds first, then multipliers, in any order', () => {
    const mods: StatMod[] = [{ stat: 'maxHp', mul: 0.5 }, { stat: 'maxHp', add: 20 }, { stat: 'maxHp', mul: 0.1 }, { stat: 'damage', mul: 0.15 }];
    const a = computeStats(mods), b = computeStats([...mods].reverse());
    expect(a.maxHp).toBe(192);
    expect(a.damage).toBe(1.15);
    expect(a).toEqual(b);
  });
  test('caps hold', () => {
    expect(computeStats([{ stat: 'armor', add: 5 }]).armor).toBe(0.75);
    expect(computeStats([{ stat: 'dashCooldown', mul: -3 }]).dashCooldown).toBe(0.5);
  });
  test('all upgrades at full stacks stay inside the caps, so every card tells the truth', () => {
    const mods = UPGRADE_DEFS.flatMap((u) => Array.from({ length: u.maxStacks }, () => u.mods ?? []).flat());
    const s = computeStats(mods);
    for (const k of Object.keys(BASE_STATS) as StatKey[]) {
      expect(s[k], k).toBeLessThan(STAT_LIMITS[k][1]);
      if (s[k] !== BASE_STATS[k]) expect(s[k], k).toBeGreaterThan(STAT_LIMITS[k][0]);
    }
  });
});

describe('upgrades', () => {
  test('ids are unique, every card has text and at least 8 change behaviour', () => {
    expect(new Set(UPGRADE_DEFS.map((u) => u.id)).size).toBe(UPGRADE_DEFS.length);
    for (const u of UPGRADE_DEFS) expect(textOf(u), u.id).toMatch(/\d|bend/);
    expect(UPGRADE_DEFS.filter((u) => !u.mods?.length).length).toBeGreaterThanOrEqual(8);
  });
  test('percent in the text equals the mod', () => {
    const u = UPGRADE_DEFS.find((d) => d.id === 'overcharge')!, f = fakeCtx();
    expect(textOf(u)).toBe('+15% damage.');
    f.ctx.loot.giveUpgrade('overcharge'); f.ctx.loot.giveUpgrade('overcharge');
    expect(f.ctx.player.stats.damage).toBeCloseTo(1.3);
  });
  test('stacks stop at the maximum', () => {
    const { ctx } = fakeCtx();
    for (let i = 0; i < 9; i++) ctx.loot.giveUpgrade('glass');
    expect(ctx.loot.upgrades.get('glass')).toBe(1);
  });
  test('recompute twice gives the same stats; hp keeps its share', () => {
    const { ctx } = fakeCtx();
    ctx.player.hp = 50;
    ctx.loot.giveUpgrade('hide');
    expect([ctx.player.stats.maxHp, ctx.player.hp]).toEqual([125, 62.5]);
    const before = { ...ctx.player.stats };
    ctx.loot.recompute();
    expect(ctx.player.stats).toEqual(before);
    expect(ctx.player.hp).toBeCloseTo(62.5);
  });
  test('rolls 3 different cards and never a maxed upgrade or weapon', () => {
    const { ctx } = fakeCtx(5);
    let weapons = 0;
    for (let round = 0; round < 300; round++) {
      const cards = ctx.loot.rollChoices();
      expect(cards).toHaveLength(3);
      expect(new Set(cards.map(nameOf)).size).toBe(3);
      for (const c of cards) {
        if (c.kind === 'upgrade') { expect(c.stacks).toBe(ctx.loot.upgrades.get(c.upgrade.id) ?? 0); expect(c.stacks).toBeLessThan(c.upgrade.maxStacks); }
        else { weapons++; expect(c.owned?.def.id ?? c.weapon).toBe(c.weapon); expect(c.owned?.level ?? 0).toBeLessThan(8); }
      }
      if (round % 3 === 0) ctx.loot.applyChoice(cards[0]!);
    }
    expect(weapons).toBeGreaterThan(30);
  });
  test('running out of upgrades still gives cards', () => {
    const { ctx } = fakeCtx();
    for (const u of UPGRADE_DEFS) for (let i = 0; i < u.maxStacks; i++) ctx.loot.giveUpgrade(u.id);
    const cards = ctx.loot.rollChoices();
    expect(cards).toHaveLength(3);
    expect(cards.every((c) => c.kind === 'weapon')).toBe(true);
  });
  test('luck brings better cards', () => {
    const share = (luck: number) => {
      const { ctx } = fakeCtx(3);
      ctx.player.stats.luck = luck;
      let good = 0;
      for (let i = 0; i < 400; i++) for (const c of ctx.loot.rollChoices()) if (c.kind === 'upgrade' && c.upgrade.rarity !== 'common') good++;
      return good;
    };
    expect(share(2)).toBeGreaterThan(share(1) * 1.2);
  });
  test('reroll costs grow, need scrap and reset with the next wave', () => {
    const { ctx } = fakeCtx(), { loot } = ctx, first = loot.rerollCost;
    expect(loot.reroll()).toBeNull();
    loot.scrap = 1000;
    expect(loot.reroll()).toHaveLength(3);
    expect(loot.scrap).toBe(1000 - first);
    expect(loot.rerollCost).toBeGreaterThan(first);
    ctx.events.emit('wave:start', { wave: 2, total: 6, boss: false });
    expect(loot.rerollCost).toBe(first);
  });
});

describe('behaviour upgrades', () => {
  test('every 7th shot explodes', () => {
    const f = fakeCtx(), target = f.enemy(3), beside = f.enemy(3, 1.8);
    f.ctx.loot.giveUpgrade('volatile');
    f.input.fire = true;
    f.run(6 / 5 - 0.03);
    f.input.fire = false;
    f.run(0.5);
    expect(target.hp).toBeLessThan(1000);
    expect(beside.hp).toBe(1000);
    f.input.fire = true;
    f.run(0.05);
    f.input.fire = false;
    f.run(0.5);
    expect(beside.hp).toBeLessThan(1000);
  });
  test('thorns answer a hit with the promised damage', () => {
    const f = fakeCtx(), e = f.enemy(2), far = f.enemy(9);
    f.ctx.loot.giveUpgrade('thorns');
    f.ctx.player.takeDamage(5, e.pos);
    f.run(1 / 60);
    expect([e.hp, far.hp]).toEqual([1000 - UP.thorns.damage, 1000]);
  });
  test('dash shockwave', () => {
    const f = fakeCtx(), e = f.enemy(6);
    f.ctx.loot.giveUpgrade('shockwave');
    f.pressed.add('Space');
    f.run(0.4);
    expect(e.hp).toBe(1000 - UP.shockwave.damage);
  });
  test('cold field deals its damage per second', () => {
    const f = fakeCtx(), e = f.enemy(2);
    f.ctx.loot.giveUpgrade('chill');
    f.run(5);
    expect(1000 - e.hp).toBeCloseTo(UP.chill.dps * 5, -1);
    expect(f.hits[0]!.opts.status).toBe('freeze');
  });
  test('drones shoot on their own', () => {
    const f = fakeCtx(), e = f.enemy(6);
    f.ctx.loot.giveUpgrade('drone');
    f.run(4);
    expect(1000 - e.hp).toBeGreaterThanOrEqual(UP.drone.damage * 4);
  });
  test('fire spreads from a dying burning enemy, and in chains', () => {
    const f = fakeCtx(), a = f.enemy(5, 0, 5), b = f.enemy(8, 0, 5), c = f.enemy(11, 0, 5), far = f.enemy(20);
    f.ctx.loot.giveUpgrade('wildfire');
    f.ctx.projectiles.spawn({ team: 'player', pos: f.ctx.player.pos, dir: f.ctx.player.aim, speed: 30, damage: 9, range: 20, status: 'burn' });
    f.run(1);
    expect([a.alive, b.alive, c.alive, far.hp]).toEqual([false, false, false, 1000]);
  });
  test('execute finishes weak enemies but not bosses', () => {
    const f = fakeCtx(), e = f.enemy(4, 0, 100), boss = f.enemy(9, 0, 100, 'boss_hive');
    f.ctx.loot.giveUpgrade('execute');
    f.ctx.projectiles.spawn({ team: 'player', pos: f.ctx.player.pos, dir: f.ctx.player.aim, speed: 30, damage: 92, range: 20, pierce: 3 });
    f.run(1);
    expect(e.alive).toBe(false);
    expect(boss.hp).toBeCloseTo(8);
  });
  test('kill streak speeds up and fades', () => {
    const f = fakeCtx();
    f.ctx.loot.giveUpgrade('streak');
    for (let i = 0; i < 5; i++) { const e = f.enemy(20 + i, 0, 1); f.ctx.enemies.damage(e, 5); }
    f.move.set(0, 1);
    f.run(0.5);
    expect(f.ctx.player.vel.length()).toBeCloseTo(7.5 * 1.1, 1);
    f.run(3);
    expect(f.ctx.player.vel.length()).toBeCloseTo(7.5, 1);
  });
});

describe('cards that do nothing are not offered', () => {
  const offered = (f: ReturnType<typeof fakeCtx>) => {
    const ids = new Set<string>();
    for (let i = 0; i < 1500; i++) for (const c of f.ctx.loot.rollChoices()) ids.add(nameOf(c));
    return ['burst', 'drill', 'homing', 'wildfire'].filter((id) => ids.has(id));
  };
  const only = (...guns: (typeof WEAPON_IDS)[number][]) => {
    const f = fakeCtx(7);
    f.ctx.weapons.slots.length = 0;
    (f.ctx.weapons.slots as unknown[]).push(null, null, null);
    guns.forEach((g) => f.ctx.weapons.give(g));
    return f;
  };
  test('depends on the weapons', () => {
    expect(offered(only('blaster'))).toEqual(['drill', 'homing']);
    expect(offered(only('rail'))).toEqual([]);
    expect(offered(only('arc'))).toEqual(['burst', 'drill']);
    expect(offered(only('launcher'))).toEqual(['burst', 'drill', 'homing']);
    expect(offered(only('flamer'))).toEqual(['burst', 'homing', 'wildfire']);
    expect(offered(only('disc', 'rail'))).toEqual(['burst', 'homing']);
  });
  test('other upgrades and gear can make a card useful', () => {
    const a = only('rail'), b = only('rail'), c = only('rail');
    a.ctx.loot.giveUpgrade('thorns');
    expect(offered(a)).toEqual(['burst']);
    b.ctx.loot.addGear({ ...b.ctx.loot.rollGear('legendary', 'core'), effect: 'nova' });
    expect(offered(b)).toEqual(['burst']);
    c.ctx.loot.giveUpgrade('incendiary');
    expect(offered(c)).toEqual(['wildfire']);
  });
  test('they still fill the screen when nothing else is left', () => {
    const { ctx } = only('rail');
    for (const u of UPGRADE_DEFS) if (!['burst', 'drill', 'homing'].includes(u.id)) for (let i = 0; i < u.maxStacks; i++) ctx.loot.giveUpgrade(u.id);
    for (const id of WEAPON_IDS.slice(0, 3)) for (let i = 0; i < 9; i++) ctx.weapons.give(id);
    expect(ctx.loot.rollChoices(8)).toHaveLength(8);
  });
});

describe('Split Chamber', () => {
  const total = (id: (typeof WEAPON_IDS)[number], stacks: number, pack: boolean, distance: number) => {
    const f = fakeCtx(4);
    for (let i = 0; i < (pack ? 9 : 1); i++) f.enemy(distance + Math.floor(i / 3) * 1.4, pack ? ((i % 3) - 1) * 1.3 : 0, 1e8);
    if (id !== 'blaster') f.ctx.weapons.give(id);
    for (let i = 0; i < stacks; i++) f.ctx.loot.giveUpgrade('split');
    f.ctx.player.stats.critChance = 0;
    f.input.fire = true;
    f.run(20);
    return f.hits.reduce((sum, h) => sum + h.amount, 0);
  };
  test.each(WEAPON_IDS)('%s: more damage with every stack at every distance, close to the promised share', (id) => {
    for (const [pack, distance] of [[false, 3], [false, id === 'flamer' ? 5 : 9], [true, 4]] as const) {
      const base = total(id, 0, pack, distance);
      let last = 1;
      for (const n of [1, 2, 3]) {
        const gain = total(id, n, pack, distance) / base, promised = 1 + UP.split.bonus * n;
        expect(gain, `${n} stacks at ${distance} m, pack ${pack}`).toBeGreaterThan(last + 0.1);
        expect(gain).toBeGreaterThan(promised * 0.85);
        expect(gain).toBeLessThan(promised * (pack ? 1.45 : 1.12));
        last = gain;
      }
    }
  });
});

describe('cold field text', () => {
  test('the freeze time in the text is the time the enemy logic needs', () => {
    const f = fakeCtx(), text = textOf(UPGRADE_DEFS.find((u) => u.id === 'chill')!), e = f.enemy(2);
    f.ctx.loot.giveUpgrade('chill');
    const seconds = Number(/After ([\d.]+) s/.exec(text)![1]);
    f.run(seconds);
    expect(f.hits.filter((h) => h.enemy === e && h.opts.status === 'freeze').length).toBeGreaterThanOrEqual(STATUS.freeze.hitsToFreeze);
    expect(text).toContain(`freeze solid for ${STATUS.freeze.frozen} s`);
  });
});

describe('gear', () => {
  test('rarity decides the number of mods, stats are distinct and never zero', () => {
    const { ctx } = fakeCtx(9), count: Record<Rarity, number> = { common: 1, rare: 2, epic: 3, legendary: 4 };
    const effects = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const rarity = RARITIES[i % 4]!, g = ctx.loot.rollGear(rarity);
      expect(g.mods).toHaveLength(count[rarity]);
      expect(new Set(g.mods.map((m) => m.stat)).size).toBe(g.mods.length);
      for (const m of g.mods) expect(m.add ?? m.mul).not.toBe(0);
      if (g.effect) { effects.add(g.effect); expect(['epic', 'legendary']).toContain(rarity); expect(GEAR_EFFECTS[g.effect]).toBe(g.slot); }
      if (rarity === 'legendary') expect(g.effect).toBeTruthy();
    }
    expect(effects.size).toBe(8);
  });
  test('equip swaps, unequip returns to the bag, stats follow', () => {
    const { ctx } = fakeCtx(), { loot } = ctx, a = loot.rollGear('rare', 'suit'), b = loot.rollGear('epic', 'suit');
    loot.addGear(a); loot.addGear(b);
    expect([loot.equipped.suit, loot.bag]).toEqual([a, [b]]);
    loot.equip(b.uid);
    expect([loot.equipped.suit, loot.bag]).toEqual([b, [a]]);
    expect(ctx.player.stats.maxHp).toBe(100 + b.mods[0]!.add!);
    loot.unequip('suit');
    expect(ctx.player.stats).toEqual(BASE_STATS);
    expect(loot.bag).toHaveLength(2);
  });
  test('swapping gear back and forth never heals', () => {
    const { ctx } = fakeCtx(), { loot } = ctx, g = loot.rollGear('epic', 'suit');
    ctx.player.hp = 40;
    for (let i = 0; i < 5; i++) { if (i === 0) loot.addGear(g); else loot.equip(g.uid); loot.unequip('suit'); }
    expect(ctx.player.hp).toBeCloseTo(40);
  });
  test('salvage pays by rarity; a full bag salvages its weakest item', () => {
    const { ctx } = fakeCtx(), { loot } = ctx;
    loot.addGear(loot.rollGear('common', 'boots'));
    const common = loot.rollGear('common', 'boots');
    loot.addGear(common);
    for (let i = 0; i < 11; i++) loot.addGear(loot.rollGear('rare', 'boots'));
    expect([loot.bag.length, loot.scrap]).toEqual([12, 0]);
    loot.addGear(loot.rollGear('epic', 'boots'));
    expect([loot.bag.length, loot.scrap]).toEqual([12, 8]);
    expect(loot.bag).not.toContain(common);
    loot.salvage(loot.bag.find((g) => g.rarity === 'epic')!.uid);
    expect([loot.bag.length, loot.scrap]).toEqual([11, 48]);
    loot.salvage(-1);
    expect(loot.scrap).toBe(48);
  });
  test('second wind saves once per wave', () => {
    const { ctx, run } = fakeCtx(), g = { ...ctx.loot.rollGear('legendary', 'suit'), effectId: 'second_wind', mods: [] };
    ctx.loot.addGear(g);
    ctx.player.takeDamage(500);
    run(0.1);
    expect([ctx.player.alive, Math.round(ctx.player.hp)]).toEqual([true, 30]);
    run(2);
    ctx.player.takeDamage(500);
    expect(ctx.player.alive).toBe(false);
  });
});

describe('pickups', () => {
  test('vacuum brings scrap from the far side of the planet; scrap gain is exact over time', () => {
    const f = fakeCtx(), { loot, drops } = f.ctx;
    loot.giveUpgrade('tractor');
    for (let i = 0; i < 10; i++) drops.drop('scrap', f.point(80), 1);
    drops.vacuum();
    f.run(1.5);
    expect(loot.scrap).toBe(11);
  });
  test('the magnet needs range; health waits until it is needed', () => {
    const f = fakeCtx(), { loot, drops, player } = f.ctx;
    drops.drop('health', f.point(0.5), 16);
    drops.drop('scrap', f.point(15), 5);
    f.run(2);
    expect(loot.scrap).toBe(0);
    player.hp = 50;
    f.run(2);
    expect(player.hp).toBe(66);
  });
  test('an elite drops a chest with rare or better loot, a boss gives epic gear', () => {
    const f = fakeCtx(2), found: Rarity[] = [];
    f.ctx.events.on('gear:found', ({ item }) => found.push(item.rarity));
    for (let i = 0; i < 12; i++) { const e = f.enemy(6, i, 1); e.elite = true; f.ctx.enemies.damage(e, 5); }
    f.ctx.drops.vacuum(); f.run(1.5);
    expect(found.length).toBeGreaterThan(4);
    expect(found).not.toContain('common');
    found.length = 0;
    f.ctx.enemies.damage(f.enemy(5, 0, 1, 'boss_hive'), 5);
    f.ctx.drops.vacuum(); f.run(1.5);
    expect(found).toHaveLength(1);
    expect(['epic', 'legendary']).toContain(found[0]);
  });
});

describe('weapons', () => {
  test('free slot, duplicate, replace', () => {
    const { ctx } = fakeCtx(), w = ctx.weapons;
    w.give('rail', 'rare'); w.give('disc');
    expect(w.slots.map((s) => s?.def.id)).toEqual(['blaster', 'rail', 'disc']);
    expect(w.give('rail', 'common')).toMatchObject({ level: 2, rarity: 'rare' });
    w.give('arc', 'epic', 0);
    expect(w.slots.map((s) => s?.def.id)).toEqual(['arc', 'rail', 'disc']);
    expect(w.active).toBe(0);
  });
  test.each([['mouse', false, true], ['mouse', true, false], ['touch', false, false], ['gamepad', false, false]] as const)(
    'auto-fire with %s, auto-aim %s: shoots at nothing = %s', (mode, autoAim, blind) => {
      const f = fakeCtx(), { ctx } = f, fired = () => { let n = 0; const off = ctx.events.on('weapon:fired', () => n++); f.run(1); off(); return n; };
      Object.assign(ctx.settings.values, { autoFire: true, autoAim });
      f.input.mode = mode;
      expect(fired() > 0).toBe(blind);
      const e = f.enemy(29);
      expect(fired() > 0).toBe(blind);
      e.pos.copy(f.point(AUTO_AIM_RANGE + 2));
      expect(fired() > 0).toBe(blind);
      e.pos.copy(f.point(AUTO_AIM_RANGE - 2));
      expect(fired()).toBeGreaterThan(3);
    });
  test('keys and wheel switch, empty slots are skipped', () => {
    const f = fakeCtx(), w = f.ctx.weapons;
    w.give('pulse');
    f.pressed.add('Digit3'); f.run(1 / 60);
    expect(w.active).toBe(1);
    f.pressed.add('Digit1'); f.run(1 / 60);
    expect(w.active).toBe(0);
    f.input.wheel = 1; f.run(1 / 60);
    expect(w.active).toBe(1);
  });
  test.each(WEAPON_IDS)('%s damages an enemy in front and its real damage per second is frame-rate independent', (id) => {
    const dps = [1 / 60, 1 / 25].map((dt) => {
      const f = fakeCtx(4), e = f.enemy(4, 0, 1e6);
      f.ctx.weapons.reset!(); f.ctx.weapons.give(id, 'common', 0); f.ctx.weapons.setActive(1);
      f.ctx.player.stats.critChance = 0;
      f.input.fire = true;
      f.run(8, dt);
      return (1e6 - e.hp) / 8;
    });
    expect(dps[0]).toBeGreaterThan(20);
    expect(Math.abs(dps[0]! / dps[1]! - 1)).toBeLessThan(0.12);
  });
});

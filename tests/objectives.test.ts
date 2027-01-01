import { Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { PLANETS } from '../src/core/planets';
import { TEAM, WAVES, crowdFor, teamScale } from '../src/enemies/data';
import { pointAt, surfaceDistance } from '../src/core/sphere';
import { PLANET_IDS, type AltarKind, type PickupKind, type PlanetId } from '../src/core/types';
import { createObjectives } from '../src/objectives';
import { AltarSite } from '../src/objectives/altar';
import { ALTAR, BEACONS, CARGO, CELLS, GOALS, GROWTH, LIGHT, OFFERS, PLATES, SHIP, SIGNS, goalFor, hordeAt, pressureAt } from '../src/objectives/data';
import { makeLayout } from '../src/world/layout';
import { THEMES } from '../src/world/themes';
import { fakeCtx } from './combat.fake';
import { makeGame } from './enemies.helpers';

/** Real waves, enemies and goals; players and drops are fakes. */
function setup(planet: PlanetId = 'mossara', players = 1, seed = 3) {
  const g = makeGame(planet, seed, 50, players), { ctx } = g, drops: PickupKind[] = [], log: string[] = [];
  for (const s of ctx.seats) {
    Object.assign(s.ctx.player, { stats: { maxHp: 100 }, carrying: false });
    s.ctx.loot = { scrap: 0, picks: 1 } as typeof ctx.loot;
  }
  ctx.drops = { drop: (kind: PickupKind) => drops.push(kind), vacuum() {} } as unknown as typeof ctx.drops;
  ctx.objectives = createObjectives(ctx);
  ctx.events.on('goal:step', ({ lost }) => log.push(lost ? 'lost' : 'step'));
  ctx.events.on('goal:done', () => log.push('done'));
  ctx.events.on('wave:cleared', () => log.push('cleared'));
  const step = (seconds: number, hz = 60) => {
    for (let i = Math.round(seconds * hz); i > 0; i--) { ctx.time += 1 / hz; ctx.enemies.update!(1 / hz); ctx.objectives.update!(1 / hz); ctx.waves.update!(1 / hz); }
  };
  const marks = (icon: string, seat = 0) => ctx.objectives.marks(ctx.seats[seat]!, []).filter((m) => m.icon === icon).map((m) => m.pos.clone());
  const waveWith = (goal: string) => Array.from({ length: g.def.waves }, (_, i) => i + 1).find((w) => goalFor(planet, w, g.def.waves) === goal)!;
  return { ...g, drops, log, step, marks, start: (goal: string) => ctx.waves.start(waveWith(goal)) };
}

describe('schedule', () => {
  test('fighting first, then the goals take turns, the boss alone', () => {
    for (const id of PLANET_IDS) {
      const { waves } = PLANETS[id], plan = Array.from({ length: waves }, (_, i) => goalFor(id, i + 1, waves));
      expect(plan.slice(0, GOALS.from - 1).every((x) => x === null)).toBe(true);
      expect(plan.at(-1)).toBeNull();
      const middle = plan.slice(GOALS.from - 1, -1);
      expect(new Set(middle)).toEqual(new Set(id === 'ruinara' ? ['signs', 'beacons', 'plates', null] : id === 'arkholm' ? ['light', 'beacons', 'plates', null] : ['beacons', 'cells', null]));
      middle.forEach((x, i) => { if (i) expect(x).not.toBe(middle[i - 1]); });
    }
  });
});

describe('beacons', () => {
  test('stand far apart and on free ground', () => {
    for (const id of PLANET_IDS) for (let seed = 1; seed < 8; seed++) {
      const g = setup(id, 1, seed);
      g.start('beacons');
      const at = g.marks('beacon');
      expect(at).toHaveLength(BEACONS.count);
      at.forEach((p, i) => {
        for (const q of at.slice(i + 1)) expect(surfaceDistance(p, q, g.def.radius)).toBeGreaterThan(38);
        for (const o of g.ctx.world.obstacles) expect(surfaceDistance(p, o.pos, g.def.radius)).toBeGreaterThan(o.radius + 1);
      });
    }
  });
  test('killing does not end the wave, lighting all of them does, once', () => {
    const g = setup();
    g.start('beacons');
    for (let i = 0; i < 20; i++) { g.step(2); g.ctx.enemies.killAll(); }
    g.step(3);
    expect(g.log).toEqual([]);
    expect(g.ctx.waves.remaining).toBeGreaterThan(0);
    for (const p of g.marks('beacon')) { g.player.pos.copy(p); g.step(BEACONS.time + 0.1); }
    g.step(3);
    expect(g.log).toEqual(['step', 'step', 'step', 'done', 'cleared']);
    expect(g.drops).toEqual(['chest']);
    expect(g.ctx.objectives.progress).toBe(1);
  });
  test('progress runs back slowly when the player leaves', () => {
    const g = setup(), home = g.player.pos.clone();
    g.start('beacons');
    g.player.pos.copy(g.marks('beacon')[0]!);
    g.step(BEACONS.time * 0.75);
    const before = g.ctx.objectives.progress;
    g.player.pos.copy(home);
    g.step(1);
    expect(g.ctx.objectives.progress).toBeLessThan(before);
    expect(g.ctx.objectives.progress).toBeGreaterThan(before * 0.7);
  });
  test('the map never fills up, and the extra enemies drop nothing', () => {
    const g = setup('glacius');
    g.start('beacons');
    let most = 0, poor = 0;
    g.ctx.events.on('enemy:spawned', ({ enemy }) => { if (enemy.poor) poor++; });
    for (let i = 0; i < 30; i++) { g.step(1); most = Math.max(most, g.ctx.enemies.list.length); if (i % 3 === 0) g.ctx.enemies.killAll(); }
    expect(most).toBeLessThanOrEqual(75);
    expect(poor).toBeGreaterThan(5);
    const f = fakeCtx(), rich = f.enemy(5, 0, 1), bare = f.enemy(6, 0, 1), found: string[] = [];
    bare.poor = true;
    const { drop } = f.ctx.drops;
    f.ctx.drops.drop = (...a) => { found.push(a[0]); drop(...a); };
    f.ctx.enemies.damage(bare, 5);
    expect(found).toEqual([]);
    f.ctx.enemies.damage(rich, 5);
    expect(found).toContain('scrap');
  });
});

describe('growing crowd', () => {
  test('waits, grows, then stays at the limit', () => {
    expect([0, 20, GROWTH.after].map((s) => pressureAt(0.7, s))).toEqual([0.7, 0.7, 0.7]);
    expect(pressureAt(0.7, GROWTH.after + GROWTH.time / 2)).toBeCloseTo(1);
    expect([GROWTH.after + GROWTH.time, 1e4].map((s) => pressureAt(0.7, s))).toEqual([GROWTH.to, GROWTH.to]);
  });
  test.each([['mossara', 1], ['mossara', 4], ['glacius', 1], ['glacius', 4]] as const)('%s, %i players: nobody does anything for two minutes', (planet, players) => {
    const g = setup(planet, players), most = { early: 0, late: 0 };
    let born = 0;
    g.ctx.events.on('enemy:spawned', () => born++);
    g.start('beacons');
    const limit = Math.min(WAVES.maxAlive, Math.ceil(crowdFor(planet, g.ctx.waves.wave) * teamScale(players, TEAM.count) * WAVES.goalCrowd));
    for (let i = 0; i < 120; i++) {
      g.step(1, 20);
      const n = g.ctx.enemies.list.filter((e) => e.alive).length;
      if (i < GROWTH.after) most.early = Math.max(most.early, n); else most.late = Math.max(most.late, n);
    }
    expect(born).toBeGreaterThan(0);
    expect(most.late).toBeLessThanOrEqual(limit);
    expect(most.late).toBeGreaterThanOrEqual(limit - 1);
    expect(most.early).toBeLessThanOrEqual(most.late);
  });
  test('the next goal wave starts calm again, and a skipped wave ends', () => {
    const g = setup();
    g.start('beacons');
    g.step(GROWTH.after + GROWTH.time);
    expect(g.ctx.waves.pressure).toBeCloseTo(GROWTH.to);
    g.start('cells');
    g.step(1);
    expect(g.ctx.waves.pressure).toBe(CELLS.pressure);
    g.ctx.waves.skip();
    g.step(0.5);
    expect(g.log).toEqual(['cleared']);
  });
});

describe('cells', () => {
  test('pick up, throw, pick up again, deliver', () => {
    const g = setup(), R = g.def.radius, player = g.ctx.player;
    g.start('cells');
    const [a, b] = g.marks('cell');
    player.pos.copy(a!);
    g.step(0.1);
    expect(player.carrying).toBe(true);
    expect(g.marks('cell')).toHaveLength(0);
    const dock = g.marks('dock')[0]!;
    g.ctx.events.emit('player:throw', { seat: 0 });
    expect(player.carrying).toBe(false);
    g.step(CARGO.throw.time + 0.1);
    const landed = g.marks('cell').sort((p, q) => surfaceDistance(p, a!, R) - surfaceDistance(q, a!, R))[0]!;
    expect(surfaceDistance(landed, a!, R)).toBeGreaterThan(CARGO.throw.distance - 3);
    for (const cell of [landed, b!]) { player.pos.copy(cell); g.step(0.1); expect(player.carrying).toBe(true); player.pos.copy(dock); g.step(0.1); expect(player.carrying).toBe(false); }
    g.step(1);
    expect(g.log).toEqual(['step', 'step', 'done', 'cleared']);
  });
  test('a player who goes down lets go, and a teammate can take it', () => {
    const g = setup('mossara', 2), [a, b] = g.ctx.seats.map((s) => s.ctx.player);
    g.start('cells');
    a!.pos.copy(g.marks('cell')[0]!);
    g.step(0.1);
    expect([a!.carrying, b!.carrying]).toEqual([true, false]);
    (a as { alive: boolean }).alive = false;
    g.step(0.1);
    expect(a!.carrying).toBe(false);
    b!.pos.copy(a!.pos);
    g.step(0.1);
    expect(b!.carrying).toBe(true);
  });
  test('the carrier is slower and the dash button throws', () => {
    const f = fakeCtx(), { player } = f.ctx;
    let thrown = 0, dashed = 0;
    f.ctx.events.on('player:throw', () => thrown++);
    f.ctx.events.on('player:dash', () => dashed++);
    f.move.set(0, 1);
    f.run(0.5);
    const fast = player.vel.length();
    player.carrying = true;
    f.run(0.5);
    expect(player.vel.length()).toBeCloseTo(fast * 0.75, 1);
    f.pressed.add('Space');
    f.run(1 / 60);
    expect([thrown, dashed]).toEqual([1, 0]);
  });
});

describe('signs', () => {
  function signs(players = 1, seed = 3) {
    const g = setup('ruinara', players, seed), order: number[] = [], spots: Vector3[] = [];
    g.ctx.events.on('sign:flash', ({ pos, note }) => { if (order.length < SIGNS.count) { order.push(note); spots.push(pos.clone()); } });
    g.start('signs');
    const all = g.marks('sign'), middle = all.reduce((a, p) => a.add(p), new Vector3()).setLength(g.def.radius), away = g.player.pos.clone();
    g.player.pos.copy(middle);
    return { ...g, order, spots, all, away, watch: () => g.step(SIGNS.delay + SIGNS.flash * SIGNS.count + 0.1), tread: (p: Vector3) => { g.player.pos.copy(p); g.step(SIGNS.time + 0.1); } };
  }
  test('stand apart, on free ground, close enough to see all of them', () => {
    for (let seed = 1; seed < 20; seed++) {
      const g = signs(1, seed), R = g.def.radius;
      expect(g.all).toHaveLength(SIGNS.count);
      g.all.forEach((p, i) => {
        for (const q of g.all.slice(i + 1)) { const d = surfaceDistance(p, q, R); expect(d).toBeGreaterThan(SIGNS.radius * 2); expect(d).toBeLessThan(24); }
        for (const o of g.ctx.world.obstacles) expect(surfaceDistance(p, o.pos, R)).toBeGreaterThan(o.radius + 0.5);
      });
    }
  });
  test('the order is shown, is a different one in other games, and opens the chest', () => {
    const g = signs();
    g.watch();
    expect([...g.order].sort()).toEqual([0, 1, 2, 3]);
    g.spots.forEach((p, i) => { g.tread(p); expect(g.ctx.objectives.done).toBe(i + 1); });
    g.step(1);
    expect(g.log).toEqual(['step', 'step', 'step', 'done', 'cleared']);
    expect(g.drops).toEqual(['chest']);
    const orders = new Set(Array.from({ length: 12 }, (_, seed) => { const x = signs(1, seed + 1); x.watch(); return x.order.join(); }));
    expect(orders.size).toBeGreaterThan(4);
  });
  test('the show waits for somebody to come', () => {
    const g = signs();
    g.player.pos.copy(g.away).negate();
    g.step(12);
    expect(g.order).toEqual([]);
    g.player.pos.copy(g.all[0]!);
    g.watch();
    expect(g.order).toHaveLength(4);
  });
  test('nothing counts before the order was shown once', () => {
    const g = signs();
    for (const p of g.all) { g.tread(p); g.player.pos.negate(); g.step(0.1); }
    expect(g.log).toEqual([]);
    expect(g.ctx.objectives.done).toBe(0);
  });
  test('who waits on the right sign is not stuck there', () => {
    const g = signs();
    g.step(SIGNS.delay + 0.1);
    g.player.pos.copy(g.spots[0]!);
    g.watch();
    g.step(SIGNS.time);
    expect(g.log).toEqual(['step']);
  });
  test('a mistake calls enemies, and the same order is shown again', () => {
    const g = signs();
    g.watch();
    g.tread(g.spots[0]!);
    const before = g.ctx.enemies.list.length, seen: number[] = [];
    g.tread(g.spots[2]!);
    expect(g.log).toEqual(['step', 'lost']);
    expect(g.ctx.objectives.done).toBe(0);
    expect(g.ctx.enemies.list.length).toBeGreaterThanOrEqual(before + SIGNS.anger + 1);
    // standing on the wrong one is one mistake, not many
    g.ctx.events.on('sign:flash', ({ note }) => seen.push(note));
    g.watch();
    expect(g.log).toEqual(['step', 'lost']);
    expect(seen).toEqual(g.order);
    g.spots.forEach(g.tread);
    expect(g.log).toContain('done');
  });
  test('running over a sign is no mistake, and a lost player sees the rest again', () => {
    const g = signs(), again: number[] = [];
    g.watch();
    g.player.pos.copy(g.spots[3]!);
    g.step(SIGNS.time * 0.5);
    g.tread(g.spots[0]!);
    expect(g.log).toEqual(['step']);
    g.ctx.events.on('sign:flash', ({ note }) => again.push(note));
    g.step(SIGNS.repeat + SIGNS.flash * 3);
    expect(again).toEqual(g.order.slice(1));
  });
  test('friends share the work', () => {
    const g = signs(2);
    g.watch();
    g.spots.forEach((p, i) => { g.ctx.seats[i % 2]!.ctx.player.pos.copy(p); g.step(SIGNS.time + 0.1); });
    expect(g.log).toContain('done');
  });
});

describe('light', () => {
  function light(players = 1, seed = 3, wave = 2) {
    const g = setup('arkholm', players, seed);
    g.ctx.waves.start(wave);
    const all = g.marks('mirror'), away = g.player.pos.clone();
    // one turn of a mirror, by standing in its circle
    const turn = (i: number, player = g.player) => { player.pos.copy(all[i]!); g.step(LIGHT.time + 0.02); player.pos.copy(away); g.step(0.02); };
    return { ...g, all, away, turn };
  }
  test('later waves have more mirrors, all on free ground and with the circles apart', () => {
    for (let seed = 1; seed < 16; seed++) for (const [wave, count] of [[2, LIGHT.count], [6, LIGHT.more.count]] as const) {
      const g = light(1, seed, wave), R = g.def.radius;
      expect(g.ctx.objectives.goal).toBe('light');
      expect(g.all).toHaveLength(count);
      expect(g.ctx.objectives.total).toBe(count);
      expect(g.ctx.objectives.done).toBeGreaterThan(0);
      expect(g.ctx.objectives.done).toBeLessThanOrEqual(count - LIGHT.dark);
      g.all.forEach((p, i) => {
        expect(surfaceDistance(p, g.away, R)).toBeGreaterThan(LIGHT.radius * 1.5);
        for (const q of g.all.slice(i + 1)) { const d = surfaceDistance(p, q, R); expect(d).toBeGreaterThan(LIGHT.radius * 2); expect(d).toBeLessThan(18); }
      });
    }
  });
  test.each([1, 2, 3, 4, 5])('trying every position of the mirrors always opens the gate (seed %i)', (seed) => {
    const g = light(1, seed), stops = LIGHT.count;
    for (let n = 1; n <= stops ** LIGHT.count && !g.log.includes('done'); n++) {
      for (let i = 0; i < LIGHT.count; i++) if (n % stops ** i === 0) g.turn(i);
      if (g.ctx.objectives.done === LIGHT.count) g.step(LIGHT.hold + 0.2);
    }
    g.step(1);
    expect(g.log.slice(-2)).toEqual(['done', 'cleared']);
    expect(g.drops).toEqual(['chest']);
  });
  test('running through a circle turns nothing, staying turns it on and on', () => {
    const g = light();
    let turns = 0;
    g.ctx.events.on('mirror:turned', () => turns++);
    g.player.pos.copy(g.all[0]!);
    g.step(LIGHT.time * 0.6);
    g.player.pos.copy(g.away);
    g.step(3);
    expect(turns).toBe(0);
    g.player.pos.copy(g.all[0]!);
    g.step(LIGHT.time * 2 + 0.1);
    expect(turns).toBeGreaterThanOrEqual(1);
  });
  test('in a castle with rooms the puzzle is never in the room of the player', () => {
    for (let seed = 1; seed < 6; seed++) {
      const g = setup('arkholm', 1, seed), R = g.def.radius;
      (g.ctx.world as { rooms: readonly Vector3[] }).rooms = makeLayout(seed, THEMES.arkholm, R, [1, 1, 1, 1]).rooms.filter((r) => r.free).map((r) => r.pos);
      for (const room of g.ctx.world.rooms) {
        g.player.pos.copy(room);
        g.ctx.waves.start(2);
        for (const p of g.marks('mirror')) expect(surfaceDistance(p, room, R)).toBeGreaterThan(LIGHT.radius * 2);
      }
    }
  });
  test('two players turn two mirrors at the same time', () => {
    const g = light(2), seen: string[] = [];
    g.ctx.events.on('mirror:turned', ({ pos }) => seen.push(pos.x.toFixed(3)));
    g.players.forEach((p, i) => p.pos.copy(g.all[i]!));
    g.step(LIGHT.time + 0.02);
    expect(new Set(seen).size).toBe(2);
  });
  test('enemies burn in the light, players do not', () => {
    const g = light(), [first] = g.all.filter((_, i) => g.ctx.objectives.marks(g.ctx.seats[0]!, []).filter((m) => m.icon === 'mirror')[i]!.hot);
    g.ctx.debug.noSpawns = true;
    g.player.pos.copy(g.away);
    const e = g.ctx.enemies.spawn('knight', first), other = g.ctx.enemies.spawn('knight', pointAt(first!, new Vector3(0, 0, 1), 40, g.def.radius));
    g.ctx.debug.freezeEnemies = true;
    for (let i = 0; i < 60; i++) { (e as { pos: Vector3 }).pos.copy(first!); g.step(1 / 60); }
    expect(e.hp).toBeLessThan(e.maxHp);
    expect(other.hp).toBe(other.maxHp);
  });
  test('the start is nobody\'s mistake, and another wave starts from zero', () => {
    for (let seed = 1; seed < 12; seed++) {
      const g = light(1, seed);
      g.ctx.debug.noSpawns = true;
      g.step(LIGHT.early + 1);
      expect(g.log).toEqual([]);
      g.ctx.waves.start(3);
      expect(g.marks('mirror')).toEqual([]);
    }
  });
});

describe('plates', () => {
  function plates(players = 1) {
    const g = setup('ruinara', players);
    g.start('plates');
    return { ...g, at: g.marks('stone').length === PLATES.stones ? g.marks('stone') : [], carry(from: Vector3, to: Vector3) { g.player.pos.copy(from); g.step(0.1); expect(g.player).toMatchObject({ carrying: true }); g.player.pos.copy(to); g.step(0.1); expect(g.player).toMatchObject({ carrying: false }); } };
  }
  test('two stones and the player himself', () => {
    const g = plates(), [a, b] = g.at;
    g.player.pos.copy(a!);
    g.step(0.1);
    const [p, q, r] = g.marks('plate');
    g.carry(a!, p!);
    expect(g.marks('stone')).toHaveLength(1);
    g.carry(b!, q!);
    g.step(1);
    expect(g.log).toEqual(['step', 'step']);
    expect(g.marks('plate')).toHaveLength(1);
    g.player.pos.copy(r!);
    g.step(PLATES.time * 0.5);
    expect(g.ctx.objectives.done).toBe(3);
    expect(g.log).not.toContain('done');
    g.step(PLATES.time);
    expect(g.log).toEqual(['step', 'step', 'done', 'cleared']);
  });
  test('a plate comes up again when the player leaves, and a stone stays', () => {
    const g = plates();
    g.player.pos.copy(g.at[0]!);
    g.step(0.1);
    const [p, q] = g.marks('plate');
    g.carry(g.at[0]!, p!);
    g.player.pos.copy(q!);
    g.step(0.2);
    expect(g.ctx.objectives.done).toBe(2);
    g.player.pos.negate();
    g.step(0.2);
    expect(g.ctx.objectives.done).toBe(1);
  });
  test('three friends need no stone', () => {
    const g = plates(3);
    g.ctx.debug.noSpawns = true;
    const home = g.player.pos.clone();
    g.player.pos.copy(g.at[0]!);
    g.step(0.1);
    const free = g.marks('plate');
    g.player.pos.copy(home);
    g.ctx.events.emit('player:throw', { seat: 0 });
    free.forEach((p, i) => g.ctx.seats[i]!.ctx.player.pos.copy(p));
    g.step(PLATES.time + 0.2);
    expect(g.log.at(-1)).toBe('cleared');
  });
  test('a heavy enemy is heavy enough, a light one is not', () => {
    const g = plates();
    g.player.pos.copy(g.at[0]!);
    g.step(0.1);
    const spot = g.marks('plate')[0]!;
    g.player.pos.negate();
    g.step(0.1);
    g.ctx.debug.noSpawns = true;
    g.ctx.enemies.killAll();
    g.step(1);
    for (const [type, down] of [['grub', 0], ['sentinel', 1]] as const) {
      const e = g.ctx.enemies.spawn(type, spot);
      (e as unknown as { emerge: number }).emerge = 0;
      g.ctx.objectives.update!(1 / 60);
      expect(g.ctx.objectives.done, type).toBe(down);
      g.ctx.enemies.killAll();
      g.step(0.5);
    }
  });
});

describe('ship', () => {
  function bossDown(players = 1) {
    const g = setup('mossara', players);
    g.ctx.waves.start(g.def.waves);
    g.step(3);
    g.ctx.enemies.damage(g.ctx.waves.boss!, 1e6);
    return g;
  }
  test('comes after the boss, far away, and takes the player with all chests', () => {
    const g = bossDown(), far = g.marks('ship')[0]!;
    expect(surfaceDistance(far, g.player.pos, g.def.radius)).toBeGreaterThan(60);
    g.step(SHIP.delay + 1);
    expect(g.log).toEqual([]);
    g.player.pos.copy(far);
    g.step(SHIP.time + 0.1);
    g.step(1);
    expect(g.log).toEqual(['done', 'cleared']);
    expect(g.drops).toHaveLength(SHIP.chests);
  });
  test('a late player loses chests, not the run', () => {
    const g = bossDown();
    g.step(SHIP.delay + SHIP.every * (SHIP.chests + 2));
    expect(g.log).toEqual(['lost', 'lost', 'lost']);
    g.player.pos.copy(g.marks('ship')[0]!);
    g.step(SHIP.time + 0.2);
    expect(g.log.slice(3)).toEqual(['done', 'cleared']);
    expect(g.drops).toHaveLength(0);
  });
  test.each(['mossara', 'glacius'] as const)('%s: the longer the player stays, the more of them come, and the worse', (planet) => {
    const g = setup(planet), levels: number[] = [];
    let elites = 0, loot = 0;
    g.ctx.waves.start(g.def.waves);
    g.step(3);
    g.ctx.events.on('horde', ({ level }) => levels.push(level));
    g.ctx.enemies.damage(g.ctx.waves.boss!, 1e6);
    g.ctx.events.on('enemy:spawned', ({ enemy }) => { if (enemy.elite) elites++; if (!enemy.poor && enemy.type !== 'grub') loot++; });
    const alive = () => g.ctx.enemies.list.filter((e) => e.alive).length;
    // one kill per second makes room for new ones; a dying bomber takes many with it, so only averages count
    const average = (seconds: number) => {
      let sum = 0;
      for (let i = 0; i < seconds; i++) { g.ctx.enemies.damage(g.ctx.enemies.list.find((e) => e.alive)!, 1e6); g.step(1, 20); sum += alive(); }
      return sum / seconds;
    };
    g.step(2, 20);
    const early = average(10), calm = elites;
    average(28);
    const late = average(20);
    expect(late).toBeGreaterThan(early * 1.4);
    expect(late).toBeGreaterThan(WAVES.maxAlive * 0.6);
    expect(alive()).toBeLessThanOrEqual(WAVES.addsAlive);
    expect(elites).toBeGreaterThan(calm + 2);
    expect(loot).toBe(0);
    expect(levels).toEqual([1, 2, 3]);
    g.player.pos.copy(g.marks('ship')[0]!);
    g.step(SHIP.time + 0.5);
    expect(g.log.slice(-2)).toEqual(['done', 'cleared']);
    expect(alive()).toBe(0);
  });
  test('the horde only grows, and ends when the wave is skipped', () => {
    const at = [0, 10, 20, 40, 80, 500].map((s) => hordeAt(s, 25));
    at.slice(1).forEach((h, i) => { expect(h.pressure).toBeGreaterThanOrEqual(at[i]!.pressure); expect(h.fury).toBeGreaterThanOrEqual(at[i]!.fury); });
    expect(at.at(-1)).toEqual({ pressure: WAVES.maxAlive / 25, fury: 1, level: SHIP.horde.levels });
    const g = bossDown();
    g.step(5);
    g.ctx.waves.skip();
    g.step(1);
    expect(g.log).toEqual(['cleared']);
  });
  test('boarding is faster with the whole team', () => {
    const g = bossDown(2), [a, b] = g.players, spot = g.marks('ship')[0]!;
    g.step(SHIP.delay);
    a!.pos.copy(spot);
    g.step(SHIP.time + 0.1);
    expect(g.ctx.objectives.progress).toBeCloseTo(0.5, 1);
    b!.pos.copy(spot);
    g.step(SHIP.time / 2 + 0.1);
    expect(g.log[0]).toBe('done');
  });
  test('skipping the boss wave skips the ship', () => {
    const g = setup();
    g.ctx.waves.start(g.def.waves);
    g.step(3);
    g.ctx.waves.skip();
    g.step(0.5);
    expect(g.log).toEqual(['cleared']);
    expect(g.ctx.objectives.goal).toBeNull();
  });
});

describe('altars', () => {
  function altar(kind: AltarKind, players = 1) {
    const g = setup('mossara', players);
    g.ctx.waves.start(4);
    const site = new AltarSite(g.ctx);
    site.place([], kind);
    const use = () => { g.player.pos.copy(site.pos); for (let i = 0; i < (ALTAR.time + 0.1) * 60; i++) site.update(1 / 60); return !site.open; };
    return { ...g, site, use };
  }
  test('blood costs health but never the last of it', () => {
    const g = altar('blood');
    g.player.hp = 25;
    expect(g.use()).toBe(false);
    g.player.hp = 90;
    expect(g.use()).toBe(true);
    expect(g.player.hp).toBe(90 - 100 * OFFERS.blood.health);
    expect(g.drops).toEqual(['chest']);
  });
  test('trade needs the scrap', () => {
    const g = altar('trade'), price = g.site.price(g.ctx.seats[0]!);
    g.ctx.loot.scrap = price - 1;
    expect(g.use()).toBe(false);
    g.ctx.loot.scrap = price + 5;
    expect(g.use()).toBe(true);
    expect(g.ctx.loot.scrap).toBe(5);
  });
  test('greed brings more enemies and a card for everybody', () => {
    const g = altar('greed', 2), size = g.ctx.waves.size;
    expect(g.use()).toBe(true);
    expect(g.ctx.waves.size / size).toBeCloseTo(1 + OFFERS.greed.crowd, 1);
    expect(g.ctx.seats.map((s) => s.ctx.loot.picks)).toEqual([2, 2]);
  });
  test('duel calls elites', () => {
    const g = altar('duel');
    expect(g.use()).toBe(true);
    expect(g.ctx.enemies.list.filter((e) => e.elite)).toHaveLength(OFFERS.duel.elites);
  });
  test('one per wave, away from the goal, gone when the wave ends', () => {
    const g = setup();
    g.ctx.waves.start(1);
    expect(g.ctx.objectives.altar).toBeNull();
    g.ctx.waves.start(2);
    const { pos } = g.ctx.objectives.altar!;
    for (const b of g.marks('beacon')) expect(surfaceDistance(pos, b, g.def.radius)).toBeGreaterThan(8);
    g.ctx.waves.skip();
    g.step(0.1);
    expect(g.ctx.objectives.altar).toBeNull();
  });
});
test('a cell is never thrown into a pool', () => {
  const g = setup(), { player } = g.ctx, R = g.def.radius;
  g.start('cells');
  player.pos.copy(g.marks('cell')[0]!);
  g.step(0.1);
  const from = player.pos.clone(), pool = pointAt(from, player.aim.clone().projectOnPlane(from.clone().normalize()).normalize(), 10, R, new Vector3());
  g.ctx.world.isHazard = (p) => surfaceDistance(p, pool, R) < 4;
  player.aim.copy(pool).sub(from).projectOnPlane(from.clone().normalize()).normalize();
  g.ctx.events.emit('player:throw', { seat: 0 });
  g.step(0.6);
  for (const c of g.marks('cell')) expect(g.ctx.world.isHazard(c)).toBe(false);
});

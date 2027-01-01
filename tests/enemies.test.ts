import { Vector3, type InstancedMesh, Matrix4, MeshStandardMaterial, SphereGeometry } from 'three';
import { describe, expect, test } from 'vitest';
import { directionTo, moveOnSphere, pointAt, randomOnSphere, rotateTangent, surfaceDistance } from '../src/core/sphere';
import type { Enemy, EnemyId, StatusKind } from '../src/core/types';
import { BOSS_IDS, ENEMY_IDS } from '../src/core/types';
import type { Actor } from '../src/enemies/actor';
import { DEFS, EMERGE_TIME, ELITE, TUNE, WAVES } from '../src/enemies/data';
import { PLANETS } from '../src/core/planets';
import { ObstacleGrid } from '../src/world/collision';
import { makeLayout } from '../src/world/layout';
import { Nav } from '../src/world/nav';
import { THEMES } from '../src/world/themes';
import { makeGame } from './enemies.helpers';

const far = (g: ReturnType<typeof makeGame>, dist = 40) => pointAt(g.player.pos, new Vector3(0, 0, 1), dist, g.def.radius);
/** Skips the emerge animation and holds the enemy still. */
const ready = (e: Enemy) => { (e as Actor).emerge = 0; return e as Actor; };

describe('between walls', () => {
  function temple(seed: number, players = 1, planet: 'ruinara' | 'arkholm' = 'ruinara') {
    const g = makeGame(planet, seed, 0, players), R = g.def.radius, layout = makeLayout(seed, THEMES[planet], R, [1, 0.9, 1, 1, 0.9]), grid = new ObstacleGrid(layout.obstacles, R);
    Object.assign(g.ctx.world, { obstacles: layout.obstacles, around: (p: Vector3) => grid.around(p), ways: new Nav(grid, R), rooms: layout.rooms.filter((r) => r.free).map((r) => r.pos), collide: (p: Vector3, r: number) => grid.resolve(p, r) });
    g.sim.measure();
    return { ...g, layout };
  }
  test.each(['grub', 'mask', 'sentinel', 'hopper', 'totem', 'spitter', 'boss_titan', 'rat', 'archer', 'gargoyle', 'knight', 'boss_king'] as const)('%s finds the way to a player two rooms further on', (type) => {
    for (let seed = 1; seed < 5; seed++) {
      const g = temple(seed, 1, PLANETS.arkholm.roster.includes(type as EnemyId) || type === 'boss_king' ? 'arkholm' : 'ruinara'), R = g.def.radius, far = g.layout.rooms.map((r) => r.pos).filter((p) => surfaceDistance(p, g.player.pos, R) > 30).sort((a, b) => surfaceDistance(a, g.player.pos, R) - surfaceDistance(b, g.player.pos, R))[0]!;
      const e = ready(g.ctx.enemies.spawn(type, far));
      let seen = false;
      for (let t = 0; t < 45 && !seen; t++) g.step(1, () => { seen ||= e.seen && surfaceDistance(e.pos, g.player.pos, R) < 12; });
      expect(seen, `${type} ${seed}`).toBe(true);
    }
  });
  test('nobody attacks through a wall', () => {
    const g = temple(2), R = g.def.radius;
    for (const r of g.layout.rooms.slice(1)) for (const d of [7, 9, 11]) {
      const p = pointAt(g.player.pos, directionTo(g.player.pos, r.pos), d, R);
      if (g.ctx.world.around(p).some((o) => o.pos.distanceTo(p) < o.radius + 1) || g.ctx.world.ways!.clear(p, g.player.pos)) continue;
      const e = ready(g.ctx.enemies.spawn('totem', p));
      e.cd = 0;
    }
    g.step(0.5);
    expect((g.ctx.enemies.list as Actor[]).every((e) => e.state === 'chase' || e.seen)).toBe(true);
  });
  test('waves arrive where the way to a player is short', () => {
    const g = temple(3);
    g.ctx.events.on('enemy:spawned', ({ enemy }) => expect(g.ctx.world.ways!.distance(enemy.pos)).toBeLessThan(WAVES.maxWalk + 8));
    g.ctx.waves.start(4);
    g.step(20);
    expect(g.ctx.enemies.list.length).toBeGreaterThan(10);
  });
  test('in a team the prey is the nearest on foot', () => {
    const g = temple(1, 2), R = g.def.radius, [a, b] = g.players, rooms = g.ctx.world.rooms;
    a!.pos.copy(rooms[0]!); b!.pos.copy(rooms[5]!);
    g.sim.measure();
    const e = ready(g.ctx.enemies.spawn('grub', pointAt(rooms[5]!, new Vector3(1, 0, 0), 4, R)));
    g.step(1);
    expect(e.prey.pos).toBe(b!.pos);
  });
});

describe('spatial queries', () => {
  test('query and nearest match brute force', () => {
    const g = makeGame('glacius', 7), R = g.def.radius;
    for (let i = 0; i < 300; i++) g.ctx.enemies.spawn(g.ctx.rng.pick([...ENEMY_IDS, ...BOSS_IDS]), randomOnSphere(g.ctx.rng, R));
    g.ctx.enemies.list.forEach((e, i) => { if (i % 9 === 0) (e as Actor).targetable = false; if (i % 13 === 0) g.sim.damage(e, 1e6); });
    const usable = g.ctx.enemies.list.filter((e) => e.alive && e.targetable), out: Enemy[] = [];
    for (let i = 0; i < 400; i++) {
      const p = randomOnSphere(g.ctx.rng, R), r = g.ctx.rng.range(0.1, i % 10 === 0 ? 60 : 8);
      const want = usable.filter((e) => surfaceDistance(e.pos, p, R) < r + e.radius).map((e) => e.id).sort((a, b) => a - b);
      expect(g.ctx.enemies.query(p, r, out).map((e) => e.id).sort((a, b) => a - b)).toEqual(want);
      const near = usable.map((e) => ({ e, d: surfaceDistance(e.pos, p, R) })).filter((x) => x.d < r).sort((a, b) => a.d - b.d)[0]?.e ?? null;
      expect(g.ctx.enemies.nearest(p, r)?.id).toBe(near?.id);
      if (near) expect(g.ctx.enemies.nearest(p, r, new Set([near]))?.id).not.toBe(near.id);
    }
  });
  test('query stays exact after movement', () => {
    const g = makeGame('mossara', 3), R = g.def.radius;
    for (let i = 0; i < 80; i++) g.ctx.enemies.spawn('grub', randomOnSphere(g.ctx.rng, R));
    g.step(3, () => {
      const want = g.ctx.enemies.list.filter((e) => e.alive && surfaceDistance(e.pos, g.player.pos, R) < 6 + e.radius).length;
      expect(g.ctx.enemies.query(g.player.pos, 6)).toHaveLength(want);
    });
  });
});

describe('damage', () => {
  test('returns what was dealt, emits hit and one kill', () => {
    const g = makeGame(), log: string[] = [];
    g.ctx.events.on('enemy:hit', (h) => log.push(`hit ${h.amount}`));
    g.ctx.events.on('enemy:killed', () => log.push('killed'));
    const e = g.ctx.enemies.spawn('grub', far(g));
    expect(g.ctx.enemies.damage(e, 10)).toBe(10);
    expect(g.ctx.enemies.damage(e, 10)).toBe(4);
    expect(g.ctx.enemies.damage(e, 10)).toBe(0);
    expect(log).toEqual(['hit 10', 'hit 4', 'killed']);
  });
  test('oneHitKill and elites', () => {
    const g = makeGame(), e = g.ctx.enemies.spawn('brute', far(g), { elite: true });
    expect(e.elite).toBe(true);
    expect(e.maxHp).toBe(Math.round(DEFS.brute.hp * ELITE.hp));
    g.ctx.debug.oneHitKill = true;
    g.ctx.enemies.damage(e, 1);
    expect(e.alive).toBe(false);
  });
  test('shield blocks the front only, and opens while the shielder recovers', () => {
    const g = makeGame(), e = ready(g.ctx.enemies.spawn('shielder', far(g))), R = g.def.radius;
    const front = pointAt(e.pos, e.fwd, 5, R), back = pointAt(e.pos, e.fwd.clone().negate(), 5, R), seen: boolean[] = [];
    g.ctx.events.on('enemy:hit', (h) => seen.push(h.blocked));
    expect(g.ctx.enemies.damage(e, 10, { from: front })).toBe(0);
    expect(g.ctx.enemies.damage(e, 10, { from: back })).toBe(10);
    expect(g.ctx.enemies.damage(e, 10)).toBe(10);
    e.state = 'recover';
    expect(g.ctx.enemies.damage(e, 10, { from: front })).toBe(10);
    expect(seen).toEqual([true, false, false, false]);
  });
  test('enough blocked damage breaks the guard for a while', () => {
    const g = makeGame('mossara', 1, 0), e = ready(g.ctx.enemies.spawn('shielder', far(g))), front = pointAt(e.pos, e.fwd, 5, g.def.radius);
    let blocked = 0;
    while (g.ctx.enemies.damage(e, 5, { from: front }) === 0) blocked += 5;
    expect(blocked).toBeGreaterThanOrEqual(e.maxHp * TUNE.shielder.guard);
    expect(blocked).toBeLessThan(e.maxHp * TUNE.shielder.guard + 5);
    g.step(2);
    expect(g.ctx.enemies.damage(e, 5, { from: pointAt(e.pos, e.fwd, 5, g.def.radius) })).toBe(0);
  });
  test('knockback moves light enemies, not bosses', () => {
    const g = makeGame('mossara', 1, 0), grub = ready(g.ctx.enemies.spawn('grub', far(g))), boss = ready(g.ctx.enemies.spawn('boss_hive', far(g, 60)));
    const a = grub.pos.clone(), away = grub.fwd.clone().multiplyScalar(-12);
    g.ctx.enemies.damage(grub, 1, { knockback: away });
    g.ctx.enemies.damage(boss, 1, { knockback: boss.fwd.clone().multiplyScalar(-12) });
    expect(boss.knock.length()).toBe(0);
    g.step(0.1);
    expect(surfaceDistance(grub.pos, a, g.def.radius)).toBeGreaterThan(0.4);
    expect(surfaceDistance(grub.pos, g.player.pos, g.def.radius)).toBeGreaterThan(40);
  });
  test('a shot bomber explodes and takes its neighbours along', () => {
    const g = makeGame('mossara', 1, 0), p = far(g), bomber = ready(g.ctx.enemies.spawn('bomber', p)), grub = ready(g.ctx.enemies.spawn('grub', pointAt(p, new Vector3(1, 0, 0), 1.5, g.def.radius)));
    g.ctx.enemies.damage(bomber, 100);
    expect(grub.alive).toBe(true);
    g.step(0.5);
    expect(grub.alive).toBe(false);
  });
});

describe('statuses', () => {
  const hpAfter = (status: StatusKind, seconds: number, hits = 1) => {
    const g = makeGame('mossara', 1, 0), e = ready(g.ctx.enemies.spawn('brute', far(g)));
    for (let i = 0; i < hits; i++) g.ctx.enemies.damage(e, 10, { status });
    g.step(seconds);
    return { lost: e.maxHp - e.hp - 10 * hits, e, g };
  };
  test('burn deals its full damage and stops', () => {
    expect(hpAfter('burn', 6).lost).toBeCloseTo(15, 3);
    expect(hpAfter('burn', 1.01).lost).toBeCloseTo(5, 3);
  });
  test('poison stacks', () => {
    expect(hpAfter('poison', 6).lost).toBeCloseTo(12, 3);
    expect(hpAfter('poison', 6, 3).lost).toBeCloseTo(36, 3);
  });
  test('shock raises damage taken, then ends', () => {
    const { e, g } = hpAfter('shock', 0.1);
    expect(g.ctx.enemies.damage(e, 10)).toBeCloseTo(12.5);
    g.step(3.2);
    expect(g.ctx.enemies.damage(e, 10)).toBeCloseTo(10);
  });
  test('freeze slows, then freezes after repeated hits, with immunity afterwards', () => {
    const walked = (hits: number) => {
      const g = makeGame('mossara', 1, 0), e = ready(g.ctx.enemies.spawn('brute', far(g, 16))), from = e.pos.clone();
      for (let i = 0; i < hits; i++) g.ctx.enemies.damage(e, 1, { status: 'freeze' });
      g.step(1);
      return surfaceDistance(from, e.pos, g.def.radius);
    };
    const free = walked(0), slow = walked(1);
    expect(slow).toBeLessThan(free * 0.65);
    expect(slow).toBeGreaterThan(free * 0.4);
    expect(walked(5)).toBeLessThan(0.01);
    const { e, g } = hpAfter('freeze', 1.3, 5);
    expect(e.freezeImmuneT).toBeGreaterThan(0);
    for (let i = 0; i < 6; i++) g.ctx.enemies.damage(e, 1, { status: 'freeze' });
    expect(e.frozenT).toBeLessThanOrEqual(0);
  });
});

describe('behaviour', () => {
  test('nobody leaves the sphere or turns into NaN, every type attacks a standing player', () => {
    for (const type of [...ENEMY_IDS, ...BOSS_IDS] as EnemyId[]) {
      const g = makeGame('cindral', 11), R = g.def.radius;
      let attacked = false;
      g.ctx.enemies.spawn(type, pointAt(g.player.pos, new Vector3(1, 0, 0), 15, R));
      g.step(25, () => {
        if (g.hits.length || g.shots.length || g.ctx.enemies.list.length > 1) attacked = true;
        for (const e of g.ctx.enemies.list) {
          expect(Math.abs(e.pos.length() - R)).toBeLessThan(1e-6);
          expect(Math.abs((e as Actor).fwd.dot(e.pos) / R)).toBeLessThan(1e-4);
        }
      });
      expect(attacked, type).toBe(true);
    }
  });
  test('stragglers reach a player on the other side of the planet, even through obstacles', () => {
    for (const type of ['grub', 'brute', 'shielder', 'dasher', 'hopper', 'burrower', 'spitter'] as const) {
      const g = makeGame('glacius', 5, 90);
      g.sim.hunt = true;
      const e = g.ctx.enemies.spawn(type, new Vector3(0, -g.def.radius, 0.01));
      g.step(30);
      expect(surfaceDistance(e.pos, g.player.pos, g.def.radius), type).toBeLessThan(13);
    }
  });
  test('a player who keeps running cannot hold a burrower underground', () => {
    const g = makeGame('glacius', 5, 0), R = g.def.radius, e = ready(g.ctx.enemies.spawn('burrower', pointAt(g.player.pos, new Vector3(1, 0, 0), 12, R)));
    g.player.vel.set(-7.5, 0, 0);
    let up = 0;
    g.step(20, () => { moveOnSphere(g.player.pos, g.player.vel, 1 / 60, R, g.player.vel); if (e.targetable) up++; });
    expect(up / 60).toBeGreaterThan(5);
  });
  test('separation keeps a swarm from stacking', () => {
    const g = makeGame('mossara', 2, 0);
    for (let i = 0; i < 40; i++) ready(g.ctx.enemies.spawn('grub', pointAt(g.player.pos, new Vector3(1, 0, 0), 10 + i * 0.01, g.def.radius)));
    g.step(4);
    const l = g.ctx.enemies.list;
    let deep = 0;
    for (const a of l) for (const b of l) if (a.id < b.id && a.pos.distanceTo(b.pos) < 0.45) deep++;
    expect(deep).toBeLessThan(6);
  });
  test('the brood is limited, and children free their place when they die', () => {
    const g = makeGame('mossara', 4), m = ready(g.ctx.enemies.spawn('broodmother', pointAt(g.player.pos, new Vector3(1, 0, 0), 12, g.def.radius)));
    g.step(40);
    expect(m.children).toBe(6);
    g.ctx.enemies.list.filter((e) => e.type === 'grub').forEach((e) => g.ctx.enemies.damage(e, 1e3));
    expect(m.children).toBe(0);
  });
  test('bosses enter phase 2 and use all of their attacks', () => {
    for (const type of BOSS_IDS) {
      const g = makeGame('mossara', 9), b = ready(g.ctx.enemies.spawn(type, pointAt(g.player.pos, new Vector3(1, 0, 0), 9, g.def.radius))), used = new Set<string>();
      g.step(60, () => { if (b.lastAttack) used.add(b.lastAttack); });
      expect(used.size, type).toBe(type === 'boss_humbug' ? 5 : type === 'boss_king' ? 4 : 3);
      expect(b.phase).toBe(1);
      while (!g.ctx.enemies.damage(b, b.maxHp * 0.6)) g.step(0.1);
      g.step(12);
      expect(b.phase).toBe(2);
    }
  });
  test('a shockwave misses a dashing player and hits a standing one once', () => {
    for (const dashing of [true, false]) {
      const g = makeGame('mossara', 1, 0), b = ready(g.ctx.enemies.spawn('boss_magma', pointAt(g.player.pos, new Vector3(1, 0, 0), 9, g.def.radius)));
      g.player.invulnerable = dashing;
      g.sim.shockwave(b, 16, 8.5, 17);
      b.frozenT = 9;
      g.step(3);
      expect(g.hits).toHaveLength(dashing ? 0 : 1);
    }
  });
  test('the archer and the knight warn along a line, and who steps aside is not hit', () => {
    for (const type of ['archer', 'knight'] as const) for (const aside of [false, true]) {
      const g = makeGame('arkholm', 1, 0), R = g.def.radius, e = ready(g.ctx.enemies.spawn(type, far(g, 6))), t = TUNE[type], state = type === 'archer' ? 'aim' : 'wind';
      e.fwd.copy(directionTo(e.pos, g.player.pos));
      for (let i = 0; i < 300 && e.state !== state; i++) g.step(1 / 60);
      expect(e.state).toBe(state);
      g.step(t.windup - t.lock + 0.05);
      if (aside) g.player.pos.copy(pointAt(g.player.pos, rotateTangent(directionTo(g.player.pos, e.pos), g.player.pos, Math.PI / 2), 2.5, R));
      const to = directionTo(e.pos, g.player.pos);
      g.step(t.lock);
      if (type === 'knight') expect(g.hits.length > 0).toBe(!aside);
      else { expect(g.shots).toHaveLength(1); expect(g.shots[0]!.dir.angleTo(to) < 0.1).toBe(!aside); }
    }
  });
  test('a gargoyle sleeps like a statue and lands with a ring that a far player can still run from', () => {
    const g = makeGame('arkholm', 1, 0), e = ready(g.ctx.enemies.spawn('gargoyle', far(g, 20))), from = e.pos.clone();
    g.step(TUNE.gargoyle.nap * 0.5);
    expect(e.pos.distanceTo(from)).toBeLessThan(0.01);
    g.sim.damage(e, 1);
    g.player.pos.copy(pointAt(e.pos, e.fwd, 8, g.def.radius));
    let landed = false;
    g.step(12, () => { landed ||= e.state === 'land'; });
    expect(landed).toBe(true);
  });
  test('the rays of the king start with a gap at the player, turn, and can be outrun', () => {
    for (const phase of [1, 2] as const) {
      const g = makeGame('arkholm', 1, 0), R = g.def.radius, r = TUNE.boss_king.rays, k = ready(g.ctx.enemies.spawn('boss_king', far(g, 7)));
      for (let i = 0; i < 6000 && k.state !== 'rays'; i++) g.step(1 / 60);
      expect(k.state).toBe('rays');
      k.phase = phase;
      g.hits.length = 0;
      g.step(r.warn + 0.1);
      expect(g.hits).toHaveLength(0);
      // standing still does not work
      const spot = g.player.pos.clone();
      if (phase === 1) { g.step(r.time - 0.3); expect(g.hits.length).toBeGreaterThan(0); continue; }
      // running around him with the rays does, and a player is faster than they are at this distance
      expect(r.turn * 7).toBeLessThan(6);
      const d = directionTo(k.pos, spot);
      g.step(r.time2 - 0.3, () => { rotateTangent(d, k.pos, (k.side * r.turn) / 60); pointAt(k.pos, d, 7, R, g.player.pos); });
      expect(g.hits).toHaveLength(0);
    }
  });
  test('a sentinel is a statue until somebody comes close, hits it, or a while has passed', () => {
    for (const how of ['close', 'hit', 'wait'] as const) {
      const g = makeGame('ruinara', 1, 0), e = ready(g.ctx.enemies.spawn('sentinel', far(g, 20))), from = e.pos.clone();
      g.step(TUNE.sentinel.nap * 0.5);
      expect(e.pos.distanceTo(from)).toBeLessThan(1e-6);
      if (how === 'close') g.player.pos.copy(pointAt(e.pos, e.fwd, TUNE.sentinel.wake - 1, g.def.radius));
      if (how === 'hit') g.ctx.enemies.damage(e, 1);
      g.step(how === 'wait' ? TUNE.sentinel.nap * 0.5 + 2 : 2);
      expect(e.pos.distanceTo(from), how).toBeGreaterThan(0.5);
    }
  });
  test('a totem shoots one ring per head', () => {
    const g = makeGame('ruinara', 1, 0), e = ready(g.ctx.enemies.spawn('totem', far(g, 8))), t = TUNE.totem;
    e.cd = 0;
    g.step(t.windup + t.gap * t.heads + 0.5);
    expect(g.shots).toHaveLength(t.heads * t.shots);
    expect(new Set(g.shots.map((s) => s.height)).size).toBe(t.heads);
  });
  test('the titan cracks the ground towards the player, and next to a crack is safe', () => {
    for (const aside of [false, true]) {
      const g = makeGame('ruinara', 1, 0), c = TUNE.boss_titan.cracks, b = ready(g.ctx.enemies.spawn('boss_titan', far(g, 9)));
      g.step(0.1);
      b.state = 'cracks'; b.t = b.n = b.cd = 0;
      b.dir.copy(b.toPlayer);
      if (aside) g.player.pos.copy(pointAt(b.pos, rotateTangent(b.dir.clone(), b.pos, Math.PI / c.rays), 9, g.def.radius));
      const at = g.player.pos.clone();
      g.step(c.warn * 0.9);
      expect(g.hits).toHaveLength(0);
      g.step(c.warn * 0.1 + 0.1, () => g.player.pos.copy(at));
      expect(g.hits).toHaveLength(aside ? 0 : 1);
    }
  });
  test('freezeEnemies stops them', () => {
    const g = makeGame(), e = ready(g.ctx.enemies.spawn('grub', far(g, 15))), from = e.pos.clone();
    g.ctx.debug.freezeEnemies = true;
    g.step(2);
    expect(e.pos.distanceTo(from)).toBe(0);
  });
  test('floater beam is one arc, not a chain of pieces', () => {
    const g = makeGame('glacius', 1, 0), beams: number[] = [];
    g.ctx.vfx.beam = (from, to) => { beams.push(from.distanceTo(to)); };
    const f = ready(g.ctx.enemies.spawn('floater', far(g, 8)));
    f.cd = 0;
    g.step(8, () => { if (beams.length) f.cd = 99; });
    expect(beams).toHaveLength(1);
    expect(beams[0]!).toBeGreaterThan(TUNE.floater.length * 0.9);
  });
  test('below high quality only the main body parts cast shadows, live', () => {
    const g = makeGame('mossara');
    const part = (name: string, material: string) => ({ name, geometry: new SphereGeometry(), material: new MeshStandardMaterial({ name: material }), rest: new Matrix4() });
    g.ctx.assets.parts = () => [part('body', 'base'), part('body', 'glow'), part('leg_l', 'base')];
    const casters = () => g.ctx.scene.children.filter((o) => o.castShadow && (o as InstancedMesh).geometry.hasAttribute('iFlat')).length;
    g.ctx.events.emit('planet:loaded', { planet: 'mossara' });
    g.ctx.settings.set('quality', 'high');
    const high = casters();
    g.ctx.settings.set('quality', 'medium');
    // 5 types with one caster each, the boss with both solid parts
    expect(casters()).toBe(7);
    expect(high).toBe(18);
    g.ctx.settings.set('quality', 'high');
    expect(casters()).toBe(high);
  });
  test('enemies spawned while frozen still come out of the ground, but do nothing', () => {
    const g = makeGame();
    g.ctx.debug.freezeEnemies = true;
    const e = g.ctx.enemies.spawn('grub', far(g, 15)) as Actor, from = e.pos.clone();
    g.step(EMERGE_TIME + 0.1);
    expect(e.emerge).toBeLessThanOrEqual(0);
    expect(e.pos.distanceTo(from)).toBe(0);
  });
  test('hive charge: time to leave the lane after it locks, and the dash is back for the second rush', () => {
    for (const phase of [1, 2] as const) {
      const g = makeGame('mossara', 1, 0), b = ready(g.ctx.enemies.spawn('boss_hive', pointAt(g.player.pos, new Vector3(1, 0, 0), 12, g.def.radius)));
      b.phase = phase; b.state = 'charge'; b.lastAttack = 'charge';
      // the player circles, so the aim moves until it locks
      g.player.vel.set(0, 0, 5);
      const locks: number[] = [], rushes: number[] = [], before = b.dir.clone();
      let turned = 0, t = 0, rushing = false;
      g.step(phase === 2 ? 6 : 2.5, () => {
        t += 1 / 60;
        if (b.state !== 'charge') return;
        moveOnSphere(g.player.pos, g.player.vel, 1 / 60, g.def.radius, g.player.vel);
        if (b.wind > 0 && b.dir.angleTo(before) > 1e-4) turned = t;
        before.copy(b.dir);
        const now = b.strike === 1;
        if (now && !rushing) { locks.push(turned); rushes.push(t); }
        rushing = now;
      });
      expect(rushes).toHaveLength(phase);
      rushes.forEach((r, i) => expect(r - locks[i]!, `phase ${phase}`).toBeGreaterThan(0.42));
      // worst case: dashed at the very end of the first rush
      if (phase === 2) expect(locks[1]! - (rushes[0]! + TUNE.boss_hive.rush.length / TUNE.boss_hive.rush.speed / 1.2)).toBeGreaterThan(2.45);
    }
  });
  test('emerging takes a moment before the first move', () => {
    const g = makeGame('mossara', 1, 0), e = g.ctx.enemies.spawn('grub', far(g, 15)), from = e.pos.clone();
    g.step(EMERGE_TIME - 0.1);
    expect(e.pos.distanceTo(from)).toBeLessThan(1e-6);
  });
});

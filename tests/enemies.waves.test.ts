import { describe, expect, test } from 'vitest';
import { PLANETS } from '../src/core/planets';
import { PLANET_IDS } from '../src/core/types';
import { Rng } from '../src/core/rng';
import { surfaceDistance } from '../src/core/sphere';
import type { PlanetId } from '../src/core/types';
import { DEFS, WAVES, budgetFor, crowdFor, swarmFor } from '../src/enemies/data';
import { planWave } from '../src/enemies/waves';
import { makeGame } from './enemies.helpers';

describe('wave plan', () => {
  test('spends the budget plus the swarm, opens the roster step by step', () => {
    for (const id of PLANET_IDS) for (let seed = 0; seed < 20; seed++) {
      const p = PLANETS[id];
      for (let w = 1; w <= p.waves; w++) {
        const orders = planWave({ rng: new Rng(seed) }, p, w, p.waves).flat(), budget = budgetFor(id, w, p.waves), swarm = swarmFor(id, w, p.waves);
        const cost = orders.reduce((s, o) => s + DEFS[o.type].cost * (o.elite ? 2 : 1), 0);
        expect(cost).toBeGreaterThanOrEqual(budget - 2 + swarm);
        // an elite may overshoot by its own price once
        expect(cost).toBeLessThanOrEqual(budget + 7 + swarm * 2);
        for (const o of orders) expect(['grub', ...p.roster]).toContain(o.type);
        if (w === 1) expect(new Set(orders.map((o) => o.type).filter((t) => t !== 'grub')).size).toBeLessThanOrEqual(2);
        if (w === p.waves - 1) expect(orders.some((o) => o.type === p.roster.at(-1))).toBe(true);
      }
    }
  });
});

describe('wave run', () => {
  test('spawns in groups at a fair distance and clears exactly once', () => {
    const g = makeGame('mossara', 3), R = g.def.radius;
    let cleared = 0, spawned = 0, most = 0;
    g.ctx.events.on('wave:cleared', () => cleared++);
    g.ctx.events.on('enemy:spawned', ({ enemy }) => {
      spawned++;
      const d = surfaceDistance(enemy.pos, g.player.pos, R);
      expect(d).toBeGreaterThanOrEqual(WAVES.minDist - 0.01);
      expect(d).toBeLessThanOrEqual(WAVES.maxDist + 0.01);
      for (const o of g.ctx.world.obstacles) expect(surfaceDistance(o.pos, enemy.pos, R)).toBeGreaterThan(o.radius + enemy.radius * 0.9);
    });
    g.ctx.waves.start(2);
    const size = g.ctx.waves.size;
    expect(g.ctx.waves.remaining).toBe(size);
    g.step(1.5);
    expect(spawned).toBeLessThan(size);
    let t = 0;
    g.step(60, () => {
      most = Math.max(most, g.ctx.enemies.list.length);
      expect(g.ctx.waves.remaining).toBeLessThanOrEqual(size);
      const e = g.ctx.enemies.list.find((x) => x.alive);
      if (e && ++t % 40 === 0) g.ctx.enemies.damage(e, 1e4);
    });
    expect(spawned).toBe(size);
    expect(cleared).toBe(1);
    expect(g.ctx.waves.remaining).toBe(0);
  });
  test('groups overlap: the crowd is refilled before it is gone, and later planets hold more', () => {
    const average = (id: PlanetId, wave: number) => {
      const g = makeGame(id, 4);
      g.ctx.waves.start(wave);
      let t = 0, sum = 0, n = 0;
      // about 2.5 kills per second, until the queue is empty
      g.step(60, () => {
        const alive = g.ctx.enemies.list.filter((e) => e.alive);
        if (g.ctx.waves.remaining === alive.length) return;
        if (++t % 24 === 0 && alive[0]) g.sim.damage(alive[0], 1e5);
        if (t > 480) { sum += alive.length; n++; }
      });
      expect(n).toBeGreaterThan(300);
      return sum / n;
    };
    const [m, c, i] = [average('mossara', 5), average('cindral', 6), average('glacius', 7)];
    expect(m).toBeGreaterThan(crowdFor('mossara', 5) * 0.6);
    expect(c).toBeGreaterThan(m);
    expect(i).toBeGreaterThan(c);
  });
  test('a passive player is not buried: late groups stop at the overflow limit', () => {
    const g = makeGame('cindral', 4);
    g.ctx.waves.start(6);
    let most = 0;
    g.step(90, () => { most = Math.max(most, g.ctx.enemies.list.length); });
    expect(most).toBeLessThanOrEqual(crowdFor('cindral', 6) * (WAVES.overflow + WAVES.groupShare) + 1);
  });
  test('adds raise size, so size - remaining is the number of kills', () => {
    const g = makeGame('mossara', 5);
    let kills = 0;
    g.ctx.events.on('enemy:killed', () => kills++);
    g.ctx.waves.start(1);
    g.step(2);
    const before = g.ctx.waves.size;
    g.ctx.enemies.spawn('broodmother');
    expect(g.ctx.waves.size).toBe(before + 1);
    g.step(20, () => { expect(g.ctx.waves.size - g.ctx.waves.remaining).toBe(kills); });
    expect(g.ctx.waves.size).toBeGreaterThan(before + 1);
  });
  test('no more than the cap are alive at once', () => {
    const g = makeGame('glacius', 8);
    g.ctx.waves.start(7);
    let most = 0;
    g.step(90, () => { most = Math.max(most, g.ctx.enemies.list.length); });
    expect(most).toBeLessThanOrEqual(WAVES.addsAlive);
  });
  test('leftovers hunt the player some time after the last spawn', () => {
    const g = makeGame('mossara', 5, 0);
    g.ctx.waves.start(4);
    g.step(75);
    expect(g.sim.hunt).toBe(true);
    for (const e of g.ctx.enemies.list) expect(surfaceDistance(e.pos, g.player.pos, g.def.radius)).toBeLessThan(11);
  });
  test('the boss takes everybody with it', () => {
    const g = makeGame('mossara', 6);
    let cleared = 0;
    g.ctx.events.on('wave:cleared', () => cleared++);
    g.ctx.waves.start(g.def.waves);
    expect(g.ctx.waves.boss).toBeNull();
    g.step(20);
    const boss = g.ctx.waves.boss!;
    expect(boss.type).toBe('boss_hive');
    expect(g.ctx.enemies.list.length).toBeGreaterThan(1);
    g.ctx.enemies.damage(boss, 1e6);
    expect(g.ctx.enemies.list.some((e) => e.alive)).toBe(false);
    g.step(1);
    expect(cleared).toBe(1);
    expect(g.ctx.waves.boss).toBeNull();
    expect(g.ctx.waves.remaining).toBe(0);
  });
  test('noSpawns idles, continues when it is switched off, and skip still ends the wave', () => {
    const g = makeGame();
    let cleared = 0;
    g.ctx.events.on('wave:cleared', () => cleared++);
    g.ctx.debug.noSpawns = true;
    g.ctx.waves.start(1);
    g.step(20);
    expect(g.ctx.enemies.list).toHaveLength(0);
    expect(cleared).toBe(0);
    g.ctx.debug.noSpawns = false;
    g.step(3);
    expect(g.ctx.enemies.list.length).toBeGreaterThan(0);
    g.ctx.debug.noSpawns = true;
    g.ctx.waves.skip();
    g.step(1);
    expect(cleared).toBe(1);
  });
  test('every planet can be finished with killAll', () => {
    for (const id of PLANET_IDS) {
      const g = makeGame(id, 21);
      const cleared: number[] = [];
      g.ctx.events.on('wave:cleared', ({ wave }) => cleared.push(wave));
      for (let w = 1; w <= g.def.waves; w++) {
        g.ctx.waves.start(w);
        let guard = 0;
        while (cleared.length < w && guard++ < 200) { g.step(1); g.ctx.enemies.killAll(); }
        g.step(1);
      }
      expect(cleared).toEqual(Array.from({ length: g.def.waves }, (_, i) => i + 1));
    }
  });
});

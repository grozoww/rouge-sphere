import { Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { surfaceDistance } from '../src/core/sphere';
import type { ShotSpec } from '../src/combat/state';
import type { ProjectileSpec } from '../src/core/types';
import { ahead, fakeCtx, R } from './combat.fake';

const bolt = (over: Partial<ShotSpec> = {}): ProjectileSpec => ({ team: 'player', pos: new Vector3(0, R, 0), dir: ahead, speed: 30, damage: 10, range: 25, ...over });

describe('projectiles', () => {
  test('stop at the first enemy without pierce', () => {
    const f = fakeCtx(), a = f.enemy(5), b = f.enemy(9);
    f.ctx.projectiles.spawn(bolt());
    f.run(1);
    expect([a.hp, b.hp]).toEqual([990, 1000]);
    expect(f.ctx.projectiles.count).toBe(0);
  });
  test('pierce hits each enemy once, in order, then stops', () => {
    const f = fakeCtx(), far = f.enemy(12), near = f.enemy(4), mid = f.enemy(8), last = f.enemy(16);
    f.ctx.projectiles.spawn(bolt({ pierce: 2 }));
    f.run(1);
    expect(f.hits.map((h) => h.enemy)).toEqual([near, mid, far]);
    expect(last.hp).toBe(1000);
  });
  test('two enemies inside one simulation step are both seen, nearest first', () => {
    const f = fakeCtx(), b = f.enemy(4.6), a = f.enemy(4);
    f.ctx.projectiles.spawn(bolt({ speed: 60 }));
    f.run(0.5, 1 / 20);
    expect(f.hits.map((h) => h.enemy)).toEqual([a]);
    expect(b.hp).toBe(1000);
  });
  test('hits an enemy that touches the player, but not one behind', () => {
    const f = fakeCtx(), front = f.enemy(0.6), back = f.enemy(-1.1);
    f.ctx.projectiles.spawn(bolt());
    f.run(0.2);
    expect(front.hp).toBe(990);
    expect(back.hp).toBe(1000);
  });
  test('is blocked by an obstacle', () => {
    const f = fakeCtx(), e = f.enemy(10);
    f.obstacles.push({ pos: f.point(5), radius: 0.7 });
    f.ctx.projectiles.spawn(bolt({ pierce: 5 }));
    f.run(1);
    expect(e.hp).toBe(1000);
    expect(f.ctx.projectiles.count).toBe(0);
  });
  test('range is measured along the curve', () => {
    const f = fakeCtx(), inside = f.enemy(19), outside = f.enemy(23);
    f.ctx.projectiles.spawn(bolt({ range: 20, pierce: 9 }));
    f.run(2);
    expect(inside.hp).toBe(990);
    expect(outside.hp).toBe(1000);
  });
  test('homing bends toward a target that a straight shot misses', () => {
    const straight = fakeCtx(), seeker = fakeCtx();
    const a = straight.enemy(10, 4), b = seeker.enemy(10, 4);
    straight.ctx.projectiles.spawn(bolt());
    seeker.ctx.projectiles.spawn(bolt({ homing: 4 }));
    straight.run(1); seeker.run(1);
    expect(a.hp).toBe(1000);
    expect(b.hp).toBe(990);
  });
  test('homing works when the target is exactly behind', () => {
    const f = fakeCtx(), e = f.enemy(-8);
    f.ctx.projectiles.spawn(bolt({ homing: 8, speed: 15, range: 60 }));
    f.run(3);
    expect(e.hp).toBe(990);
  });
  test('an explosion damages everything in the circle once, with full damage', () => {
    const f = fakeCtx(), a = f.enemy(6), b = f.enemy(6, 2), c = f.enemy(6, 6);
    f.ctx.projectiles.spawn(bolt({ explode: 2.8 }));
    f.run(1);
    expect([a.hp, b.hp, c.hp]).toEqual([990, 990, 1000]);
  });
  test('explodes at the end of its range', () => {
    const f = fakeCtx(), e = f.enemy(12);
    f.ctx.projectiles.spawn(bolt({ range: 10, explode: 2.5 }));
    f.run(1);
    expect(e.hp).toBe(990);
  });
  test('a lob flies over enemies and cover and hits where it lands', () => {
    const f = fakeCtx(), under = f.enemy(5), target = f.enemy(10);
    f.obstacles.push({ pos: f.point(7), radius: 0.7 });
    f.ctx.projectiles.spawn(bolt({ range: 10, arc: 4, explode: 2 }));
    f.run(1);
    expect(under.hp).toBe(1000);
    expect(target.hp).toBe(990);
  });
  test('the disc cuts on the way out and again on the way back, then is gone', () => {
    const f = fakeCtx(), a = f.enemy(4), b = f.enemy(8);
    f.ctx.projectiles.spawn(bolt({ returns: true, pierce: Infinity, range: 12, look: 'disc' }));
    f.run(0.45);
    expect(f.hits.map((h) => h.enemy)).toEqual([a, b]);
    f.run(2);
    expect(f.hits.map((h) => h.enemy)).toEqual([a, b, b, a]);
    expect(f.ctx.projectiles.count).toBe(0);
  });
  test('the disc turns back at an obstacle and reaches a player who moved', () => {
    const f = fakeCtx(), behind = f.enemy(8);
    f.obstacles.push({ pos: f.point(6), radius: 0.7 });
    f.ctx.projectiles.spawn(bolt({ returns: true, pierce: Infinity, range: 12 }));
    f.move.set(1, 0);
    f.run(3);
    expect(behind.hp).toBe(1000);
    expect(f.ctx.projectiles.count).toBe(0);
  });
  test('enemy shots hurt the player, apply armor and status, and pass through a dash', () => {
    const f = fakeCtx(), p = f.ctx.player;
    const shoot = (over: Partial<ProjectileSpec> = {}) => f.ctx.projectiles.spawn({ team: 'enemy', pos: f.point(4), dir: new Vector3(0, 0, 1), speed: 20, damage: 10, range: 12, ...over });
    shoot();
    f.run(0.5);
    expect(p.hp).toBeCloseTo(90);
    f.run(1);
    shoot({ status: 'burn' });
    f.run(0.5);
    const after = p.hp;
    f.run(3);
    expect(p.hp).toBeLessThan(after - 5);
    f.run(3);
    const before = p.hp;
    f.ctx.projectiles.spawn({ team: 'enemy', pos: p.pos, dir: ahead, speed: 0.1, damage: 10, range: 0.005 });
    f.pressed.add('Space');
    f.run(1 / 60);
    expect(p.hp).toBe(before);
  });
  test('the pool is capped and reset clears it', () => {
    const f = fakeCtx();
    for (let i = 0; i < 2000; i++) f.ctx.projectiles.spawn(bolt());
    expect(f.ctx.projectiles.count).toBe(1024);
    f.ctx.projectiles.reset!();
    expect(f.ctx.projectiles.count).toBe(0);
  });
});

describe('player', () => {
  test('reaches full speed fast and dashes about 4.6 m', () => {
    const f = fakeCtx(), p = f.ctx.player, start = p.pos.clone();
    f.move.set(0, 1);
    f.run(0.1);
    expect(p.vel.length()).toBeCloseTo(7.5, 1);
    f.move.set(0, 0);
    f.run(1);
    start.copy(p.pos);
    f.pressed.add('Space');
    f.run(0.17);
    expect(p.dashCooldownFrac).toBeGreaterThan(0.9);
    f.run(0.5);
    const d = surfaceDistance(start, p.pos, R);
    expect(d).toBeGreaterThan(4);
    expect(d).toBeLessThan(6);
  });
  test('a half-pushed stick walks at half speed and still sets the dash direction', () => {
    const f = fakeCtx(), p = f.ctx.player;
    f.move.set(0.5, 0);
    f.run(0.5);
    expect(p.vel.length()).toBeCloseTo(3.75, 1);
    f.move.set(-0.05, 0);
    f.pressed.add('Space');
    f.run(1 / 60);
    expect(p.vel.length()).toBeGreaterThan(20);
    expect(p.vel.x).toBeLessThan(-20);
  });
  test('auto-aim picks the nearest enemy, a pushed aim stick wins', () => {
    const f = fakeCtx(), p = f.ctx.player;
    f.enemy(0.01, 6);
    f.ctx.settings.values.autoAim = true;
    f.run(1 / 60);
    expect(p.aim.x).toBeGreaterThan(0.95);
    f.ctx.input.aimStick.set(0, 1);
    f.run(1 / 60);
    expect(p.aim.z).toBeLessThan(-0.95);
  });
  test('i-frames after a hit, armor, god mode', () => {
    const f = fakeCtx(), p = f.ctx.player;
    p.takeDamage(10); p.takeDamage(10);
    expect(p.hp).toBe(90);
    f.run(0.5);
    f.ctx.loot.giveUpgrade('plating');
    p.takeDamage(10);
    expect(p.hp).toBeCloseTo(80.6);
    f.run(0.5);
    f.ctx.debug.godMode = true;
    p.takeDamage(500);
    expect(p.hp).toBeCloseTo(80.6);
  });
  test('hazards tick, but not during a dash', () => {
    const f = fakeCtx(), p = f.ctx.player;
    f.setHazard(true);
    f.pressed.add('Space');
    f.run(0.15);
    expect(p.hp).toBe(100);
    f.run(1);
    expect(p.hp).toBe(90);
  });
  test('dies once', () => {
    const f = fakeCtx();
    let died = 0;
    f.ctx.events.on('player:died', () => died++);
    f.ctx.player.takeDamage(1000); f.ctx.player.takeDamage(1000);
    expect([died, f.ctx.player.hp, f.ctx.player.alive]).toEqual([1, 0, false]);
  });
});

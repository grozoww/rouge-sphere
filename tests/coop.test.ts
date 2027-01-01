import { PerspectiveCamera, Vector2, Vector3 } from 'three';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { COOP, nearestSeat, reviveAll, updateHelp } from '../src/core/coop';
import { EventBus, SeatBus } from '../src/core/events';
import { PAD, SeatInput, type Input } from '../src/core/input';
import { Party } from '../src/core/party';
import { Seats, splitScreen } from '../src/core/seats';
import { surfaceDistance } from '../src/core/sphere';
import type { Ctx } from '../src/core/types';
import { bossHpShare } from './coop.helpers';
import { R, fakeCtx } from './combat.fake';
import { makeGame } from './enemies.helpers';

describe('screen', () => {
  test('one full picture, two halves, quarters; nothing overlaps or leaves the screen', () => {
    expect(splitScreen(1, 1280, 720)).toEqual([{ x: 0, y: 0, w: 1280, h: 720 }]);
    for (const [w, h] of [[1920, 1080], [800, 1200]] as const) for (const n of [2, 3, 4]) {
      const rects = splitScreen(n, w, h);
      expect(rects).toHaveLength(n);
      for (const [i, a] of rects.entries()) {
        expect(a.x + a.w).toBeLessThanOrEqual(w);
        expect(a.y + a.h).toBeLessThanOrEqual(h);
        for (const b of rects.slice(i + 1)) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
      }
    }
    expect(splitScreen(2, 1920, 1080)[1]!.y).toBe(0);
    expect(splitScreen(2, 800, 1200)[1]!.x).toBe(0);
  });
});

describe('lobby', () => {
  test('two to four gamepads', () => {
    const p = new Party();
    expect(p.join(3)).toBeNull();
    expect(p.ready).toBe(false);
    for (const d of [0, 1, 2]) expect(p.join(d)).toBeNull();
    expect(p.join(0)).toBeNull();
    expect(p.devices).toEqual([3, 0, 1, 2]);
    expect(p.join(4)).toBe('full');
    p.leave(0);
    expect(p.devices).toEqual([3, 1, 2]);
  });
  test('the keyboard only plays in a game for two', () => {
    const p = new Party();
    p.join('keyboard'); p.join(0);
    expect(p.ready).toBe(true);
    expect(p.join(1)).toBe('keyboardOut');
    p.leave('keyboard');
    expect(p.join(1)).toBeNull();
    expect(p.join('keyboard')).toBe('keyboardForTwo');
  });
});

describe('gamepads', () => {
  const pad = (index: number) => ({ index, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) });
  const view = { x: 0, y: 0, w: 1, h: 1 };
  afterEach(() => vi.unstubAllGlobals());

  test('every player hears only their own pad', () => {
    const pads = [0, 1, 2, 3].map(pad);
    vi.stubGlobal('navigator', { getGamepads: () => pads });
    const seats = pads.map((p) => new SeatInput({} as Input, p.index, view)), all = new Set([0, 1, 2, 3]);
    pads[2]!.buttons[PAD.A] = { pressed: true, value: 1 };
    pads[1]!.axes = [1, 0, 0, -1];
    for (const s of seats) s.poll(all);
    expect(seats.map((s) => s.justPressed('Space'))).toEqual([false, false, true, false]);
    expect(seats.map((s) => s.padStick.x)).toEqual([0, 1, 0, 0]);
    expect(seats[1]!.aimStick.y).toBeCloseTo(1);
    for (const s of seats) s.poll(all);
    expect(seats[2]!.justPressed('Space')).toBe(false);
  });
  test('shoulder buttons and the d-pad go through the weapons one by one', () => {
    const p = pad(0), f = fakeCtx(), w = f.ctx.weapons;
    vi.stubGlobal('navigator', { getGamepads: () => [p] });
    w.give('pulse'); w.give('rail'); w.setActive(0);
    const seat = new SeatInput({} as Input, 0, view);
    const turn = (b: number) => [1, 2, 3].map(() => {
      // held for two frames: one press is one step
      for (const pressed of [true, true, false]) {
        p.buttons[b] = { pressed, value: +pressed };
        seat.poll(new Set([0]));
        f.input.wheel = seat.wheel;
        f.run(1 / 60);
      }
      return w.active;
    });
    for (const b of [PAD.RB, PAD.RIGHT]) expect(turn(b)).toEqual([1, 2, 0]);
    for (const b of [PAD.LB, PAD.LEFT]) expect(turn(b)).toEqual([2, 1, 0]);
  });
  test('a free pad takes over a lost seat, the pad of a teammate does not', () => {
    const pads = [pad(0), pad(1), pad(2)];
    vi.stubGlobal('navigator', { getGamepads: () => pads });
    const seat = new SeatInput({} as Input, 1, view), taken = new Set([0]);
    seat.poll(taken);
    pads[1]!.connected = false;
    pads[0]!.buttons[PAD.A] = { pressed: true, value: 1 };
    seat.poll(taken);
    expect(seat.lost).toBe(true);
    pads[2]!.buttons[PAD.A] = { pressed: true, value: 1 };
    seat.poll(taken);
    expect([seat.lost, seat.device]).toEqual([false, 2]);
    // the press that takes the seat is not a dash or a click
    expect(seat.padPressed(PAD.A)).toBe(false);
  });
  test('the button that started the run does nothing in it, and a menu that lets go does not press again', () => {
    const p = pad(0);
    vi.stubGlobal('navigator', { getGamepads: () => [p] });
    p.buttons[PAD.MENU] = { pressed: true, value: 1 };
    const seat = new SeatInput({} as Input, 0, view);
    seat.poll(new Set([0]));
    expect([seat.padHeld(PAD.MENU), seat.padPressed(PAD.MENU)]).toEqual([true, false]);
    seat.release();
    seat.poll(new Set([0]));
    expect(seat.padPressed(PAD.MENU)).toBe(false);
  });
  test('a pad that comes back goes to its own player, also when another one looks for a pad', () => {
    const pads = [pad(0), pad(1), pad(2)];
    vi.stubGlobal('navigator', { getGamepads: () => pads });
    const system = () => ({ object: { visible: true }, reset() {} });
    const main = { events: new EventBus(), camera: new PerspectiveCamera(), rig: {} } as unknown as Ctx;
    const seats = new Seats(main, {} as Input, (c) => Object.assign(c, { player: system(), weapons: system(), loot: system() })), devices = () => seats.active.map((s) => [s.lost, s.pad!.device]);
    seats.setup([0, 1]);
    for (const p of pads) p.connected = false;
    seats.poll();
    expect([devices(), seats.abandoned]).toEqual([[[true, 0], [true, 1]], true]);
    pads[1]!.connected = true;
    pads[1]!.buttons[PAD.A] = { pressed: true, value: 1 };
    seats.poll();
    expect(devices()).toEqual([[true, 0], [false, 1]]);
    seats.active[0]!.away = true;
    expect(seats.abandoned).toBe(false);
    pads[2]!.connected = true;
    pads[2]!.buttons[PAD.A] = { pressed: true, value: 1 };
    seats.poll();
    expect([devices(), seats.active[0]!.away]).toEqual([[[false, 2], [false, 1]], false]);
  });
});

test('events of a player reach their own listeners and the shared ones', () => {
  const bus = new EventBus(), heard: string[] = [];
  let playing = true;
  const [a, b] = [0, 1].map((i) => new SeatBus(bus, i, () => playing)) as [SeatBus, SeatBus];
  bus.on('player:hit', (e) => heard.push(`all ${e.seat}`));
  a.on('player:hit', () => heard.push('a'));
  b.on('player:hit', () => heard.push('b'));
  b.on('wave:cleared', () => heard.push('b wave'));
  b.emit('player:hit', { amount: 1 });
  bus.emit('wave:cleared', { wave: 1, total: 2 });
  expect(heard.sort()).toEqual(['all 1', 'b', 'b wave']);
  heard.length = 0;
  playing = false;
  bus.emit('wave:cleared', { wave: 1, total: 2 });
  expect(heard).toEqual([]);
});

describe('down and up again', () => {
  function team(n = 3) {
    const f = fakeCtx(1, n), c = f.ctx.seats.map((s) => s.ctx);
    c.forEach((x, i) => x.player.pos.copy(f.point(0, i * 10)));
    return { f, c, p: c.map((x) => x.player) };
  }
  test('a downed player does nothing, takes nothing and is not hunted', () => {
    const { f, c, p } = team();
    p[1]!.takeDamage(1000);
    expect(p.map((x) => x.alive)).toEqual([true, false, true]);
    (c[1]!.input as { fire: boolean }).fire = true;
    let shots = 0;
    f.ctx.events.on('weapon:fired', () => shots++);
    f.run(1);
    p[1]!.takeDamage(50);
    expect([shots, p[1]!.hp, f.ctx.seats[1]!.run.downs]).toEqual([0, 0, 0]);
    expect(nearestSeat(f.ctx, p[1]!.pos).index).not.toBe(1);
  });
  test('a teammate next to them helps, two are twice as fast, leaving loses it slowly', () => {
    const { f, p } = team();
    p[1]!.takeDamage(1000);
    updateHelp(f.ctx, 1);
    expect(p[1]!.help).toBe(0);
    p[0]!.pos.copy(p[1]!.pos);
    updateHelp(f.ctx, COOP.helpTime / 4);
    expect(p[1]!.help).toBeCloseTo(0.25);
    p[2]!.pos.copy(p[1]!.pos);
    updateHelp(f.ctx, COOP.helpTime / 4);
    expect(p[1]!.help).toBeCloseTo(0.75);
    updateHelp(f.ctx, COOP.helpTime / 4);
    expect([p[1]!.alive, p[1]!.hp, p[1]!.invulnerable, f.ctx.seats[0]!.run.revives]).toEqual([true, 100 * COOP.helpHp, true, 1]);
  });
  test('what comes with the last hit does not wait for them to get up', () => {
    const { f, p } = team(), shot = { team: 'enemy' as const, range: 30, dir: new Vector3(0, 0, -1), speed: 20, damage: 1000, radius: 0.2, color: '#f00', status: 'poison' as const };
    p[0]!.pos.copy(f.point(5));
    f.ctx.projectiles.spawn({ ...shot, pos: f.point(1) });
    f.run(1);
    p[0]!.slow(0.4, 60);
    expect(p[0]!.alive).toBe(false);
    p[0]!.revive(1);
    f.run(4);
    expect(p[0]!.hp).toBe(100);
    (f.ctx.seats[0]!.ctx.input as { move: unknown }).move = (o: Vector2) => o.set(0, 1);
    f.run(1);
    expect(p[0]!.vel.length()).toBeCloseTo(p[0]!.stats.moveSpeed, 1);
  });
  test('the end of the wave gets everybody up', () => {
    const { f, p } = team();
    p[0]!.takeDamage(1000); p[2]!.takeDamage(1000);
    reviveAll(f.ctx);
    expect(p.map((x) => x.hp)).toEqual([50, 100, 50]);
  });
});

describe('fighting together', () => {
  test('shots hit with the stats of the player who fired, kill effects are theirs alone', () => {
    const f = fakeCtx(3, 2), [a, b] = f.ctx.seats.map((s) => s.ctx) as [typeof f.ctx, typeof f.ctx];
    b.loot.giveUpgrade('overcharge');
    b.player.stats.damage = 3;
    a.player.stats.critChance = b.player.stats.critChance = 0;
    const e = f.enemy(4, 0, 1e6);
    (b.input as { fire: boolean }).fire = true;
    f.run(1);
    expect(f.hits.length).toBeGreaterThan(2);
    expect(new Set(f.hits.map((h) => h.opts.by))).toEqual(new Set([1]));
    const strong = f.hits[0]!.amount;
    f.hits.length = 0;
    (b.input as { fire: boolean }).fire = false;
    f.run(1);
    f.hits.length = 0;
    (a.input as { fire: boolean }).fire = true;
    f.run(1);
    expect(strong / f.hits[0]!.amount).toBeCloseTo(3);
    expect(f.hits.every((h) => h.opts.by === 0)).toBe(true);
    expect(e.alive).toBe(true);
  });
  test('an enemy that nobody killed feeds nobody in a team', () => {
    for (const [players, faster] of [[1, true], [2, false]] as const) {
      const f = fakeCtx(1, players), { player, loot } = f.ctx.seats[0]!.ctx, { ctx } = f;
      loot.giveUpgrade('streak');
      for (let i = 0; i < 5; i++) ctx.events.emit('enemy:killed', { enemy: f.enemy(20) });
      (ctx.seats[0]!.ctx.input as { move: unknown }).move = (o: Vector2) => o.set(0, 1);
      f.run(1);
      expect(player.vel.length() > player.stats.moveSpeed * 1.02).toBe(faster);
    }
  });
  test('an enemy blast hurts everybody in it, a shot only the first in its way', () => {
    const f = fakeCtx(1, 3), p = f.ctx.seats.map((s) => s.ctx.player);
    p[0]!.pos.copy(f.point(5)); p[1]!.pos.copy(f.point(6)); p[2]!.pos.copy(f.point(20));
    const shot = { team: 'enemy' as const, range: 30, pos: f.point(1), dir: new Vector3(0, 0, -1), speed: 20, damage: 10, radius: 0.2, color: '#f00' };
    f.ctx.projectiles.spawn({ ...shot });
    f.run(1);
    expect(p.map((x) => x.hp)).toEqual([90, 100, 100]);
    f.run(1);
    f.ctx.projectiles.spawn({ ...shot, pos: f.point(1), dir: new Vector3(0, 0, -1), explode: 3 });
    f.run(1);
    expect(p.map((x) => x.hp)).toEqual([80, 90, 100]);
  });
  test('scrap and chests count for everybody, health for the one who takes it', () => {
    const f = fakeCtx(1, 2), [a, b] = f.ctx.seats.map((s) => s.ctx) as [typeof f.ctx, typeof f.ctx], found = [0, 0];
    b.player.pos.copy(f.point(25));
    a.player.hp = b.player.hp = 40;
    [a, b].forEach((c, i) => c.events.on('gear:found', () => { found[i]!++; }));
    f.ctx.drops.drop('scrap', f.point(1), 8);
    f.ctx.drops.drop('health', f.point(1), 16);
    f.run(2);
    expect([a.loot.scrap, b.loot.scrap]).toEqual([8, 8]);
    expect([a.player.hp, b.player.hp]).toEqual([56, 40]);
    f.ctx.drops.drop('chest', f.point(1), 3);
    f.run(2);
    expect(found).toEqual([1, 1]);
  });
});

describe('enemies against a team', () => {
  test('they hunt whoever is near and turn to the others when that one is down', () => {
    const g = makeGame('mossara', 1, 0, 2), [a, b] = g.players as [(typeof g.players)[0], (typeof g.players)[0]];
    b.pos.set(g.def.radius, 0, 0);
    const near = g.ctx.enemies.spawn('grub', new Vector3(g.def.radius, 6, 0).setLength(g.def.radius))!;
    g.step(2);
    expect(surfaceDistance(near.pos, b.pos, g.def.radius)).toBeLessThan(4);
    b.alive = false;
    g.hits.length = 0;
    const before = surfaceDistance(near.pos, a.pos, g.def.radius);
    g.step(3);
    expect(surfaceDistance(near.pos, a.pos, g.def.radius)).toBeLessThan(before - 4);
    expect(g.hits.filter((h) => h.seat === 1)).toEqual([]);
  });
  test('nobody spawns on top of any player', () => {
    const g = makeGame('mossara', 4, 30, 4);
    g.players.forEach((p, i) => p.pos.set(Math.cos(i * 1.57), 0.2, Math.sin(i * 1.57)).setLength(g.def.radius));
    for (let i = 0; i < 60; i++) {
      const e = g.ctx.enemies.spawn('grub')!;
      for (const p of g.players) expect(surfaceDistance(e.pos, p.pos, g.def.radius)).toBeGreaterThan(5);
    }
  });
  test('more players, more enemies with more health', () => {
    const size = (n: number) => { const g = makeGame('mossara', 2, 0, n); g.ctx.waves.start(2); return g.ctx.waves.size; };
    expect(size(4)).toBeGreaterThan(size(2));
    expect(size(2)).toBeGreaterThan(size(1));
    expect(bossHpShare(4)).toBeCloseTo(1 + 0.75 * 3);
  });
});

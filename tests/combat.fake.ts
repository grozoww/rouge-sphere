import { Scene, Vector2, Vector3 } from 'three';
import { createDrops, createLoot, createPlayer, createProjectiles, createWeapons } from '../src/combat';
import { Assets } from '../src/core/assets';
import type { InputMode } from '../src/core/input';
import { EventBus, SeatBus } from '../src/core/events';
import { PLANETS } from '../src/core/planets';
import { Rng } from '../src/core/rng';
import { DEFAULT_SETTINGS } from '../src/core/settings';
import { pointAt, surfaceDistance } from '../src/core/sphere';
import type { Ctx, DamageOpts, Enemy, EnemyId, Obstacle } from '../src/core/types';

export type Dummy = { -readonly [K in keyof Enemy]: Enemy[K] };
export interface Hit { enemy: Dummy; amount: number; opts: DamageOpts }
export const R = PLANETS.mossara.radius;

/** The four real combat systems on a bare planet with motionless enemies. The player stands at the pole and aims at `ahead`. */
export function fakeCtx(seed = 1, players = 1) {
  const list: Dummy[] = [], hits: Hit[] = [], obstacles: Obstacle[] = [], pressed = new Set<string>();
  const events = new EventBus(), rng = new Rng(seed), noop = () => {};
  const move = new Vector2();
  let hazard = false;
  const ctx = {
    scene: new Scene(), events, rng, assets: new Assets(), time: 0,
    settings: { values: { ...DEFAULT_SETTINGS } },
    debug: { godMode: false, noCooldowns: false, timeScale: 1 },
    rig: { forward: new Vector3(0, 0, -1), right: new Vector3(1, 0, 0), shake: noop },
    input: { fire: false, wheel: 0, mode: 'mouse', aimStick: new Vector2(), aimPoint: new Vector3(0, 0, -R), justPressed: (c: string) => pressed.has(c), move: (o: Vector2) => o.copy(move) },
    vfx: { burst: noop, explosion: noop, telegraph: noop, beam: noop, ring: noop, muzzle: noop },
    game: { state: 'playing' },
    world: { planet: PLANETS.mossara, radius: R, obstacles, around: () => obstacles, rooms: [], ways: null, collide: () => false, isHazard: () => hazard },
    enemies: {
      list,
      damage(enemy: Enemy, amount: number, opts: DamageOpts = {}) {
        const e = enemy as Dummy, dealt = Math.min(e.hp, amount);
        if (!e.alive) return 0;
        hits.push({ enemy: e, amount, opts: { ...opts } });
        e.hp -= dealt;
        if (e.hp <= 0) { e.alive = false; events.emit('enemy:killed', { enemy: e, by: opts.by }); }
        return dealt;
      },
      query(pos: Vector3, r: number, out: Enemy[] = []) {
        out.length = 0;
        for (const e of list) if (e.alive && e.targetable && surfaceDistance(e.pos, pos, R) < r + e.radius) out.push(e);
        return out;
      },
      nearest(pos: Vector3, max: number, exclude?: ReadonlySet<Enemy>) {
        let best: Enemy | null = null;
        for (const e of list) { const d = surfaceDistance(e.pos, pos, R); if (e.alive && e.targetable && d < max && !exclude?.has(e)) { best = e; max = d; } }
        return best;
      },
    },
  } as unknown as Ctx;
  // a solo player lives on the main ctx, a team on derived ones, like in core/seats.ts
  const seats = Array.from({ length: players }, (_, index) => {
    const own = players === 1 ? ctx : Object.assign(Object.create(ctx) as Ctx, {
      events: new SeatBus(events, index, () => true),
      input: { ...ctx.input, aimStick: new Vector2(), aimPoint: new Vector3(0, 0, -R), justPressed: () => false, move: (o: Vector2) => o.set(0, 0) },
      rig: { ...ctx.rig },
    });
    return (own.seat = { index, ctx: own, color: '#ffffff', view: { x: 0, y: 0, w: 1, h: 1 }, run: { kills: 0, damageDealt: 0, damageTaken: 0, downs: 0, revives: 0 }, lost: false, away: false });
  });
  ctx.seats = seats;
  ctx.projectiles = createProjectiles(ctx);
  for (const { ctx: c } of seats) { c.weapons = createWeapons(c); c.player = createPlayer(c); c.loot = createLoot(c); }
  ctx.drops = createDrops(ctx);
  for (const { ctx: c } of seats) { c.player.pos.set(0, R, 0); c.loot.reset!(); c.player.reset!(); c.weapons.reset!(); }

  /** Point `ahead` metres in front of the player and `side` metres to the right. */
  const point = (ahead: number, side = 0) => {
    const p = pointAt(new Vector3(0, R, 0), new Vector3(0, 0, -Math.sign(ahead) || -1), Math.abs(ahead), R);
    return side ? pointAt(p, new Vector3(Math.sign(side), 0, 0), Math.abs(side), R) : p;
  };
  const input = ctx.input as { fire: boolean; wheel: number; mode: InputMode };
  return {
    ctx, input, hits, obstacles, pressed, move, point,
    setHazard(v: boolean) { hazard = v; },
    enemy(ahead: number, side = 0, hp = 1000, type: EnemyId = 'grub'): Dummy {
      const boss = type.startsWith('boss');
      const e: Dummy = { id: list.length + 1, type, pos: point(ahead, side), radius: 0.5, hp, maxHp: hp, alive: true, boss, elite: false, targetable: true };
      list.push(e);
      return e;
    },
    run(seconds: number, dt = 1 / 60) {
      for (let i = Math.round(seconds / dt); i > 0; i--) {
        ctx.time += dt;
        for (const { ctx: c } of seats) { c.player.update!(dt); c.weapons.update!(dt); }
        ctx.projectiles.update!(dt); ctx.drops.update!(dt);
        for (const { ctx: c } of seats) c.loot.update!(dt);
        pressed.clear();
      }
    },
  };
}
export const ahead = new Vector3(0, 0, -1);

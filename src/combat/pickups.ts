import { Color, Matrix4, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { anyTangent, directionTo, moveOnSphere, orient, rotateTangent, surfaceDistance } from '../core/sphere';
import { nearestSeat } from '../core/coop';
import type { Ctx, PickupKind, Seat } from '../core/types';
import { raise } from './hits';
import { Batch, softMaterial } from './projectileView';

interface Pickup { kind: PickupKind; pos: Vector3; vel: Vector3; amount: number; age: number; pull: number; spin: number }

const CAPACITY = 320;
const VACUUM_TIME = 1.1, POP_TIME = 0.35, OPEN_TIME = 0.9, REACH = 0.6;
const LOOK: Record<PickupKind, { scale: number; glow: number; color: string; height: number }> = {
  scrap: { scale: 1.15, glow: 0.75, color: '#ffc93c', height: 0.3 },
  health: { scale: 1.4, glow: 1.2, color: '#ff4d78', height: 0.4 },
  chest: { scale: 1.25, glow: 2, color: '#b678ff', height: 0.15 },
};
const KINDS = Object.keys(LOOK) as PickupKind[];

export class Pickups {
  private live: Pickup[] = [];
  private pool: Pickup[] = [];
  private batches: Record<PickupKind, { batch: Batch; rest: Matrix4; lid: boolean }[]>;
  private glow: Batch;
  /** Chests already taken: the lid swings open, then the box shrinks away. */
  private opened: { pos: Vector3; spin: number; age: number }[] = [];
  private vacuumT = -1;
  private time = 0;
  private dir = new Vector3(); private at = new Vector3(); private q = new Quaternion(); private m = new Matrix4(); private s = new Vector3(); private c = new Color();

  constructor(private ctx: Ctx, private collect: (kind: PickupKind, amount: number, pos: Vector3, seat: Seat) => void) {
    this.batches = Object.fromEntries(KINDS.map((k) => {
      const real = ctx.assets.has(`pickup_${k}`), shrink = new Matrix4().makeScale(0.4, 0.4, 0.4);
      return [k, ctx.assets.parts(`pickup_${k}`).map((p) => {
        const batch = new Batch(ctx, p.geometry, p.material, k === 'scrap' ? CAPACITY : 64);
        batch.mesh.castShadow = k !== 'scrap';
        return { batch, rest: real ? p.rest : shrink.clone().multiply(p.rest), lid: p.name === 'lid' };
      })];
    })) as typeof this.batches;
    this.glow = new Batch(ctx, new PlaneGeometry(2, 2), softMaterial('glow'), CAPACITY, 1);
  }

  get count() { return this.live.length; }

  drop(kind: PickupKind, pos: Vector3, amount: number) {
    if (amount <= 0) return;
    if (this.live.length >= CAPACITY) {
      // full: fold the value into a scrap pile instead of losing it
      const pile = this.live.find((p) => p.kind === 'scrap')!;
      if (kind === 'scrap') { pile.amount += amount; return; }
      this.collect('scrap', pile.amount, pile.pos, nearestSeat(this.ctx, pile.pos));
      this.remove(this.live.indexOf(pile));
    }
    const { rng, world } = this.ctx;
    const p = this.pool.pop() ?? { kind, pos: new Vector3(), vel: new Vector3(), amount, age: 0, pull: 0, spin: 0 };
    p.kind = kind; p.amount = amount; p.age = 0; p.pull = 0; p.spin = rng.range(0, 6);
    p.pos.copy(pos).setLength(world.radius);
    rotateTangent(anyTangent(p.pos, p.vel), p.pos, rng.range(0, Math.PI * 2)).multiplyScalar(kind === 'chest' ? 1 : rng.range(1.5, 5));
    this.live.push(p);
  }
  vacuum() { this.vacuumT = VACUUM_TIME; }
  stopVacuum() { this.vacuumT = -1; }
  clear() { while (this.live.length) this.remove(this.live.length - 1); this.opened.length = 0; this.vacuumT = -1; }
  /** The wave is over and the reward screen opens: nothing may be lost. */
  takeAll() { while (this.live.length) this.take(this.live.length - 1, nearestSeat(this.ctx, this.live.at(-1)!.pos)); this.vacuumT = -1; }

  private remove(i: number) {
    const p = this.live[i]!, last = this.live.pop()!;
    if (last !== p) this.live[i] = last;
    this.pool.push(p);
  }
  private take(i: number, seat: Seat) {
    const p = this.live[i]!, { kind, amount } = p;
    this.at.copy(p.pos);
    if (kind === 'chest') this.opened.push({ pos: p.pos.clone(), spin: p.spin, age: 0 });
    this.remove(i);
    this.collect(kind, amount, this.at, seat);
  }

  update(dt: number) {
    const { ctx } = this, { world } = ctx, R = world.radius, vacuum = this.vacuumT >= 0;
    if (vacuum) this.vacuumT = Math.max(0, this.vacuumT - dt);
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i];
      if (!p) continue;
      p.age += dt;
      if (p.age < POP_TIME) {
        moveOnSphere(p.pos, p.vel, dt, R, p.vel);
        if (world.collide(p.pos, 0.3)) p.vel.multiplyScalar(0.3);
        if (!vacuum) continue;
      }
      // the player who is closest to it, measured from the edge of their pickup range
      let seat: Seat | null = null, dist = 0, edge = Infinity;
      for (const s of ctx.seats) {
        const { player } = s.ctx;
        if (!player.alive || (!vacuum && p.kind === 'health' && player.hp >= player.stats.maxHp - 0.5)) continue;
        const d = surfaceDistance(p.pos, player.pos, R);
        if (d - player.stats.pickupRadius < edge) { edge = d - player.stats.pickupRadius; dist = d; seat = s; }
      }
      if (!seat) { p.pull = 0; continue; }
      const { player } = seat.ctx;
      if (dist < player.radius + REACH) { this.take(i, seat); continue; }
      if (vacuum) p.pull = Math.max(p.pull, 10, dist / Math.max(0.12, this.vacuumT));
      else if (edge < 0) p.pull = Math.max(7, p.pull + 45 * dt);
      else { p.pull = 0; continue; }
      directionTo(p.pos, player.pos, this.dir);
      if (this.dir.lengthSq() === 0) anyTangent(p.pos, this.dir);
      moveOnSphere(p.pos, this.dir.multiplyScalar(Math.min(p.pull, dist / dt)), dt, R);
    }
  }

  render(dt: number) {
    this.time += dt;
    for (const k of KINDS) for (const b of this.batches[k]) b.batch.begin();
    this.glow.begin();
    for (const p of this.live) {
      const look = LOOK[p.kind], pop = Math.min(1, p.age / POP_TIME), hop = Math.sin(pop * Math.PI) * 1.1;
      anyTangent(p.pos, this.dir);
      rotateTangent(this.dir, p.pos, p.spin + (p.kind === 'chest' ? 0 : this.time * 2));
      orient(p.pos, this.dir, this.q);
      raise(p.pos, this.at, look.height + hop + Math.sin(this.time * 3 + p.spin) * 0.08);
      this.m.compose(this.at, this.q, this.s.setScalar(look.scale * (0.4 + 0.6 * pop)));
      for (const b of this.batches[p.kind]) b.batch.add(_part.multiplyMatrices(this.m, b.rest), WHITE);
      const pulse = look.glow * (1 + Math.sin(this.time * 4 + p.spin) * 0.12);
      raise(p.pos, this.at, look.height + hop + 0.2);
      this.glow.add(this.m.makeScale(pulse, pulse, pulse).setPosition(this.at), this.c.set(look.color).multiplyScalar(0.45));
    }
    for (let i = this.opened.length - 1; i >= 0; i--) {
      const o = this.opened[i]!, look = LOOK.chest;
      if ((o.age += dt) > OPEN_TIME) { this.opened.splice(i, 1); continue; }
      const swing = Math.min(1, o.age / 0.18), size = look.scale * Math.min(1, (OPEN_TIME - o.age) / 0.2);
      orient(o.pos, rotateTangent(anyTangent(o.pos, this.dir), o.pos, o.spin), this.q);
      this.m.compose(raise(o.pos, this.at, look.height), this.q, this.s.setScalar(size));
      _swing.makeRotationX(-1.9 * swing * (2 - swing));
      for (const b of this.batches.chest) {
        _part.multiplyMatrices(this.m, b.rest);
        b.batch.add(b.lid ? _part.multiply(_swing) : _part, WHITE);
      }
    }
    for (const k of KINDS) for (const b of this.batches[k]) b.batch.end();
    this.glow.end();
  }
}
const _part = new Matrix4(), _swing = new Matrix4(), WHITE = new Color(1, 1, 1);

import { Vector3 } from 'three';
import { nearestSeat } from '../core/coop';
import { anyTangent, directionTo, moveOnSphere, surfaceDistance, toTangent } from '../core/sphere';
import type { Ctx, Enemy, ProjectileSpec, ProjectileSystem, Seat, StatusKind } from '../core/types';
import { blast, HIT_HEIGHT, raise, strikeAlong } from './hits';
import { ProjectileView } from './projectileView';
import { combat, type ShotSpec } from './state';

export const MAX_PROJECTILES = 1024;
/** The muzzle offset fades out over this many metres. */
const MUZZLE_FADE = 4;
/** Full explosion effects per frame; the rest only draw a ring. A shotgun can set off eight at once. */
const MAX_BOOMS = 3;
const HOMING_RANGE = 12, RETARGET = 0.15, RETURN_SPEED = 1.2, CATCH_DISTANCE = 0.9, MAX_AGE = 12;

export class Shot {
  readonly pos = new Vector3();
  readonly prev = new Vector3();
  readonly vel = new Vector3();
  /** Visual start minus logical start. */
  readonly offset = new Vector3();
  readonly hit = new Set<Enemy>();
  target: Enemy | null = null;
  /** Null for enemy shots. */
  owner: Ctx | null = null;
  damage = 0; speed = 0; radius = 0; range = 0; left = 0; age = 0; height = 0; pierce = 0; explode = 0; homing = 0; arc = 0; knockback = 0; scale = 1; grow = 1; glow = 1;
  retarget = 0; seed = 0;
  crit = false; proc = false; returns = false; returning = false;
  status: StatusKind | undefined;
  color = '#fff';
  look: NonNullable<ProjectileSpec['look']> = 'bolt';
  get player() { return this.owner !== null; }
  /** 0 at the start of the flight, 1 at the end of the range. */
  get progress() { return Math.min(1, 1 - this.left / this.range); }
  get hitRadius() { return this.radius * (1 + (this.grow - 1) * this.progress); }
  get lift() { const t = this.progress; return this.height + this.arc * 4 * t * (1 - t); }
  /** How much of the muzzle offset is still visible. */
  get fade() { return Math.max(0, 1 - (this.speed * this.age) / MUZZLE_FADE); }
}

const _seg = new Vector3(), _rel = new Vector3(), _mid = new Vector3(), _dir = new Vector3(), _at = new Vector3(), _fx = new Vector3();
/** Closest approach of point `c` to the short segment a-b: squared distance, and `closestT` = where on the segment. */
let closestT = 0;
function segmentDistSq(a: Vector3, b: Vector3, c: Vector3): number {
  _seg.subVectors(b, a); _rel.subVectors(c, a);
  const len = _seg.lengthSq();
  closestT = len > 1e-9 ? Math.max(0, Math.min(1, _rel.dot(_seg) / len)) : 0;
  return _rel.addScaledVector(_seg, -closestT).lengthSq();
}

export function createProjectiles(ctx: Ctx): ProjectileSystem {
  const live: Shot[] = [], pool: Shot[] = [], near: Enemy[] = [];
  const queue: { enemy: Enemy; t: number }[] = [];
  const view = new ProjectileView(ctx);
  let booms = 0;

  function release(i: number) {
    const p = live[i]!, last = live.pop()!;
    if (last !== p) live[i] = last;
    p.hit.clear(); p.target = p.owner = null;
    pool.push(p);
  }

  function explode(p: Shot, at: Vector3) {
    if (p.owner) blast(p.owner, at, p.explode, p.damage, { crit: p.crit, knockback: p.knockback, status: p.status, proc: p.proc, skip: p.hit });
    else hurtPlayers(p, at, p.explode);
    if (++booms <= MAX_BOOMS) ctx.vfx.explosion(at, p.explode, p.color);
    else ctx.vfx.ring(at, p.explode, p.color, 0.25);
  }
  function hurt(p: Shot, seat: Seat, at: Vector3) {
    seat.ctx.player.takeDamage(p.damage, at);
    if (p.status) combat(seat.ctx).afflict(p.status);
  }
  function hurtPlayers(p: Shot, at: Vector3, radius: number) {
    for (const seat of ctx.seats) {
      const pl = seat.ctx.player;
      if (pl.alive && !pl.invulnerable && surfaceDistance(at, pl.pos, ctx.world.radius) <= radius + pl.radius) hurt(p, seat, at);
    }
  }
  function impact(p: Shot, at: Vector3) {
    if (p.explode) return explode(p, at);
    if (p.look === 'flame') return;
    raise(at, _fx, p.height);
    ctx.vfx.burst(_fx, { color: p.color, count: p.crit ? 8 : 4, speed: p.crit ? 6 : 4, size: 0.14, life: 0.25, dir: _dir.copy(p.vel).normalize().negate() });
  }
  function turnBack(p: Shot) { p.returning = true; p.left = p.range; p.hit.clear(); }

  function steer(p: Shot, dt: number) {
    if (p.returning) {
      directionTo(p.pos, p.owner!.player.pos, _dir);
      if (_dir.lengthSq() > 0) p.vel.copy(_dir).multiplyScalar(p.speed * RETURN_SPEED);
      return;
    }
    if (!p.homing) return;
    let goal: Vector3 | null = null;
    if (p.owner) {
      if ((p.retarget -= dt) <= 0 || (p.target && (!p.target.alive || !p.target.targetable || p.hit.has(p.target)))) {
        p.target = ctx.enemies.nearest(p.pos, HOMING_RANGE, p.hit);
        p.retarget = RETARGET;
      }
      goal = p.target?.pos ?? null;
    } else goal = nearestSeat(ctx, p.pos).ctx.player.pos;
    if (!goal) return;
    directionTo(p.pos, goal, _dir);
    const angle = _dir.lengthSq() > 0 ? p.vel.angleTo(_dir) : 0;
    if (angle < 1e-3) return;
    const turn = Math.min(1, (p.homing * dt) / angle);
    p.vel.normalize().multiplyScalar(Math.sin((1 - turn) * angle)).addScaledVector(_dir, Math.sin(turn * angle));
    // dead behind: the blend above is degenerate, start turning to any side
    if (p.vel.lengthSq() < 1e-6) p.vel.crossVectors(p.pos, _dir);
    toTangent(p.vel, p.pos).setLength(p.speed);
  }

  function wallAt(p: Shot): number {
    const r = Math.min(p.radius, 0.15);
    let best = Infinity;
    for (const ob of ctx.world.around(p.pos)) {
      const reach = ob.radius + r;
      if (Math.abs(ob.pos.x - p.pos.x) > reach + 3 || segmentDistSq(p.prev, p.pos, ob.pos) > reach * reach) continue;
      best = Math.min(best, closestT);
    }
    return best;
  }

  function hitEnemies(p: Shot, wall: number): boolean {
    const r = p.hitRadius;
    _mid.addVectors(p.prev, p.pos).setLength(ctx.world.radius);
    ctx.enemies.query(_mid, p.prev.distanceTo(p.pos) / 2 + r, near);
    let n = 0;
    for (const e of near) {
      if (p.hit.has(e)) continue;
      const reach = r + e.radius;
      if (segmentDistSq(p.prev, p.pos, e.pos) > reach * reach || closestT > wall) continue;
      const slot = (queue[n] ??= { enemy: e, t: 0 });
      slot.enemy = e; slot.t = closestT;
      for (let j = n++; j > 0 && queue[j]!.t < queue[j - 1]!.t; j--) [queue[j], queue[j - 1]] = [queue[j - 1]!, queue[j]!];
    }
    for (let i = 0; i < n; i++) {
      const e = queue[i]!.enemy;
      if (!e.alive || p.hit.has(e)) continue;
      _at.lerpVectors(p.prev, p.pos, queue[i]!.t).setLength(ctx.world.radius);
      if (!p.explode) {
        p.hit.add(e);
        strikeAlong(p.owner!, e, p.damage, _at, p.vel, p.knockback, p.crit, p.status, p.proc);
      }
      impact(p, _at);
      if (--p.pierce < 0) return true;
    }
    return false;
  }

  /** Returns false when the shot is finished. */
  function step(p: Shot, dt: number): boolean {
    const R = ctx.world.radius;
    p.age += dt;
    steer(p, dt);
    const speed = p.vel.length(), t = p.returning ? dt : Math.min(dt, p.left / speed);
    p.prev.copy(p.pos);
    moveOnSphere(p.pos, p.vel, t, R, p.vel);
    if (!p.returning) p.left -= speed * t;
    const spent = p.left <= 1e-4;

    if (p.arc > 0) {
      if (!spent) return true;
      if (p.explode) explode(p, p.pos);
      else {
        if (p.owner) blast(p.owner, p.pos, p.radius, p.damage, { crit: p.crit, knockback: p.knockback, status: p.status, proc: p.proc });
        else hurtPlayers(p, p.pos, p.radius);
        impact(p, p.pos);
      }
      return false;
    }

    // a returning disc flies over cover, or it would get stuck behind it
    const wall = p.returning ? Infinity : wallAt(p);
    if (p.player) { if (hitEnemies(p, wall)) return false; }
    else {
      let first: Seat | null = null, t = wall;
      for (const seat of ctx.seats) {
        const pl = seat.ctx.player, reach = p.hitRadius + pl.radius;
        if (!pl.alive || pl.invulnerable || segmentDistSq(p.prev, p.pos, pl.pos) >= reach * reach || closestT > t) continue;
        first = seat; t = closestT;
      }
      if (first) {
        _at.lerpVectors(p.prev, p.pos, t).setLength(R);
        if (!p.explode) hurt(p, first, _at);
        impact(p, _at);
        return false;
      }
    }
    if (wall !== Infinity) {
      _at.lerpVectors(p.prev, p.pos, wall).setLength(R);
      p.pos.copy(_at);
      if (!p.returns) { impact(p, _at); return false; }
      ctx.vfx.burst(raise(_at, _fx, p.height), { color: p.color, count: 6, speed: 5, size: 0.14, life: 0.25 });
      turnBack(p);
      return true;
    }
    if (p.returning) return surfaceDistance(p.pos, p.owner!.player.pos, R) > CATCH_DISTANCE && p.age < MAX_AGE;
    if (!spent) return true;
    if (p.returns) { turnBack(p); return true; }
    if (p.explode) explode(p, p.pos);
    return false;
  }

  return {
    get count() { return live.length; },
    spawn(spec: ShotSpec) {
      if (live.length >= MAX_PROJECTILES || spec.range <= 0 || spec.speed <= 0) return;
      const p = pool.pop() ?? new Shot();
      p.pos.copy(spec.pos).setLength(ctx.world.radius);
      p.prev.copy(p.pos);
      toTangent(p.vel.copy(spec.dir), p.pos);
      if (p.vel.lengthSq() < 1e-10) anyTangent(p.pos, p.vel);
      p.vel.setLength(spec.speed);
      p.owner = spec.team === 'player' ? spec.owner ?? ctx.seats[0]!.ctx : null;
      p.damage = spec.damage; p.speed = spec.speed; p.range = p.left = spec.range;
      p.radius = spec.radius ?? 0.25; p.height = spec.height ?? HIT_HEIGHT; p.pierce = spec.pierce ?? 0;
      p.explode = spec.explode ?? 0; p.homing = spec.homing ?? 0; p.arc = spec.arc ?? 0; p.knockback = spec.knockback ?? 0;
      p.scale = spec.scale ?? 1; p.grow = spec.grow ?? 1; p.glow = spec.glow ?? 1;
      p.status = spec.status; p.crit = !!spec.crit; p.proc = !!spec.proc; p.returns = !!spec.returns; p.returning = false;
      p.color = spec.color ?? (p.player ? '#7fe9ff' : '#ff4d6d');
      p.look = spec.look ?? (p.player ? 'bolt' : 'orb');
      p.age = p.retarget = 0; p.seed = Math.random();
      if (spec.muzzle) p.offset.copy(spec.muzzle).sub(raise(p.pos, _fx, p.height)); else p.offset.set(0, 0, 0);
      live.push(p);
    },
    reset() { while (live.length) release(live.length - 1); view.draw(live); },
    update(dt) {
      booms = 0;
      for (let i = live.length - 1; i >= 0; i--) if (live[i] && !step(live[i]!, dt)) release(i);
    },
    render() { view.draw(live); },
  };
}

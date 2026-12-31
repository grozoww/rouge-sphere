import { Vector3 } from 'three';
import { jolt } from '../core/coop';
import { directionTo, moveOnSphere, randomAround, rotateTangent, surfaceDistance } from '../core/sphere';
import type { BossId, EnemyId } from '../core/types';
import type { Actor } from './actor';
import { TUNE, WAVES } from './data';
import type { Brain, EnemySim } from './sim';

const _d = new Vector3(), _p = new Vector3();
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Distance between the two bodies. */
const gapTo = (a: Actor) => a.dist - a.radius - a.prey.radius;

/** Keeps `near`..`far` metres from the player and strafes in between. While hunting the band moves closer. */
function keepRange(a: Actor, near: number, far: number, dt: number, sim: EnemySim) {
  if (sim.hunt) { near *= 0.5; far *= 0.5; }
  const s = sim.speed(a);
  if (a.dist > far) sim.walk(a, a.toPlayer, s, dt);
  else if (a.dist < near) { sim.walk(a, _d.copy(a.toPlayer).negate(), s, dt, false); sim.turn(a, a.toPlayer, dt); }
  else {
    if (a.blockedByWall) a.side = -a.side;
    sim.walk(a, rotateTangent(_d.copy(a.toPlayer), a.pos, (Math.PI / 2) * a.side), s * 0.55, dt, false);
    sim.turn(a, a.toPlayer, dt);
  }
}

const grub: Brain = (a, dt, sim) => {
  const t = TUNE.grub, gap = gapTo(a);
  if (a.state === 'bite') {
    sim.stop(a, dt); sim.turn(a, a.toPlayer, dt);
    a.wind = clamp01(a.t / t.windup);
    if (a.t < t.windup) return;
    if (gap < t.reach + 0.35) sim.hurt(a, a.def.damage);
    a.wind = 0; a.strike = 1; a.cd = t.recover;
    sim.go(a, 'chase');
    return;
  }
  a.strike = Math.max(0, a.strike - dt * 5);
  if (gap < t.reach) { if (a.cd <= 0) sim.go(a, 'bite'); sim.stop(a, dt); sim.turn(a, a.toPlayer, dt); return; }
  // the swarm fans out while far away and closes in straight
  const weave = Math.sin(a.t * 2.2 + a.seed * 20) * 0.5 * clamp01((a.dist - 3) / 6);
  sim.walk(a, rotateTangent(_d.copy(a.toPlayer), a.pos, weave), sim.speed(a), dt);
};

const spitter: Brain = (a, dt, sim) => {
  const t = TUNE.spitter;
  a.strike = Math.max(0, a.strike - dt * 4);
  if (a.state === 'spit') {
    sim.stop(a, dt); sim.turn(a, a.toPlayer, dt);
    a.wind = clamp01(a.t / t.windup);
    if (a.t < t.windup) return;
    sim.predict(a, a.target, t.lead);
    sim.lob(a, a.target, t.speed, a.def.damage, t.splash, t.arc, 'acid');
    sim.ctx.audio.play('enemy_shoot', { pos: a.pos });
    a.wind = 0; a.strike = 1; a.cd = t.cooldown * sim.ctx.rng.range(0.85, 1.25);
    sim.go(a, 'chase');
    return;
  }
  keepRange(a, t.near, t.far, dt, sim);
  if (a.cd <= 0 && a.dist < t.far + 1.5) sim.go(a, 'spit');
};

const hopper: Brain = (a, dt, sim) => {
  const t = TUNE.hopper;
  if (a.state === 'crouch') {
    sim.stop(a, dt); sim.turn(a, a.toPlayer, dt, 12);
    a.wind = clamp01(a.t / t.crouch);
    if (a.t < t.crouch) return;
    sim.predict(a, a.target, t.air * 0.5);
    if (a.pos.angleTo(a.target) * sim.ctx.world.radius > t.max + 1.5) sim.point(a.pos, a.toPlayer, t.max, a.target);
    sim.ctx.vfx.telegraph(a.target, t.splash * a.size, t.air, a.def.color);
    a.from.copy(a.pos);
    a.wind = 0;
    sim.go(a, 'air');
  } else if (a.state === 'air') {
    const k = clamp01(a.t / t.air), R = sim.ctx.world.radius;
    directionTo(a.pos, a.target, a.dir);
    // velocity that lands exactly on the target at the end of the jump
    a.vel.copy(a.dir).multiplyScalar(Math.min(24, surfaceDistance(a.pos, a.target, R) / Math.max(dt, t.air - a.t)));
    a.height = 4 * t.peak * k * (1 - k);
    a.targetable = a.height < 1.3;
    a.strike = Math.sin(k * Math.PI);
    if (k < 1) return;
    a.height = 0; a.targetable = true; a.strike = 0; a.vel.set(0, 0, 0);
    sim.hitCircle(a.pos, t.splash * a.size, a.def.damage * a.power);
    sim.ctx.vfx.ring(a.pos, t.splash * a.size * 1.2, a.def.color, 0.3);
    a.cd = t.cooldown;
    sim.go(a, 'land');
  } else if (a.state === 'land') {
    a.wind = 1 - clamp01(a.t / 0.3);
    if (a.t > t.recover) { a.wind = 0; sim.go(a, 'chase'); }
  } else {
    // short hops: rushes forward, then rests for a beat
    const beat = (a.t * 1.7 + a.seed) % 1, hop = beat < 0.6 ? Math.sin((beat / 0.6) * Math.PI) : 0;
    a.height = hop * 0.45;
    sim.walk(a, a.toPlayer, sim.speed(a) * (hop > 0 ? 1.45 : 0.1), dt);
    if (a.cd <= 0 && a.dist < t.max && a.dist > t.min && hop === 0) { a.height = 0; sim.go(a, 'crouch'); }
    else if (a.dist <= t.min) { a.cd = Math.min(a.cd, 0.3); if (a.cd <= 0) { a.height = 0; sim.go(a, 'crouch'); } }
  }
};

const brute: Brain = (a, dt, sim) => {
  const t = TUNE.brute;
  if (a.state === 'wind') {
    sim.stop(a, dt);
    a.wind = clamp01(a.t / t.windup);
    if (a.t < t.windup) return;
    sim.hitCircle(a.target, t.splash * a.size, a.def.damage * a.power);
    sim.ctx.vfx.ring(a.target, t.splash * a.size, a.def.color, 0.35);
    sim.ctx.vfx.burst(a.target, { color: '#c9b08a', count: 14, speed: 5 });
    sim.ctx.audio.play('explosion', { pos: a.target, volume: 0.5, pitch: 0.7 });
    jolt(sim.ctx, 0.25, a.pos, 12);
    a.wind = 0; a.strike = 1;
    sim.go(a, 'recover');
  } else if (a.state === 'recover') {
    sim.stop(a, dt);
    a.strike = 1 - clamp01((a.t - 0.25) / (t.recover - 0.25));
    if (a.t > t.recover) { a.strike = 0; a.cd = t.cooldown; sim.go(a, 'chase'); }
  } else {
    sim.walk(a, a.toPlayer, sim.speed(a), dt);
    if (a.dist < t.range * a.size && a.cd <= 0 && a.fwd.dot(a.toPlayer) > 0.7) {
      sim.point(a.pos, a.fwd, t.reach * a.size, a.target);
      sim.ctx.vfx.telegraph(a.target, t.splash * a.size, t.windup, a.def.color);
      sim.ctx.audio.play('telegraph', { pos: a.pos });
      sim.go(a, 'wind');
    }
  }
};

const dasher: Brain = (a, dt, sim) => {
  const t = TUNE.dasher;
  if (a.state === 'wind') {
    sim.stop(a, dt);
    // follows the player at first, then commits
    if (a.t < t.windup * 0.6) sim.turn(a, a.toPlayer, dt, 10);
    a.dir.copy(a.fwd);
    a.wind = clamp01(a.t / t.windup);
    sim.fx.line(a.pos, a.dir, t.length, a.radius * 2, a.wind, a.def.color);
    if (a.t < t.windup) return;
    a.wind = 0;
    sim.ctx.audio.play('dash', { pos: a.pos, pitch: 0.7 });
    sim.go(a, 'charge');
  } else if (a.state === 'charge') {
    a.strike = 1;
    a.fwd.copy(a.dir);
    a.vel.copy(a.dir).multiplyScalar(t.speed);
    sim.ram(a, 0.25, a.def.damage);
    if (a.blockedByWall && a.t > 0.05) {
      a.vel.set(0, 0, 0); a.strike = 0;
      sim.ctx.vfx.burst(a.pos, { color: '#ffe08a', count: 12, speed: 5 });
      sim.go(a, 'stun');
    } else if (a.t > t.length / t.speed) { a.strike = 0; sim.go(a, 'recover'); }
  } else if (a.state === 'stun' || a.state === 'recover') {
    sim.stop(a, dt, 6);
    if (a.t > (a.state === 'stun' ? t.stun : t.recover)) { a.cd = t.cooldown; sim.go(a, 'chase'); }
  } else {
    // approaches in a curve, so it does not queue up behind the swarm
    const bend = clamp01((a.dist - 5) / 8) * 0.6 * a.side;
    sim.walk(a, rotateTangent(_d.copy(a.toPlayer), a.pos, bend), sim.speed(a), dt);
    if (a.cd <= 0 && a.dist < t.range) { sim.ctx.audio.play('telegraph', { pos: a.pos }); sim.go(a, 'wind'); }
  }
};

const bomber: Brain = (a, dt, sim) => {
  const t = TUNE.bomber;
  if (a.state === 'fuse' || a.state === 'boom') {
    a.wind = clamp01(a.t / t.fuse);
    sim.stop(a, dt, 14); sim.turn(a, a.toPlayer, dt);
    if (a.t < t.fuse) return;
    // dying in this state makes the blast instant
    a.state = 'boom';
    sim.detonate(a);
  } else {
    sim.walk(a, a.toPlayer, sim.speed(a), dt);
    if (a.dist < t.trigger * a.size) {
      sim.ctx.vfx.telegraph(a.pos, t.splash * a.size, t.fuse, a.def.color);
      sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 1.4 });
      sim.go(a, 'fuse');
    }
  }
};

const shielder: Brain = (a, dt, sim) => {
  const t = TUNE.shielder;
  if (a.state === 'wind') {
    sim.stop(a, dt);
    a.wind = clamp01(a.t / t.windup);
    if (a.t >= t.windup) { a.wind = 0; a.dir.copy(a.fwd); sim.go(a, 'bash'); }
  } else if (a.state === 'bash') {
    a.strike = clamp01(a.t / 0.12);
    a.vel.copy(a.dir).multiplyScalar(9);
    if (a.t < 0.14) return;
    a.vel.set(0, 0, 0);
    sim.hitCircle(a.target, t.splash * a.size, a.def.damage * a.power);
    sim.ctx.vfx.ring(a.target, t.splash * a.size, a.def.color, 0.25);
    sim.go(a, 'recover');
  } else if (a.state === 'recover') {
    sim.stop(a, dt);
    a.strike = 1 - clamp01((a.t - 0.4) / (t.recover - 0.4));
    if (a.t > t.recover) { a.strike = 0; a.cd = t.cooldown; sim.go(a, 'chase'); }
  } else if (a.state === 'broken') {
    sim.stop(a, dt);
    a.strike = 1 - clamp01((a.t - t.broken + 0.3) / 0.3);
    if (a.t > t.broken) { a.strike = 0; sim.go(a, 'chase'); }
  } else {
    // slow to turn: running around it opens the back
    sim.turn(a, a.toPlayer, dt);
    const facing = a.fwd.dot(a.toPlayer);
    sim.walk(a, a.fwd, sim.speed(a) * (facing > 0.5 ? 1 : 0.35), dt, false);
    if (a.dist < t.range * a.size && a.cd <= 0 && facing > 0.8) {
      sim.point(a.pos, a.fwd, t.reach * a.size, a.target);
      sim.ctx.vfx.telegraph(a.target, t.splash * a.size, t.windup + 0.14, a.def.color);
      sim.go(a, 'wind');
    }
  }
};

const burrower: Brain = (a, dt, sim) => {
  const t = TUNE.burrower;
  if (a.state === 'up') {
    sim.stop(a, dt); sim.turn(a, a.toPlayer, dt);
    a.sink = 0;
    a.strike = Math.max(0, a.strike - dt * 3);
    a.wind = a.cd2 < 0.4 && a.n > 0 ? clamp01(1 - a.cd2 / 0.4) : 0;
    if (a.n > 0 && a.cd2 <= 0) {
      a.n--; a.cd2 = t.volley; a.strike = 1; a.wind = 0;
      if (gapTo(a) < 0.8) sim.hurt(a, a.def.damage);
      else for (let i = -1; i <= 1; i++) sim.shoot(a, rotateTangent(_d.copy(a.toPlayer), a.pos, i * 0.28), t.shotSpeed, t.shotRange, a.def.damage * 0.7, 'shard');
      sim.ctx.audio.play('enemy_shoot', { pos: a.pos });
    }
    if (a.t > t.stay) { a.wind = a.strike = 0; sim.go(a, 'dig'); }
  } else if (a.state === 'dig') {
    a.sink = clamp01(a.t / t.sink);
    if (a.t < t.sink) return;
    a.targetable = false;
    sim.go(a, 'under');
  } else if (a.state === 'warn') {
    a.sink = 1; a.vel.set(0, 0, 0);
    trail(a, sim);
    if (a.t < t.warn) return;
    // comes up only where there is room
    for (let i = 0; i < 4 && sim.ctx.world.collide(a.pos, a.radius); i++);
    a.sink = 0; a.targetable = true; a.strike = 1; a.n = 3; a.cd2 = 0.7;
    a.fwd.copy(a.toPlayer);
    sim.hitCircle(a.pos, t.splash * a.size, a.def.damage * a.power);
    sim.ctx.vfx.burst(a.pos, { color: a.def.color, count: 18, speed: 6 });
    sim.go(a, 'up');
  } else if (a.state === 'under') {
    a.sink = 1; a.targetable = false;
    // gains speed while it digs and never stays under for long, or a running player could drag it along forever
    sim.walk(a, a.toPlayer, sim.speed(a) * (1 + 0.12 * Math.min(3, a.t)), dt);
    trail(a, sim);
    if (a.t > t.minUnder && a.dist < t.popRange || a.t > t.maxUnder && a.dist < t.farPop) {
      sim.predict(a, _p, 0.5);
      randomAround(sim.ctx.rng, _p, 0.6, 2.4, sim.ctx.world.radius, a.target);
      // slide the last metres during the warning, already aimed at the pop-up point
      const R = sim.ctx.world.radius;
      moveOnSphere(a.pos, directionTo(a.pos, a.target, _d), Math.min(2.5, surfaceDistance(a.pos, a.target, R)), R);
      sim.ctx.vfx.telegraph(a.pos, t.splash * a.size, t.warn, a.def.color);
      sim.go(a, 'warn');
    }
  } else sim.go(a, 'dig');
};
function trail(a: Actor, sim: EnemySim) {
  if (a.cd2 > 0) return;
  a.cd2 = 0.09;
  sim.dig(a, 1.0 * a.size, '#7a5a3c');
}

const broodmother: Brain = (a, dt, sim) => {
  const t = TUNE.broodmother;
  a.strike = Math.max(0, a.strike - dt * 2);
  if (a.state === 'birth') {
    sim.stop(a, dt);
    a.wind = clamp01(a.t / t.windup);
    if (a.t < t.windup) return;
    for (let i = 0; i < t.births; i++) sim.birth(a, t.maxChildren, WAVES.addsAlive);
    a.wind = 0; a.strike = 1; a.cd = t.cooldown;
    sim.go(a, 'chase');
    return;
  }
  keepRange(a, t.near, t.far, dt, sim);
  if (a.cd <= 0 && a.dist < t.far + 6) {
    if (a.children < t.maxChildren && !sim.hunt && !sim.ctx.debug.noSpawns) { sim.ctx.vfx.ring(a.pos, 2.2, a.def.color, t.windup); sim.go(a, 'birth'); } else a.cd = 1;
  } else if (a.cd2 <= 0 && a.dist < t.orbRange - 1) {
    a.cd2 = t.orbCooldown; a.strike = 0.6;
    sim.shoot(a, a.toPlayer, t.orbSpeed, t.orbRange, a.def.damage, 'orb', { homing: 0.7, scale: 1.4, radius: 0.35 });
    sim.ctx.audio.play('enemy_shoot', { pos: a.pos, pitch: 0.7 });
  }
};

const floater: Brain = (a, dt, sim) => {
  const t = TUNE.floater;
  a.strike = Math.max(0, a.strike - dt * 4);
  if (a.state === 'charge') {
    sim.stop(a, dt, 4);
    if (a.t < t.charge - t.lock) sim.turn(a, a.toPlayer, dt, 5);
    a.dir.copy(a.fwd);
    a.wind = clamp01(a.t / t.charge);
    sim.fx.line(a.pos, a.dir, t.length, t.width * 2, a.wind, a.def.color);
    if (a.t < t.charge) return;
    fireBeam(a, sim);
    a.wind = 0; a.strike = 1; a.cd = t.cooldown * sim.ctx.rng.range(0.9, 1.3);
    sim.go(a, 'chase');
    return;
  }
  const orbit = sim.hunt ? t.orbit * 0.75 : t.orbit, off = Math.max(-1, Math.min(1, (a.dist - orbit) / 3));
  // far: straight in; at orbit distance: sideways; too close: out
  sim.walk(a, rotateTangent(_d.copy(a.toPlayer), a.pos, (Math.PI / 2) * a.side * (1 - off)), sim.speed(a), dt, false);
  sim.turn(a, a.toPlayer, dt);
  if (a.cd <= 0 && a.dist < orbit + 2.5) { sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 1.2 }); sim.go(a, 'charge'); }
};
/** Follows the curve of the planet: the hit test uses the great circle through `dir`. */
function fireBeam(a: Actor, sim: EnemySim) {
  const t = TUNE.floater, { ctx } = sim, R = ctx.world.radius;
  ctx.vfx.beam(_d.copy(a.pos).setLength(R + 1.9), sim.point(a.pos, a.dir, t.length, _p).setLength(R + 0.8), { color: a.def.color, width: 0.4, duration: 0.25 });
  ctx.audio.play('shoot_rail', { pos: a.pos, volume: 0.5, pitch: 1.3 });
  for (const { ctx: { player } } of ctx.seats) {
    const facing = a.dir.dot(directionTo(a.pos, player.pos, _d)), dist = a.pos.angleTo(player.pos) * R;
    if (!player.alive || facing <= 0 || dist > t.length + player.radius) continue;
    const side = Math.sin(dist / R) * R * Math.sqrt(Math.max(0, 1 - facing * facing));
    if (side < t.width + player.radius) player.takeDamage(Math.round(a.def.damage * a.power), a.pos);
  }
}

export const BRAINS: Record<Exclude<EnemyId, BossId>, Brain> = { grub, spitter, hopper, brute, dasher, bomber, shielder, burrower, broodmother, floater };

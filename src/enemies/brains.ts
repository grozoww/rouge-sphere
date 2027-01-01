import { Vector3 } from 'three';
import { jolt } from '../core/coop';
import { directionTo, moveOnSphere, randomAround, rotateTangent, surfaceDistance } from '../core/sphere';
import type { BossId, EnemyId } from '../core/types';
import type { Actor } from './actor';
import { TUNE, WAVES, type BombTune } from './data';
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

const biter = (t: { reach: number; windup: number; recover: number }): Brain => (a, dt, sim) => {
  const gap = gapTo(a);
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

/** A ring that runs on along the ground from a blow. */
interface Ring { damage: number; speed: number; max: number; slow: number }
interface Leap { max: number; crouch: number; air: number; peak: number; splash: number; recover: number; cooldown: number; ring?: Ring }
/** Crouches, jumps to a marked spot, lands on it. `approach` runs between the jumps and calls for the next one. */
const leaper = (t: Leap, approach: Brain): Brain => (a, dt, sim) => {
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
    if (t.ring) { sim.shockwave(a, t.ring.damage, t.ring.speed, t.ring.max, t.ring.slow); sim.ctx.audio.play('explosion', { pos: a.pos, volume: 0.5, pitch: 0.8 }); }
    a.cd = t.cooldown;
    sim.go(a, 'land');
  } else if (a.state === 'land') {
    a.wind = 1 - clamp01(a.t / 0.3);
    if (a.t > t.recover) { a.wind = 0; sim.go(a, 'chase'); }
  } else approach(a, dt, sim);
};

const hopper = leaper(TUNE.hopper, (a, dt, sim) => {
  const t = TUNE.hopper;
  // short hops: rushes forward, then rests for a beat
  const beat = (a.t * 1.7 + a.seed) % 1, hop = beat < 0.6 ? Math.sin((beat / 0.6) * Math.PI) : 0;
  a.height = hop * 0.45;
  sim.walk(a, a.toPlayer, sim.speed(a) * (hop > 0 ? 1.45 : 0.1), dt);
  if (a.cd <= 0 && a.dist < t.max && a.dist > t.min && hop === 0) { a.height = 0; sim.go(a, 'crouch'); }
  else if (a.dist <= t.min) { a.cd = Math.min(a.cd, 0.3); if (a.cd <= 0) { a.height = 0; sim.go(a, 'crouch'); } }
});

interface Smash { range: number; windup: number; reach: number; splash: number; recover: number; cooldown: number; ring?: Ring }
const smasher = (t: Smash, debris: string): Brain => (a, dt, sim) => {
  if (a.state === 'wind') {
    sim.stop(a, dt);
    a.wind = clamp01(a.t / t.windup);
    if (a.t < t.windup) return;
    sim.hitCircle(a.target, t.splash * a.size, a.def.damage * a.power);
    sim.ctx.vfx.ring(a.target, t.splash * a.size, a.def.color, 0.35);
    sim.ctx.vfx.burst(a.target, { color: debris, count: 14, speed: 5 });
    sim.ctx.audio.play('explosion', { pos: a.target, volume: 0.5, pitch: 0.7 });
    jolt(sim.ctx, 0.25, a.pos, 12);
    if (t.ring) sim.shockwave(a, t.ring.damage, t.ring.speed, t.ring.max, t.ring.slow);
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

interface Charge { range: number; windup: number; speed: number; length: number; recover: number; stun: number; cooldown: number; /** Below this share of health it charges twice in a row. */ again?: number }
const charger = (t: Charge): Brain => (a, dt, sim) => {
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
    if (a.t < (a.state === 'stun' ? t.stun : t.recover)) return;
    // a wall ends the row as well
    if (a.state === 'recover' && a.n === 0 && a.hp < a.maxHp * (t.again ?? 0)) { a.n = 1; sim.ctx.audio.play('telegraph', { pos: a.pos }); sim.go(a, 'wind'); }
    else { a.n = 0; a.cd = t.cooldown; sim.go(a, 'chase'); }
  } else {
    // approaches in a curve, so it does not queue up behind the swarm
    const bend = clamp01((a.dist - 5) / 8) * 0.6 * a.side;
    sim.walk(a, rotateTangent(_d.copy(a.toPlayer), a.pos, bend), sim.speed(a), dt);
    if (a.cd <= 0 && a.dist < t.range) { sim.ctx.audio.play('telegraph', { pos: a.pos }); sim.go(a, 'wind'); }
  }
};

const walkingBomb = (t: BombTune, approach?: Brain): Brain => (a, dt, sim) => {
  if (a.state === 'fuse' || a.state === 'boom') {
    a.wind = clamp01(a.t / t.fuse);
    sim.stop(a, dt, 14); sim.turn(a, a.toPlayer, dt);
    if (a.t < t.fuse) return;
    // dying in this state makes the blast instant
    a.state = 'boom';
    sim.detonate(a);
  } else {
    if (approach) approach(a, dt, sim); else sim.walk(a, a.toPlayer, sim.speed(a), dt);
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
function fireBeam(a: Actor, sim: EnemySim) {
  const t = TUNE.floater, { ctx } = sim, R = ctx.world.radius;
  ctx.vfx.beam(_d.copy(a.pos).setLength(R + 1.9), sim.point(a.pos, a.dir, t.length, _p).setLength(R + 0.8), { color: a.def.color, width: 0.4, duration: 0.25 });
  ctx.audio.play('shoot_rail', { pos: a.pos, volume: 0.5, pitch: 1.3 });
  sim.hitLine(a, a.dir, t.length, t.width, a.def.damage);
}

// ------------------------------------------------------------------ the holiday planet
/** Two snowballs, one where the player runs to and one where they are now. They slow on a hit. */
const snowman: Brain = (a, dt, sim) => {
  const t = TUNE.snowman;
  a.strike = Math.max(0, a.strike - dt * 4);
  if (a.state !== 'throw') {
    keepRange(a, t.near, t.far, dt, sim);
    if (a.cd <= 0 && a.dist < t.far + 1.5) { a.n = 0; sim.go(a, 'throw'); }
    return;
  }
  sim.stop(a, dt); sim.turn(a, a.toPlayer, dt);
  const next = t.windup + a.n * t.gap;
  a.wind = clamp01(1 - (next - a.t) / (a.n ? t.gap : t.windup));
  if (a.t < next) return;
  sim.predict(a, a.target, a.n % 2 ? 0 : t.lead);
  sim.lob(a, a.target, t.speed, a.def.damage, t.splash, t.arc, 'snow', 'freeze');
  sim.ctx.audio.play('enemy_shoot', { pos: a.pos, pitch: 0.8 });
  a.wind = 0; a.strike = 1;
  if (++a.n < t.balls) return;
  a.cd = t.cooldown * sim.ctx.rng.range(0.85, 1.25);
  sim.go(a, 'chase');
};

/** Circles its prey just out of reach, then gets ready to jump. */
const circling = (t: { orbit: number; max: number }): Brain => (a, dt, sim) => {
  const off = sim.hunt ? 1 : Math.max(-1, Math.min(1, (a.dist - t.orbit) / 3));
  if (a.blockedByWall) a.side = -a.side;
  sim.walk(a, rotateTangent(_d.copy(a.toPlayer), a.pos, (Math.PI / 2) * a.side * (1 - off)), sim.speed(a), dt);
  if (a.cd <= 0 && a.dist < t.max) sim.go(a, 'crouch');
};
const yulecat = leaper(TUNE.yulecat, circling(TUNE.yulecat));

/** Lies in the snow like a lost present, until somebody comes close, shoots at it, or it gets bored. */
const present = walkingBomb(TUNE.present, (a, dt, sim) => {
  const t = TUNE.present;
  if (a.n === 0) {
    sim.stop(a, dt);
    if (a.dist < t.wake || a.t > t.nap || a.hp < a.maxHp || sim.hunt) { a.n = 1; a.strike = 1; }
    return;
  }
  a.strike = Math.max(0, a.strike - dt * 3);
  sim.walk(a, a.toPlayer, sim.speed(a), dt);
});

/** Floats over everything and throws a fan of ice that chills. */
const wraith: Brain = (a, dt, sim) => {
  const t = TUNE.wraith;
  a.strike = Math.max(0, a.strike - dt * 3);
  if (a.state !== 'cast') {
    keepRange(a, t.near, t.far, dt, sim);
    if (a.cd <= 0 && a.dist < t.far + 2) { sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 1.3, volume: 0.7 }); sim.go(a, 'cast'); }
    return;
  }
  sim.stop(a, dt, 5);
  // the fan stops turning before it flies, so a step to the side is enough
  if (a.t < t.windup * 0.7) sim.turn(a, a.toPlayer, dt, 6);
  a.wind = clamp01(a.t / t.windup);
  const angle = (i: number) => (i / (t.shards - 1) - 0.5) * t.arc;
  for (let i = 0; i < t.shards; i++) sim.fx.line(a.pos, rotateTangent(_d.copy(a.fwd), a.pos, angle(i)), 5, 0.35, a.wind, a.def.color);
  if (a.t < t.windup) return;
  for (let i = 0; i < t.shards; i++) sim.shoot(a, rotateTangent(_d.copy(a.fwd), a.pos, angle(i)), t.speed, t.range, a.def.damage, 'shard', { scale: 1.3, radius: 0.28, status: 'freeze' });
  sim.ctx.audio.play('enemy_shoot', { pos: a.pos, pitch: 1.3 });
  a.wind = 0; a.strike = 1; a.cd = t.cooldown * sim.ctx.rng.range(0.9, 1.3);
  sim.go(a, 'chase');
};

// ------------------------------------------------------------------ the temple planet
/** Stands still until somebody comes close, shoots at it, or it gets bored. */
const statue = (t: { wake: number; nap: number; rise: number }, awake: Brain): Brain => (a, dt, sim) => {
  if (a.n === 0) {
    sim.stop(a, dt);
    if (a.dist > t.wake && a.t < t.nap && a.hp === a.maxHp && !sim.hunt) return;
    a.n = 1;
    a.cd2 = t.rise;
    sim.ctx.vfx.burst(a.pos, { color: '#b8b294', count: 10, speed: 4 });
    sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 0.6, volume: 0.7 });
  }
  if (a.cd2 > 0) { sim.stop(a, dt); sim.turn(a, a.toPlayer, dt); } else awake(a, dt, sim);
};
const sentinel = statue(TUNE.sentinel, smasher(TUNE.sentinel, '#b8b294'));

/** A pole of three heads that hops after its prey. */
const totem: Brain = (a, dt, sim) => {
  const t = TUNE.totem;
  a.strike = Math.max(0, a.strike - dt * 4);
  if (a.state !== 'chant') {
    keepRange(a, t.near, t.far, dt, sim);
    if (a.cd <= 0 && a.dist < t.far + 1.5) { a.n = 0; sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 0.8, volume: 0.7 }); sim.go(a, 'chant'); }
    return;
  }
  sim.stop(a, dt);
  const next = t.windup + a.n * t.gap;
  a.wind = clamp01(1 - (next - a.t) / (a.n ? t.gap : t.windup));
  if (a.t < next) return;
  const step = (Math.PI * 2) / t.shots;
  for (let i = 0; i < t.shots; i++) sim.shoot(a, rotateTangent(_d.copy(a.fwd), a.pos, (i + a.n / 2) * step), t.speed, t.range, a.def.damage, 'orb', { height: 1.5 - a.n * 0.4 });
  sim.ctx.audio.play('enemy_shoot', { pos: a.pos, pitch: 0.7 + a.n * 0.15 });
  a.wind = 0; a.strike = 1;
  if (++a.n < t.heads) return;
  a.cd = t.cooldown * sim.ctx.rng.range(0.9, 1.3);
  sim.go(a, 'chase');
};

// ------------------------------------------------------------------ the castle planet
/** Aims along a line on the ground, then a fast bolt flies down the corridor. */
const archer: Brain = (a, dt, sim) => {
  const t = TUNE.archer;
  a.strike = Math.max(0, a.strike - dt * 4);
  if (a.state !== 'aim') {
    keepRange(a, t.near, t.far, dt, sim);
    if (a.cd <= 0 && a.dist < t.far + 2) { sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 1.5, volume: 0.6 }); sim.go(a, 'aim'); }
    return;
  }
  sim.stop(a, dt);
  if (a.t < t.windup - t.lock) sim.turn(a, a.toPlayer, dt, 7);
  a.dir.copy(a.fwd);
  a.wind = clamp01(a.t / t.windup);
  sim.fx.line(a.pos, a.dir, t.length, 0.35, a.wind, a.def.color);
  if (a.t < t.windup) return;
  sim.shoot(a, a.dir, t.speed, t.range, a.def.damage, 'shard', { height: 1.1, scale: 1.2, radius: 0.28 });
  sim.ctx.audio.play('enemy_shoot', { pos: a.pos, pitch: 1.5 });
  a.wind = 0; a.strike = 1; a.cd = t.cooldown * sim.ctx.rng.range(0.85, 1.25);
  sim.go(a, 'chase');
};

const gargoyle = statue(TUNE.gargoyle, leaper(TUNE.gargoyle, circling(TUNE.gargoyle)));

/** Its blow does not end at the sword: it runs on along a marked line. */
const knight: Brain = (a, dt, sim) => {
  const t = TUNE.knight;
  if (a.state === 'wind') {
    sim.stop(a, dt);
    if (a.t < t.windup - t.lock) sim.turn(a, a.toPlayer, dt, 5);
    a.dir.copy(a.fwd);
    a.wind = clamp01(a.t / t.windup);
    sim.fx.line(a.pos, a.dir, t.length, t.width * 2, a.wind, a.def.color);
    if (a.t < t.windup) return;
    sim.hitLine(a, a.dir, t.length, t.width, a.def.damage);
    for (let m = a.radius; m < t.length; m += 1.8) sim.ctx.vfx.burst(sim.point(a.pos, a.dir, m, _p), { color: a.def.color, count: 5, speed: 5 });
    sim.ctx.audio.play('explosion', { pos: a.pos, volume: 0.45, pitch: 1.1 });
    jolt(sim.ctx, 0.2, a.pos, 12);
    a.wind = 0; a.strike = 1;
    sim.go(a, 'recover');
  } else if (a.state === 'recover') {
    sim.stop(a, dt);
    a.strike = 1 - clamp01((a.t - 0.3) / (t.recover - 0.3));
    if (a.t > t.recover) { a.strike = 0; a.cd = t.cooldown; sim.go(a, 'chase'); }
  } else {
    sim.walk(a, a.toPlayer, sim.speed(a), dt);
    if (a.dist < t.range && a.cd <= 0 && a.fwd.dot(a.toPlayer) > 0.7) { sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 0.8 }); sim.go(a, 'wind'); }
  }
};

export const BRAINS: Record<Exclude<EnemyId, BossId>, Brain> = {
  grub: biter(TUNE.grub), spitter, hopper, brute: smasher(TUNE.brute, '#c9b08a'), dasher: charger(TUNE.dasher), bomber: walkingBomb(TUNE.bomber), shielder, burrower, broodmother, floater,
  goblin: biter(TUNE.goblin), snowman, present, yulecat, wraith, krampus: charger(TUNE.krampus), icegolem: smasher(TUNE.icegolem, '#e4f0ff'),
  mask: charger(TUNE.mask), sentinel, totem,
  rat: biter(TUNE.rat), archer, gargoyle, knight,
};

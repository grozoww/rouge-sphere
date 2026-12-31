import { Vector3 } from 'three';
import { quake } from '../core/coop';
import { randomAround, rotateTangent } from '../core/sphere';
import type { BossId } from '../core/types';
import type { Actor } from './actor';
import { TUNE, WAVES } from './data';
import type { Brain, EnemySim } from './sim';

const _d = new Vector3(), _p = new Vector3();
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Attack states end by calling `rest`. */
type Attacks = Record<string, { weight: number; start(a: Actor, sim: EnemySim): void; run: Brain }>;
/** Phase 2 plays everything 20% faster. */
const pace = (a: Actor) => (a.phase === 2 ? 1.2 : 1);

function rest(a: Actor, sim: EnemySim) { a.wind = a.strike = 0; a.n = 0; sim.go(a, 'chase'); }
function touchDamage(a: Actor, amount: number, sim: EnemySim) {
  if (a.cd2 > 0 || a.sink > 0.5) return;
  // touching has nothing to do with whom the running attack has already hit
  const { hits } = a;
  a.hits = 0;
  if (sim.ram(a, 0.25, amount)) a.cd2 = 0.9;
  a.hits = hits;
}

/** Shared loop: roar at 50% hp, walk toward the player, pick an attack that differs from the last one. */
function boss(attacks: Attacks, cfg: { rest: number; contact: number; keep: number }): Brain {
  const names = Object.keys(attacks);
  return (a, dt, sim) => {
    touchDamage(a, cfg.contact, sim);
    const attack = attacks[a.state];
    if (attack) return attack.run(a, dt * pace(a), sim);
    if (a.state === 'roar') {
      sim.stop(a, dt); sim.turn(a, a.toPlayer, dt);
      a.wind = Math.sin(clamp01(a.t / 1.3) * Math.PI);
      if (a.t > 1.3) rest(a, sim);
      return;
    }
    if (a.phase === 1 && a.hp < a.maxHp * 0.5) {
      a.phase = 2;
      sim.ctx.audio.play('boss_roar', { pos: a.pos });
      sim.ctx.vfx.ring(a.pos, 9, a.def.color, 0.8);
      quake(sim.ctx, 0.5);
      sim.go(a, 'roar');
      return;
    }
    if (a.dist > cfg.keep) sim.walk(a, a.toPlayer, sim.speed(a) * pace(a) * (a.dist > 15 ? 3 : 1), dt);
    else { sim.stop(a, dt); sim.turn(a, a.toPlayer, dt); }
    if (a.t * pace(a) < cfg.rest || a.dist > 19) return;
    const pick = sim.ctx.rng.weighted(names.filter((n) => n !== a.lastAttack), (n) => attacks[n]!.weight);
    a.lastAttack = pick;
    a.n = 0; a.cd = 0;
    sim.go(a, pick);
    attacks[pick]!.start(a, sim);
  };
}
/** `a.t` advances in real time; attack timers use this clock so phase 2 is faster. */
const clock = (a: Actor) => a.t * pace(a);

// ------------------------------------------------------------------ hive
const H = TUNE.boss_hive;
const hive: Attacks = {
  /** Lobs rain on and around the player, one after another. */
  barrage: {
    weight: 4,
    start: (a, sim) => { sim.ctx.audio.play('telegraph', { pos: a.pos }); },
    run(a, dt, sim) {
      sim.stop(a, dt); sim.turn(a, a.toPlayer, dt);
      a.wind = clamp01(clock(a) / 0.7);
      if (clock(a) < 0.7 || (a.cd -= dt) > 0) return;
      const count = a.phase === 2 ? H.barrage2 : H.barrage;
      if (a.n >= count) return rest(a, sim);
      // every third one is aimed, the rest close off the sides
      sim.predict(a, _p, 0.6);
      if (a.n % 3 !== 0) randomAround(sim.ctx.rng, _p, 2.2, 5.5, sim.ctx.world.radius, _p);
      a.target.copy(_p);
      const dist = Math.max(3, a.pos.angleTo(a.target) * sim.ctx.world.radius);
      sim.lob(a, a.target, Math.max(7, dist / 1.15), H.lobDamage, H.lobSplash, 6, 'acid');
      sim.ctx.audio.play('enemy_shoot', { pos: a.pos });
      a.n++; a.cd = 0.2;
    },
  },
  birth: {
    weight: 2,
    start: (a, sim) => { sim.ctx.vfx.ring(a.pos, 4.5, '#e56bff', 1); },
    run(a, dt, sim) {
      sim.stop(a, dt);
      a.wind = clamp01(clock(a) / 1);
      if (clock(a) < 1) return;
      for (let i = a.phase === 2 ? H.births2 : H.births; i > 0; i--) sim.birth(a, H.maxChildren, WAVES.addsAlive);
      rest(a, sim);
    },
  },
  /** One long rush along a marked lane, two in phase 2. */
  charge: {
    weight: 3,
    start: (a, sim) => { sim.ctx.audio.play('boss_roar', { pos: a.pos, volume: 0.6 }); },
    run(a, dt, sim) {
      // the lane locks at `aim`; the time after that is the same in both phases, so it can always be walked out of
      const time = clock(a), aim = H.chargeAim, warn = aim + H.chargeLock * pace(a), run = H.chargeLength / H.chargeSpeed;
      if (time < warn) {
        sim.stop(a, dt);
        if (time < aim) sim.turn(a, a.toPlayer, dt, 4);
        a.dir.copy(a.fwd);
        a.wind = time / warn;
        sim.fx.line(a.pos, a.dir, H.chargeLength, a.radius * 2, a.wind, a.def.color);
      } else if (time < warn + run) {
        a.wind = 0; a.strike = 1;
        a.fwd.copy(a.dir);
        a.vel.copy(a.dir).multiplyScalar(H.chargeSpeed * pace(a));
        if (sim.ram(a, 0.3, a.def.damage)) a.cd2 = 0.9;
      } else {
        a.strike = 0;
        sim.stop(a, dt, 8);
        // before a second rush: long enough that a dash spent on this one is back when the next lane locks
        const again = a.phase === 2 && a.n === 0;
        if (again) sim.turn(a, a.toPlayer, dt, 1.5);
        if (a.t < (warn + run) / pace(a) + (again ? H.chargeAgain : 0.4)) return;
        if (a.phase === 2 && a.n++ === 0) sim.go(a, 'charge'); else rest(a, sim);
      }
    },
  },
};

// ------------------------------------------------------------------ magma
const M = TUNE.boss_magma;
const magma: Attacks = {
  /** Slam, then rings that run along the ground: dash through them. */
  slam: {
    weight: 4,
    start(a, sim) { sim.ctx.vfx.telegraph(a.pos, M.slamRadius, M.slamWarn / pace(a), a.def.color); sim.ctx.audio.play('telegraph', { pos: a.pos }); },
    run(a, dt, sim) {
      sim.stop(a, dt, 14);
      const time = clock(a), next = M.slamWarn + a.n * M.ringGap, rings = a.phase === 2 ? M.rings2 : M.rings;
      if (a.n < rings) {
        a.wind = clamp01(1 - (next - time) / (a.n ? M.ringGap * 0.7 : M.slamWarn));
        a.strike = Math.max(0, a.strike - dt * 5);
        if (time < next) return;
        if (a.n === 0) sim.hitCircle(a.pos, M.slamRadius, a.def.damage * a.power);
        sim.shockwave(a, M.ringDamage, M.ringSpeed, M.ringMax);
        sim.ctx.vfx.burst(a.pos, { color: a.def.color, count: 26, speed: 9 });
        sim.ctx.audio.play('explosion', { pos: a.pos, pitch: 0.7 });
        quake(sim.ctx, 0.35);
        a.n++; a.strike = 1; a.wind = 0;
      } else { a.strike = Math.max(0, a.strike - dt * 3); if (time > next + 0.4) rest(a, sim); }
    },
  },
  bombs: {
    weight: 3,
    start: (a, sim) => { sim.ctx.audio.play('telegraph', { pos: a.pos }); },
    run(a, dt, sim) {
      sim.stop(a, dt); sim.turn(a, a.toPlayer, dt);
      a.wind = clamp01(clock(a) / 0.8);
      if (clock(a) < 0.8 || (a.cd -= dt) > 0) return;
      if (a.n >= (a.phase === 2 ? M.bombs2 : M.bombs)) return rest(a, sim);
      if (a.n % 2 === 0) sim.predict(a, a.target, 0.7); else randomAround(sim.ctx.rng, a.prey.pos, 2.5, 6.5, sim.ctx.world.radius, a.target);
      const dist = Math.max(3, a.pos.angleTo(a.target) * sim.ctx.world.radius);
      sim.lob(a, a.target, Math.max(6, dist / 1.35), M.bombDamage, M.bombSplash, 7.5, 'fireball');
      sim.ctx.audio.play('enemy_shoot', { pos: a.pos, pitch: 0.6 });
      a.n++; a.cd = 0.26;
    },
  },
  /** A flame jet sweeps across the marked cone: outrun it or stand behind the boss. */
  fire: {
    weight: 3,
    start(a, sim) { a.side = sim.ctx.rng.chance(0.5) ? 1 : -1; sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 0.8 }); },
    run(a, dt, sim) {
      const time = clock(a), arc = a.phase === 2 ? M.fireArc2 : M.fireArc, k = clamp01((time - M.fireWarn) / M.fireTime);
      sim.stop(a, dt);
      if (time < M.fireWarn) {
        if (time < M.fireWarn * 0.5) { sim.turn(a, a.toPlayer, dt, 5); }
        a.target.copy(a.fwd);
        a.wind = time / M.fireWarn;
        // edges of the cone; the brighter one is where the jet starts
        for (let i = 0; i < 5; i++) sim.fx.line(a.pos, rotateTangent(_d.copy(a.fwd), a.pos, a.side * arc * (0.5 - i / 4)), M.fireRange, i === 0 ? 1.3 : 0.6, a.wind, a.def.color);
        return;
      }
      a.wind = 0; a.strike = 1;
      a.dir.copy(a.target);
      rotateTangent(a.dir, a.pos, a.side * arc * (0.5 - k));
      a.fwd.copy(a.dir);
      if ((a.cd -= dt) <= 0) {
        a.cd = 0.06;
        sim.shoot(a, _d.copy(a.dir), 15, M.fireRange - a.radius, M.fireDamage, 'flame', { scale: 1.6, radius: 0.45 });
      }
      if (k >= 1) rest(a, sim);
    },
  },
};

// ------------------------------------------------------------------ frost
const F = TUNE.boss_frost;
const frost: Attacks = {
  /** Volleys of shards; every second one is shifted by half a gap. */
  fan: {
    weight: 4,
    start: (a, sim) => { sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 1.3 }); },
    run(a, dt, sim) {
      sim.stop(a, dt); sim.turn(a, a.toPlayer, dt, 4);
      const volleys = a.phase === 2 ? F.volleys2 : F.volleys, warn = a.n === 0 ? F.fanWarn : F.fanWarnNext;
      const shards = F.shards - (a.n % 2);
      a.cd += dt;
      a.wind = clamp01(a.cd / warn);
      a.strike = Math.max(0, a.strike - dt * 5);
      if (a.n >= volleys) { a.wind = 0; if (a.cd > 0.4) rest(a, sim); return; }
      const angle = (i: number) => (i / (shards - 1) - 0.5) * F.fanArc * (shards / F.shards);
      for (let i = 0; i < shards; i++) sim.fx.line(a.pos, rotateTangent(_d.copy(a.fwd), a.pos, angle(i)), 6.5, 0.45, a.wind, a.def.color);
      if (a.cd < warn) return;
      for (let i = 0; i < shards; i++) sim.shoot(a, rotateTangent(_d.copy(a.fwd), a.pos, angle(i)), 13, 20, F.shardDamage, 'shard', { scale: 1.5, radius: 0.32 });
      sim.ctx.audio.play('enemy_shoot', { pos: a.pos, pitch: 1.4 });
      a.n++; a.cd = 0; a.strike = 1;
    },
  },
  /** Swims under the ice, stops, warns, bursts out. a.n: 0 diving, 1 swimming, 2 warning, 3 out. */
  dive: {
    weight: 3,
    start: (a, sim) => { sim.ctx.vfx.ring(a.pos, 3.5, a.def.color, F.diveIn); },
    run(a, dt, sim) {
      const { vfx, audio } = sim.ctx;
      a.cd += dt;
      if (a.n === 0) {
        sim.stop(a, dt);
        a.sink = clamp01(a.cd / F.diveIn);
        a.wind = a.sink;
        if (a.cd >= F.diveIn) { a.targetable = false; a.wind = 0; a.n = 1; a.cd = 0; }
      } else if (a.n === 1) {
        a.sink = 1;
        sim.turn(a, a.toPlayer, dt, 6);
        a.vel.copy(a.fwd).multiplyScalar(a.dist > 0.8 ? F.diveSpeed * pace(a) : 0);
        if (Math.floor(a.cd / 0.09) !== Math.floor((a.cd - dt) / 0.09)) sim.dig(a, 2.4, '#a9dcf5');
        if (a.cd < 0.7 || (a.dist > 1.2 && a.cd < F.diveMax)) return;
        a.vel.set(0, 0, 0);
        vfx.telegraph(a.pos, F.burstRadius, F.burstWarn / pace(a), a.def.color);
        audio.play('telegraph', { pos: a.pos });
        a.n = 2; a.cd = 0;
      } else if (a.n === 2) {
        a.vel.set(0, 0, 0);
        if (a.cd < F.burstWarn) return;
        a.targetable = true; a.sink = 0; a.strike = 1; a.n = 3; a.cd = 0; a.cd2 = 0.5;
        sim.hitCircle(a.pos, F.burstRadius, a.def.damage * a.power);
        vfx.explosion(a.pos, F.burstRadius, a.def.color);
        audio.play('explosion', { pos: a.pos });
        quake(sim.ctx, 0.45);
        if (a.phase === 2) for (let i = 0; i < 14; i++) sim.shoot(a, rotateTangent(_d.copy(a.fwd), a.pos, (i / 14) * Math.PI * 2), 10, 15, F.shardDamage, 'shard', { scale: 1.5, radius: 0.32 });
      } else { a.strike = 1 - clamp01(a.cd / 0.6); if (a.cd > 0.6) rest(a, sim); }
    },
  },
  /** Big circle around the boss: leave it before it closes. Phase 2 adds a ring to dash through. */
  nova: {
    weight: 3,
    start(a, sim) { sim.ctx.vfx.telegraph(a.pos, F.novaRadius, F.novaWarn / pace(a), a.def.color); sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 0.7 }); },
    run(a, dt, sim) {
      sim.stop(a, dt, 14);
      if (a.n === 0) {
        a.wind = clamp01(clock(a) / F.novaWarn);
        if (clock(a) < F.novaWarn) return;
        sim.hitCircle(a.pos, F.novaRadius, F.novaDamage * a.power, F.novaSlow, F.novaSlowTime);
        // no vfx.explosion here: its smoke at this size would hide the player and the ring that follows
        sim.ctx.vfx.ring(a.pos, F.novaRadius, a.def.color, 0.35);
        sim.ctx.vfx.burst(a.pos, { color: a.def.color, count: 60, speed: 16, size: 0.35, life: 0.5 });
        sim.ctx.audio.play('explosion', { pos: a.pos, pitch: 1.4 });
        quake(sim.ctx, 0.35);
        if (a.phase === 2) sim.shockwave(a, F.novaDamage * 0.7, 9, 18, F.novaSlow);
        a.n = 1; a.wind = 0; a.strike = 1; a.cd = 0;
      } else { a.cd += dt; a.strike = 1 - clamp01(a.cd / 0.6); if (a.cd > 0.6) rest(a, sim); }
    },
  },
};

export const BOSS_BRAINS: Record<BossId, Brain> = {
  boss_hive: boss(hive, { rest: H.rest, contact: H.contact, keep: 4 }),
  boss_magma: boss(magma, { rest: M.rest, contact: M.contact, keep: 4 }),
  boss_frost: boss(frost, { rest: F.rest, contact: F.contact, keep: 7 }),
};

import { Vector3 } from 'three';
import { quake } from '../core/coop';
import { randomAround, rotateTangent } from '../core/sphere';
import type { BossId } from '../core/types';
import type { Actor } from './actor';
import { TUNE, WAVES } from './data';
import type { Brain, EnemySim } from './sim';

const _d = new Vector3(), _p = new Vector3(), _e = new Vector3();
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Attack states end by calling `rest`. */
interface Attack { weight: number; start(a: Actor, sim: EnemySim): void; run: Brain }
type Attacks = Record<string, Attack>;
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
    if (a.t * pace(a) < cfg.rest || a.dist > 19 || !a.seen) return;
    const pick = sim.ctx.rng.weighted(names.filter((n) => n !== a.lastAttack), (n) => attacks[n]!.weight);
    a.lastAttack = pick;
    a.n = 0; a.cd = 0;
    sim.go(a, pick);
    attacks[pick]!.start(a, sim);
  };
}
/** `a.t` advances in real time; attack timers use this clock so phase 2 is faster. */
const clock = (a: Actor) => a.t * pace(a);

// ------------------------------------------------------------------ attacks that several bosses share
/** One long rush along a marked lane, two in phase 2. */
const rush = (t: { aim: number; lock: number; again: number; speed: number; length: number }): Attack => ({
  weight: 3,
  start: (a, sim) => { sim.ctx.audio.play('boss_roar', { pos: a.pos, volume: 0.6 }); },
  run(a, dt, sim) {
    // the lane locks at `aim`; the time after that is the same in both phases, so it can always be walked out of
    const time = clock(a), aim = t.aim, warn = aim + t.lock * pace(a), run = t.length / t.speed;
    if (time < warn) {
      sim.stop(a, dt);
      if (time < aim) sim.turn(a, a.toPlayer, dt, 4);
      a.dir.copy(a.fwd);
      a.wind = time / warn;
      sim.fx.line(a.pos, a.dir, t.length, a.radius * 2, a.wind, a.def.color);
    } else if (time < warn + run) {
      a.wind = 0; a.strike = 1;
      a.fwd.copy(a.dir);
      a.vel.copy(a.dir).multiplyScalar(t.speed * pace(a));
      if (sim.ram(a, 0.3, a.def.damage)) a.cd2 = 0.9;
    } else {
      a.strike = 0;
      sim.stop(a, dt, 8);
      // before a second rush: long enough that a dash spent on this one is back when the next lane locks
      const again = a.phase === 2 && a.n === 0;
      if (again) sim.turn(a, a.toPlayer, dt, 1.5);
      if (a.t < (warn + run) / pace(a) + (again ? t.again : 0.4)) return;
      if (a.phase === 2 && a.n++ === 0) sim.go(a, a.state); else rest(a, sim);
    }
  },
});

/** Slam, then rings that run along the ground: dash through them. */
const slam = (t: { warn: number; radius: number; rings: number; rings2: number; gap: number; speed: number; max: number; damage: number; slow: number }): Attack => ({
  weight: 4,
  start(a, sim) { sim.ctx.vfx.telegraph(a.pos, t.radius, t.warn / pace(a), a.def.color); sim.ctx.audio.play('telegraph', { pos: a.pos }); },
  run(a, dt, sim) {
    sim.stop(a, dt, 14);
    const time = clock(a), next = t.warn + a.n * t.gap, rings = a.phase === 2 ? t.rings2 : t.rings;
    if (a.n < rings) {
      a.wind = clamp01(1 - (next - time) / (a.n ? t.gap * 0.7 : t.warn));
      a.strike = Math.max(0, a.strike - dt * 5);
      if (time < next) return;
      if (a.n === 0) sim.hitCircle(a.pos, t.radius, a.def.damage * a.power);
      sim.shockwave(a, t.damage, t.speed, t.max, t.slow);
      sim.ctx.vfx.burst(a.pos, { color: a.def.color, count: 26, speed: 9 });
      sim.ctx.audio.play('explosion', { pos: a.pos, pitch: 0.7 });
      quake(sim.ctx, 0.35);
      a.n++; a.strike = 1; a.wind = 0;
    } else { a.strike = Math.max(0, a.strike - dt * 3); if (time > next + 0.4) rest(a, sim); }
  },
});

/** Lobs on the player and around them. */
const bombard = (t: { count: number; count2: number; warn: number; damage: number; splash: number; flight: number; arc: number; gap: number }, look: 'fireball' | 'stolen' | 'boulder'): Attack => ({
  weight: 3,
  start: (a, sim) => { sim.ctx.audio.play('telegraph', { pos: a.pos }); },
  run(a, dt, sim) {
    sim.stop(a, dt); sim.turn(a, a.toPlayer, dt);
    a.wind = clamp01(clock(a) / t.warn);
    if (clock(a) < t.warn || (a.cd -= dt) > 0) return;
    if (a.n >= (a.phase === 2 ? t.count2 : t.count)) return rest(a, sim);
    if (a.n % 2 === 0) sim.predict(a, a.target, 0.7); else randomAround(sim.ctx.rng, a.prey.pos, 2.5, 6.5, sim.ctx.world.radius, a.target);
    const dist = Math.max(3, a.pos.angleTo(a.target) * sim.ctx.world.radius);
    sim.lob(a, a.target, Math.max(6, dist / t.flight), t.damage, t.splash, t.arc, look);
    sim.ctx.audio.play('enemy_shoot', { pos: a.pos, pitch: 0.6 });
    a.n++; a.cd = t.gap;
  },
});

/** Volleys of shards; every second one is shifted by half a gap. */
const fan = (t: { warn: number; warnNext: number; volleys: number; volleys2: number; shots: number; arc: number; damage: number; speed: number; range: number }, look: 'shard' | 'coal'): Attack => ({
  weight: 4,
  start: (a, sim) => { sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 1.3 }); },
  run(a, dt, sim) {
    sim.stop(a, dt); sim.turn(a, a.toPlayer, dt, 4);
    const volleys = a.phase === 2 ? t.volleys2 : t.volleys, warn = a.n === 0 ? t.warn : t.warnNext;
    const shards = t.shots - (a.n % 2);
    a.cd += dt;
    a.wind = clamp01(a.cd / warn);
    a.strike = Math.max(0, a.strike - dt * 5);
    if (a.n >= volleys) { a.wind = 0; if (a.cd > 0.4) rest(a, sim); return; }
    const angle = (i: number) => (i / (shards - 1) - 0.5) * t.arc * (shards / t.shots);
    for (let i = 0; i < shards; i++) sim.fx.line(a.pos, rotateTangent(_d.copy(a.fwd), a.pos, angle(i)), 6.5, 0.45, a.wind, a.def.color);
    if (a.cd < warn) return;
    for (let i = 0; i < shards; i++) sim.shoot(a, rotateTangent(_d.copy(a.fwd), a.pos, angle(i)), t.speed, t.range, t.damage, look, { scale: 1.5, radius: 0.32 });
    sim.ctx.audio.play('enemy_shoot', { pos: a.pos, pitch: 1.4 });
    a.n++; a.cd = 0; a.strike = 1;
  },
});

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
  charge: rush(H.rush),
};

// ------------------------------------------------------------------ magma
const M = TUNE.boss_magma;
const magma: Attacks = {
  slam: slam(M.slam),
  bombs: bombard(M.bombs, 'fireball'),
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
  fan: fan(F.fan, 'shard'),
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
        if (a.phase === 2) for (let i = 0; i < 14; i++) sim.shoot(a, rotateTangent(_d.copy(a.fwd), a.pos, (i / 14) * Math.PI * 2), 10, 15, F.fan.damage, 'shard', { scale: 1.5, radius: 0.32 });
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

// ------------------------------------------------------------------ humbug
const B = TUNE.boss_humbug;
const humbug: Attacks = {
  gifts: bombard(B.gifts, 'stolen'),
  slam: slam(B.slam),
  rush: rush(B.rush),
  coal: fan(B.coal, 'coal'),
  /** Opens the sack: goblins jump out, and presents that tick. */
  sack: {
    weight: 2.5,
    start: (a, sim) => { sim.ctx.vfx.ring(a.pos, 4.5, a.def.color, 1); },
    run(a, dt, sim) {
      sim.stop(a, dt); sim.turn(a, a.toPlayer, dt);
      a.wind = clamp01(clock(a) / B.sack.warn);
      if (clock(a) < B.sack.warn) return;
      const late = a.phase === 2;
      for (let i = late ? B.sack.bombs2 : B.sack.bombs; i > 0; i--) sim.birth(a, B.sack.maxChildren, WAVES.addsAlive, 'present');
      for (let i = late ? B.sack.births2 : B.sack.births; i > 0; i--) sim.birth(a, B.sack.maxChildren, WAVES.addsAlive);
      rest(a, sim);
    },
  },
};

// ------------------------------------------------------------------ titan
const T = TUNE.boss_titan;
const titan: Attacks = {
  slam: slam(T.slam),
  rocks: bombard(T.rocks, 'boulder'),
  /** The ground breaks open in straight lines, one of them towards the player. In phase 2 a second star follows, turned by half a gap. */
  cracks: {
    weight: 4,
    start(a, sim) { a.dir.copy(a.toPlayer); sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 0.6 }); },
    run(a, dt, sim) {
      const { vfx, audio } = sim.ctx, c = T.cracks, late = a.phase === 2, rays = late ? c.rays2 : c.rays, warn = a.n ? c.again : c.warn;
      sim.stop(a, dt, 14); sim.turn(a, a.dir, dt);
      a.cd += dt;
      a.strike = Math.max(0, a.strike - dt * 3);
      if (a.n >= (late ? c.rows2 : c.rows)) { a.wind = 0; if (a.cd > 0.6) rest(a, sim); return; }
      a.wind = clamp01(a.cd / warn);
      const ray = (i: number) => rotateTangent(_d.copy(a.dir), a.pos, ((i + a.n / 2) * Math.PI * 2) / rays), open = a.cd >= warn;
      for (let i = 0; i < rays; i++) {
        sim.fx.line(a.pos, ray(i), c.length, c.width * 2, a.wind, a.def.color);
        if (!open) continue;
        sim.hitLine(a, _d, c.length, c.width, c.damage);
        for (let m = a.radius; m < c.length; m += 2.2) vfx.burst(sim.point(a.pos, ray(i), m, _p), { color: i % 2 ? a.def.color : '#b8b294', count: 5, speed: 6 });
      }
      if (!open) return;
      audio.play('explosion', { pos: a.pos, pitch: 0.6 });
      quake(sim.ctx, 0.4);
      a.n++; a.cd = 0; a.wind = 0; a.strike = 1;
    },
  },
};

// ------------------------------------------------------------------ king
const K = TUNE.boss_king;
const king: Attacks = {
  rush: rush(K.rush),
  slam: slam(K.slam),
  /** Rays of light that turn like the spokes of a wheel. The first ones leave a gap where the player stands. */
  rays: {
    weight: 4,
    start(a, sim) {
      a.side = sim.ctx.rng.chance(0.5) ? 1 : -1;
      rotateTangent(a.dir.copy(a.toPlayer), a.pos, Math.PI / (a.phase === 2 ? K.rays.count2 : K.rays.count));
      sim.ctx.audio.play('telegraph', { pos: a.pos, pitch: 0.7 });
    },
    run(a, dt, sim) {
      const r = K.rays, late = a.phase === 2, count = late ? r.count2 : r.count, lit = clock(a) >= r.warn, { radius } = sim.ctx.world;
      sim.stop(a, dt, 14);
      a.wind = lit ? 0 : clock(a) / r.warn;
      a.strike = lit ? 1 : 0;
      if (lit) { rotateTangent(a.dir, a.pos, a.side * r.turn * dt); a.fwd.copy(a.dir); } else sim.turn(a, a.dir, dt);
      if (lit && a.n === 0) { a.n = 1; sim.ctx.audio.play('shoot_rail', { pos: a.pos, pitch: 0.6 }); quake(sim.ctx, 0.3); }
      const flash = lit && (a.cd -= dt) <= 0;
      if (flash) a.cd = 0.05;
      for (let i = 0; i < count; i++) {
        rotateTangent(_d.copy(a.dir), a.pos, (i * Math.PI * 2) / count);
        sim.fx.line(a.pos, _d, r.length, r.width * 2, lit ? 1 : a.wind, a.def.color);
        if (!lit) continue;
        sim.hitLine(a, _d, r.length, r.width, r.damage);
        if (flash) sim.ctx.vfx.beam(_p.copy(a.pos).setLength(radius + 1.8), sim.point(a.pos, _d, r.length, _e).setLength(radius + 0.9), { color: a.def.color, width: 0.4, duration: 0.11 });
      }
      if (clock(a) > r.warn + (late ? r.time2 : r.time)) rest(a, sim);
    },
  },
  /** Calls archers and rats out of the walls. */
  guard: {
    weight: 2.5,
    start: (a, sim) => { sim.ctx.vfx.ring(a.pos, 4.5, a.def.color, 1); sim.ctx.audio.play('boss_roar', { pos: a.pos, volume: 0.6, pitch: 1.2 }); },
    run(a, dt, sim) {
      const g = K.guard, late = a.phase === 2;
      sim.stop(a, dt); sim.turn(a, a.toPlayer, dt);
      a.wind = clamp01(clock(a) / g.warn);
      if (clock(a) < g.warn) return;
      for (let i = late ? g.archers2 : g.archers; i > 0; i--) sim.birth(a, g.maxChildren, WAVES.addsAlive, 'archer');
      for (let i = late ? g.births2 : g.births; i > 0; i--) sim.birth(a, g.maxChildren, WAVES.addsAlive);
      rest(a, sim);
    },
  },
};

export const BOSS_BRAINS: Record<BossId, Brain> = {
  boss_hive: boss(hive, { rest: H.rest, contact: H.contact, keep: 4 }),
  boss_magma: boss(magma, { rest: M.rest, contact: M.contact, keep: 4 }),
  boss_frost: boss(frost, { rest: F.rest, contact: F.contact, keep: 7 }),
  boss_humbug: boss(humbug, { rest: B.rest, contact: B.contact, keep: 4.5 }),
  boss_titan: boss(titan, { rest: T.rest, contact: T.contact, keep: 4.5 }),
  boss_king: boss(king, { rest: K.rest, contact: K.contact, keep: 4.5 }),
};

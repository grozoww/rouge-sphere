import { Vector3 } from 'three';
import { anyTangent, directionTo, moveOnSphere, pointAt, randomAround, rotateTangent, toTangent } from '../core/sphere';
import { nearestSeat, quake, randomSeat } from '../core/coop';
import type { Ctx, DamageOpts, Enemy, EnemyId, EnemySystem, PlanetId, ProjectileSpec, Ways } from '../core/types';
import { BOSS_IDS } from '../core/types';
import { makeActor, type Actor } from './actor';
import { BRAINS } from './brains';
import { BOSS_BRAINS } from './bosses';
import { BOMBS, DEATH_TIME, DEFS, ELITE, EMERGE_TIME, STATUS, TEAM, TUNE, WAVES, scaleDamage, scaleHp, teamScale } from './data';
import { Grid } from './grid';
import { GroundFx } from './groundfx';
import { EnemyRenderer } from './renderer';

export type Brain = (a: Actor, dt: number, sim: EnemySim) => void;

/** Ring that runs along the ground from a slam. */
export interface Shockwave { pos: Vector3; r: number; max: number; speed: number; damage: number; color: string; /** Players it has passed, one bit per seat. */ hits: number; slow: number }
interface Blast { pos: Vector3; t: number; radius: number; damage: number; enemyDamage: number; color: string; by: number | undefined }

const BRAIN_TABLE: Record<EnemyId, Brain> = { ...BRAINS, ...BOSS_BRAINS };
const isBoss = (t: EnemyId) => (BOSS_IDS as readonly string[]).includes(t);
const _v = new Vector3(), _w = new Vector3(), _u = new Vector3(), _step = new Vector3(), _before = new Vector3();
const near: Actor[] = [];
/** Another player must be this much closer before a hunter changes its mind. */
const SWITCH = 0.7;
/** Planets with walls: seconds between two measurements of the way to the players, and between two looks of one enemy. */
const FLOOD = 0.25, LOOK = 0.15;
/** Added to the way around a wall: further than any attack reaches, and far enough to hurry. */
const UNSEEN = 14;

export class EnemySim implements EnemySystem {
  /** Set by the wave system when only leftovers remain: everybody comes to the player and births stop. */
  hunt = false;
  readonly shockwaves: Shockwave[] = [];
  readonly fx: GroundFx;
  private actors: Actor[] = [];
  private dead: Actor[] = [];
  private blasts: Blast[] = [];
  private grid = new Grid();
  private dirty = true;
  private nextId = 1;
  private renderer: EnemyRenderer;
  private floodT = 0;
  private goals: Vector3[] = [];
  private goalSeats: number[] = [];

  constructor(readonly ctx: Ctx) {
    this.renderer = new EnemyRenderer(ctx);
    this.fx = new GroundFx(ctx);
    ctx.events.on('planet:loaded', ({ planet }) => this.renderer.prepare(planet as PlanetId));
  }

  get list(): readonly Enemy[] { return this.actors; }

  // ------------------------------------------------------------ interface
  spawn(type: EnemyId, pos?: Vector3, opts: { elite?: boolean; poor?: boolean } = {}): Actor {
    const { ctx } = this, R = ctx.world.radius, def = DEFS[type], boss = isBoss(type), elite = !!opts.elite && !boss;
    const a = makeActor(this.nextId++, type, def, boss, elite, ctx.rng.next(), ctx.seats[0]!.ctx.player);
    const wave = ctx.waves?.wave ?? 0, difficulty = ctx.world.planet.difficulty;
    a.poor = opts.poor ?? false;
    a.size = elite ? ELITE.size : 1;
    a.radius = def.radius * a.size;
    a.maxHp = a.hp = Math.round(def.hp * scaleHp(difficulty, wave, boss, def.hpShare) * (elite ? ELITE.hp : 1) * teamScale(ctx.seats.length, boss ? TEAM.bossHp : TEAM.hp));
    a.power = scaleDamage(difficulty, wave, boss) * (elite ? ELITE.damage : 1);
    if (pos) a.pos.copy(pos).setLength(R); else this.freeSpot(a.pos, 14, 22, a.radius);
    a.prey = nearestSeat(ctx, a.pos).ctx.player;
    if (directionTo(a.pos, a.prey.pos, a.fwd).lengthSq() === 0) anyTangent(a.pos, a.fwd);
    a.emerge = boss ? EMERGE_TIME * 1.6 : EMERGE_TIME;
    a.cd = ctx.rng.range(0.2, 1.2);
    a.cd2 = 1;
    if (def.flies) a.height = 0;
    this.actors.push(a);
    this.dirty = true;
    ctx.vfx.telegraph(a.pos, a.radius * 1.5, a.emerge, def.color);
    if (boss) ctx.audio.play('boss_roar', { pos: a.pos });
    ctx.events.emit('enemy:spawned', { enemy: a });
    return a;
  }

  damage(enemy: Enemy, amount: number, opts: DamageOpts = {}): number {
    const a = enemy as Actor;
    if (!a.alive || !a.targetable || amount <= 0) return 0;
    if (opts.by !== undefined) a.by = opts.by;
    if (opts.from && this.shielded(a, opts.from)) {
      a.shieldHit = 1;
      this.wearShield(a, amount);
      this.ctx.events.emit('enemy:hit', { enemy: a, amount: 0, crit: false, blocked: true, by: a.by });
      return 0;
    }
    if (opts.knockback && a.def.knockResist < 1) {
      a.knock.addScaledVector(opts.knockback, (1 - a.def.knockResist) / a.size);
      if (a.knock.length() > 14) a.knock.setLength(14);
      toTangent(a.knock, a.pos);
    }
    if (opts.status) this.applyStatus(a, opts.status, amount);
    a.flash = 1;
    return this.wound(a, amount, !!opts.crit);
  }

  query(pos: Vector3, radius: number, out: Enemy[] = []): Enemy[] {
    this.touch(pos, radius, out as Actor[]);
    let n = 0;
    for (const e of out) if (e.targetable) out[n++] = e;
    out.length = n;
    return out;
  }

  /** One dot product per enemy: cheaper than walking grid cells for the long ranges it is used with. */
  nearest(pos: Vector3, maxDist: number, exclude?: ReadonlySet<Enemy>): Enemy | null {
    const R = this.ctx.world.radius;
    let best: Actor | null = null, min = R * R * Math.cos(Math.min(Math.PI, maxDist / R));
    for (const a of this.actors) {
      if (!a.alive || !a.targetable || exclude?.has(a)) continue;
      const d = a.pos.dot(pos);
      if (d > min) { min = d; best = a; }
    }
    return best;
  }

  killAll() { for (let i = 0; i < this.actors.length; i++) if (this.actors[i]!.alive) this.kill(this.actors[i]!, true); }

  reset() {
    this.actors.length = this.dead.length = this.blasts.length = this.shockwaves.length = 0;
    this.hunt = false;
    this.dirty = true;
    this.floodT = 0;
    this.fx.reset();
  }

  // ------------------------------------------------------------ simulation
  update(dt: number) {
    const { ctx, actors } = this;
    let n = 0;
    for (const a of actors) if (a.alive) actors[n++] = a;
    actors.length = n;
    this.dirty = true;
    this.fx.clear();
    if ((this.floodT -= dt) <= 0) this.measure();
    for (let i = this.dead.length - 1; i >= 0; i--) if ((this.dead[i]!.dying -= dt) <= 0) this.dead.splice(i, 1);
    for (let i = 0; i < n; i++) {
      const a = actors[i]!;
      a.flash = Math.max(0, a.flash - dt * 9);
      a.shieldHit = Math.max(0, a.shieldHit - dt * 6);
      if (a.emerge > 0 && (a.emerge -= dt) <= 0) ctx.vfx.burst(a.pos, { color: a.def.color, count: a.boss ? 40 : 6, speed: 4 });
      if (ctx.debug.freezeEnemies) continue;
      this.tickStatus(a, dt);
      if (a.alive && a.emerge <= 0) this.step(a, dt);
    }
    if (ctx.debug.freezeEnemies) return;
    this.separate(dt);
    this.dirty = true;
    this.updateBlasts(dt);
    this.updateShockwaves(dt);
  }

  render() {
    this.renderer.draw(this.actors, this.dead);
    this.fx.draw(this.shockwaves);
  }

  private step(a: Actor, dt: number) {
    const { ctx } = this, R = ctx.world.radius;
    this.choosePrey(a);
    a.dist = a.pos.angleTo(a.prey.pos) * R;
    directionTo(a.pos, a.prey.pos, a.toPlayer);
    if (ctx.world.ways) this.findWay(a, ctx.world.ways, dt);
    if (a.toPlayer.lengthSq() === 0) a.toPlayer.copy(a.fwd);
    if (a.frozenT > 0) a.vel.set(0, 0, 0);
    else { a.t += dt; a.cd2 -= dt; if (!a.boss) a.cd -= dt; BRAIN_TABLE[a.type](a, dt, this); }
    if (!a.alive) return;

    _step.copy(a.vel).add(a.knock);
    const speed = _step.length();
    _before.copy(a.pos);
    moveOnSphere(a.pos, _step, dt, R);
    a.walk += a.vel.length() * dt;
    a.knock.multiplyScalar(Math.exp(-7 * dt));
    a.blockedByWall = this.solid(a) && ctx.world.collide(a.pos, Math.min(a.radius, 1.1));
    // pushed back by an obstacle for a while: go around it
    a.stuck = speed > 1 && a.blockedByWall && a.pos.distanceTo(_before) < speed * dt * 0.35 ? a.stuck + dt : Math.max(0, a.stuck - dt * 0.6);
  }
  /** The nearest player who stands. It never changes in the middle of an attack, unless the target goes down. */
  private choosePrey(a: Actor) {
    const { ways } = this.ctx.world;
    if (this.ctx.seats.length > 1 && ways) {
      // the nearest on foot, not through the wall
      const seat = this.ctx.seats[this.goalSeats[ways.target(a.pos)] ?? -1];
      if (seat && (!a.prey.alive || a.state === 'chase' && a.wayT <= 0)) a.prey = seat.ctx.player;
      return;
    }
    if (this.ctx.seats.length === 1) { a.prey = this.ctx.seats[0]!.ctx.player; return; }
    const best = nearestSeat(this.ctx, a.pos).ctx.player;
    if (best === a.prey) return;
    const free = a.state === 'chase' || a.state === 'under';
    if (!a.prey.alive || free && a.pos.angleTo(best.pos) < a.pos.angleTo(a.prey.pos) * SWITCH) a.prey = best;
  }
  /** Counts the way to every player who stands. Also called when somebody is about to ask for it. */
  measure() {
    const { ways } = this.ctx.world;
    if (!ways) return;
    this.floodT = FLOOD;
    this.goals.length = this.goalSeats.length = 0;
    for (const s of this.ctx.seats) if (s.ctx.player.alive) { this.goals.push(s.ctx.player.pos); this.goalSeats.push(s.index); }
    ways.flood(this.goals);
  }
  private findWay(a: Actor, ways: Ways, dt: number) {
    if ((a.wayT -= dt) <= 0) {
      a.wayT = LOOK * (0.8 + a.seed * 0.4);
      a.seen = ways.clear(a.pos, a.prey.pos);
      if (!a.seen && !ways.next(a.pos, a.way)) a.way.copy(a.prey.pos);
    }
    if (a.seen) return;
    a.dist = Math.max(a.dist, Math.min(ways.distance(a.pos), 200)) + UNSEEN;
    if (a.state === 'chase') directionTo(a.pos, a.way, a.toPlayer);
  }
  /** Moving along the sphere tilts the tangent plane: put every stored direction back on it. */
  private onTangent(a: Actor) {
    if (toTangent(a.fwd, a.pos).lengthSq() < 1e-6) anyTangent(a.pos, a.fwd); else a.fwd.normalize();
    toTangent(a.vel, a.pos); toTangent(a.knock, a.pos); toTangent(a.dir, a.pos);
    if (a.dir.lengthSq() > 1e-9) a.dir.normalize();
  }
  /** Stopped by obstacles. Flyers pass over everything but the walls of a building. */
  private solid(a: Actor) { return this.grounded(a) || (!!a.def.flies && !!this.ctx.world.ways); }
  private grounded(a: Actor) { return !a.def.flies && a.height < 0.8 && a.sink < 0.6; }

  /** Only bodies in the same layer push each other: 0 ground, 1 underground, 2 flying, -1 in mid-jump. */
  private layer(a: Actor) { return a.def.flies ? 2 : a.sink > 0.6 ? 1 : a.height > 0.8 ? -1 : 0; }

  /** Soft push apart, then keep bodies out of the players and out of obstacles. */
  private separate(dt: number) {
    const { ctx } = this, R = ctx.world.radius, k = Math.min(1, dt * 28);
    this.index();
    for (const a of this.actors) {
      const layer = this.layer(a);
      if (!a.alive || layer < 0) continue;
      for (const b of this.grid.touch(a.pos, a.radius, R, near)) {
        if (b.id <= a.id || this.layer(b) !== layer) continue;
        _v.subVectors(a.pos, b.pos);
        const d = _v.length(), gap = (a.radius + b.radius) * 0.95 - d;
        if (gap <= 0) continue;
        if (d < 1e-3) anyTangent(a.pos, _v); else _v.divideScalar(d);
        const ma = a.radius * a.radius, mb = b.radius * b.radius;
        a.pos.addScaledVector(_v, gap * k * (mb / (ma + mb))).setLength(R);
        b.pos.addScaledVector(_v, -gap * k * (ma / (ma + mb))).setLength(R);
      }
    }
    for (const a of this.actors) {
      if (!a.alive) continue;
      if (!this.grounded(a)) {
        if (this.solid(a)) ctx.world.collide(a.pos, Math.min(a.radius, 1.1));
        this.onTangent(a);
        continue;
      }
      for (const { ctx: { player } } of ctx.seats) {
        const gap = (a.radius + player.radius) * 0.9 - a.pos.distanceTo(player.pos);
        if (gap <= 0 || !player.alive) continue;
        directionTo(player.pos, a.pos, _v);
        if (_v.lengthSq() === 0) anyTangent(player.pos, _v);
        a.pos.addScaledVector(_v, gap).setLength(R);
      }
      ctx.world.collide(a.pos, Math.min(a.radius, 1.1));
      a.pos.setLength(R);
      this.onTangent(a);
    }
  }

  private updateBlasts(dt: number) {
    const { ctx } = this;
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const b = this.blasts[i]!;
      if ((b.t -= dt) > 0) continue;
      this.blasts.splice(i, 1);
      ctx.vfx.explosion(b.pos, b.radius, b.color);
      ctx.audio.play('explosion', { pos: b.pos });
      this.hitCircle(b.pos, b.radius, b.damage);
      if (b.enemyDamage > 0) for (const e of this.query(b.pos, b.radius, [])) {
        directionTo(b.pos, e.pos, _u).multiplyScalar(7);
        this.damage(e, b.enemyDamage, { by: b.by, knockback: _u, from: b.pos });
      }
      quake(ctx, 0.35, b.pos, 14);
    }
  }

  private updateShockwaves(dt: number) {
    const { seats, world } = this.ctx;
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i]!, before = s.r;
      s.r += s.speed * dt;
      for (const { index, ctx: { player } } of seats) {
        const d = s.pos.angleTo(player.pos) * world.radius;
        if (s.hits & (1 << index) || d >= s.r + player.radius || d <= before - player.radius) continue;
        s.hits |= 1 << index;
        if (!player.invulnerable) { player.takeDamage(s.damage, s.pos); if (s.slow > 0) player.slow(s.slow, 1.5); }
      }
      if (s.r >= s.max) this.shockwaves.splice(i, 1);
    }
  }

  // ------------------------------------------------------------ damage internals
  private index() { if (this.dirty) { this.grid.rebuild(this.actors); this.dirty = false; } }
  private touch(pos: Vector3, radius: number, out: Actor[]) { this.index(); return this.grid.touch(pos, radius, this.ctx.world.radius, out); }

  /** The shield covers a cone in front; it is open while the shielder strikes, recovers or is broken. */
  private shielded(a: Actor, from: Vector3) {
    if (a.type !== 'shielder' || a.frozenT > 0 || a.state === 'bash' || a.state === 'recover' || a.state === 'broken') return false;
    return directionTo(a.pos, from, _w).dot(a.fwd) > Math.cos(TUNE.shielder.arc);
  }

  /** Enough blocked damage (`n`) knocks the shield aside, so a lone player is never stuck. */
  private wearShield(a: Actor, amount: number) {
    if ((a.n += amount) < a.maxHp * TUNE.shielder.guard) return;
    a.n = 0;
    a.wind = 0; a.strike = 1;
    this.go(a, 'broken');
    this.ctx.vfx.burst(a.pos, { color: a.def.color, count: 16, speed: 6 });
  }

  private wound(a: Actor, amount: number, crit: boolean): number {
    if (a.shockT > 0) amount *= STATUS.shock.bonus;
    amount = this.ctx.debug.oneHitKill ? a.hp : Math.min(a.hp, amount);
    a.hp -= amount;
    this.ctx.events.emit('enemy:hit', { enemy: a, amount, crit, blocked: false, by: a.by });
    if (a.hp <= 1e-6 && a.alive) this.kill(a, false);
    return amount;
  }

  /** `quiet` kills (debug, boss death) skip death explosions. */
  private kill(a: Actor, quiet: boolean) {
    a.alive = false;
    a.hp = 0;
    a.dying = a.boss ? DEATH_TIME * 3 : DEATH_TIME;
    if (a.owner) a.owner.children--;
    this.dead.push(a);
    const { vfx, events } = this.ctx;
    vfx.burst(a.pos, { color: a.def.color, count: a.boss ? 80 : a.elite ? 24 : 10, speed: a.boss ? 10 : 6 });
    const t = BOMBS[a.type];
    if (t && !quiet) {
      if (a.state === 'boom') this.blast(a.pos, 0, t.splash * a.size, a);
      else { vfx.telegraph(a.pos, t.splash * a.size, t.deathFuse, a.def.color); this.blast(a.pos, t.deathFuse, t.splash * a.size, a); }
    }
    if (a.boss) {
      vfx.explosion(a.pos, 6, a.def.color);
      quake(this.ctx, 0.8);
      this.shockwaves.length = 0;
    }
    events.emit('enemy:killed', { enemy: a, by: a.by });
    if (a.boss) this.killAll();
  }

  private applyStatus(a: Actor, kind: NonNullable<DamageOpts['status']>, amount: number) {
    const s = STATUS;
    if (kind === 'burn') { a.burnDps = Math.max(a.burnT > 0 ? a.burnDps : 0, s.burn.minDps, amount * s.burn.hitShare); a.burnT = s.burn.time; }
    else if (kind === 'poison') {
      if (a.poisonT <= 0) a.poisonStacks = a.poisonDps = 0;
      a.poisonStacks = Math.min(s.poison.maxStacks, a.poisonStacks + 1);
      a.poisonDps = Math.max(a.poisonDps, s.poison.minDps, amount * s.poison.hitShare);
      a.poisonT = s.poison.time;
    } else if (kind === 'shock') a.shockT = s.shock.time;
    else {
      a.slowT = s.freeze.time;
      if (a.boss || a.freezeImmuneT > 0 || a.frozenT > 0 || a.emerge > 0) return;
      if (++a.chill >= s.freeze.hitsToFreeze) {
        a.chill = 0;
        a.frozenT = s.freeze.frozen;
        this.interrupt(a);
      }
    }
  }
  /** Drops the current attack. Only reachable for enemies that can be hit, so never in mid-air or underground. */
  private interrupt(a: Actor) { a.state = 'chase'; a.t = 0; a.cd = Math.max(a.cd, 0.6); a.wind = a.strike = 0; a.height = a.def.flies ? a.height : 0; }

  private tickStatus(a: Actor, dt: number) {
    if (a.freezeImmuneT > 0) a.freezeImmuneT -= dt;
    if (a.frozenT > 0 && (a.frozenT -= dt) <= 0) a.freezeImmuneT = STATUS.freeze.immune;
    if (a.slowT > 0 && (a.slowT -= dt) <= 0) a.chill = 0;
    if (a.shockT > 0) a.shockT -= dt;
    if (a.burnT <= 0 && a.poisonT <= 0) { a.dotT = 0; return; }
    a.dotT += dt;
    a.burnT -= dt; a.poisonT -= dt;
    // the epsilon keeps the last tick when both timers end on the same frame
    if (a.dotT < STATUS.tick - 1e-6) return;
    a.dotT -= STATUS.tick;
    const dps = (a.burnT > -STATUS.tick ? a.burnDps : 0) + (a.poisonT > -STATUS.tick ? a.poisonDps * a.poisonStacks : 0);
    if (a.burnT <= 0) a.burnDps = 0;
    if (a.poisonT <= 0) a.poisonDps = a.poisonStacks = 0;
    if (dps > 0) this.wound(a, dps * STATUS.tick, false);
  }

  // ------------------------------------------------------------ toolbox for the brains
  go(a: Actor, state: string) { a.state = state; a.t = 0; a.hits = 0; }

  /** Current speed: base, elite, chill, and catching up when the player is far away. */
  speed(a: Actor) {
    let s = a.def.speed * (a.elite ? ELITE.speed : 1);
    // hunters outrun the player (7.5 m/s) until they are close, so nobody can be dragged along forever
    if (!a.boss && this.hunt && a.dist > 7) s = Math.max(s, a.dist > 18 ? 9.5 : 8.2);
    else if (!a.boss && a.dist > 18) s = Math.max(s * 1.5, 6);
    if (a.slowT > 0) s *= a.boss ? STATUS.freeze.bossSlow : STATUS.freeze.slow;
    return s;
  }

  turn(a: Actor, dir: Vector3, dt: number, rate = a.def.turn) {
    _u.copy(a.pos).normalize();
    const angle = Math.atan2(_w.crossVectors(a.fwd, dir).dot(_u), a.fwd.dot(dir)), max = rate * dt;
    a.fwd.applyAxisAngle(_u, Math.max(-max, Math.min(max, angle)));
  }

  /** Walk along tangent `dir`, bending around obstacles. `face` = false keeps the current facing. */
  walk(a: Actor, dir: Vector3, speed: number, dt: number, face = true) {
    _step.copy(dir);
    if (this.solid(a)) {
      if ((a.avoidT -= dt) <= 0) { a.avoidT = 0.12; a.avoid = this.lookAhead(a, dir); }
      if (a.avoid !== 0) rotateTangent(_step, a.pos, a.avoid);
    }
    if (face) this.turn(a, _step, dt);
    a.vel.lerp(_step.multiplyScalar(speed), 1 - Math.exp(-10 * dt));
  }
  stop(a: Actor, dt: number, rate = 10) { a.vel.multiplyScalar(Math.exp(-rate * dt)); }

  /** Angle to turn away from the closest obstacle in the way; 0 = free. */
  private lookAhead(a: Actor, dir: Vector3): number {
    if (a.stuck > 0.25) return a.side * 1.7;
    const body = Math.min(a.radius, 1.1);
    let best = 3 + body, angle = 0;
    _u.copy(a.pos).normalize();
    _w.crossVectors(_u, dir);
    for (const o of this.ctx.world.around(a.pos)) {
      _v.subVectors(o.pos, a.pos);
      const ahead = _v.dot(dir);
      if (ahead < 0 || ahead - o.radius > best) continue;
      const side = _v.dot(_w), need = o.radius + body + 0.2;
      if (Math.abs(side) > need || _v.lengthSq() > 64) continue;
      best = Math.max(0, ahead - o.radius);
      // nearly head-on: keep to the personal side so it does not flicker
      const sign = Math.abs(side) < 0.15 ? a.side : side > 0 ? -1 : 1;
      angle = sign * Math.min(1.45, Math.atan2(need - Math.abs(side) + 0.3, Math.max(0.4, ahead - body)) + 0.15);
    }
    return angle;
  }

  /** Where the hunted player will be in `seconds`. */
  predict(a: Actor, out: Vector3, seconds: number) {
    out.copy(a.prey.pos);
    return moveOnSphere(out, a.prey.vel, seconds, this.ctx.world.radius);
  }
  point(from: Vector3, dir: Vector3, dist: number, out: Vector3) { return pointAt(from, dir, dist, this.ctx.world.radius, out); }

  hurt(a: Actor, amount: number) { a.prey.takeDamage(Math.round(amount * a.power), a.pos); }
  /** Damages every player within `reach` of the body, each of them once per attack. Returns true if it touched one. */
  ram(a: Actor, reach: number, amount: number): boolean {
    const before = a.hits;
    for (const { index, ctx: { player: p } } of this.ctx.seats) {
      if (!p.alive || a.hits & (1 << index) || a.pos.angleTo(p.pos) * this.ctx.world.radius >= a.radius + p.radius + reach) continue;
      a.hits |= 1 << index;
      p.takeDamage(Math.round(amount * a.power), a.pos);
    }
    return a.hits !== before;
  }
  /** Damages every player who stands in the circle, `slow` = move speed left for `slowTime`. */
  hitCircle(pos: Vector3, radius: number, damage: number, slow = 0, slowTime = 0) {
    for (const { ctx: { player } } of this.ctx.seats) {
      if (!player.alive || pos.angleTo(player.pos) * this.ctx.world.radius > radius + player.radius * 0.6) continue;
      player.takeDamage(Math.round(damage), pos);
      if (slow) player.slow(slow, slowTime);
    }
  }
  /** Damages every player on a line along the ground from the enemy. It follows the curve of the planet: the great circle through `dir`. */
  hitLine(a: Actor, dir: Vector3, length: number, width: number, damage: number) {
    const R = this.ctx.world.radius;
    for (const { ctx: { player } } of this.ctx.seats) {
      const facing = dir.dot(directionTo(a.pos, player.pos, _w)), dist = a.pos.angleTo(player.pos) * R;
      if (!player.alive || facing <= 0 || dist > length + player.radius) continue;
      const side = Math.sin(dist / R) * R * Math.sqrt(Math.max(0, 1 - facing * facing));
      if (side < width + player.radius) player.takeDamage(Math.round(damage * a.power), a.pos);
    }
  }
  blast(pos: Vector3, delay: number, radius: number, a: Actor) {
    this.blasts.push({ pos: pos.clone(), t: delay, radius, damage: a.def.damage * a.power, enemyDamage: (BOMBS[a.type]?.enemyDamage ?? 0) * this.ctx.world.planet.difficulty, color: a.def.color, by: a.by });
  }
  /** The own explosion of a walking bomb: dies on the spot. */
  detonate(a: Actor) { this.kill(a, false); }
  shockwave(a: Actor, damage: number, speed: number, max: number, slow = 0) {
    this.shockwaves.push({ pos: a.pos.clone(), r: a.radius, max, speed, damage: Math.round(damage * a.power), color: a.def.color, hits: 0, slow });
  }

  shoot(a: Actor, dir: Vector3, speed: number, range: number, damage: number, look: NonNullable<ProjectileSpec['look']>, extra: Pick<ProjectileSpec, 'height' | 'scale' | 'radius' | 'homing' | 'status'> = {}) {
    this.point(a.pos, dir, a.radius + 0.2, _v);
    // heading at the muzzle, not at the shooter's centre
    toTangent(_w.copy(dir), _v).normalize();
    this.ctx.projectiles.spawn({ team: 'enemy', pos: _v, dir: _w, speed, range, damage: Math.round(damage * a.power), look, color: a.def.color, height: 0.9, ...extra });
  }
  /** Arcing shot with a landing warning. Returns the flight time. */
  lob(a: Actor, target: Vector3, speed: number, damage: number, splash: number, arc: number, look: NonNullable<ProjectileSpec['look']>, status?: ProjectileSpec['status']) {
    const { ctx } = this;
    if (directionTo(a.pos, target, _w).lengthSq() === 0) _w.copy(a.fwd);
    const dist = Math.max(0.5, a.pos.angleTo(target) * ctx.world.radius), flight = dist / speed;
    ctx.vfx.telegraph(target, splash, flight, a.def.color);
    ctx.projectiles.spawn({ team: 'enemy', pos: a.pos, dir: _w, speed, range: dist, damage: Math.round(damage * a.power), arc, explode: splash, height: a.def.height * 0.6, look, color: a.def.color, status });
    return flight;
  }

  /** Dirt pushed up by something that moves underground, plus a few flying crumbs. */
  dig(a: Actor, size: number, color: string) {
    const side = this.ctx.rng.range(-0.35, 0.35) * size;
    _v.crossVectors(a.pos, a.fwd).normalize().multiplyScalar(side).add(a.pos).setLength(this.ctx.world.radius);
    this.fx.mound(_v, size * this.ctx.rng.range(0.8, 1.2), color);
    this.ctx.vfx.burst(_v, { color, count: 3, speed: 2.5, size: 0.2, life: 0.5 });
  }

  /** Births a small enemy next to `mother`. Respects noSpawns and the global cap. */
  birth(mother: Actor, max: number, cap: number, type: EnemyId = this.ctx.world.planet.swarm) {
    if (this.ctx.debug.noSpawns || mother.children >= max || this.actors.length >= cap) return false;
    const pos = randomAround(this.ctx.rng, mother.pos, mother.radius + 0.4, mother.radius + 1.6, this.ctx.world.radius, _v);
    this.ctx.world.collide(pos, DEFS[type].radius);
    const g = this.spawn(type, pos);
    g.owner = mother;
    g.emerge *= 0.6;
    mother.children++;
    return true;
  }

  /** Random point `min`..`max` metres from a player that is clear of the others, obstacles and hazards. */
  freeSpot(out: Vector3, min: number, max: number, radius: number): Vector3 {
    const { ctx } = this, { player } = randomSeat(ctx).ctx;
    for (let i = 0; i < 30; i++) {
      randomAround(ctx.rng, player.pos, min, max, ctx.world.radius, out);
      if (this.isFree(out, radius) && this.distance(out) > min * 0.9 && this.reachable(out)) return out;
    }
    ctx.world.collide(out, radius);
    return out;
  }
  /** Metres to the nearest player who stands. */
  distance(pos: Vector3) { return pos.angleTo(nearestSeat(this.ctx, pos).ctx.player.pos) * this.ctx.world.radius; }
  /** Not on the far side of a long wall. */
  reachable(pos: Vector3) { const { ways } = this.ctx.world; return !ways || ways.distance(pos) < WAVES.maxWalk; }
  isFree(pos: Vector3, radius: number) {
    const { world } = this.ctx;
    if (world.isHazard(pos)) return false;
    for (const o of world.around(pos)) if (o.pos.distanceTo(pos) < o.radius + radius + 0.3) return false;
    return true;
  }
}

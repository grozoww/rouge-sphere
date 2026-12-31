import { Color, ConeGeometry, DoubleSide, Float32BufferAttribute, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, Quaternion, RingGeometry, TorusGeometry, Group, Vector3 } from 'three';
import { anyTangent, directionTo, orient, pointAt, rotateTangent, surfaceDistance } from '../core/sphere';
import type { Ctx, Enemy } from '../core/types';
import { STATUS } from '../enemies/data';
import type { EffectId } from './gearDefs';
import { blast, raise, strikeAlong } from './hits';
import { Batch, tint } from './projectileView';
import { combat, type ShotSpec } from './state';
import { FX, PLAYER, UP } from './tuning';

/** The last tick may land a moment after the timer ends. */
const BURN_TIME = STATUS.burn.time + 0.1;
const EMBERS = 48;
const DRONE_COLOR = '#35ffb0', CHILL_COLOR = '#8fe3ff';

type Job =
  | { kind: 'storm'; enemy: Enemy; pos: Vector3; damage: number }
  | { kind: 'wildfire'; pos: Vector3 }
  | { kind: 'hurt' };

/**
 * Upgrades and gear effects that change behaviour. Reactions are queued and run in update():
 * they never deal damage from inside another hit, so kills cannot recurse into half-finished loops.
 */
export class Effects {
  private jobs: Job[] = [];
  private spare: Job[] = [];
  private burning = new Map<number, number>();
  private shots = 0;
  private streak = 0; private streakT = 0;
  private rush = 0; private rushT = 0;
  private quickT = 0; private lastSlot = 0;
  private dashT = 0; private frostCd = 0; private novaT = FX.nova.period;
  private chillT = 0; private emberT = 0; private windUsed = false; private revive = false;
  private orbit = 0;
  private droneCd: number[] = [];
  private drones: Group[] = [];
  private embers = Array.from({ length: EMBERS }, () => ({ pos: new Vector3(), left: 0 }));
  private emberAt = new Vector3(); private emberNext = 0;
  private emberBatch: Batch;
  private field: Mesh | null = null; private fieldKey = '';
  private touched = new Set<Enemy>();
  private near: Enemy[] = [];
  private a = new Vector3(); private b = new Vector3(); private d = new Vector3(); private q = new Quaternion(); private m = new Matrix4(); private c = new Color();
  private droneShot: ShotSpec = { team: 'player', pos: new Vector3(), dir: new Vector3(), muzzle: new Vector3(), speed: 34, damage: 0, range: UP.drone.range + 3, scale: 0.6, color: DRONE_COLOR, look: 'bolt' };

  constructor(private ctx: Ctx, private stacks: (id: string) => number, private worn: (id: EffectId) => boolean) {
    const C = combat(ctx), e = ctx.events;
    this.droneShot.owner = ctx;
    this.emberBatch = new Batch(ctx, tint(new ConeGeometry(0.7, 2, 5).translate(0, 1, 0), 1), new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), EMBERS * 3);
    C.countShot = () => {
      const n = stacks('volatile');
      if (!n || ++this.shots < UP.volatile.every - (n - 1)) return 0;
      this.shots = 0;
      return UP.volatile.radius * C.stats.area;
    };
    C.rollStatus = () => (ctx.rng.chance(stacks('incendiary') * UP.incendiary.chance) ? 'burn' : undefined);
    C.homing = () => stacks('homing') * UP.homing.turn;
    C.onIgnite = (enemy) => { this.burning.set(enemy.id, ctx.time + BURN_TIME); };
    C.onStrike = (enemy, amount, dealt, crit, proc) => {
      if (C.stats.lifesteal > 0) C.mend(dealt * C.stats.lifesteal);
      if (crit && proc && stacks('storm')) this.jobs.push({ kind: 'storm', enemy, pos: enemy.pos.clone(), damage: amount * UP.storm.share });
      if (enemy.alive && !enemy.boss && enemy.hp < enemy.maxHp * UP.execute.below * stacks('execute')) ctx.enemies.damage(enemy, enemy.hp, { by: ctx.seat.index });
    };
    C.cheatDeath = () => {
      if (this.windUsed || !worn('second_wind')) return false;
      this.windUsed = this.revive = true;
      C.shield(FX.second_wind.immune);
      return true;
    };
    e.on('enemy:killed', ({ enemy, by }) => {
      // nobody's kill (a bomber that blew up) counts for a single player, but not for a whole team
      if (by !== ctx.seat.index && (by !== undefined || ctx.seats.length > 1)) return void this.burning.delete(enemy.id);
      const burning = (this.burning.get(enemy.id) ?? -1) >= ctx.time;
      this.burning.delete(enemy.id);
      if (burning && stacks('wildfire')) this.jobs.push({ kind: 'wildfire', pos: enemy.pos.clone() });
      if (stacks('streak')) { this.streak = Math.min(UP.streak.kills, this.streak + 1); this.streakT = UP.streak.time; }
      if (worn('phase_soles')) C.refundDash(FX.phase_soles.refund);
    });
    e.on('player:hit', ({ from }) => { if (from) this.jobs.push({ kind: 'hurt' }); });
    e.on('player:dash', () => { if (stacks('shockwave')) this.dashT = PLAYER.dashTime; });
    e.on('pickup', ({ kind, shared }) => {
      if (kind !== 'scrap' || shared || !worn('scrap_rush')) return;
      this.rush = Math.min(FX.scrap_rush.max, this.rush + FX.scrap_rush.perScrap);
      this.rushT = FX.scrap_rush.time;
    });
    e.on('weapon:changed', ({ slot }) => {
      if (slot !== this.lastSlot && worn('quickdraw')) this.quickT = FX.quickdraw.time;
      this.lastSlot = slot;
    });
    e.on('wave:start', () => { this.windUsed = false; });
    e.on('planet:loaded', () => this.clear());
  }

  /** Everything tied to the ground or to enemies of the old planet. */
  clear() {
    this.jobs.length = 0;
    this.burning.clear();
    for (const p of this.embers) p.left = 0;
    this.fieldKey = '';
  }
  reset() {
    this.clear();
    this.shots = this.streak = this.streakT = this.rush = this.rushT = this.quickT = this.dashT = this.frostCd = this.lastSlot = 0;
    this.novaT = FX.nova.period;
    this.windUsed = this.revive = false;
    Object.assign(combat(this.ctx).buffs, { speed: 1, fireRate: 1, damage: 1 });
  }

  update(dt: number) {
    const { ctx, stacks, worn } = this, { player } = ctx, C = combat(ctx), { stats, buffs } = C;
    if (!player.alive) return this.clear();
    const power = stats.damage * buffs.damage;
    // jobs added while these run wait for the next frame, which makes chain reactions ripple outwards
    [this.jobs, this.spare] = [this.spare, this.jobs];
    for (const j of this.spare) this.run(j, power);
    this.spare.length = 0;

    if (this.revive) {
      this.revive = false;
      player.heal(stats.maxHp * FX.second_wind.hp - player.hp);
      ctx.vfx.ring(player.pos, 5, '#ffe28a', 0.6);
    }
    if (this.dashT > 0 && (this.dashT -= dt) <= 0) {
      const s = UP.shockwave, r = s.radius * stats.area;
      blast(ctx, player.pos, r, s.damage * stacks('shockwave') * power, { knockback: s.knockback });
      ctx.vfx.ring(player.pos, r, '#8fe8ff', 0.35);
      ctx.rig.shake(0.15);
    }
    this.frostCd = Math.max(0, this.frostCd - dt);
    if (worn('nova') && (this.novaT -= dt) <= 0) {
      const r = FX.nova.radius * stats.area;
      this.novaT = FX.nova.period;
      blast(ctx, player.pos, r, FX.nova.damage * power);
      ctx.vfx.ring(player.pos, r, '#ffd24d', 0.45);
    }
    this.chill(dt, power);
    this.trail(dt, power);
    this.flyDrones(dt, power);

    if (this.streakT > 0 && (this.streakT -= dt) <= 0) this.streak = 0;
    if (this.rushT > 0 && (this.rushT -= dt) <= 0) this.rush = 0;
    this.quickT = Math.max(0, this.quickT - dt);
    const streak = 1 + this.streak * UP.streak.perKill * stacks('streak');
    buffs.speed = streak;
    buffs.fireRate = streak + (worn('scrap_rush') ? this.rush : 0);
    buffs.damage = 1 + (worn('berserk') ? FX.berserk.max * (1 - player.hp / stats.maxHp) : 0) + (worn('quickdraw') && this.quickT > 0 ? FX.quickdraw.damage : 0);
  }

  private run(j: Job, power: number) {
    const { ctx, stacks, worn } = this, { stats } = combat(ctx), { player } = ctx;
    if (j.kind === 'storm') {
      this.touched.clear();
      this.touched.add(j.enemy);
      raise(j.pos, this.a);
      for (let i = UP.storm.targets - 1 + stacks('storm'); i > 0; i--) {
        const e = ctx.enemies.nearest(j.pos, UP.storm.radius * stats.area, this.touched);
        if (!e) return;
        this.touched.add(e);
        ctx.vfx.beam(this.a, raise(e.pos, this.b), { color: '#ffe95c', width: 0.09, duration: 0.2, jagged: true });
        strikeAlong(ctx, e, j.damage, e.pos, directionTo(j.pos, e.pos, this.d), 0, false, undefined, false);
      }
    } else if (j.kind === 'wildfire') {
      const r = UP.wildfire.radius * stats.area;
      ctx.vfx.explosion(j.pos, r * 0.6, '#ff8a2a');
      blast(ctx, j.pos, r, UP.wildfire.damage * stacks('wildfire') * power, { status: 'burn' });
    } else {
      const spikes = stacks('thorns');
      if (spikes) {
        const r = UP.thorns.radius * stats.area;
        blast(ctx, player.pos, r, UP.thorns.damage * spikes * power, { knockback: 4 });
        ctx.vfx.ring(player.pos, r, '#ff5d7a', 0.3);
      }
      if (worn('frost_shell') && this.frostCd <= 0) {
        const r = FX.frost_shell.radius * stats.area;
        this.frostCd = FX.frost_shell.cooldown;
        blast(ctx, player.pos, r, FX.frost_shell.damage * power, { status: 'freeze' });
        ctx.vfx.ring(player.pos, r, CHILL_COLOR, 0.45);
      }
    }
  }

  private chillRadius() { return (UP.chill.radius + UP.chill.perStack * (this.stacks('chill') - 1)) * combat(this.ctx).stats.area; }
  private chill(dt: number, power: number) {
    const n = this.stacks('chill');
    if (!n || (this.chillT -= dt) > 0) return;
    this.chillT = UP.chill.tick;
    blast(this.ctx, this.ctx.player.pos, this.chillRadius(), UP.chill.dps * n * UP.chill.tick * power, { status: 'freeze' });
  }

  private trail(dt: number, power: number) {
    const { ctx, embers } = this, T = FX.ember_trail, { pos } = ctx.player, R = ctx.world.radius;
    for (const p of embers) p.left -= dt;
    if (this.worn('ember_trail') && surfaceDistance(pos, this.emberAt, R) > T.gap) {
      this.emberAt.copy(pos);
      const p = embers[this.emberNext++ % EMBERS]!;
      p.pos.copy(pos);
      p.left = T.time;
    }
    if ((this.emberT -= dt) > 0) return;
    this.emberT = UP.chill.tick;
    // the set makes overlapping patches count once, so the damage per second is the one in the text
    this.touched.clear();
    for (const p of embers) if (p.left > 0) for (const e of ctx.enemies.query(p.pos, T.radius * combat(ctx).stats.area, this.near)) this.touched.add(e);
    for (const e of this.touched) strikeAlong(ctx, e, T.dps * UP.chill.tick * power, e.pos, this.d.set(0, 0, 0), 0, false, undefined, false);
  }

  private dronePos(i: number, n: number, out: Vector3): Vector3 {
    const { player, world } = this.ctx;
    rotateTangent(anyTangent(player.pos, this.d), player.pos, this.orbit + (i * Math.PI * 2) / n);
    return pointAt(player.pos, this.d, UP.drone.orbit, world.radius, out);
  }
  private flyDrones(dt: number, power: number) {
    const { ctx, droneShot: s } = this, n = this.stacks('drone');
    this.orbit += dt * 2.2;
    for (let i = 0; i < n; i++) {
      this.droneCd[i] = (this.droneCd[i] ?? (i * UP.drone.period) / 4) - dt;
      if (this.droneCd[i]! > 0) continue;
      this.dronePos(i, n, s.pos);
      const e = ctx.enemies.nearest(s.pos, UP.drone.range);
      if (!e) { this.droneCd[i] = 0; continue; }
      this.droneCd[i]! += UP.drone.period;
      directionTo(s.pos, e.pos, s.dir);
      raise(s.pos, s.muzzle!, 1.7);
      s.damage = UP.drone.damage * power;
      ctx.projectiles.spawn(s);
    }
  }

  private buildDrone(): Group {
    const g = new Group();
    g.add(
      new Mesh(new OctahedronGeometry(0.2, 0), new MeshStandardMaterial({ color: '#23333c', emissive: DRONE_COLOR, emissiveIntensity: 0.55, flatShading: true })),
      new Mesh(new TorusGeometry(0.32, 0.045, 5, 14).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: '#e8f6ff', roughness: 0.4 })),
    );
    g.traverse((o) => { o.castShadow = true; });
    this.ctx.scene.add(g);
    return g;
  }
  /** A cap that hugs the planet, brighter at the rim. */
  private buildField(radius: number, R: number): Mesh {
    const g = new RingGeometry(0.02, 1, 56, 6), p = g.getAttribute('position'), color = new Float32Array(p.count * 4), c = this.c.set(CHILL_COLOR);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), k = Math.hypot(x, y), t = (k * radius) / R, h = R + 0.07;
      p.setXYZ(i, (x / k) * Math.sin(t) * h, Math.cos(t) * h - R, (y / k) * Math.sin(t) * h);
      color.set([c.r, c.g, c.b, 0.05 + 0.4 * k ** 8], i * 4);
    }
    g.setAttribute('color', new Float32BufferAttribute(color, 4));
    const mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide }));
    this.ctx.scene.add(mesh);
    return mesh;
  }

  render(dt: number) {
    const { ctx } = this, { player, world } = ctx, shown = ctx.game.state !== 'menu' && player.alive;
    const n = shown ? this.stacks('drone') : 0;
    for (let i = 0; i < Math.max(n, this.drones.length); i++) {
      const g = (this.drones[i] ??= this.buildDrone());
      if (!(g.visible = i < n)) continue;
      this.dronePos(i, n, this.a);
      orient(this.a, player.aim, g.quaternion);
      g.position.copy(raise(this.a, this.b, 1.7 + Math.sin(this.orbit * 2 + i) * 0.12));
      g.children[1]!.rotation.y += dt * 6;
    }

    const cold = shown && this.stacks('chill') > 0, radius = cold ? this.chillRadius() : 0, key = `${radius.toFixed(2)}/${world.radius}`;
    if (cold && key !== this.fieldKey) {
      if (this.field) { ctx.scene.remove(this.field); this.field.geometry.dispose(); (this.field.material as MeshBasicMaterial).dispose(); }
      this.field = this.buildField(radius, world.radius);
      this.fieldKey = key;
    }
    if (this.field) {
      this.field.visible = cold;
      this.field.position.copy(player.pos);
      orient(player.pos, player.aim, this.field.quaternion);
    }

    this.emberBatch.begin();
    this.embers.forEach((p, i) => {
      if (p.left <= 0) return;
      const life = Math.min(1, p.left / 0.6);
      anyTangent(p.pos, this.d);
      for (let k = 0; k < 3; k++) {
        rotateTangent(this.d, p.pos, 2.1 + i);
        const flick = 0.75 + 0.25 * Math.sin(p.left * 22 + k * 2 + i), size = 0.19 * life * flick;
        raise(pointAt(p.pos, this.d, 0.35, world.radius, this.a), this.b, 0);
        orient(this.a, this.d, this.q);
        this.emberBatch.add(this.m.compose(this.b, this.q, this.a.set(size, size * 1.7, size)), this.c.set(k === 0 ? '#ffd05a' : k === 1 ? '#ff8a2a' : '#e2451c'));
      }
    });
    this.emberBatch.end();
  }
}

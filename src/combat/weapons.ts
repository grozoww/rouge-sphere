import { AUTO_AIM_RANGE } from '../core/aim';
import { Vector3 } from 'three';
import { directionTo, moveOnSphere, pointAt, rotateTangent, surfaceDistance } from '../core/sphere';
import { RARITIES, type Ctx, type Enemy, type Rarity, type WeaponId, type WeaponInstance, type WeaponSystem } from '../core/types';
import { Load } from './feed';
import { castLine, type RayHit } from './hitscan';
import { blast, HIT_HEIGHT, raise, strikeAlong } from './hits';
import { rarityIndex } from './rarity';
import { combat, type ShotSpec } from './state';
import { UP } from './tuning';
import { MAX_WEAPON_LEVEL, WEAPON_DEFS, WEAPON_KITS, weaponDamage, type WeaponKit } from './weaponDefs';

const SLOTS = 3, SWAP_DELAY = 0.15, MAX_BURST = 4;
/** Radians. */
const LOB_CONE = 0.35;
const KEYS = ['Digit1', 'Digit2', 'Digit3'];

export function createWeapons(ctx: Ctx): WeaponSystem {
  const C = combat(ctx), { stats, buffs } = C;
  let uid = 1, swap = 0;
  const cooldown = [0, 0, 0], loads: (Load | null)[] = [null, null, null];
  ctx.events.on('wave:start', () => { for (const l of loads) l?.fill(); });
  const muzzle = new Vector3(), dir = new Vector3(), a = new Vector3(), b = new Vector3(), at = new Vector3(), to = new Vector3(), start = new Vector3(), side = new Vector3();
  const line: RayHit[] = [], reached = new Set<Enemy>(), around: Enemy[] = [];
  const shot: ShotSpec = { owner: ctx, team: 'player', pos: start, dir, speed: 0, damage: 0, range: 0, height: HIT_HEIGHT, muzzle, proc: true };

  /** Damage of one projectile. Extra projectiles raise the total by a fixed share and split it evenly. */
  const damageOf = (inst: WeaponInstance, count: number) =>
    (weaponDamage(inst) * stats.damage * buffs.damage * inst.def.projectiles * (1 + UP.split.bonus * stats.projectileCount)) / count;
  /** Start and direction of projectile `i` of `n`, `gap` metres apart: all of them still reach the target under the crosshair. */
  function lane(i: number, n: number, gap: number) {
    const { pos, aim } = ctx.player, off = (i - (n - 1) / 2) * gap;
    start.copy(pos);
    dir.copy(aim);
    if (off) moveOnSphere(start, side.crossVectors(aim, pos).setLength(Math.abs(off)).multiplyScalar(Math.sign(off)), 1, ctx.world.radius, dir);
  }
  const rollCrit = () => ctx.rng.chance(stats.critChance);

  function shoot(inst: WeaponInstance, kit: WeaponKit, boom: number) {
    const { def } = inst, n = def.projectiles + stats.projectileCount, base = damageOf(inst, n);
    shot.speed = def.speed * stats.projectileSpeed;
    shot.range = def.range;
    shot.radius = kit.radius * (kit.sized ? stats.area : 1);
    shot.scale = kit.scale;
    shot.look = kit.look;
    shot.color = def.color;
    shot.knockback = kit.knockback;
    shot.pierce = (kit.pierce ?? 0) + stats.pierce;
    shot.grow = kit.grow;
    shot.returns = kit.returns;
    shot.explode = (kit.explode ?? 0) * stats.area + boom;
    shot.homing = kit.lob ? 0 : C.homing();
    shot.arc = kit.lob;
    if (kit.lob) shot.range = lobDistance(def.range);
    shot.glow = def.projectiles / n;
    for (let i = 0; i < n; i++) {
      lane(i, n, kit.gap);
      // projectiles in a cone get their own part of it, so a wide blast has no holes
      const u = kit.gap ? ctx.rng.next() : (i + ctx.rng.next()) / n;
      rotateTangent(dir, start, (u - 0.5) * def.spread);
      shot.crit = rollCrit();
      shot.damage = base * (shot.crit ? stats.critDamage : 1);
      shot.status = def.status && ctx.rng.chance(kit.statusChance ?? 1) ? def.status : C.rollStatus();
      ctx.projectiles.spawn(shot);
    }
  }

  function explodeAt(point: Vector3, radius: number, damage: number, crit: boolean, color: string) {
    blast(ctx, point, radius, damage, { crit, proc: true, skip: reached });
    ctx.vfx.explosion(point, radius, color);
  }

  function rail(inst: WeaponInstance, kit: WeaponKit, boom: number) {
    const { def } = inst, n = def.projectiles + stats.projectileCount, base = damageOf(inst, n);
    for (let i = 0; i < n; i++) {
      lane(i, n, kit.gap);
      const crit = rollCrit(), damage = base * (crit ? stats.critDamage : 1), wall = castLine(ctx, start, dir, def.range, kit.radius, line);
      reached.clear();
      for (const hit of line) {
        if (!hit.enemy.alive) continue;
        reached.add(hit.enemy);
        pointAt(start, dir, hit.along, ctx.world.radius, at);
        strikeAlong(ctx, hit.enemy, damage, at, directionTo(at, start, to).negate(), kit.knockback, crit, C.rollStatus(), true);
        ctx.vfx.burst(raise(at, b), { color: def.color, count: 6, speed: 6, size: 0.16, life: 0.3 });
      }
      if (boom) explodeAt(pointAt(start, dir, line[0]?.along ?? wall, ctx.world.radius, at), boom, damage, crit, def.color);
      beam(start, dir, wall, def.color);
    }
  }
  function beam(from: Vector3, d: Vector3, length: number, color: string) {
    raise(pointAt(from, d, length, ctx.world.radius, b), b);
    ctx.vfx.beam(muzzle, b, { color, width: 0.2, duration: 0.3 });
    ctx.vfx.burst(b, { color, count: 8, speed: 5, size: 0.15, life: 0.3 });
  }

  /** Nearest enemy inside the aim cone; anything really close counts whatever the direction. */
  function arcTarget(range: number, cone: number): Enemy | null {
    const { pos, aim } = ctx.player;
    let best: Enemy | null = null, min = Infinity;
    for (const e of ctx.enemies.query(pos, range, around)) {
      const d = surfaceDistance(pos, e.pos, ctx.world.radius) - e.radius;
      if (d < min && (d < 1 || directionTo(pos, e.pos, to).dot(aim) > Math.cos(cone / 2))) { min = d; best = e; }
    }
    return best;
  }
  /** A lob comes down on the first enemy under the crosshair, or on the crosshair itself. */
  function lobDistance(range: number) {
    const target = arcTarget(range, LOB_CONE), R = ctx.world.radius;
    return Math.max(1.5, Math.min(range, surfaceDistance(ctx.player.pos, target ? target.pos : ctx.input.aimPoint, R)));
  }
  function arc(inst: WeaponInstance, kit: WeaponKit, boom: number) {
    const { def } = inst, R = ctx.world.radius;
    let target = arcTarget(def.range, def.spread), damage = damageOf(inst, 1);
    const first = damage;
    reached.clear();
    a.copy(muzzle);
    if (!target) {
      raise(pointAt(ctx.player.pos, ctx.player.aim, 4, R, b), b);
      ctx.vfx.beam(a, b, { color: def.color, width: 0.06, duration: 0.1, jagged: true });
      return;
    }
    at.copy(target.pos);
    let jumps = (kit.jumps ?? 0) + stats.pierce;
    let from = ctx.player.pos;
    while (target) {
      const e: Enemy = target, crit = rollCrit(), hit = damage * (crit ? stats.critDamage : 1);
      reached.add(e);
      raise(e.pos, b);
      ctx.vfx.beam(a, b, { color: def.color, width: 0.1, duration: 0.18, jagged: true });
      ctx.vfx.burst(b, { color: def.color, count: 4, speed: 4, size: 0.12, life: 0.2 });
      a.copy(b);
      strikeAlong(ctx, e, hit, e.pos, directionTo(from, e.pos, to), kit.knockback, crit, ctx.rng.chance(kit.statusChance ?? 0) ? def.status : C.rollStatus(), true);
      from = e.pos;
      damage *= kit.jumpKeep ?? 1;
      target = jumps-- > 0 ? ctx.enemies.nearest(e.pos, (kit.jumpRange ?? 0) * stats.area, reached) : null;
    }
    if (boom) explodeAt(at, boom, first, false, def.color);
  }

  function fire(inst: WeaponInstance) {
    const kit = WEAPON_KITS[inst.def.id], boom = C.countShot();
    C.muzzle(muzzle);
    (kit.mode === 'shot' ? shoot : kit.mode === 'rail' ? rail : arc)(inst, kit, boom);
    if (kit.look !== 'flame') ctx.vfx.muzzle(muzzle, ctx.player.aim, inst.def.color);
    C.recoil(kit.recoil);
    if (kit.shake) ctx.rig.shake(kit.shake);
    ctx.events.emit('weapon:fired', { weapon: inst });
    if (!ctx.debug.noCooldowns && loads[w.active]!.spend()) pause(inst);
  }
  function pause({ def }: WeaponInstance) {
    ctx.events.emit('weapon:blocked', { feed: def.feed.kind });
    if (def.feed.kind === 'heat') ctx.vfx.burst(C.muzzle(muzzle), { color: '#d8e2e6', count: 14, speed: 3, size: 0.24, life: 0.7 });
  }

  function switchTo(slot: number) {
    if (!w.slots[slot] || slot === w.active) return;
    w.active = slot;
    loads[slot]?.draw();
    swap = SWAP_DELAY;
    ctx.events.emit('weapon:changed', { slot });
  }
  function keys() {
    KEYS.forEach((k, i) => { if (ctx.input.justPressed(k)) switchTo(i); });
    const held = w.slots[w.active];
    if (held && ctx.input.justPressed('KeyR') && loads[w.active]!.reload()) pause(held);
    const turn = Math.sign(ctx.input.wheel);
    if (!turn) return;
    for (let i = 1; i < SLOTS; i++) {
      const slot = (w.active + turn * i + SLOTS * 2) % SLOTS;
      if (w.slots[slot]) return switchTo(slot);
    }
  }
  function wantsToFire() {
    if (ctx.input.fire) return true;
    const s = ctx.settings.values, assisted = s.autoAim || ctx.input.mode !== 'mouse';
    return s.autoFire && (!assisted || ctx.enemies.nearest(ctx.player.pos, Math.min(AUTO_AIM_RANGE, w.slots[w.active]!.def.range + 2)) !== null);
  }

  const w = {
    slots: [null, null, null] as (WeaponInstance | null)[],
    loads,
    active: 0,
    defs: WEAPON_DEFS,
    setActive: switchTo,
    give(id: WeaponId, rarity: Rarity = 'common', replaceSlot?: number): WeaponInstance {
      const owned = w.slots.find((s) => s?.def.id === id);
      if (owned) {
        owned.level = Math.min(MAX_WEAPON_LEVEL, owned.level + 1);
        owned.rarity = RARITIES[Math.max(rarityIndex(owned.rarity), rarityIndex(rarity))]!;
        ctx.events.emit('weapon:changed', { slot: w.slots.indexOf(owned) });
        ctx.events.emit('loadout', {});
        return owned;
      }
      const free = w.slots.indexOf(null), slot = free >= 0 ? free : Math.min(SLOTS - 1, Math.max(0, replaceSlot ?? w.active));
      const inst: WeaponInstance = { uid: uid++, def: WEAPON_DEFS[id], rarity, level: 1 };
      w.slots[slot] = inst;
      w.active = slot;
      cooldown[slot] = 0;
      loads[slot] = new Load(inst.def.feed);
      ctx.events.emit('weapon:changed', { slot });
      ctx.events.emit('loadout', {});
      return inst;
    },
    reset() {
      w.slots.fill(null);
      cooldown.fill(0);
      loads.fill(null);
      swap = 0;
      w.active = 0;
      w.give(ctx.world.planet.weapons[0]!);
    },
    update(dt: number) {
      if (!ctx.player.alive) return;
      swap = Math.max(0, swap - dt);
      for (let i = 0; i < SLOTS; i++) if (i !== w.active) cooldown[i] = Math.max(0, cooldown[i]! - dt);
      keys();
      const rate = stats.fireRate * buffs.fireRate;
      loads.forEach((l, i) => {
        if (!l) return;
        if (i !== w.active) l.reload();
        if (l.rest(dt * rate) && i === w.active) ctx.events.emit('weapon:ready', { feed: l.feed.kind });
      });
      const inst = w.slots[w.active], load = loads[w.active];
      if (!inst || !load) return;
      cooldown[w.active]! -= dt;
      const period = ctx.debug.noCooldowns ? 0.05 : 1 / (inst.def.fireRate * rate);
      const firing = swap <= 0 && wantsToFire();
      // the remainder is carried over, so the real fire rate does not depend on the frame rate
      for (let n = 0; firing && load.ready && cooldown[w.active]! <= 0 && n < MAX_BURST; n++) { fire(inst); cooldown[w.active]! += period; }
      if (!firing || cooldown[w.active]! < 0) cooldown[w.active] = Math.max(0, cooldown[w.active]!);
    },
  };
  return w;
}

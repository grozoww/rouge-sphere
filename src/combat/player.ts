import { Vector2, Vector3 } from 'three';
import { autoTarget } from '../core/aim';
import { directionTo, moveOnSphere, toTangent } from '../core/sphere';
import type { Ctx, PlayerSystem, StatusKind } from '../core/types';
import { raise } from './hits';
import { PlayerRig, type Pose } from './playerRig';
import { combat } from './state';
import { PLAYER } from './tuning';

const MEND_EVENT = 3;

export function createPlayer(ctx: Ctx): PlayerSystem {
  const C = combat(ctx), { stats } = C;
  const rig = new PlayerRig(ctx);
  const input = new Vector2(), wish = new Vector3(), walk = new Vector3(), push = new Vector3(), dashDir = new Vector3(), tmp = new Vector3();
  let dashT = 0, dashCd = 0, dashTotal = 1, dashImmune = 0, hitImmune = 0, shieldT = 0, hazardT = 0;
  let slowFactor = 1, slowT = 0, dotT = 0, dotTick = 0, mended = 0, mendBudget = 0;
  let dotSource: 'burn' | 'poison' = 'burn';

  /** Loses hp after armor. Ignores i-frames: callers decide. */
  function wound(amount: number, from?: Vector3) {
    if (!p.alive || shieldT > 0 || ctx.debug.godMode || amount <= 0) return;
    let dealt = amount * (1 - stats.armor);
    if (dealt >= p.hp && C.cheatDeath()) dealt = Math.max(0, p.hp - 1);
    dealt = Math.min(dealt, p.hp);
    p.hp -= dealt;
    rig.hit();
    ctx.events.emit('player:hit', { amount: dealt, from });
    if (p.hp > 0) return;
    p.hp = 0;
    p.alive = false;
    p.vel.set(0, 0, 0);
    slowT = dotT = 0;
    slowFactor = 1;
    ctx.events.emit('player:died', {});
  }

  function startDash() {
    dashDir.copy(wish).lengthSq() > 1e-6 ? dashDir.normalize() : dashDir.copy(p.aim);
    dashT = PLAYER.dashTime;
    dashImmune = PLAYER.dashImmune;
    dashCd = dashTotal = stats.dashCooldown;
    ctx.events.emit('player:dash', {});
  }

  function aim() {
    // a pushed aim stick wins over auto-aim, or it would do nothing
    const target = ctx.settings.values.autoAim && ctx.input.aimStick.lengthSq() < 0.04 ? autoTarget(ctx) : null;
    directionTo(p.pos, target ? target.pos : ctx.input.aimPoint, tmp);
    if (tmp.lengthSq() > 0) p.aim.copy(tmp);
    else toTangent(p.aim, p.pos).normalize();
  }

  function hazards(dt: number) {
    hazardT = Math.max(0, hazardT - dt);
    if (hazardT > 0 || dashT > 0 || !ctx.world.isHazard(p.pos)) return;
    hazardT = PLAYER.hazardTick;
    ctx.vfx.burst(raise(p.pos, tmp, 0.2), { color: '#ff7a3c', count: 8, speed: 4 });
    wound(PLAYER.hazardDamage * ctx.world.planet.difficulty);
  }

  function afflictions(dt: number) {
    if (slowT > 0 && (slowT -= dt) <= 0) slowFactor = 1;
    if (dotT <= 0) return;
    dotT -= dt; dotTick -= dt;
    if (dotTick > 0) return;
    dotTick += PLAYER.hazardTick;
    ctx.vfx.burst(raise(p.pos, tmp), { color: dotSource === 'burn' ? '#ff8a2a' : '#9dff3c', count: 4, speed: 2 });
    wound(PLAYER.afflictDps * PLAYER.hazardTick * ctx.world.planet.difficulty);
  }

  const p = {
    pos: new Vector3(0, 28, 0), aim: new Vector3(0, 0, -1), vel: new Vector3(), radius: PLAYER.radius, object: rig.object, hp: stats.maxHp, stats, alive: true, help: 0, carrying: false,
    get dashCooldownFrac() { return Math.max(0, Math.min(1, dashCd / dashTotal)); },
    get invulnerable() { return dashImmune > 0 || hitImmune > 0 || shieldT > 0; },

    takeDamage(amount: number, from?: Vector3) {
      if (!p.alive || p.invulnerable || ctx.debug.godMode || amount <= 0) return;
      hitImmune = PLAYER.hitImmune;
      if (from && directionTo(from, p.pos, tmp).lengthSq() > 0) push.addScaledVector(toTangent(tmp, p.pos).normalize(), PLAYER.knockback);
      wound(amount, from);
    },
    heal(amount: number) {
      if (!p.alive) return;
      const gained = Math.min(amount, stats.maxHp - p.hp);
      if (gained <= 0) return;
      p.hp += gained;
      ctx.events.emit('player:healed', { amount: gained });
    },
    revive(share: number) {
      if (p.alive) return;
      p.alive = true;
      p.help = 0;
      p.hp = stats.maxHp * share;
      dashT = dashCd = hitImmune = 0;
      for (const v of [p.vel, walk, push]) v.set(0, 0, 0);
      shieldT = PLAYER.reviveImmune;
    },
    slow(factor: number, duration: number) {
      if (!p.alive || dashImmune > 0 || shieldT > 0) return;
      slowFactor = slowT > 0 ? Math.min(slowFactor, factor) : factor;
      slowT = Math.max(slowT, duration);
    },
    reset() {
      p.hp = stats.maxHp;
      p.alive = true;
      p.help = 0;
      dashT = dashCd = dashImmune = hitImmune = shieldT = hazardT = slowT = dotT = mended = 0;
      slowFactor = 1;
      for (const v of [p.vel, walk, push]) v.set(0, 0, 0);
      rig.reset(ctx.seats.length > 1 ? ctx.seat.color : null);
    },

    update(dt: number) {
      if (!p.alive) return;
      dashCd = ctx.debug.noCooldowns ? 0 : Math.max(0, dashCd - dt);
      dashImmune = Math.max(0, dashImmune - dt);
      hitImmune = Math.max(0, hitImmune - dt);
      shieldT = Math.max(0, shieldT - dt);
      mendBudget = Math.min(PLAYER.lifestealCap, mendBudget + PLAYER.lifestealCap * dt);
      if (stats.regen > 0 && p.hp < stats.maxHp) p.hp = Math.min(stats.maxHp, p.hp + stats.regen * dt);

      ctx.input.move(input);
      wish.set(0, 0, 0).addScaledVector(ctx.rig.right, input.x).addScaledVector(ctx.rig.forward, input.y);
      const want = Math.min(1, input.length());
      if (want > 0) toTangent(wish, p.pos).setLength(want);
      if (ctx.input.justPressed('Space') && dashT <= 0) {
        if (p.carrying) ctx.events.emit('player:throw', {});
        else if (dashCd <= 0) startDash();
      }

      if (dashT > 0) {
        dashT -= dt;
        p.vel.copy(dashDir).multiplyScalar(PLAYER.dashSpeed);
        walk.copy(dashDir).multiplyScalar(stats.moveSpeed);
      } else {
        const speed = stats.moveSpeed * C.buffs.speed * slowFactor * (p.carrying ? PLAYER.carrySpeed : 1);
        tmp.copy(wish).multiplyScalar(speed).sub(walk);
        const change = tmp.length(), step = PLAYER.accel * dt;
        walk.addScaledVector(tmp, change > step ? step / change : 1);
        push.multiplyScalar(Math.exp(-PLAYER.knockbackDecay * dt));
        p.vel.copy(walk).add(push);
      }
      // short sub-steps keep a fast dash from skipping through thin obstacles
      const R = ctx.world.radius, parts = Math.ceil((p.vel.length() * dt) / 0.4) || 1;
      for (let i = 0; i < parts; i++) {
        moveOnSphere(p.pos, p.vel, dt / parts, R, p.vel, walk, push, dashDir, p.aim);
        ctx.world.collide(p.pos, p.radius);
        for (const v of [p.vel, walk, push, dashDir]) toTangent(v, p.pos);
      }
      aim();
      hazards(dt);
      if (p.alive) afflictions(dt);
    },

    render(dt: number) {
      const inst = ctx.weapons.slots[ctx.weapons.active] ?? null, state = ctx.game.state;
      rig.hold(inst?.def.id ?? null);
      pose.maxSpeed = stats.moveSpeed;
      pose.dash += ((dashT > 0 ? 1 : 0) - pose.dash) * (1 - Math.exp(-25 * dt));
      pose.dead = !p.alive && state !== 'menu';
      pose.help = p.help;
      pose.immune = hitImmune > 0 || shieldT > 0;
      const frozen = state === 'paused' || state === 'inventory';
      rig.render(frozen ? 0 : dt * ctx.debug.timeScale, state === 'playing', pose);
    },
  };
  const pose: Pose = { pos: p.pos, aim: p.aim, vel: p.vel, maxSpeed: 1, dash: 0, dead: false, help: 0, immune: false };

  C.muzzle = (out) => rig.muzzle(p.pos, p.aim, out);
  C.recoil = (a) => rig.recoil(a);
  C.refundDash = (s) => { dashCd = Math.max(0, dashCd - s); };
  C.shield = (s) => { shieldT = Math.max(shieldT, s); };
  C.mend = (amount) => {
    const gained = Math.min(amount, mendBudget, stats.maxHp - p.hp);
    if (!p.alive || gained <= 0) return;
    mendBudget -= gained;
    p.hp += gained;
    if ((mended += gained) < MEND_EVENT) return;
    ctx.events.emit('player:healed', { amount: mended });
    mended = 0;
  };
  C.afflict = (s: StatusKind) => {
    if (!p.alive) return;
    if (s === 'freeze') p.slow(0.55, 1.5);
    else if (s === 'shock') p.slow(0.75, 0.6);
    else { dotSource = s; if (dotT <= 0) dotTick = PLAYER.hazardTick; dotT = PLAYER.afflictTime; }
  };
  return p;
}

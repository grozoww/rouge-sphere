import { Material, Mesh, Object3D, Vector3 } from 'three';
import { quake, randomSeat } from '../core/coop';
import { anyTangent, directionTo, moveOnSphere, orient, pointAt, rotateTangent } from '../core/sphere';
import type { Ctx, Enemy, PickupKind, System } from '../core/types';
import { scaleHp } from '../enemies/data';
import { raise } from './hits';

/** Seconds, metres and what is in the sack. */
export const SANTA = {
  first: 14, every: [34, 46],
  /** The flight starts and ends behind the horizon. */
  reach: 34, speed: 13, altitude: 6.2,
  /** Where the presents leave the sleigh, metres from the middle of the flight. */
  drops: [-9, -5.5, -2, 1.5, 5, 8.5], scatter: 3.5, fall: 0.95,
  chestChance: 0.35, scrap: 8,
  bomb: { radius: 3.4, damage: 55, knockback: 8, /** Bombs look for a monster this close to where they would land. */ aim: 8 },
  bells: 0.72,
} as const;
const GOOD = '#5dff8a', BOMB = '#ffd23c';
/** Distance of each pair of reindeer from the sleigh, and the gap inside a pair. */
const TEAM = [{ ahead: 3.3, side: 0.62 }, { ahead: 5.4, side: 0.62 }] as const;

type Content = PickupKind | 'bomb';
interface Reindeer { root: Object3D; legs: { node: Object3D; phase: number }[]; ahead: number; side: number }
interface Present { root: Object3D; content: Content; from: Vector3; to: Vector3; spin: Vector3; t: number; on: boolean }

/**
 * Every now and then the sleigh crosses the sky of the holiday planet and presents rain down: health, scrap, sometimes a chest,
 * and bombs that only hurt monsters.
 */
export function createSanta(ctx: Ctx): System {
  const pos = new Vector3(), dir = new Vector3(), at = new Vector3(), v = new Vector3(), push = new Vector3(), victims: Enemy[] = [];
  let wait = SANTA.first as number, flown = -1, next = 0, bells = 0, flights = 0, gallop = 0;
  let sack: Content[] = [];

  const model = (name: string) => {
    const root = ctx.assets.get(name);
    root.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = !((o as Mesh).material as Material).name.startsWith('glow'); });
    root.visible = false;
    ctx.scene.add(root);
    return root;
  };
  const sleigh = model('santa_sleigh');
  const team: Reindeer[] = TEAM.flatMap(({ ahead, side }) => [-side, side].map((x) => {
    const root = model('santa_reindeer');
    const legs = (['leg_fl', 'leg_br', 'leg_fr', 'leg_bl'] as const).flatMap((name, i) => {
      const node = root.getObjectByName(name);
      return node ? [{ node, phase: i < 2 ? 0 : Math.PI }] : [];
    });
    return { root, legs, ahead, side: x };
  }));
  const presents: Present[] = SANTA.drops.map(() => ({ root: model('santa_gift'), content: 'scrap', from: new Vector3(), to: new Vector3(), spin: new Vector3(), t: 0, on: false }));

  function show(on: boolean) { sleigh.visible = on; for (const r of team) r.root.visible = on; }
  function reset() {
    show(false);
    for (const p of presents) p.root.visible = p.on = false;
    flown = -1; flights = 0; wait = SANTA.first;
  }

  function start() {
    const { rng, world } = ctx, R = world.radius, { player } = randomSeat(ctx).ctx;
    // over the head of a player, a few metres to the side
    rotateTangent(anyTangent(player.pos, dir), player.pos, rng.range(0, Math.PI * 2));
    pointAt(player.pos, dir, rng.range(1, 4), R, at);
    rotateTangent(anyTangent(at, dir), at, rng.range(0, Math.PI * 2));
    pos.copy(at);
    moveOnSphere(pos, v.copy(dir).negate(), SANTA.reach, R, dir);
    flown = 0; next = 0; bells = 0;
    sack = ['health', 'scrap', 'bomb', 'bomb', 'bomb', rng.chance(SANTA.chestChance) ? 'chest' : 'scrap'];
    // a full team needs more than one bandage
    if (ctx.seats.length > 2) sack[1] = 'health';
    for (let i = sack.length - 1; i > 0; i--) { const j = rng.int(0, i); [sack[i], sack[j]] = [sack[j]!, sack[i]!]; }
    show(true);
    ctx.events.emit('santa', { first: flights++ === 0 });
  }

  function drop(content: Content) {
    const { rng, world } = ctx, R = world.radius, p = presents.find((x) => !x.on);
    if (!p) return;
    p.content = content;
    p.t = 0; p.on = true;
    raise(pos, p.from, SANTA.altitude + 0.6);
    p.spin.set(rng.range(-5, 5), rng.range(-4, 4), rng.range(-5, 5));
    for (let i = 0; i < 8; i++) {
      v.crossVectors(dir, pos).normalize();
      pointAt(pos, v.multiplyScalar(rng.chance(0.5) ? 1 : -1), rng.range(0.3, SANTA.scatter), R, p.to);
      moveOnSphere(p.to, dir, rng.range(1, 3), R);
      world.collide(p.to, 0.6);
      if (!world.isHazard(p.to)) break;
    }
    if (content === 'bomb') {
      const monster = ctx.enemies.nearest(p.to, SANTA.bomb.aim);
      if (monster) p.to.copy(monster.pos);
      ctx.vfx.telegraph(p.to, SANTA.bomb.radius, SANTA.fall, BOMB);
    } else ctx.vfx.telegraph(p.to, 1, SANTA.fall, GOOD);
    p.root.visible = true;
  }

  function land(p: Present) {
    p.on = p.root.visible = false;
    if (p.content !== 'bomb') {
      ctx.vfx.burst(raise(p.to, at, 0.4), { color: GOOD, count: 14, speed: 5, size: 0.2 });
      ctx.vfx.ring(p.to, 1.6, GOOD, 0.3);
      return ctx.drops.drop(p.content, p.to, p.content === 'scrap' ? SANTA.scrap : undefined);
    }
    const { radius, damage, knockback } = SANTA.bomb, power = damage * scaleHp(ctx.world.planet.difficulty, ctx.waves.wave, false);
    ctx.vfx.explosion(p.to, radius, BOMB);
    ctx.audio.play('explosion', { pos: p.to });
    quake(ctx, 0.25, p.to, 12);
    for (const e of ctx.enemies.query(p.to, radius, victims)) ctx.enemies.damage(e, power, { from: p.to, knockback: directionTo(p.to, e.pos, push).multiplyScalar(knockback) });
  }

  ctx.events.on('planet:loaded', reset);
  ctx.events.on('state', ({ to }) => { if (to === 'menu') reset(); });

  return {
    reset,
    update(dt) {
      if (!ctx.world.planet.holiday) return;
      for (const p of presents) if (p.on && (p.t += dt / SANTA.fall) >= 1) land(p);
      if (flown < 0) {
        if ((wait -= dt) <= 0) start();
        return;
      }
      const R = ctx.world.radius;
      moveOnSphere(pos, v.copy(dir).multiplyScalar(SANTA.speed), dt, R, dir);
      dir.normalize();
      flown += SANTA.speed * dt;
      gallop += dt * 11;
      if ((bells -= dt) <= 0) { bells = SANTA.bells; ctx.audio.play('sleigh', { pos }); }
      while (next < SANTA.drops.length && flown >= SANTA.reach + SANTA.drops[next]!) drop(sack[next++]!);
      if (flown < SANTA.reach * 2) return;
      flown = -1;
      wait = ctx.rng.range(...SANTA.every);
      show(false);
    },
    render() {
      for (const p of presents) if (p.on) {
        // sideways at an even pace, down faster and faster
        const k = p.t;
        p.root.position.lerpVectors(p.from, p.to, k).setLength(p.from.length() + (p.to.length() - p.from.length()) * k * k);
        p.root.quaternion.copy(orient(p.root.position, dir));
        p.root.rotateX(p.spin.x * k); p.root.rotateY(p.spin.y * k); p.root.rotateZ(p.spin.z * k);
      }
      if (flown < 0) return;
      const R = ctx.world.radius, bob = Math.sin(gallop * 0.35) * 0.18;
      orient(pos, dir, sleigh.quaternion);
      raise(pos, sleigh.position, SANTA.altitude + bob);
      sleigh.rotateX(Math.sin(gallop * 0.35 + 1) * 0.05);
      for (const r of team) {
        // each one follows the curve of the planet
        pointAt(pos, dir, r.ahead, R, at);
        directionTo(pos, at, v);
        push.crossVectors(at, v).normalize();
        const ahead = v.crossVectors(push, at).normalize();
        orient(at, ahead, r.root.quaternion);
        raise(at, r.root.position, SANTA.altitude + 0.35 + Math.sin(gallop * 0.5 + r.ahead + r.side) * 0.16).addScaledVector(push, r.side);
        r.root.rotateX(-0.08 + Math.sin(gallop + r.ahead) * 0.09);
        for (const { node, phase } of r.legs) node.rotation.x = Math.sin(gallop + phase + r.ahead) * 0.75;
      }
    },
  };
}

import { Raycaster, Vector2, Vector3 } from 'three';
import { directionTo, pointAt, raySphere, surfaceDistance, toTangent } from './sphere';
import type { Ctx, Enemy } from './types';

/** Thumbs are less exact than a mouse: a stick aim snaps to an enemy inside this cone. */
const ASSIST_ANGLE = 0.22, ASSIST_RANGE = 22, REACH = 10;
/** Auto-aim and auto-fire share this, so the gun never shoots at something it does not aim at. About as far as the horizon. */
export const AUTO_AIM_RANGE = 20;

const ray = new Raycaster(), dir = new Vector3(), to = new Vector3(), normal = new Vector3(), move = new Vector2();

/** True if a prop stands on the way along the ground from `a` to `b`. */
export function blocked(ctx: Ctx, a: Vector3, b: Vector3): boolean {
  const R = ctx.world.radius, reach = surfaceDistance(a, b, R);
  normal.crossVectors(a, b).normalize();
  for (const o of ctx.world.obstacles) {
    if (Math.abs(normal.dot(o.pos)) >= o.radius) continue;
    if (surfaceDistance(a, o.pos, R) < reach && surfaceDistance(b, o.pos, R) < reach) return true;
  }
  return false;
}

/** Nearest enemy with a free line of fire; if every one is behind cover, simply the nearest. */
export function autoTarget(ctx: Ctx): Enemy | null {
  const from = ctx.player.pos, R = ctx.world.radius, nearest = ctx.enemies.nearest(from, AUTO_AIM_RANGE);
  if (!nearest || !blocked(ctx, from, nearest.pos)) return nearest;
  let best: Enemy | null = null, bestDist = AUTO_AIM_RANGE;
  for (const e of ctx.enemies.list) {
    if (!e.alive || !e.targetable) continue;
    const d = surfaceDistance(e.pos, from, R);
    if (d < bestDist && !blocked(ctx, from, e.pos)) { best = e; bestDist = d; }
  }
  // between walls nearly everybody is behind cover: do not waste shots on stone
  return best ?? (ctx.world.ways ? null : nearest);
}

/** Fills input.aimPoint from the device in use. */
export function updateAim(ctx: Ctx): void {
  const { input, player, rig, enemies } = ctx, R = ctx.world.radius, out = input.aimPoint;
  if (input.mode === 'mouse') {
    ray.setFromCamera(input.mouse, ctx.camera);
    raySphere(ray.ray, R, out);
    return;
  }
  const stick = input.aimStick;
  if (stick.lengthSq() > 0.04) {
    dir.set(0, 0, 0).addScaledVector(rig.right, stick.x).addScaledVector(rig.forward, stick.y);
    toTangent(dir, player.pos).normalize();
    let best = ASSIST_ANGLE;
    pointAt(player.pos, dir, REACH, R, out);
    for (const e of enemies.list) {
      if (!e.alive || !e.targetable || surfaceDistance(e.pos, player.pos, R) > ASSIST_RANGE) continue;
      const angle = directionTo(player.pos, e.pos, to).angleTo(dir);
      if (angle < best) { best = angle; out.copy(e.pos); }
    }
    return;
  }
  const near = autoTarget(ctx);
  if (near) { out.copy(near.pos); return; }
  input.move(move);
  if (move.lengthSq() > 0.04) {
    dir.set(0, 0, 0).addScaledVector(rig.right, move.x).addScaledVector(rig.forward, move.y);
    toTangent(dir, player.pos).normalize();
  } else dir.copy(player.aim);
  pointAt(player.pos, dir, REACH, R, out);
}

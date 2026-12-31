import { Vector3 } from 'three';
import type { Ctx, Enemy } from '../core/types';

const _o = new Vector3(), _d = new Vector3(), _n = new Vector3();
export interface RayHit { enemy: Enemy; along: number }

/** Point `c` against the great circle through `_o` along `_d`: metres along it, or -1 if further than `reach` to the side. */
function along(c: Vector3, reach: number, R: number): number {
  const side = Math.abs(Math.asin(Math.max(-1, Math.min(1, c.dot(_n) / R)))) * R;
  if (side > reach) return -1;
  return Math.atan2(c.dot(_d), c.dot(_o)) * R;
}

/** Everything on the curved line from `pos`, sorted by distance. `wall` = metres until the first obstacle (or `range`). */
export function castLine(ctx: Ctx, pos: Vector3, dir: Vector3, range: number, width: number, out: RayHit[]): number {
  const R = ctx.world.radius;
  _o.copy(pos).normalize(); _d.copy(dir).normalize(); _n.crossVectors(_o, _d);
  let wall = range;
  for (const ob of ctx.world.obstacles) {
    const a = along(ob.pos, ob.radius, R);
    if (a > 0 && a - ob.radius < wall) wall = Math.max(0, a - ob.radius);
  }
  out.length = 0;
  for (const enemy of ctx.enemies.list) {
    if (!enemy.alive || !enemy.targetable) continue;
    const reach = enemy.radius + width, a = along(enemy.pos, reach, R);
    if (a >= 0 && a - enemy.radius <= wall) out.push({ enemy, along: Math.max(0, a - enemy.radius) });
  }
  out.sort((a, b) => a.along - b.along);
  return wall;
}

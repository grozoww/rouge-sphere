import { Vector3 } from 'three';
import { anyTangent } from '../core/sphere';
import type { Obstacle } from '../core/types';

/** Cells per cube face edge. */
const N = 16;
/** Bodies up to this radius use the grid; bigger ones scan every obstacle. */
const MAX_BODY = 3;
/** Extra reach of a cell list, so it stays valid while a body is pushed around. */
const SLACK = 5;
const SKIN = 1e-4;

interface Cap { x: number; y: number; z: number; radius: number; of: Obstacle }

/**
 * Obstacles in a cube-sphere grid. `resolve` gives the exact nearest free point: it lies either on the edge of one
 * inflated obstacle or where two edges cross, so a body between two close obstacles does not jitter.
 */
export class ObstacleGrid {
  private cells: Cap[][] = [];
  private lists: Obstacle[][] = [];
  private all: Cap[];
  private near: Cap[] = [];
  private best = new Vector3();
  private cand = new Vector3();
  private p = new Vector3();
  private tmp = new Vector3();

  constructor(obstacles: readonly Obstacle[], private radius: number) {
    this.all = obstacles.map((o) => { const d = this.tmp.copy(o.pos).normalize(); return { x: d.x, y: d.y, z: d.z, radius: o.radius, of: o }; });
    const dir = new Vector3(), half = Math.SQRT2 / N;
    for (let f = 0; f < 6; f++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N) * 2 - 1, v = ((j + 0.5) / N) * 2 - 1, s = f % 2 ? -1 : 1;
      if (f < 2) dir.set(s, u, v); else if (f < 4) dir.set(u, s, v); else dir.set(u, v, s);
      dir.normalize();
      const list = this.all.filter((c) => Math.acos(Math.min(1, c.x * dir.x + c.y * dir.y + c.z * dir.z)) < (c.radius + MAX_BODY + SLACK) / radius + half);
      this.cells.push(list);
      this.lists.push(list.map((c) => c.of));
    }
  }

  /** Every obstacle within MAX_BODY + SLACK metres, maybe a few more. */
  around(pos: Vector3): readonly Obstacle[] { return this.lists[this.cell(pos)]!; }

  private cell(p: Vector3): number {
    const ax = Math.abs(p.x), ay = Math.abs(p.y), az = Math.abs(p.z);
    let f: number, u: number, v: number, m: number;
    if (ax >= ay && ax >= az) { f = p.x > 0 ? 0 : 1; u = p.y; v = p.z; m = ax; }
    else if (ay >= az) { f = p.y > 0 ? 2 : 3; u = p.x; v = p.z; m = ay; }
    else { f = p.z > 0 ? 4 : 5; u = p.x; v = p.y; m = az; }
    const i = Math.min(N - 1, Math.floor((u / m + 1) * 0.5 * N)), j = Math.min(N - 1, Math.floor((v / m + 1) * 0.5 * N));
    return (f * N + j) * N + i;
  }

  private free(p: Vector3, body: number, skip1: Cap, skip2: Cap | null): boolean {
    for (const c of this.near) if (c !== skip1 && c !== skip2 && p.x * c.x + p.y * c.y + p.z * c.z > Math.cos((c.radius + body) / this.radius)) return false;
    return true;
  }
  private closer(p: Vector3) { return p.dot(this.p) > this.best.dot(this.p); }

  /** Moves `pos` to the nearest point where a body of this size touches nothing. */
  resolve(pos: Vector3, body: number): boolean {
    const p = this.p.copy(pos).normalize(), R = this.radius, list = body <= MAX_BODY ? this.cells[this.cell(p)]! : this.all;
    let touched = false;
    for (const c of list) if (p.x * c.x + p.y * c.y + p.z * c.z > Math.cos((c.radius + body) / R)) { touched = true; break; }
    if (!touched) return false;

    const near = this.near, cand = this.cand, tmp = this.tmp;
    near.length = 0;
    for (const c of list) if (p.x * c.x + p.y * c.y + p.z * c.z > Math.cos((c.radius + body + 2 * (body + SLACK)) / R)) near.push(c);
    const none = this.best.copy(p).negate();
    const far = none.dot(p);

    for (const c of near) {
      const a = (c.radius + body + SKIN) / R;
      tmp.set(c.x, c.y, c.z);
      cand.copy(p).addScaledVector(tmp, -p.dot(tmp));
      if (cand.lengthSq() < 1e-12) anyTangent(tmp, cand);
      cand.normalize().multiplyScalar(Math.sin(a)).addScaledVector(tmp, Math.cos(a));
      if (this.closer(cand) && this.free(cand, body, c, null)) this.best.copy(cand);
    }
    for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
      const A = near[i]!, B = near[j]!, d = A.x * B.x + A.y * B.y + A.z * B.z, det = 1 - d * d;
      if (det < 1e-9) continue;
      const ca = Math.cos((A.radius + body + SKIN) / R), cb = Math.cos((B.radius + body + SKIN) / R);
      const u = (ca - d * cb) / det, v = (cb - d * ca) / det;
      const x = u * A.x + v * B.x, y = u * A.y + v * B.y, z = u * A.z + v * B.z, rest = 1 - (x * x + y * y + z * z);
      if (rest < 0) continue;
      const w = Math.sqrt(rest / det), nx = A.y * B.z - A.z * B.y, ny = A.z * B.x - A.x * B.z, nz = A.x * B.y - A.y * B.x;
      for (let s = -1; s <= 1; s += 2) {
        cand.set(x + s * w * nx, y + s * w * ny, z + s * w * nz);
        if (this.closer(cand) && this.free(cand, body, A, B)) this.best.copy(cand);
      }
    }
    if (this.best.dot(p) > far) pos.copy(this.best);
    pos.setLength(R);
    return true;
  }
}

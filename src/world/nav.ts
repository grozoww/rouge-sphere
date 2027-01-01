import { Vector3 } from 'three';
import { directionTo, pointAt, surfaceDistance } from '../core/sphere';
import type { Ways } from '../core/types';
import type { ObstacleGrid } from './collision';

/** How free a cell is. Cells from BLOCKED on are not walked through, SOLID ones are inside a wall. */
const NEAR = 1, BLOCKED = 2, SOLID = 3;
const GAP = { near: 1.7, blocked: 0.75, solid: 0.15 };
/** Price of a step; next to a wall it is twice as much, so that nobody scrapes along. */
const STRAIGHT = 10, DIAGONAL = 14, BUCKETS = 32;
const FAR = 0xffffffff;
/** Cells a walker looks ahead to cut corners. */
const AHEAD = 7;

/**
 * Finds the way around walls. The planet is a cube-sphere of cells about a metre wide; `flood` counts the distance
 * from every cell to the nearest target once, and then any number of walkers can read their way from it.
 */
export class Nav implements Ways {
  private n: number;
  private centers: Float32Array;
  private level: Uint8Array;
  private links: Int32Array;
  private cost: Uint32Array;
  private owner: Uint8Array;
  private buckets: number[][] = Array.from({ length: BUCKETS }, () => []);
  private d = new Vector3();
  private p = new Vector3();

  constructor(grid: ObstacleGrid, private radius: number) {
    const n = (this.n = Math.round((radius * Math.PI) / 2)), total = 6 * n * n, p = this.p;
    this.centers = new Float32Array(total * 3);
    this.level = new Uint8Array(total);
    this.links = new Int32Array(total * 8);
    this.cost = new Uint32Array(total).fill(FAR);
    this.owner = new Uint8Array(total);
    for (let f = 0, c = 0; f < 6; f++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, c++) {
      this.at(f, i, j, p).toArray(this.centers, c * 3);
      let gap = Infinity;
      for (const o of grid.around(p)) gap = Math.min(gap, p.distanceTo(o.pos) - o.radius);
      this.level[c] = gap < GAP.solid ? SOLID : gap < GAP.blocked ? BLOCKED : gap < GAP.near ? NEAR : 0;
      for (let k = 0, y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (x || y) this.links[c * 8 + k++] = this.cell(this.at(f, i + x, j + y, p));
    }
  }
  private at(f: number, i: number, j: number, out: Vector3): Vector3 {
    const k = Math.PI / 4, u = Math.tan((((i + 0.5) / this.n) * 2 - 1) * k), v = Math.tan((((j + 0.5) / this.n) * 2 - 1) * k), s = f % 2 ? -1 : 1;
    if (f < 2) out.set(s, u, v); else if (f < 4) out.set(u, s, v); else out.set(u, v, s);
    return out.setLength(this.radius);
  }
  private cell(p: Vector3): number {
    const ax = Math.abs(p.x), ay = Math.abs(p.y), az = Math.abs(p.z), { n } = this;
    let f: number, u: number, v: number;
    if (ax >= ay && ax >= az) { f = p.x > 0 ? 0 : 1; u = p.y / ax; v = p.z / ax; }
    else if (ay >= az) { f = p.y > 0 ? 2 : 3; u = p.x / ay; v = p.z / ay; }
    else { f = p.z > 0 ? 4 : 5; u = p.x / az; v = p.y / az; }
    const i = Math.min(n - 1, Math.floor((Math.atan(u) / (Math.PI / 4) + 1) * 0.5 * n)), j = Math.min(n - 1, Math.floor((Math.atan(v) / (Math.PI / 4) + 1) * 0.5 * n));
    return (f * n + j) * n + i;
  }

  flood(targets: readonly Vector3[]) {
    const { cost, level, links, owner, buckets } = this;
    cost.fill(FAR);
    let open = 0;
    targets.forEach((t, i) => { const c = this.cell(t); cost[c] = 0; owner[c] = i; buckets[0]!.push(c); open++; });
    for (let price = 0; open > 0; price++) {
      const bucket = buckets[price % BUCKETS]!;
      for (let b = 0; b < bucket.length; b++) {
        const c = bucket[b]!;
        open--;
        // a cheaper way was found in the meantime, or nobody walks on from here
        if (cost[c] !== price || price > 0 && level[c]! >= BLOCKED) continue;
        for (let k = 0; k < 8; k++) {
          const next = links[c * 8 + k]!, step = k === 1 || k === 3 || k === 4 || k === 6 ? STRAIGHT : DIAGONAL;
          const sum = price + (level[next]! > 0 ? step * 2 : step);
          if (sum >= cost[next]!) continue;
          cost[next] = sum;
          owner[next] = owner[c]!;
          buckets[sum % BUCKETS]!.push(next);
          open++;
        }
      }
      bucket.length = 0;
    }
  }
  distance(pos: Vector3): number { const c = this.cost[this.cell(pos)]!; return c === FAR ? Infinity : (c / STRAIGHT) * ((this.radius * Math.PI) / 2 / this.n); }
  target(pos: Vector3): number { return this.owner[this.cell(pos)]!; }

  clear(from: Vector3, to: Vector3): boolean {
    const length = surfaceDistance(from, to, this.radius), { d, p } = this;
    if (length < 2) return true;
    directionTo(from, to, d);
    // who stands at a wall is still seen
    for (let m = 1; m < length - 0.9; m += 0.7) if (this.level[this.cell(pointAt(from, d, m, this.radius, p))]! >= BLOCKED) return false;
    return true;
  }
  next(pos: Vector3, out: Vector3): boolean {
    const { cost, level, links, centers } = this;
    let c = this.cell(pos), found = false;
    for (let i = 0; i < AHEAD && cost[c] !== 0; i++) {
      let best = -1, min = i || level[c]! >= BLOCKED ? FAR : cost[c]!;
      for (let k = 0; k < 8; k++) {
        const o = links[c * 8 + k]!;
        if (level[o]! >= BLOCKED && cost[o] !== 0 || cost[o]! >= min) continue;
        min = cost[o]!; best = o;
      }
      if (best < 0) break;
      this.p.fromArray(centers, best * 3);
      if (found && !this.clear(pos, _c.copy(this.p))) break;
      out.fromArray(centers, best * 3);
      found = true;
      c = best;
    }
    return found;
  }
}
const _c = new Vector3();

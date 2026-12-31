import type { Vector3 } from 'three';
import type { Actor } from './actor';

const CELL = 3;
const BUCKETS = 1024;
/** Bodies wider than this are kept in a short separate list, so they do not widen every lookup. */
const BIG = 1.5;
const key = (x: number, y: number, z: number) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (BUCKETS - 1);

/** Hash grid over 3D space: a surface circle always fits in the 3D box of the same half-size. */
export class Grid {
  private head = new Int32Array(BUCKETS).fill(-1);
  private next = new Int32Array(256);
  private cells = new Int32Array(256 * 3);
  private items: Actor[] = [];
  private big: Actor[] = [];

  rebuild(actors: readonly Actor[]) {
    this.head.fill(-1);
    this.items.length = this.big.length = 0;
    for (const a of actors) {
      if (!a.alive) continue;
      if (a.radius > BIG) { this.big.push(a); continue; }
      const i = this.items.push(a) - 1;
      if (i >= this.next.length) this.grow();
      const x = Math.floor(a.pos.x / CELL), y = Math.floor(a.pos.y / CELL), z = Math.floor(a.pos.z / CELL), k = key(x, y, z);
      this.cells[i * 3] = x; this.cells[i * 3 + 1] = y; this.cells[i * 3 + 2] = z;
      this.next[i] = this.head[k]!;
      this.head[k] = i;
    }
  }

  private grow() {
    const next = new Int32Array(this.next.length * 2), cells = new Int32Array(this.cells.length * 2);
    next.set(this.next); cells.set(this.cells);
    this.next = next; this.cells = cells;
  }

  /** Living actors whose body touches the surface circle, targetable or not. */
  touch(pos: Vector3, radius: number, sphere: number, out: Actor[]): Actor[] {
    out.length = 0;
    const r2 = sphere * sphere, reach = radius + BIG;
    const test = (a: Actor) => {
      if (a.alive && a.pos.dot(pos) > r2 * Math.cos(Math.min(Math.PI, (radius + a.radius) / sphere))) out.push(a);
    };
    for (const a of this.big) test(a);
    const lo = (v: number) => Math.floor((v - reach) / CELL), hi = (v: number) => Math.floor((v + reach) / CELL);
    const x0 = lo(pos.x), x1 = hi(pos.x), y0 = lo(pos.y), y1 = hi(pos.y), z0 = lo(pos.z), z1 = hi(pos.z);
    if ((x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1) > this.items.length + 27) { for (const a of this.items) test(a); return out; }
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      for (let i = this.head[key(x, y, z)]!; i >= 0; i = this.next[i]!) {
        // two cells can share a bucket: accept an actor only from its own cell
        if (this.cells[i * 3] === x && this.cells[i * 3 + 1] === y && this.cells[i * 3 + 2] === z) test(this.items[i]!);
      }
    }
    return out;
  }
}

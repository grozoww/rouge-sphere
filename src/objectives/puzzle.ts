import type { Vector3 } from 'three';
import type { MapMark, Seat } from '../core/types';

/** A goal with a rule to find out. The waves around it are in index.ts. */
export interface Puzzle {
  readonly total: number;
  readonly done: number;
  /** 0..1 */
  readonly progress: number;
  /** `home`: a player, the puzzle is laid out close to them. Returns its places. */
  begin(home: Vector3): Vector3[];
  /** True once it is solved. */
  update(dt: number): boolean;
  clear(): void;
  marks(seat: Seat, out: MapMark[]): void;
  /** Before the sites are drawn. */
  render(dt: number): void;
}

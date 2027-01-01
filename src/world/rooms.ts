/** Splits a planet into closed rooms with corridors between them. Pure maths, like layout.ts. */
import { Vector3 } from 'three';
import type { Rng } from '../core/rng';
import { anyTangent, directionTo, orient, pointAt, randomOnSphere, rotateTangent, surfaceDistance } from '../core/sphere';
import type { Obstacle } from '../core/types';
import type { PropPlacement } from './layout';

export interface RoomPlan {
  count: number;
  /** This many of them have no walls: small squares where several corridors meet. */
  squares: number;
  /** Width of a corridor and of a door in metres, between the walls. */
  hall: number;
  door: number;
  /** Numbers of the props: pieces of wall to choose from, and the pillar for corners and doors. */
  walls: readonly number[];
  pillar: number;
}
/** Half the thickness of a wall, and the length of a piece at scale 1. */
export const WALL = 0.8, PIECE = 2.2;
const PILLAR = 0.95, SPACING = 1.05, RELAX = 30, SAMPLES = 2600, STEPS = 720;

export interface Room { pos: Vector3; walled: boolean; /** Nothing stands in it: a place for goals. */ free: boolean; doors: Vector3[] }
export interface Rooms { rooms: Room[]; props: PropPlacement[]; obstacles: Obstacle[] }

/** Middles of the rooms, evenly spread. The first one is the start. */
function spread(rng: Rng, count: number, R: number): Vector3[] {
  const spots = [new Vector3(0, R, 0), ...Array.from({ length: count - 1 }, () => randomOnSphere(rng, R))];
  const samples = Array.from({ length: SAMPLES }, () => randomOnSphere(rng, 1)), sums = spots.map(() => new Vector3());
  for (let k = 0; k < RELAX; k++) {
    for (const s of sums) s.set(0, 0, 0);
    for (const p of samples) {
      let best = 0;
      for (let i = 1; i < count; i++) if (spots[i]!.dot(p) > spots[best]!.dot(p)) best = i;
      sums[best]!.add(p);
    }
    for (let i = 1; i < count; i++) if (sums[i]!.lengthSq() > 0) spots[i]!.copy(sums[i]!).setLength(R);
  }
  return spots;
}

export function makeRooms(rng: Rng, plan: RoomPlan, R: number): Rooms {
  const spots = spread(rng, plan.count, R), props: PropPlacement[] = [], obstacles: Obstacle[] = [];
  const squares = new Set<number>();
  while (squares.size < plan.squares) squares.add(rng.int(1, plan.count - 1));
  // the widest rooms are for goals, the others get plants and pools
  const width = spots.map((a, i) => Math.min(...spots.map((b, j) => (j === i ? Infinity : surfaceDistance(a, b, R)))));
  const widest = spots.map((_, i) => i).filter((i) => i > 0 && !squares.has(i)).sort((a, b) => width[b]! - width[a]!).slice(0, Math.round(plan.count * 0.3));
  const rooms = spots.map((pos, i): Room => ({ pos, walled: !squares.has(i), free: widest.includes(i), doors: [] }));
  const inset = Math.sin((plan.hall / 2 + WALL) / R), dir = new Vector3(), at = new Vector3();

  const pillar = (pos: Vector3, along: Vector3) => {
    props.push({ kind: plan.pillar, pos: pos.clone(), quat: orient(pos, directionTo(pos, along)), scale: rng.range(0.95, 1.08) });
    obstacles.push({ pos: pos.clone(), radius: PILLAR });
  };
  /** A straight wall between two points. */
  const wall = (from: Vector3, to: Vector3) => {
    const length = surfaceDistance(from, to, R);
    if (length < 0.7) return;
    directionTo(from, to, dir);
    const pieces = Math.max(1, Math.round(length / PIECE)), part = length / pieces;
    for (let i = 0; i < pieces; i++) {
      const pos = pointAt(from, dir, (i + 0.5) * part, R), side = new Vector3().crossVectors(directionTo(pos, to), pos).normalize();
      props.push({ kind: rng.pick(plan.walls), pos, quat: orient(pos, rng.chance(0.5) ? side : side.negate()), scale: Math.max(0.85, (part / PIECE) * 1.03) });
    }
    const circles = Math.max(1, Math.ceil(length / SPACING));
    for (let i = 1; i < circles; i++) obstacles.push({ pos: pointAt(from, dir, (i / circles) * length, R), radius: WALL });
  };

  rooms.forEach((room, i) => {
    if (!room.walled) return;
    // the planes halfway to the other rooms, moved inwards by half a corridor, cut out a room with straight walls
    const c = room.pos, planes = spots.filter((_, j) => j !== i).map((o) => new Vector3().subVectors(c, o).normalize());
    const t1 = anyTangent(c), up = c.clone().normalize(), corners: Vector3[] = [];
    let last = -1, first = -1;
    for (let k = 0; k <= STEPS; k++) {
      rotateTangent(dir.copy(t1), c, (k / STEPS) * Math.PI * 2);
      let near = Infinity, side = 0;
      for (let j = 0; j < planes.length; j++) {
        // smallest angle where up*cos + dir*sin crosses the plane
        const a = up.dot(planes[j]!), b = dir.dot(planes[j]!), reach = Math.atan2(b, a) + Math.acos(Math.min(1, inset / Math.hypot(a, b)));
        if (reach > 0 && reach < near) { near = reach; side = j; }
      }
      if (k === 0) first = side;
      else if (side !== last && !(k === STEPS && side === first && !corners.length)) corners.push(pointAt(c, dir, near * R, R));
      last = side;
    }
    const sides = corners.map((a, k) => ({ a, b: corners[(k + 1) % corners.length]!, door: false }));
    const wide = (s: { a: Vector3; b: Vector3 }) => surfaceDistance(s.a, s.b, R), need = plan.door + 2 * PILLAR + 1.5;
    // the longest side first, then the ones that look another way
    const fit = sides.filter((s) => wide(s) >= need).sort((x, y) => wide(y) - wide(x)), wanted = Math.min(fit.length, rng.chance(0.5) ? 3 : 2);
    const middle = (s: { a: Vector3; b: Vector3 }) => at.addVectors(s.a, s.b).setLength(R).clone();
    while (room.doors.length < wanted) {
      const apart = (s: typeof fit[number]) => Math.min(Infinity, ...room.doors.map((d) => d.angleTo(middle(s))));
      const next = fit.filter((s) => !s.door).reduce((x, y) => (apart(y) > apart(x) ? y : x));
      next.door = true;
      room.doors.push(middle(next));
    }
    for (const s of sides) {
      pillar(s.a, s.b);
      if (!s.door) { wall(s.a, s.b); continue; }
      const mid = middle(s), half = plan.door / 2 + PILLAR;
      for (const end of [s.a, s.b]) {
        const jamb = pointAt(mid, directionTo(mid, end), half, R);
        pillar(jamb, mid);
        wall(end, jamb);
      }
    }
  });
  return { rooms, props, obstacles };
}

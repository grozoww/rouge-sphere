/** Math for actors that live on a sphere centred at the origin. `out` params avoid garbage in hot loops. */
import { Matrix4, Quaternion, Ray, Vector3 } from 'three';
import type { Rng } from './rng';

const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _m = new Matrix4(), _q = new Quaternion();

/** Remove the vertical part of `v` at `pos`. In place. Not normalised. */
export function toTangent(v: Vector3, pos: Vector3): Vector3 {
  _a.copy(pos).normalize();
  return v.addScaledVector(_a, -v.dot(_a));
}

/** Any unit tangent at `pos`. */
export function anyTangent(pos: Vector3, out = new Vector3()): Vector3 {
  out.set(0, 1, 0);
  if (Math.abs(pos.y) > pos.length() * 0.9) out.set(1, 0, 0);
  return toTangent(out, pos).normalize();
}

/** Move `pos` along the great circle by tangent velocity * dt. `carry` tangents are rotated along with it. In place. */
export function moveOnSphere(pos: Vector3, vel: Vector3, dt: number, radius: number, ...carry: Vector3[]): Vector3 {
  const dist = vel.length() * dt;
  if (dist > 1e-7) {
    _b.crossVectors(pos, vel);
    if (_b.lengthSq() > 1e-12) {
      _q.setFromAxisAngle(_b.normalize(), dist / radius);
      pos.applyQuaternion(_q);
      for (const c of carry) c.applyQuaternion(_q);
    }
  }
  return pos.setLength(radius);
}

/** Arc length between two surface points. */
export function surfaceDistance(a: Vector3, b: Vector3, radius: number): number {
  return a.angleTo(b) * radius;
}

/** Unit tangent at `from` along the shortest way to `to`. Zero vector if they coincide. */
export function directionTo(from: Vector3, to: Vector3, out = new Vector3()): Vector3 {
  out.subVectors(to, from);
  toTangent(out, from);
  return out.lengthSq() > 1e-10 ? out.normalize() : out.set(0, 0, 0);
}

/** Point `dist` metres from `from` along tangent `dir`. */
export function pointAt(from: Vector3, dir: Vector3, dist: number, radius: number, out = new Vector3()): Vector3 {
  _c.copy(dir).setLength(1);
  out.copy(from);
  return moveOnSphere(out, _c, dist, radius);
}

/** Rotate tangent `dir` around the local up by `angle` (counter-clockwise seen from above). In place. */
export function rotateTangent(dir: Vector3, pos: Vector3, angle: number): Vector3 {
  return dir.applyAxisAngle(_a.copy(pos).normalize(), angle);
}

export function randomOnSphere(rng: Rng, radius: number, out = new Vector3()): Vector3 {
  const z = rng.range(-1, 1), t = rng.range(0, Math.PI * 2), r = Math.sqrt(1 - z * z);
  return out.set(r * Math.cos(t), z, r * Math.sin(t)).multiplyScalar(radius);
}

/** Random point in a ring around `center`, distances in metres along the surface. */
export function randomAround(rng: Rng, center: Vector3, min: number, max: number, radius: number, out = new Vector3()): Vector3 {
  const dir = rotateTangent(anyTangent(center), center, rng.range(0, Math.PI * 2));
  return pointAt(center, dir, rng.range(min, max), radius, out);
}

/** Orientation with local +Y = surface normal and local +Z = `forward` tangent. All models face +Z. */
export function orient(pos: Vector3, forward: Vector3, out = new Quaternion()): Quaternion {
  const up = _a.copy(pos).normalize();
  _b.crossVectors(up, forward);
  if (_b.lengthSq() < 1e-10) _b.crossVectors(up, anyTangent(pos, _c)), _a.copy(pos).normalize();
  _b.normalize();
  _c.crossVectors(_b, _a);
  return out.setFromRotationMatrix(_m.makeBasis(_b, _a, _c));
}

/** Where a ray hits the sphere; if it misses, the surface point nearest to the ray (the horizon). */
export function raySphere(ray: Ray, radius: number, out = new Vector3()): Vector3 {
  const b = ray.origin.dot(ray.direction), c = ray.origin.lengthSq() - radius * radius, d = b * b - c;
  const t = d >= 0 ? -b - Math.sqrt(d) : -b;
  return out.copy(ray.origin).addScaledVector(ray.direction, Math.max(t, 0)).setLength(radius);
}

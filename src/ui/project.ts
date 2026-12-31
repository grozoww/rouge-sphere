import type { Vector3 } from 'three';

/** True if the planet (radius R, centred at the origin) hides point `p` from the camera. */
export function behindPlanet(cam: Vector3, p: Vector3, R: number): boolean {
  const dx = p.x - cam.x, dy = p.y - cam.y, dz = p.z - cam.z;
  const t = -(cam.x * dx + cam.y * dy + cam.z * dz) / (dx * dx + dy * dy + dz * dz);
  if (t <= 0 || t >= 1) return false;
  const x = cam.x + dx * t, y = cam.y + dy * t, z = cam.z + dz * t;
  // a little slack: something standing right on the horizon line is still visible
  return x * x + y * y + z * z < R * R * 0.985;
}

/** Point where a ray from the screen centre in direction (dx, dy) leaves the inset rectangle. y is down. */
export function edgePoint(dx: number, dy: number, w: number, h: number, inset: { x: number; top: number; bottom: number }, out: { x: number; y: number }) {
  const cx = w / 2, cy = h / 2;
  const tx = dx === 0 ? Infinity : (cx - inset.x) / Math.abs(dx);
  const ty = dy === 0 ? Infinity : (cy - (dy < 0 ? inset.top : inset.bottom)) / Math.abs(dy);
  const t = Math.min(tx, ty);
  out.x = cx + dx * t;
  out.y = cy + dy * t;
  return out;
}

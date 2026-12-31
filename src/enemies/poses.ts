import type { Actor } from './actor';

/** Offset, rotation and scale around the joint, in model axes: +Y up, +Z forward, +X left. Positive rx leans forward. */
export interface Pose { x: number; y: number; z: number; rx: number; ry: number; rz: number; sx: number; sy: number; sz: number }
export const makePose = (): Pose => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 });
export function clearPose(p: Pose): Pose { p.x = p.y = p.z = p.rx = p.ry = p.rz = 0; p.sx = p.sy = p.sz = 1; return p; }
const scale = (p: Pose, s: number) => { p.sx = p.sy = p.sz = s; };
/** Volume-keeping squash (<1) and stretch (>1). */
const squash = (p: Pose, y: number) => { p.sy = y; p.sx = p.sz = 1 / Math.sqrt(y); };
const { sin, cos, abs, max, min, PI } = Math;

/** Radians of leg cycle per metre walked. */
const STRIDE: Partial<Record<Actor['type'], number>> = { grub: 7, spitter: 3.6, brute: 2, dasher: 3.4, bomber: 4.6, shielder: 3, broodmother: 2.6, boss_hive: 1.3, boss_magma: 1.2 };
const cycle = (a: Actor) => a.walk * (STRIDE[a.type] ?? 3);
/** 0 standing, 1 at full speed. */
const pacing = (a: Actor) => min(1, a.vel.length() / (a.def.speed * 0.7));

/** Whole-body motion. */
export function poseRoot(a: Actor, time: number, p: Pose) {
  const c = cycle(a), go = pacing(a), idle = sin(time * 2.4 + a.seed * 9);
  switch (a.type) {
    case 'grub':
      squash(p, 1 + 0.1 * sin(c * 2) * go - 0.25 * a.wind + 0.3 * a.strike);
      p.rx = -0.35 * a.wind + 0.3 * a.strike; p.z = 0.35 * a.strike;
      break;
    case 'spitter':
      p.y = abs(sin(c)) * 0.09 * go; p.rx = -0.25 * a.wind + 0.35 * a.strike;
      break;
    case 'hopper':
      squash(p, a.state === 'air' ? 1 + 0.35 * abs(cos((a.t / 0.8) * PI)) : 1 - 0.42 * a.wind + (a.height > 0 ? 0.1 : 0));
      p.rx = a.state === 'air' ? (a.t / 0.8 - 0.5) * 1.1 : -0.15 * a.wind;
      break;
    case 'brute':
      p.y = abs(sin(c)) * 0.1 * go; p.rz = sin(c) * 0.06 * go; p.rx = -0.2 * a.wind + 0.4 * a.strike;
      break;
    case 'dasher':
      if (a.state === 'stun') { p.rz = sin(time * 16) * 0.12; p.rx = 0.2; break; }
      p.z = -0.35 * a.wind; p.rx = 0.16 * a.wind; p.y = abs(sin(c)) * 0.08 * go - 0.1 * a.wind;
      if (a.wind > 0) p.x = sin(time * 60) * 0.03 * a.wind;
      break;
    case 'bomber':
      p.rz = sin(c) * 0.14 * go; p.y = abs(sin(c)) * 0.12 * go;
      break;
    case 'shielder':
      p.y = abs(sin(c)) * 0.06 * go; p.rx = -0.15 * a.wind + 0.2 * a.strike; p.z = -0.12 * a.shieldHit;
      break;
    case 'burrower':
      if (a.sink >= 1) { p.rz = sin(time * 30) * 0.1; break; }
      squash(p, 1 + 0.25 * a.strike); p.rx = sin(time * 2 + a.seed * 6) * 0.08 - 0.25 * a.wind + 0.2 * a.strike;
      break;
    case 'broodmother':
      p.y = abs(sin(c)) * 0.07 * go; p.rx = 0.25 * a.wind - 0.1 * a.strike; p.rz = sin(c) * 0.05 * go;
      break;
    case 'floater':
      p.y = idle * 0.14; p.rx = 0.2 * go - 0.3 * a.strike; p.rz = sin(time * 1.7 + a.seed * 5) * 0.08;
      break;
    case 'boss_hive':
      p.y = abs(sin(c)) * 0.14 * go; p.rz = sin(c) * 0.05 * go;
      p.rx = a.state === 'charge' ? 0.45 * a.strike - 0.25 * a.wind : -0.12 * a.wind;
      break;
    case 'boss_magma':
      p.y = abs(sin(c)) * 0.12 * go; p.rz = sin(c) * 0.05 * go;
      p.rx = a.state === 'slam' ? -0.22 * a.wind + 0.4 * a.strike : a.state === 'fire' ? 0.18 * a.strike - 0.15 * a.wind : -0.1 * a.wind;
      break;
    case 'boss_frost':
      p.y = 0.25 + idle * 0.15; p.rx = a.state === 'dive' ? 0.7 * a.wind - 0.35 * a.strike : -0.15 * a.wind + 0.15 * a.strike;
      break;
  }
}

/** One part on top of the root pose. `side` is +1 for parts left of the centre line, -1 for right ones. */
export function posePart(a: Actor, part: string, side: number, time: number, p: Pose) {
  const c = cycle(a), go = pacing(a), idle = sin(time * 2.4 + a.seed * 9);
  const swing = sin(c) * go;
  switch (part) {
    case 'leg_l': case 'leg_r':
      if (a.type === 'hopper') { p.rx = a.state === 'air' || a.height > 0 ? 0.9 : -0.3 * a.wind; p.sy = a.state === 'air' ? 1.25 : 1; break; }
      p.rx = swing * side * 0.75; p.y = max(0, cos(c) * side) * 0.1 * go * a.def.height * 0.5;
      break;
    case 'leg_fl': case 'leg_br': gallop(a, c, go, p); break;
    case 'leg_fr': case 'leg_bl': gallop(a, c + PI, go, p); break;
    case 'arm_l': case 'arm_r':
      if (a.type === 'brute' || a.type === 'boss_magma' && (a.state === 'slam' || a.state === 'bombs' || a.state === 'roar')) {
        // both fists go up, then smash down
        p.rx = -swing * side * 0.5 - 2.5 * a.wind * (a.strike > 0 ? 0 : 1) - 0.6 * a.strike;
        p.rz = side * 0.25 * a.wind;
      } else if (a.type === 'boss_magma') p.rx = -swing * side * 0.4 - 1.35 * max(a.wind, a.strike);
      else if (a.type === 'boss_hive') { p.rx = -swing * side * 0.5 + 0.6 * a.strike; p.rz = side * (0.5 * a.wind + 0.05 * idle); }
      else p.rx = a.state === 'air' ? -1.2 : -swing * side * 0.3 - 0.3 * a.wind;
      break;
    case 'head':
      p.rx = 0.05 * idle + (a.type === 'spitter' || a.type === 'broodmother' ? -0.5 * a.wind + 0.5 * a.strike : -0.25 * a.wind + 0.2 * a.strike);
      p.ry = a.state === 'stun' ? sin(time * 9) * 0.5 : 0.08 * sin(time * 1.3 + a.seed * 7);
      break;
    case 'jaw':
      if (a.type === 'boss_frost') p.rx = 0.12 + 0.05 * idle + 0.6 * max(a.wind, a.strike);
      else p.rx = 0.08 + 0.85 * a.wind - 0.1 * a.strike;
      break;
    case 'jaw_l': case 'jaw_r': p.rz = side * (0.12 + 0.08 * sin(time * 5 + a.seed * 9) + 0.65 * a.wind - 0.2 * a.strike); break;
    case 'seg_1': case 'seg_2': {
      const k = part === 'seg_1' ? 1 : 2, slow = a.type === 'boss_frost';
      if (a.type === 'burrower') { p.ry = 0.1 * idle; break; }
      p.ry = slow ? sin(time * 2 - k * 0.8) * 0.16 * k : sin(c - k * 1.1) * 0.35 * go;
      p.y = slow ? sin(time * 1.6 - k) * 0.12 : max(0, sin(c * 2 - k)) * 0.07 * go;
      break;
    }
    case 'sac':
      scale(p, 1 + 0.04 * idle + (a.type === 'spitter' ? 0.4 : 0.24) * a.wind - 0.15 * a.strike);
      break;
    case 'body':
      if (a.type === 'bomber') scale(p, 1 + 0.05 * idle + 0.45 * a.wind + (a.wind > 0 ? 0.06 * sin(a.t * a.t * 90) : 0));
      else if (a.type === 'floater') squash(p, 1 + 0.06 * idle - 0.12 * a.wind);
      break;
    case 'fuse': p.rz = sin(time * 6 + a.seed * 5) * 0.15; p.sy = 1 - 0.8 * a.wind; break;
    case 'shield':
      // raised in front, pulled back for the bash, thrown aside while recovering
      p.z = -0.25 * a.wind + 0.55 * a.strike - 0.15 * a.shieldHit; p.rx = a.state === 'recover' ? -0.7 * a.strike : a.state === 'broken' ? 1.1 * a.strike : -0.1 * a.wind;
      break;
    case 'eye': scale(p, 1 + 0.45 * a.wind - 0.2 * a.strike); break;
    case 'tentacle_1': case 'tentacle_2': case 'tentacle_3': {
      const k = part.charCodeAt(9) * 2.1;
      p.rx = 0.22 * sin(time * 2.8 + k + a.seed * 6) + 0.35 * go + 0.5 * a.strike; p.rz = 0.2 * sin(time * 2.2 + k * 1.7);
      break;
    }
    case 'core': scale(p, 1 + 0.08 * sin(time * 4) + 0.35 * max(a.wind, a.strike)); break;
    case 'wing_l': case 'wing_r':
      p.rz = side * (0.12 + 0.22 * sin(time * 3) + 0.55 * a.wind - 0.5 * a.strike); p.ry = side * -0.3 * (a.state === 'dive' ? a.sink : 0);
      break;
  }
}
function gallop(a: Actor, c: number, go: number, p: Pose) {
  if (a.state === 'charge') { p.rx = sin(a.t * 38 + c * 0) * 1.0; return; }
  if (a.wind > 0) { p.rx = 0.3 + 0.35 * sin(a.t * 26) * a.wind; return; }
  p.rx = sin(c) * 0.75 * go; p.y = max(0, cos(c)) * 0.08 * go;
}

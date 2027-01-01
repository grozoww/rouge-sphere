import type { Actor } from './actor';
import { TUNE } from './data';

/** Offset, rotation and scale around the joint, in model axes: +Y up, +Z forward, +X left. Positive rx leans forward. */
export interface Pose { x: number; y: number; z: number; rx: number; ry: number; rz: number; sx: number; sy: number; sz: number }
export const makePose = (): Pose => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 });
export function clearPose(p: Pose): Pose { p.x = p.y = p.z = p.rx = p.ry = p.rz = 0; p.sx = p.sy = p.sz = 1; return p; }
const scale = (p: Pose, s: number) => { p.sx = p.sy = p.sz = s; };
/** Volume-keeping squash (<1) and stretch (>1). */
const squash = (p: Pose, y: number) => { p.sy = y; p.sx = p.sz = 1 / Math.sqrt(y); };
const { sin, cos, abs, max, min, PI } = Math;

/** Radians of leg cycle per metre walked. */
const STRIDE: Partial<Record<Actor['type'], number>> = { grub: 7, spitter: 3.6, brute: 2, dasher: 3.4, bomber: 4.6, shielder: 3, broodmother: 2.6, boss_hive: 1.3, boss_magma: 1.2, goblin: 5.5, snowman: 3, present: 5.5, yulecat: 2.6, krampus: 2.4, icegolem: 1.9, boss_humbug: 1.25, sentinel: 2.3, totem: 3.2, boss_titan: 1.2, rat: 7, archer: 3.2, knight: 2.3, boss_king: 1.2 };
/** Both fists go up, then smash down. */
const SMASHES: Partial<Record<Actor['type'], readonly string[]>> = { brute: ['wind', 'recover'], icegolem: ['wind', 'recover'], boss_magma: ['slam', 'bombs', 'roar'], boss_humbug: ['slam', 'gifts', 'roar', 'sack'], sentinel: ['wind', 'recover'], boss_titan: ['slam', 'rocks', 'cracks', 'roar'], knight: ['wind', 'recover'], boss_king: ['slam', 'roar', 'guard'] };
/** Both hands hold one thing, so they move together with it. */
const TWO_HANDED: ReadonlySet<Actor['type']> = new Set(['archer', 'knight', 'boss_king']);
/** Still a statue. */
const asleep = (a: Actor) => (a.type === 'sentinel' || a.type === 'gargoyle') && a.n === 0;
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
    case 'goblin':
      p.y = abs(sin(c)) * 0.12 * go; p.rz = sin(c) * 0.12 * go; p.rx = 0.12 * go - 0.35 * a.wind + 0.5 * a.strike; p.z = 0.3 * a.strike;
      break;
    case 'snowman':
      // no legs: it hops along, a little squashed at every landing
      squash(p, 1 - 0.07 * abs(cos(c)) * go - 0.1 * a.wind + 0.08 * a.strike);
      p.y = abs(sin(c)) * 0.22 * go; p.rz = sin(c) * 0.06 * go; p.rx = -0.2 * a.wind + 0.25 * a.strike;
      break;
    case 'present':
      if (a.n === 0) { p.rz = max(0, sin(time * 1.4 + a.seed * 9) - 0.93) * sin(time * 40) * 1.4; break; }
      p.y = abs(sin(c)) * 0.28 * go + 0.4 * a.strike; p.rz = sin(c) * 0.14 * go; p.rx = 0.12 * go;
      break;
    case 'yulecat':
      if (a.state === 'air') { p.rx = (a.t / 0.65 - 0.5) * 1.2; p.sz = 1.12; break; }
      p.y = abs(sin(c)) * 0.09 * go - 0.22 * a.wind; p.rx = 0.12 * a.wind;
      if (a.wind > 0 && a.state === 'crouch') p.ry = sin(time * 22) * 0.05 * a.wind;
      break;
    case 'wraith':
      p.y = idle * 0.16 + 0.15 * a.wind; p.rx = 0.22 * go - 0.2 * a.wind + 0.3 * a.strike; p.rz = sin(time * 1.5 + a.seed * 5) * 0.1;
      break;
    case 'krampus':
      if (a.state === 'stun') { p.rz = sin(time * 14) * 0.1; p.rx = 0.2; break; }
      p.y = abs(sin(c)) * 0.1 * go; p.z = -0.4 * a.wind; p.rx = 0.12 * go + 0.3 * a.wind + 0.45 * a.strike; p.rz = sin(c) * 0.05 * go;
      if (a.wind > 0) p.x = sin(time * 55) * 0.035 * a.wind;
      break;
    case 'icegolem':
      p.y = abs(sin(c)) * 0.1 * go; p.rz = sin(c) * 0.07 * go; p.rx = -0.2 * a.wind + 0.4 * a.strike;
      break;
    case 'boss_humbug':
      p.y = abs(sin(c)) * 0.16 * go; p.rz = sin(c) * 0.06 * go;
      p.rx = a.state === 'rush' ? 0.5 * a.strike - 0.2 * a.wind : a.state === 'slam' ? -0.22 * a.wind + 0.4 * a.strike : a.state === 'sack' ? 0.3 * a.wind : -0.1 * a.wind + 0.15 * a.strike;
      break;
    case 'mask':
      p.y = idle * 0.16 + 0.12 * a.wind; p.z = -0.45 * a.wind; p.rx = 0.15 * go - 0.35 * a.wind + 0.9 * a.strike; p.rz = sin(time * 1.8 + a.seed * 5) * 0.12 + sin(time * 50) * 0.05 * a.wind;
      break;
    case 'sentinel':
      if (asleep(a)) break;
      // shakes the dust off
      if (a.cd2 > 0 && a.state === 'chase') { p.x = sin(time * 55) * 0.05; break; }
      p.y = abs(sin(c)) * 0.09 * go; p.rz = sin(c) * 0.06 * go; p.rx = 0.06 * go - 0.2 * a.wind + 0.4 * a.strike;
      break;
    case 'totem':
      squash(p, 1 - 0.1 * abs(cos(c)) * go - 0.08 * a.wind + 0.12 * a.strike);
      p.y = abs(sin(c)) * 0.3 * go; p.rz = sin(c) * 0.1 * go;
      break;
    case 'boss_titan':
      p.y = abs(sin(c)) * 0.12 * go; p.rz = sin(c) * 0.05 * go; p.rx = a.state === 'rocks' ? -0.15 * a.wind : -0.2 * a.wind + 0.4 * a.strike;
      break;
    case 'rat':
      squash(p, 1 + 0.08 * sin(c * 2) * go); p.y = abs(sin(c)) * 0.1 * go; p.ry = sin(c) * 0.12 * go; p.rx = -0.3 * a.wind + 0.35 * a.strike; p.z = 0.35 * a.strike;
      break;
    case 'archer':
      p.y = abs(sin(c)) * 0.08 * go; p.rz = sin(c) * 0.08 * go; p.rx = -0.06 * a.wind - 0.25 * a.strike; p.z = -0.15 * a.strike;
      break;
    case 'gargoyle': {
      if (asleep(a)) break;
      const t = TUNE.gargoyle;
      // flies low, rises before the jump, and sits in the ground for a while after it
      if (a.state === 'air') { const k = a.t / t.air; p.y = 1.5 * (1 - k); p.rx = k < 0.5 ? -0.4 : 0.9 * (k - 0.5) * 2; break; }
      if (a.state === 'land') { p.y = 0.9 * max(0, 1 - (t.recover - a.t) / 0.3); squash(p, 1 - 0.25 * a.wind); break; }
      if (a.cd2 > 0 && a.state === 'chase') { p.x = sin(time * 55) * 0.05; p.y = 0.9 * max(0, 1 - a.cd2 / t.rise); break; }
      p.y = 0.9 + idle * 0.12 + 0.6 * a.wind; p.rx = 0.25 * go - 0.3 * a.wind;
      break;
    }
    case 'knight':
      p.y = abs(sin(c)) * 0.08 * go; p.rz = sin(c) * 0.05 * go; p.rx = -0.18 * a.wind + 0.35 * a.strike;
      break;
    case 'boss_king':
      p.y = abs(sin(c)) * 0.14 * go; p.rz = sin(c) * 0.05 * go;
      p.rx = a.state === 'rush' ? 0.4 * a.strike - 0.2 * a.wind : a.state === 'rays' ? -0.12 * a.wind : -0.2 * a.wind + 0.35 * a.strike;
      break;
    case 'boss_frost':
      p.y = 0.25 + idle * 0.15; p.rx = a.state === 'dive' ? 0.7 * a.wind - 0.35 * a.strike : -0.15 * a.wind + 0.15 * a.strike;
      break;
  }
}

/** One part on top of the root pose. `side` is +1 for parts left of the centre line, -1 for right ones. */
export function posePart(a: Actor, part: string, side: number, time: number, p: Pose) {
  const c = cycle(a), go = pacing(a), idle = sin(time * 2.4 + a.seed * 9);
  const swing = TWO_HANDED.has(a.type) && !part.startsWith('leg') ? 0 : sin(c) * go;
  switch (part) {
    case 'leg_l': case 'leg_r':
      if (a.type === 'hopper') { p.rx = a.state === 'air' || a.height > 0 ? 0.9 : -0.3 * a.wind; p.sy = a.state === 'air' ? 1.25 : 1; break; }
      p.rx = swing * side * 0.75; p.y = max(0, cos(c) * side) * 0.1 * go * a.def.height * 0.5;
      break;
    case 'leg_fl': case 'leg_br': case 'leg_fr': case 'leg_bl':
      // in a leap the front legs reach out and the back legs trail behind
      if (a.state === 'air') p.rx = (part[4] === 'f' ? -1 : 1) * 0.9 * a.strike;
      else gallop(a, part === 'leg_fl' || part === 'leg_br' ? c : c + PI, go, p);
      break;
    case 'arm_l': case 'arm_r': case 'weapon':
      if (asleep(a)) { p.rx = -0.25; break; }
      if (SMASHES[a.type]?.includes(a.state)) {
        p.rx = -swing * side * 0.5 - 2.5 * a.wind * (a.strike > 0 ? 0 : 1) - 0.6 * a.strike;
        if (!TWO_HANDED.has(a.type)) p.rz = side * 0.25 * a.wind;
      } else if (a.type === 'archer') p.rx = 0.05 * idle + 0.3 * (1 - a.wind) * (a.state === 'aim' ? 1 : 0) - 0.35 * a.strike;
      else if (a.type === 'boss_king') p.rx = -0.9 * max(a.wind, a.strike);
       else if (a.type === 'boss_magma' || a.type === 'boss_humbug' || a.type === 'boss_titan') p.rx = -swing * side * 0.4 - 1.35 * max(a.wind, a.strike);
      else if (a.type === 'boss_hive') { p.rx = -swing * side * 0.5 + 0.6 * a.strike; p.rz = side * (0.5 * a.wind + 0.05 * idle); }
      else if (a.type === 'snowman') { p.rz = side * 0.08 * idle; p.rx = side > 0 === (a.n % 2 === 0) ? -2 * a.wind + 0.9 * a.strike : 0.15 * idle; }
      else if (a.type === 'wraith') { p.rx = -1.1 * a.wind + 0.35 * a.strike + 0.12 * idle; p.rz = side * (0.12 + 0.5 * a.wind); }
      else if (a.type === 'krampus') { p.rx = -swing * side * 0.6 - 0.5 * a.wind + 0.9 * a.strike; p.rz = side * (0.1 + 0.6 * a.wind); }
      else if (a.type === 'goblin') { p.rx = -swing * side * 0.7 - 1.6 * a.wind + 0.3 * a.strike; p.rz = side * 0.1; }
      else p.rx = a.state === 'air' ? -1.2 : -swing * side * 0.3 - 0.3 * a.wind;
      break;
    case 'head':
      if (asleep(a)) { p.rx = 0.5; break; }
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
      // the heads look around, and spin before they shoot
      if (a.type === 'totem') { p.ry = sin(time * 0.9 + k * 2 + a.seed * 9) * 0.5 + (k === 1 ? -1 : 1) * a.wind * a.wind * PI * 2; break; }
      p.ry = slow ? sin(time * 2 - k * 0.8) * 0.16 * k : sin(c - k * 1.1) * 0.35 * go;
      p.y = slow ? sin(time * 1.6 - k) * 0.12 : max(0, sin(c * 2 - k)) * 0.07 * go;
      break;
    }
    case 'sac':
      scale(p, 1 + 0.04 * idle + (a.type === 'spitter' ? 0.4 : 0.24) * a.wind - 0.15 * a.strike);
      break;
    case 'body':
      if (a.type === 'bomber' || a.type === 'present' && a.wind > 0) scale(p, 1 + 0.05 * idle + 0.45 * a.wind + (a.wind > 0 ? 0.06 * sin(a.t * a.t * 90) : 0));
      else if (a.type === 'floater') squash(p, 1 + 0.06 * idle - 0.12 * a.wind);
      break;
    case 'lid': p.rx = a.n === 0 ? 0 : -0.12 - 0.3 * abs(sin(c)) * go - 0.9 * a.strike - (a.wind > 0 ? 0.25 + 0.2 * sin(a.t * 45) : 0); break;
    case 'tail': p.ry = 0.35 * sin(time * 2.6 + a.seed * 8) + (a.state === 'crouch' ? 0.5 * sin(time * 14) : 0); p.rx = a.state === 'air' ? 0.5 : 0.08 * idle; break;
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
      if (a.type === 'gargoyle') { p.rz = side * (asleep(a) || a.state === 'land' ? -0.5 : 0.1 + 0.45 * sin(time * (a.state === 'crouch' ? 16 : 8) + a.seed * 7) - (a.state === 'air' ? 0.5 : 0)); p.ry = asleep(a) ? side * 0.7 : 0; break; }
      if (a.type === 'mask') { p.rz = side * (0.35 * sin(time * 9 + a.seed * 7) + 0.5 * a.wind - 0.6 * a.strike); break; }
      p.rz = side * (0.12 + 0.22 * sin(time * 3) + 0.55 * a.wind - 0.5 * a.strike); p.ry = side * -0.3 * (a.state === 'dive' ? a.sink : 0);
      break;
  }
}
function gallop(a: Actor, c: number, go: number, p: Pose) {
  if (a.state === 'charge') { p.rx = sin(a.t * 38 + c * 0) * 1.0; return; }
  if (a.wind > 0) { p.rx = 0.3 + 0.35 * sin(a.t * 26) * a.wind; return; }
  p.rx = sin(c) * 0.75 * go; p.y = max(0, cos(c)) * 0.08 * go;
}

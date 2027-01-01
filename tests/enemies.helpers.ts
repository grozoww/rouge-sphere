import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { createEnemies, createWaves } from '../src/enemies';
import type { EnemySim } from '../src/enemies/sim';
import { Assets } from '../src/core/assets';
import { DEFAULT_SETTINGS, type Settings } from '../src/core/settings';
import { CameraRig } from '../src/core/camera';
import { EventBus } from '../src/core/events';
import { PLANETS } from '../src/core/planets';
import { Rng } from '../src/core/rng';
import { directionTo, moveOnSphere, randomOnSphere, surfaceDistance } from '../src/core/sphere';
import type { Ctx, Obstacle, PlanetId, ProjectileSpec } from '../src/core/types';

/** Real enemies and waves with a fake world, player and projectiles. No WebGL. */
export function makeGame(planet: PlanetId = 'mossara', seed = 1, obstacleCount = 50, players = 1) {
  const def = PLANETS[planet], events = new EventBus(), camera = new PerspectiveCamera(), rng = new Rng(seed), v = new Vector3();
  const obstacles: Obstacle[] = [], shots: ProjectileSpec[] = [], hits: { amount: number; seat: number }[] = [];
  for (let i = 0; i < obstacleCount; i++) { const pos = randomOnSphere(rng, def.radius); if (pos.y < def.radius * 0.95) obstacles.push({ pos, radius: 0.7 }); }
  const noop = () => {};
  const values: Settings = { ...DEFAULT_SETTINGS };
  const settings = { values, set<K extends keyof Settings>(key: K, value: Settings[K]) { values[key] = value; events.emit('settings', {}); } };
  const makePlayer = (seat: number) => ({
    pos: new Vector3(0, def.radius, 0), aim: new Vector3(0, 0, 1), vel: new Vector3(), radius: 0.5, hp: 100, alive: true, invulnerable: false, slowed: 0,
    takeDamage(amount: number) { hits.push({ amount, seat }); }, heal: noop, slow() { this.slowed++; },
  });
  const player = makePlayer(0);
  const ctx = {
    scene: new Scene(), settings, camera, rig: new CameraRig(camera), events, rng, assets: new Assets(), time: 0,
    debug: { godMode: false, oneHitKill: false, freezeEnemies: false, noSpawns: false, noCooldowns: false, showColliders: false, timeScale: 1 },
    player,
    projectiles: { spawn: (s: ProjectileSpec) => shots.push({ ...s, pos: s.pos.clone(), dir: s.dir.clone() }), count: 0 },
    vfx: { burst: noop, explosion: noop, telegraph: noop, beam: noop, ring: noop, muzzle: noop }, audio: { play: noop, music: noop },
    world: {
      planet: def, radius: def.radius, obstacles, around: () => obstacles, rooms: [], ways: null, isHazard: () => false,
      collide(pos: Vector3, r: number) {
        let hit = false;
        for (const o of obstacles) {
          const gap = o.radius + r - surfaceDistance(pos, o.pos, def.radius);
          if (gap > 0) { moveOnSphere(pos, directionTo(o.pos, pos, v), gap, def.radius); hit = true; }
        }
        return hit;
      },
    },
  } as unknown as Ctx;
  const seats = Array.from({ length: players }, (_, index) => {
    const own = index ? Object.assign(Object.create(ctx) as Ctx, { rig: new CameraRig(new PerspectiveCamera()), camera: new PerspectiveCamera(), player: makePlayer(index) }) : ctx;
    return (own.seat = { index, ctx: own, color: '#fff', view: { x: 0, y: 0, w: 1, h: 1 }, run: { kills: 0, damageDealt: 0, damageTaken: 0, downs: 0, revives: 0 }, lost: false, away: false });
  });
  ctx.seats = seats;
  ctx.enemies = createEnemies(ctx);
  ctx.waves = createWaves(ctx);
  const sim = ctx.enemies as EnemySim;
  const step = (seconds: number, each?: () => void) => {
    for (let i = Math.round(seconds * 60); i > 0; i--) { ctx.time += 1 / 60; ctx.enemies.update!(1 / 60); ctx.waves.update!(1 / 60); each?.(); }
  };
  return { ctx, sim, player, players: seats.map((x) => x.ctx.player as unknown as typeof player), shots, hits, step, def };
}

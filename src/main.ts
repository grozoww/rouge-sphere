import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { updateAim } from './core/aim';
import { Assets } from './core/assets';
import { CameraRig } from './core/camera';
import { EventBus } from './core/events';
import { Game } from './core/game';
import { Input } from './core/input';
import { PLANETS } from './core/planets';
import { Rng } from './core/rng';
import { Seats } from './core/seats';
import { SettingsStore } from './core/settings';
import type { Ctx, PlanetId, System } from './core/types';
import { createDrops, createLoot, createPlayer, createProjectiles, createSanta, createWeapons } from './combat';
import { createEnemies, createWaves } from './enemies';
import { createObjectives } from './objectives';
import { createWorld } from './world';
import { createVfx } from './vfx';
import { createAudio } from './audio';
import { createUi } from './ui';

const params = new URLSearchParams(location.search);
const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
const camera = new PerspectiveCamera(50, 1, 0.1, 600);
const events = new EventBus(), input = new Input(canvas);
// all pictures of a split screen count as one frame
renderer.info.autoReset = false;

const ctx = {
  scene: new Scene(), camera, renderer, rig: new CameraRig(camera), events,
  input, settings: new SettingsStore(events), assets: new Assets(),
  rng: new Rng(params.has('seed') ? Number(params.get('seed')) : undefined), time: 0,
  debug: { godMode: false, oneHitKill: false, freezeEnemies: false, noSpawns: false, noCooldowns: false, showColliders: false, timeScale: 1 },
} as unknown as Ctx;

function applySettings() {
  const v = ctx.settings.values;
  renderer.setPixelRatio(Math.min(devicePixelRatio, v.quality === 'high' ? 2 : v.quality === 'medium' ? 1.25 : 0.8));
  renderer.shadowMap.enabled = v.quality !== 'low';
  for (const s of ctx.seats) s.ctx.rig.shakeScale = v.screenShake;
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  seats.layout(innerWidth, innerHeight, ctx.settings.values.cameraZoom);
}

let order: System[] = [];
let game: Game, seats: Seats;

/** The same system of every player, one after another. */
const forEach = (of: (c: Ctx) => System): System => ({
  update(dt) { for (const s of ctx.seats) { of(s.ctx).update?.(dt); if (game.state !== 'playing') return; } },
  render(dt) { for (const s of ctx.seats) of(s.ctx).render?.(dt); },
});

/** One simulated step. Only while playing. */
function step(dt: number) {
  ctx.time += dt;
  for (const s of ctx.seats) updateAim(s.ctx);
  for (const s of order) { s.update?.(dt); if (game.state !== 'playing') break; }
  if (game.state === 'playing') game.update(dt);
}
function draw() {
  const split = ctx.seats.length > 1;
  renderer.info.reset();
  renderer.setScissorTest(split);
  for (const { ctx: c, view: v } of ctx.seats) {
    const bottom = innerHeight - v.y - v.h;
    renderer.setViewport(v.x, bottom, v.w, v.h);
    renderer.setScissor(v.x, bottom, v.w, v.h);
    c.camera.updateMatrixWorld();
    for (const s of order) s.view?.(c);
    renderer.render(ctx.scene, c.camera);
  }
}
function frame(realDt: number, visible = true) {
  input.poll();
  seats.poll();
  // also when the pad was lost in a menu
  if (game.state === 'playing' && seats.abandoned) game.pause();
  if (game.state === 'playing') step(Math.min(realDt, 0.05) * ctx.debug.timeScale);
  if (game.state !== 'menu') for (const { ctx: c } of ctx.seats) c.rig.update(c.player.pos, realDt);
  for (const s of order) s.render?.(realDt);
  input.endFrame();
  seats.endFrame();
  if (visible) draw();
}

/** `seat`: only that player feels it. */
function rumble(strong: number, weak: number, ms: number, seat?: number) {
  if (ctx.settings.values.vibration) for (const s of ctx.seats) if (seat === undefined || s.index === seat) s.ctx.input.rumble(strong, weak, ms);
}

async function boot() {
  await ctx.assets.load();
  // factories only store ctx; they may use other systems from update() / events, not during creation
  ctx.world = createWorld(ctx);
  ctx.vfx = createVfx(ctx);
  ctx.audio = createAudio(ctx);
  ctx.projectiles = createProjectiles(ctx);
  ctx.drops = createDrops(ctx);
  seats = new Seats(ctx, input, (c) => {
    c.weapons = createWeapons(c);
    c.player = createPlayer(c);
    c.loot = createLoot(c);
  });
  ctx.enemies = createEnemies(ctx);
  ctx.waves = createWaves(ctx);
  ctx.objectives = createObjectives(ctx);
  ctx.game = game = new Game(ctx, (party) => { seats.setup(party); applySettings(); resize(); });
  ctx.world.load(PLANETS.mossara);
  ctx.ui = createUi(ctx);
  order = [forEach((c) => c.player), forEach((c) => c.weapons), ctx.projectiles, ctx.enemies, ctx.objectives, ctx.waves, ctx.drops, createSanta(ctx), forEach((c) => c.loot), ctx.world, ctx.vfx, ctx.audio, ctx.ui];
  events.on('settings', () => { applySettings(); resize(); });
  addEventListener('resize', resize);
  // a menu covers the sticks, so lift the fingers; held keys and buttons are tracked everywhere and go on after a pause
  events.on('state', ({ from }) => { if (from === 'playing') input.releaseTouch(); });
  addEventListener('blur', () => game.pause());
  events.on('player:hit', ({ amount, seat }) => rumble(Math.min(1, 0.3 + amount / 40), 0.4, 160, seat));
  events.on('player:died', ({ seat }) => rumble(1, 1, 500, seat));
  events.on('player:revived', ({ seat }) => rumble(0.3, 0.8, 220, seat));
  events.on('enemy:killed', ({ enemy }) => { if (enemy.boss) rumble(1, 0.8, 600); });
  // in co-op every player watches their own pad
  input.onPadLost = () => { if (ctx.seats.length === 1) game.pause(); };
  // phones drop the graphics context in the background; three.js restores it, the world rebuilds its baked maps
  canvas.addEventListener('webglcontextlost', () => game.pause());
  applySettings(); resize();
  ctx.rig.snap(ctx.player.pos);
  ctx.rig.update(ctx.player.pos, 1);

  // ?planet=cindral starts a run at once; ?seed=1 makes it repeatable; ?manual=1 stops the clock (tests drive it)
  const planet = params.get('planet') as PlanetId | null;
  if (planet && planet in PLANETS) game.startRun(planet);

  /** For tests, tools/shot.mjs and the browser console. */
  Object.assign(window, {
    __game: {
      ctx,
      /** Simulate `seconds` in fixed 1/60 steps, then draw once. */
      advance(seconds: number) { for (let i = Math.round(seconds * 60); i > 0; i--) frame(1 / 60, i === 1); },
      ready: true,
    },
  });
  if (params.has('manual')) return frame(1 / 60);
  // the first animation timestamp can be older than this, hence the lower bound on dt
  let last = performance.now();
  renderer.setAnimationLoop((now) => { const dt = (now - last) / 1000; last = now; frame(Math.min(Math.max(dt, 0), 0.1)); });
}
void boot();

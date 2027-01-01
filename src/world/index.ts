import { Group, Vector3 } from 'three';
import { PROP_IDS } from '../core/assets';
import type { Settings } from '../core/settings';
import type { Ctx, Obstacle, PlanetDef, WorldSystem } from '../core/types';
import { Clutter } from './clutter';
import { ObstacleGrid } from './collision';
import { Culled, CullView } from './cull';
import { ColliderView } from './debug';
import { Ground } from './ground';
import { inPool, makeLayout, type Layout } from './layout';
import { Lighting } from './lighting';
import { Nav } from './nav';
import { buildProps, footprint } from './props';
import { Sky } from './sky';
import { THEMES } from './themes';

/** Edge of the baked cube maps in texels. */
const MAP_SIZE: Record<Settings['quality'], { ground: number; sky: number }> = { low: { ground: 384, sky: 256 }, medium: { ground: 768, sky: 384 }, high: { ground: 1536, sky: 512 } };

interface Loaded {
  root: Group; layout: Layout; grid: ObstacleGrid; ways: Nav | null; rooms: Vector3[]; ground: Ground; sky: Sky; light: Lighting; clutter: Clutter; colliders: ColliderView;
  props: { dispose(): void }; /** One per camera. */ views: CullView[]; fields: Culled[];
}

export function createWorld(ctx: Ctx): WorldSystem {
  let planet!: PlanetDef, now: Loaded | null = null, quality = ctx.settings.values.quality;
  const uPlayer = { value: new Vector3() }, uTime = { value: 0 }, none: Obstacle[] = [], nowhere: Vector3[] = [];

  function unload() {
    if (!now) return;
    ctx.scene.remove(now.root);
    for (const part of [now.ground, now.sky, now.light, now.clutter, now.colliders, now.props]) part.dispose();
    now = null;
    ctx.scene.fog = null;
  }

  ctx.events.on('settings', () => {
    const q = ctx.settings.values.quality;
    if (!now || q === quality) return;
    quality = q;
    bake(now);
    now.light.applyQuality();
    now.views = [];
  });

  function bake(w: Loaded) {
    w.ground.bake(MAP_SIZE[quality].ground);
    w.sky.bake(MAP_SIZE[quality].sky);
  }
  // three.js uploads meshes and shaders again by itself, but what was painted on the GPU is lost
  const canvas = ctx.renderer.domElement;
  canvas.addEventListener('webglcontextlost', () => { now?.ground.freeMaps(); now?.sky.freeMaps(); now?.light.resetShadow(); });
  canvas.addEventListener('webglcontextrestored', () => { if (now) bake(now); });

  return {
    get planet() { return planet; },
    get radius() { return planet.radius; },
    get obstacles() { return now?.layout.obstacles ?? none; },
    get rooms() { return now?.rooms ?? nowhere; },
    get ways() { return now?.ways ?? null; },

    load(next) {
      unload();
      planet = next;
      quality = ctx.settings.values.quality;
      const theme = THEMES[next.id], R = next.radius, kinds = PROP_IDS[next.id].map((id) => ctx.assets.parts(id));
      // a single draw from the shared rng: models or art changes never shift the gameplay rolls after it
      const seed = Math.floor(ctx.rng.next() * 2 ** 32), layout = makeLayout(seed, theme, R, kinds.map(footprint));
      const root = new Group();
      root.name = `world-${next.id}`;
      const grid = new ObstacleGrid(layout.obstacles, R), clutter = new Clutter(theme, layout, grid, R, seed + 2, uTime), props = buildProps(kinds, layout.props, R, uPlayer);
      now = {
        root, layout, grid, ways: layout.rooms.length ? new Nav(grid, R) : null, rooms: layout.rooms.filter((r) => r.free).map((r) => r.pos),
        ground: new Ground(ctx.renderer, next.id, R, theme, layout.pools, layout.shape, MAP_SIZE[quality].ground),
        sky: new Sky(ctx.renderer, theme, R, seed + 1, MAP_SIZE[quality].sky), light: new Lighting(ctx, theme, R),
        clutter, props, colliders: new ColliderView(ctx, layout, R), views: [], fields: [...clutter.fields, ...props.fields],
      };
      root.add(now.ground.mesh, now.sky.root, now.light.root, now.colliders.lines, ...now.fields.flatMap((f) => f.meshes));
      ctx.scene.background = null;
      ctx.scene.fog = now.light.fog;
      ctx.scene.add(root);
    },

    collide: (pos, radius) => now?.grid.resolve(pos, radius) ?? false,
    around: (pos) => now?.grid.around(pos) ?? none,
    isHazard: (pos) => !!now && inPool(now.layout.pools, now.layout.shape, pos, planet.radius),

    render(dt) {
      if (!now) return;
      uTime.value += dt;
      now.ground.render(dt);
      now.sky.render(dt);
      now.colliders.render();
    },
    view({ camera, player, rig, seat }) {
      if (!now) return;
      if (ctx.game.state === 'menu') uPlayer.value.copy(camera.position);
      else uPlayer.value.copy(player.pos).setLength(planet.radius + 0.9);
      now.sky.view(camera.position);
      now.light.view(camera, rig, player.pos);
      const i = seat.index, view = (now.views[i] ??= new CullView(planet.radius));
      if (view.update(camera)) {
        now.clutter.setQuality(quality, view.cos < 0.43);
        for (const f of now.fields) f.update(view, i);
      } else for (const f of now.fields) f.use(i);
    },
  };
}

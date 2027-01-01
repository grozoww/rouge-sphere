import { BoxGeometry, BufferGeometry, Group, Material, Matrix4, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BOSS_IDS, ENEMY_IDS, WEAPON_IDS } from './types';

export const PROP_IDS = {
  mossara: ['prop_mushroom', 'prop_fern', 'prop_pod', 'prop_rock_moss'],
  ruinara: ['prop_column', 'prop_gate', 'prop_idol', 'prop_obelisk', 'prop_fern', 'prop_wall', 'prop_wall_broken', 'prop_pillar'],
  cindral: ['prop_basalt', 'prop_vent', 'prop_bones', 'prop_obsidian'],
  glacius: ['prop_crystal', 'prop_icespike', 'prop_frozen_tree', 'prop_rock_ice'],
  arkholm: ['prop_armor', 'prop_brazier', 'prop_barrels', 'prop_cypress', 'prop_keep_wall', 'prop_keep_wall_banner', 'prop_keep_pillar'],
  yulheim: ['prop_fir', 'prop_lavvu', 'prop_lamp', 'prop_gifts'],
} as const;
export const PICKUP_IDS = ['pickup_scrap', 'pickup_health', 'pickup_chest'] as const;
export const SANTA_IDS = ['santa_sleigh', 'santa_reindeer', 'santa_gift'] as const;
export const GOAL_IDS = ['goal_beacon', 'goal_cell', 'goal_dock', 'goal_altar', 'goal_ship', 'goal_sign', 'goal_plate', 'goal_stone', 'goal_lamp', 'goal_mirror', 'goal_gate'] as const;

/** Every model file: public/models/<name>.glb. See docs/tech/ART.md. */
export const MODEL_NAMES: string[] = [
  'player', 'player_elf',
  ...WEAPON_IDS.map((w) => `weapon_${w}`),
  ...ENEMY_IDS.map((e) => `enemy_${e}`),
  ...BOSS_IDS,
  ...new Set(Object.values(PROP_IDS).flat()),
  ...PICKUP_IDS,
  ...SANTA_IDS,
  ...GOAL_IDS,
];

/** One drawable piece of a model, ready for InstancedMesh. */
export interface ModelPart {
  /** Name of the part node in the GLB: body, head, leg_l, ... */
  name: string;
  geometry: BufferGeometry;
  material: Material;
  /** Part node transform relative to the model root (rest pose). Animate by composing on top of it. */
  rest: Matrix4;
}

export class Assets {
  private models = new Map<string, Object3D>();
  private partCache = new Map<string, ModelPart[]>();

  /** Missing or broken files are not fatal: get() falls back to a box. */
  async load(onProgress?: (done: number, total: number) => void) {
    const loader = new GLTFLoader();
    let done = 0;
    await Promise.all(MODEL_NAMES.map(async (name) => {
      try {
        const res = await fetch(`./models/${name}.glb`);
        const buf = res.ok ? await res.arrayBuffer() : null;
        // the dev server answers missing files with index.html, so check the glTF magic
        if (buf && buf.byteLength > 12 && new DataView(buf).getUint32(0, true) === 0x46546c67) {
          const scene = (await loader.parseAsync(buf, '')).scene;
          scene.updateMatrixWorld(true);
          this.models.set(name, scene);
        }
      } catch (e) { console.warn(`model ${name}:`, e); }
      onProgress?.(++done, MODEL_NAMES.length);
    }));
  }
  has(name: string) { return this.models.has(name); }

  private source(name: string): Object3D {
    let m = this.models.get(name);
    if (!m) {
      m = new Group();
      const box = new Mesh(new BoxGeometry(0.8, 1, 0.8).translate(0, 0.5, 0), new MeshStandardMaterial({ color: '#c04bd6' }));
      box.name = 'body';
      m.add(box);
      m.updateMatrixWorld(true);
      this.models.set(name, m);
    }
    return m;
  }
  /** A clone that shares geometry and materials. Clone the material yourself before changing it. */
  get(name: string): Object3D { return this.source(name).clone(true); }

  /** Flat list of meshes. A part with two materials gives two entries with the same name. */
  parts(name: string): ModelPart[] {
    let parts = this.partCache.get(name);
    if (!parts) {
      const out: ModelPart[] = [];
      this.source(name).traverse((o) => {
        const mesh = o as Mesh;
        if (!mesh.isMesh) return;
        // GLTFLoader splits a two-material mesh into a Group (named) with one Mesh per material
        const named = mesh.parent && mesh.parent.type === 'Group' && mesh.parent.name && mesh.parent.parent && mesh.name.startsWith(mesh.parent.name)
          ? mesh.parent : mesh;
        out.push({ name: named.name, geometry: mesh.geometry, material: mesh.material as Material, rest: mesh.matrixWorld.clone() });
      });
      this.partCache.set(name, (parts = out));
    }
    return parts;
  }
}

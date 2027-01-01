import {
  BufferAttribute, BufferGeometry, Color, ConeGeometry, DoubleSide, Euler, FrontSide, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial,
  Quaternion, SphereGeometry, Vector3, type IUniform,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Rng } from '../core/rng';
import { anyTangent, orient, randomAround, randomOnSphere, rotateTangent, surfaceDistance } from '../core/sphere';
import type { Settings } from '../core/settings';
import type { ObstacleGrid } from './collision';
import { Culled, type Body } from './cull';
import { inPool, poolDistance, type Layout } from './layout';
import type { ClutterKind, Theme } from './themes';

const AMOUNT: Record<Settings['quality'], number> = { low: 0.25, medium: 0.6, high: 1 };

/** Vertex colours: r = brightness, so the instance colour tints them. */
function shade(geo: BufferGeometry, low: number, high: number): BufferGeometry {
  geo.computeBoundingBox();
  const pos = geo.getAttribute('position'), { min, max } = geo.boundingBox!, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) col.fill(low + ((high - low) * (pos.getY(i) - min.y)) / Math.max(1e-4, max.y - min.y), i * 3, i * 3 + 3);
  geo.setAttribute('color', new BufferAttribute(col, 3));
  return geo;
}
const flat = (g: BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); n.computeVertexNormals(); return n; };

const SHAPES: Record<ClutterKind, () => BufferGeometry> = {
  tuft() {
    const pos: number[] = [];
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2 + b * 0.4, lean = 0.12 + 0.09 * (b % 3), h = 0.3 + 0.07 * ((b * 5) % 4), c = Math.cos(a), s = Math.sin(a), w = 0.045;
      const p = (out: number, y: number, side: number) => pos.push(c * out - s * side, y, s * out + c * side);
      p(0.03, 0, -w); p(0.03, 0, w); p(0.03 + lean * 0.45, h * 0.6, w * 0.7);
      p(0.03, 0, -w); p(0.03 + lean * 0.45, h * 0.6, w * 0.7); p(0.03 + lean * 0.45, h * 0.6, -w * 0.7);
      p(0.03 + lean * 0.45, h * 0.6, -w * 0.7); p(0.03 + lean * 0.45, h * 0.6, w * 0.7); p(0.03 + lean * 1.3, h, 0);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    // straight-up normals light the grass like the ground under it
    g.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    return shade(g, 0.3, 1);
  },
  cap() {
    const parts: BufferGeometry[] = [];
    for (const [x, z, h, r] of [[0, 0, 0.2, 0.09], [0.13, 0.05, 0.12, 0.065], [-0.05, 0.12, 0.09, 0.05]] as const) {
      const stem = flat(new ConeGeometry(0.022, h, 4, 1, true).translate(x, h / 2, z)), top = flat(new SphereGeometry(r, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1).translate(x, h * 0.8, z));
      parts.push(shade(stem, 0.2, 0.3), shade(top, 0.55, 1));
    }
    return mergeGeometries(parts);
  },
  pebble() {
    const a = flat(new IcosahedronGeometry(0.13, 0).scale(1.2, 0.7, 0.9).translate(0, 0.04, 0)), b = flat(new IcosahedronGeometry(0.07, 0).scale(1, 0.8, 1.2).translate(0.2, 0.02, 0.08));
    return mergeGeometries([shade(a, 0.6, 1.1), shade(b, 0.6, 1)]);
  },
  shard() {
    const parts = ([[0, 0, 0.42, 0.075, 0.1, 0], [0.11, 0.03, 0.27, 0.055, -0.5, 0.2], [-0.07, 0.09, 0.2, 0.05, 0.5, -0.4]] as const)
      .map(([x, z, h, r, rx, rz]) => shade(flat(new ConeGeometry(r, h, 4).translate(0, h * 0.42, 0).rotateZ(rx).rotateX(rz).translate(x, 0, z)), 0.45, 1.2));
    return mergeGeometries(parts);
  },
  slab() {
    return shade(flat(new IcosahedronGeometry(0.26, 0).scale(1.25, 0.32, 0.9).rotateZ(0.16).translate(0, 0.03, 0)), 0.5, 1.15);
  },
  mound() {
    return shade(new SphereGeometry(0.34, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.4, 0.42, 0.9).translate(0, -0.03, 0), 0.8, 1.15);
  },
};

/** Small decoration without colliders. Instances are in random order, so a lower count thins it out evenly. */
export class Clutter {
  readonly fields: Culled[] = [];
  private full: number[] = [];

  constructor(theme: Theme, layout: Layout, grid: ObstacleGrid, radius: number, seed: number, uTime: IUniform<number>) {
    const rng = new Rng(seed), m = new Matrix4(), q = new Quaternion(), tilt = new Quaternion(), e = new Euler(), scale = new Vector3(), pos = new Vector3(), color = new Color();
    for (const def of theme.clutter) {
      const clumps = Array.from({ length: Math.max(8, Math.round(def.count / 16)) }, () => randomOnSphere(rng, radius));
      const glows = def.glow !== undefined;
      const mat = new MeshStandardMaterial({ vertexColors: true, roughness: def.kind === 'shard' && !glows ? 0.35 : 0.95, side: def.kind === 'tuft' ? DoubleSide : FrontSide });
      const sways = def.kind === 'tuft';
      mat.customProgramCacheKey = () => `clutter-${sways}-${glows}`;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = uTime;
        if (sways) {
          shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
            .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
              vec3 root = instanceMatrix[3].xyz; float k = position.y * position.y * 1.6;
              transformed.x += sin(uTime * 1.7 + root.x * .5 + root.z * .4) * k; transformed.z += cos(uTime * 1.3 + root.y * .6 + root.x * .3) * k;`);
          // both sides of a blade are lit like the ground
          shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
        }
        if (glows) shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * vColor.rgb * 1.1;');
      };
      const shape = SHAPES[def.kind](), mesh = new InstancedMesh(shape, mat, def.count), bodies: Body[] = [];
      shape.computeBoundingSphere(); shape.computeBoundingBox();
      const { min, max } = shape.boundingBox!, reach = Math.max(-min.x, max.x, -min.z, max.z);
      const size = shape.boundingSphere!.center.length() + shape.boundingSphere!.radius;
      let n = 0;
      for (let tries = 0; n < def.count && tries < def.count * 4; tries++) {
        if (rng.chance(def.clump)) randomAround(rng, rng.pick(clumps), 0, 2.6, radius, pos); else randomOnSphere(rng, radius, pos);
        const k = rng.range(def.scale[0], def.scale[1]);
        // nothing hangs over the edge of a pool
        if (inPool(layout.pools, layout.shape, pos, radius) || layout.pools.some((p) => p.dir.dot(pos) > radius * (p.cosReach - 0.02) && poolDistance(p, layout.shape, pos, radius) < Math.max(0.35, reach * k))) continue;
        if (grid.around(pos).some((o) => surfaceDistance(o.pos, pos, radius) < o.radius * 0.8)) continue;
        orient(pos, rotateTangent(anyTangent(pos), pos, rng.range(0, Math.PI * 2)), q).multiply(tilt.setFromEuler(e.set(rng.range(-0.12, 0.12), 0, rng.range(-0.12, 0.12))));
        mesh.setMatrixAt(n, m.compose(pos, q, scale.set(k, k * rng.range(0.8, 1.25), k)));
        mesh.setColorAt(n, color.set(rng.pick(def.colors)).multiplyScalar(rng.range(0.8, 1.15)));
        bodies.push({ pos: pos.clone(), height: size * k * 1.25, width: size * k * 1.25 });
        n++;
      }
      mesh.receiveShadow = true;
      this.fields.push(new Culled([mesh], bodies, radius));
      this.full.push(n);
    }
  }

  /** `far`: seen from space, where a blade of grass is a pixel or two. */
  setQuality(quality: Settings['quality'], far: boolean) {
    const share = AMOUNT[quality] * (far && quality !== 'high' ? 0.5 : 1);
    this.fields.forEach((f, i) => { f.limit = Math.round(this.full[i]! * share); });
  }

  dispose() { for (const f of this.fields) { f.dispose(); for (const m of f.meshes) { m.geometry.dispose(); (m.material as MeshStandardMaterial).dispose(); } } }
}

import {
  AddEquation, BoxGeometry, BufferGeometry, Color, ConeGeometry, CustomBlending, CylinderGeometry, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, InstancedMesh, Matrix4,
  MeshBasicMaterial, OctahedronGeometry, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Ctx, ProjectileSpec } from '../core/types';
import type { Shot } from './projectiles';

type Look = NonNullable<ProjectileSpec['look']>;
const CAPACITY = 1024;

/** Flat faces with baked top light: the materials are unlit, without this every shape is a plain silhouette. */
export function tint(g: BufferGeometry, shade: number | readonly [r: number, g: number, b: number]): BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g, n = flat.getAttribute('position').count, color = new Float32Array(n * 3);
  flat.computeVertexNormals();
  const normal = flat.getAttribute('normal');
  for (let i = 0; i < n; i++) {
    const light = 0.72 + 0.28 * (normal.getY(i) * 0.8 + normal.getX(i) * 0.4);
    for (let k = 0; k < 3; k++) color[i * 3 + k] = light * (typeof shade === 'number' ? shade : shade[k]!);
  }
  flat.setAttribute('color', new Float32BufferAttribute(color, 3));
  flat.deleteAttribute('uv');
  return flat;
}
const merge = (...g: BufferGeometry[]) => mergeGeometries(g)!;

// linear colours of the shapes that bring their own paint
const RED = [0.72, 0.025, 0.04] as const, WHITE_PAINT = [0.94, 0.95, 1] as const, GOLD = [1, 0.55, 0.06] as const, PLUM = [0.2, 0.05, 0.36] as const, MOSS = [0.16, 0.5, 0.06] as const, COAL = [0.045, 0.04, 0.06] as const, ROCK = [0.3, 0.28, 0.2] as const;
const PAINTED: ReadonlySet<Look> = new Set<Look>(['snow', 'cane', 'gift', 'stolen', 'coal', 'boulder']);
/** The glow lies on top of the shape, a full one would wash the paint out. */
const PAINT_GLOW = 0.4;

function box(paper: readonly [number, number, number], ribbon: readonly [number, number, number]): BufferGeometry {
  return merge(
    tint(new BoxGeometry(1.5, 1.3, 1.5), paper), tint(new BoxGeometry(1.58, 1.38, 0.34), ribbon), tint(new BoxGeometry(0.34, 1.38, 1.58), ribbon),
    ...[-1, 1].map((side) => tint(new ConeGeometry(0.3, 0.62, 5).rotateZ(side * 1.1).translate(side * 0.3, 0.86, 0), ribbon)),
  );
}
/** A J in red and white that lies flat, so it spins like a boomerang. */
function cane(): BufferGeometry {
  const HOOK = 0.45, THICK = 0.2, straight = 6, bend = 5, paint = (i: number) => (i % 2 ? WHITE_PAINT : RED);
  return merge(
    ...Array.from({ length: straight }, (_, i) => tint(new CylinderGeometry(THICK, THICK, 0.29, 6).rotateX(Math.PI / 2).translate(HOOK, 0, -1.1 + i * 0.29), paint(i))),
    ...Array.from({ length: bend }, (_, i) => tint(new TorusGeometry(HOOK, THICK, 5, 2, (Math.PI * 1.05) / bend).rotateZ((i * Math.PI * 1.05) / bend).rotateX(Math.PI / 2).translate(0, 0, 0.5), paint(i + straight))),
  );
}

/** All shapes face +Z and fit a unit radius. */
const SHAPES: Record<Look, () => BufferGeometry> = {
  bolt: () => tint(new OctahedronGeometry(1, 1).scale(0.62, 0.5, 2.4), 1),
  orb: () => tint(new IcosahedronGeometry(1, 1), 1),
  rocket: () => merge(
    tint(new CylinderGeometry(0.55, 0.55, 2, 8).rotateX(Math.PI / 2), 0.32),
    tint(new ConeGeometry(0.62, 1.1, 8).rotateX(Math.PI / 2).translate(0, 0, 1.5), 1),
    tint(new CylinderGeometry(1.15, 1.15, 0.4, 4).rotateX(Math.PI / 2).translate(0, 0, -0.9), 0.6),
  ),
  flame: () => tint(new IcosahedronGeometry(0.62, 0), 1),
  disc: () => merge(
    tint(new TorusGeometry(0.85, 0.16, 5, 16).rotateX(Math.PI / 2), 1),
    tint(new CylinderGeometry(0.3, 0.3, 0.24, 8), 0.8),
    ...[0, 1, 2].map((i) => tint(new ConeGeometry(0.2, 0.6, 4).rotateX(Math.PI / 2).translate(0, 0, 1.05).rotateY((i * Math.PI * 2) / 3), 1)),
  ),
  acid: () => tint(new IcosahedronGeometry(1, 1).scale(0.9, 0.9, 1.15), 1),
  shard: () => tint(new OctahedronGeometry(1, 0).scale(0.5, 0.35, 2), 1),
  fireball: () => tint(new IcosahedronGeometry(1, 0), 1),
  snow: () => tint(new IcosahedronGeometry(1, 1), WHITE_PAINT),
  icicle: () => merge(tint(new ConeGeometry(0.42, 3, 5).rotateX(Math.PI / 2).translate(0, 0, 0.5), 1), tint(new ConeGeometry(0.42, 0.7, 5).rotateX(-Math.PI / 2).translate(0, 0, -1.35), 0.7)),
  cane,
  gift: () => box(RED, GOLD),
  stolen: () => box(PLUM, MOSS),
  coal: () => tint(new IcosahedronGeometry(1, 0), COAL),
  boulder: () => merge(tint(new BoxGeometry(1.5, 1.4, 1.5), ROCK), tint(new BoxGeometry(1.1, 0.3, 1.1).translate(0, 0.66, 0), MOSS)),
};
const TRAIL: Record<Look, number> = { bolt: 1, orb: 0.7, rocket: 2.2, flame: 0, disc: 0.9, acid: 0.8, shard: 0.9, fireball: 1.6, snow: 0.8, icicle: 1.3, cane: 0.9, gift: 0.7, stolen: 0.7, coal: 1, boulder: 0.9 };
/** These point where they fly, all others tumble. */
const STRAIGHT: ReadonlySet<Look> = new Set<Look>(['bolt', 'rocket', 'shard', 'icicle']);
const LOOKS = Object.keys(SHAPES) as Look[];

/** Soft light that also darkens what is behind it a little, so it stays visible on ice and snow. */
export function softMaterial(kind: 'glow' | 'trail'): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide,
    blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: `
      varying vec2 vUv; varying vec3 vCol;
      void main() {
        vUv = uv; vCol = instanceColor;
        ${kind === 'glow'
    ? 'vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * length(instanceMatrix[0].xyz);'
    : 'vec4 c = modelViewMatrix * instanceMatrix * vec4(position, 1.0);'}
        gl_Position = projectionMatrix * c;
        ${kind === 'glow' ? '// depth of a point nearer to the camera, so the ground does not cut the glow\n        vec4 near = projectionMatrix * vec4(c.xy, c.z + length(instanceMatrix[0].xyz), 1.0); gl_Position.z = near.z / near.w * gl_Position.w;' : ''}
      }`,
    fragmentShader: `
      varying vec2 vUv; varying vec3 vCol;
      void main() {
        ${kind === 'glow'
    ? 'float a = max(0.0, 1.0 - length(vUv - 0.5) * 2.0); a = a * a * 0.75;'
    : 'float a = max(0.0, 1.0 - abs(vUv.x - 0.5) * 2.0) * vUv.y * vUv.y;'}
        gl_FragColor = vec4(vCol * a, a * 0.35);
        #include <colorspace_fragment>
      }`,
  });
}

/** InstancedMesh with a write cursor. */
export class Batch {
  readonly mesh: InstancedMesh;
  private n = 0;
  constructor(ctx: Ctx, geometry: BufferGeometry, material: ConstructorParameters<typeof InstancedMesh>[1], private capacity: number, order = 0) {
    this.mesh = new InstancedMesh(geometry, material, capacity);
    this.mesh.setColorAt(0, new Color(1, 1, 1));
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.renderOrder = order;
    ctx.scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  add(m: Matrix4, c: Color) {
    if (this.n >= this.capacity) return;
    m.toArray(this.mesh.instanceMatrix.array, this.n * 16);
    c.toArray(this.mesh.instanceColor!.array, this.n * 3);
    this.n++;
  }
  end() {
    const { mesh, n } = this;
    mesh.count = n;
    mesh.visible = n > 0;
    if (!n) return;
    for (const [a, size] of [[mesh.instanceMatrix, 16], [mesh.instanceColor!, 3]] as const) {
      a.clearUpdateRanges(); a.addUpdateRange(0, n * size); a.needsUpdate = true;
    }
  }
}

const _m = new Matrix4(), _pos = new Vector3(), _up = new Vector3(), _x = new Vector3(), _y = new Vector3(), _z = new Vector3(), _c = new Color(), _base = new Color();
const WHITE = new Color('#ffffff'), FLAME = [new Color('#fff2a8'), new Color('#ff9a2a'), new Color('#d8321a')] as const;
const colors = new Map<string, Color>();
const colorOf = (css: string) => { let c = colors.get(css); if (!c) colors.set(css, (c = new Color(css))); return c; };

export class ProjectileView {
  private cores: Record<Look, Batch>;
  private glow: Batch;
  private trail: Batch;
  private all: Batch[];

  constructor(ctx: Ctx) {
    const solid = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    this.cores = Object.fromEntries(LOOKS.map((l) => [l, new Batch(ctx, SHAPES[l](), solid, CAPACITY)])) as Record<Look, Batch>;
    this.glow = new Batch(ctx, new PlaneGeometry(2, 2), softMaterial('glow'), CAPACITY, 3);
    // lies flat on the ground plane, from the shot (z 0) backwards
    this.trail = new Batch(ctx, new PlaneGeometry(2, 1).rotateX(Math.PI / 2).translate(0, 0, -0.5), softMaterial('trail'), CAPACITY, 2);
    this.all = [...Object.values(this.cores), this.glow, this.trail];
  }

  draw(shots: readonly Shot[]) {
    for (const b of this.all) b.begin();
    for (const p of shots) this.one(p);
    for (const b of this.all) b.end();
  }

  private one(p: Shot) {
    const flame = p.look === 'flame', t = p.progress;
    _up.copy(p.pos).normalize();
    _pos.copy(p.pos).addScaledVector(_up, p.lift).addScaledVector(p.offset, p.fade);
    _z.copy(p.vel).normalize();
    if (p.arc > 0) _z.addScaledVector(_up, (p.arc * 4 * (1 - 2 * t)) / p.range).normalize();
    _x.crossVectors(_up, _z).normalize();
    _y.crossVectors(_z, _x);
    _base.copy(colorOf(p.color));
    if (flame) t < 0.45 ? _base.lerpColors(FLAME[0], FLAME[1], t / 0.45) : _base.lerpColors(FLAME[1], FLAME[2], (t - 0.45) / 0.55);
    if (p.crit) _base.lerp(WHITE, 0.25);

    const size = (flame ? p.hitRadius * (t > 0.75 ? (1 - t) * 4 : 1) : p.radius) * p.scale * (p.look === 'bolt' ? 0.9 : 1.1);
    const len = TRAIL[p.look] * Math.min(p.speed * 0.075, p.speed * p.age);
    if (len > 0.05) {
      const w = Math.max(0.12, size * 0.85);
      this.put(this.trail, w, 1, len, _base);
    }
    this.put(this.glow, size * (flame ? 1.8 : 2.6) + (flame ? 0 : 0.15), 1, 1, _c.copy(_base).multiplyScalar(PAINTED.has(p.look) ? p.glow * PAINT_GLOW : p.glow));

    if (p.look === 'disc' || p.look === 'cane') spin(p.age * 22);
    else if (!STRAIGHT.has(p.look)) spin(p.age * 5 + p.seed * 6);
    // player shots have a white-hot heart, enemy shots keep their full colour: easy to tell apart
    _c.copy(_base);
    if (PAINTED.has(p.look)) _c.copy(WHITE);
    else if (p.player && !flame) _c.lerp(WHITE, p.look === 'rocket' ? 0.2 : 0.6);
    this.put(this.cores[p.look], size, size, size, _c);
  }

  private put(b: Batch, sx: number, sy: number, sz: number, c: Color) {
    const e = _m.elements;
    e[0] = _x.x * sx; e[1] = _x.y * sx; e[2] = _x.z * sx; e[3] = 0;
    e[4] = _y.x * sy; e[5] = _y.y * sy; e[6] = _y.z * sy; e[7] = 0;
    e[8] = _z.x * sz; e[9] = _z.y * sz; e[10] = _z.z * sz; e[11] = 0;
    e[12] = _pos.x; e[13] = _pos.y; e[14] = _pos.z; e[15] = 1;
    b.add(_m, c);
  }
}
/** Turns the current x/z axes around y. */
const _t = new Vector3();
function spin(a: number) {
  const c = Math.cos(a), s = Math.sin(a);
  _t.copy(_x);
  _x.multiplyScalar(c).addScaledVector(_z, s);
  _z.multiplyScalar(c).addScaledVector(_t, -s);
}

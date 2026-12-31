import { BufferAttribute, BufferGeometry, Color, ConeGeometry, DoubleSide, InstancedMesh, IcosahedronGeometry, MeshBasicMaterial, MeshStandardMaterial, Matrix4, Quaternion, Vector3 } from 'three';
import { anyTangent, orient, pointAt, rotateTangent, toTangent } from '../core/sphere';
import type { Ctx } from '../core/types';
import type { Shockwave } from './sim';

const MAX_ARROWS = 700, MAX_SPIKES = 480, MAX_MOUNDS = 160, SPACING = 0.85, MOUND_LIFE = 1.3;
const _p = new Vector3(), _d = new Vector3(), _s = new Vector3(), _q = new Quaternion(), _m = new Matrix4(), _c = new Color();

/** Flat arrow head pointing at +Z, 1 m wide. */
function arrowGeometry() {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, -0.3, 0, 0, 0.1, 0, 0, 0.45, -0.5, 0, 0.05, 0.5, 0, -0.3, 0.5, 0, 0.05]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 2, 1, 4, 5, 2]);
  return g;
}

/** Unlit, so rings stay bright on the dark side; the vertex colours fake the shading. */
function spikeGeometry() {
  const g = new ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0).toNonIndexed(), pos = g.getAttribute('position'), colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) colors.fill((pos.getY(i) > 0.5 ? 1.5 : 0.75) * (0.75 + 0.25 * (Math.floor(i / 3) % 2)), i * 3, i * 3 + 3);
  g.setAttribute('color', new BufferAttribute(colors, 3));
  return g;
}

/** Lane warnings (arrows on the ground), shockwave rings and the dirt that burrowing enemies push up. All follow the curve of the planet. */
export class GroundFx {
  private arrows: InstancedMesh;
  private spikes: InstancedMesh;
  private lumps: InstancedMesh;
  private count = 0;
  private mounds: { pos: Vector3; born: number; size: number; color: string }[] = [];
  private nextMound = 0;

  constructor(private ctx: Ctx) {
    this.arrows = new InstancedMesh(arrowGeometry(), new MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, side: DoubleSide, toneMapped: false }), MAX_ARROWS);
    this.spikes = new InstancedMesh(spikeGeometry(), new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), MAX_SPIKES);
    this.lumps = new InstancedMesh(new IcosahedronGeometry(0.5, 0), new MeshStandardMaterial({ roughness: 1, flatShading: true }), MAX_MOUNDS);
    this.lumps.castShadow = this.lumps.receiveShadow = true;
    for (const m of [this.arrows, this.spikes, this.lumps]) {
      m.frustumCulled = false; m.count = 0;
      m.setColorAt(0, _c.set('#fff'));
      ctx.scene.add(m);
    }
    this.arrows.renderOrder = 2;
  }

  /** Removes the lane warnings. The simulation calls this before each step and brains draw them again. */
  clear() { this.count = 0; }

  reset() { this.clear(); this.mounds.length = this.nextMound = 0; }

  /** A lump of dirt or ice that rises and sinks back. */
  mound(pos: Vector3, size: number, color: string) {
    const m = (this.mounds[this.nextMound] ??= { pos: new Vector3(), born: 0, size: 0, color: '' });
    m.pos.copy(pos); m.born = this.ctx.time; m.size = size; m.color = color;
    this.nextMound = (this.nextMound + 1) % MAX_MOUNDS;
  }

  /** Arrows along `dir`; they light up from the start as `progress` goes 0 -> 1. */
  line(pos: Vector3, dir: Vector3, length: number, width: number, progress: number, color: string) {
    const n = Math.round(length / SPACING), R = this.ctx.world.radius;
    for (let i = 1; i <= n && this.count < MAX_ARROWS; i++) {
      pointAt(pos, dir, i * SPACING, R, _p);
      orient(_p, toTangent(_d.copy(dir), _p), _q);
      const on = i / n <= progress;
      _p.setLength(R + 0.08);
      this.arrows.setMatrixAt(this.count, _m.compose(_p, _q, _s.set(width, 1, on ? 1.15 : 0.9)));
      this.arrows.setColorAt(this.count, _c.set(color).multiplyScalar(on ? 1 : 0.4));
      this.count++;
    }
  }

  draw(waves: readonly Shockwave[]) {
    this.upload(this.arrows, this.count);
    const R = this.ctx.world.radius;
    let n = 0;
    for (const w of waves) {
      const around = 2 * Math.PI * Math.sin(w.r / R) * R, teeth = Math.min(110, Math.max(14, Math.round(around / 0.75)));
      const fade = Math.min(1, (w.max - w.r) / 2);
      anyTangent(w.pos, _d);
      for (let i = 0; i < teeth && n < MAX_SPIKES; i++) {
        rotateTangent(_d, w.pos, (Math.PI * 2) / teeth);
        pointAt(w.pos, _d, w.r, R, _p);
        orient(_p, toTangent(_s.copy(_d), _p), _q);
        const h = (0.9 + 0.45 * Math.sin(i * 2.4)) * fade + 0.05;
        this.spikes.setMatrixAt(n, _m.compose(_p, _q, _s.set(0.85, h, 0.7)));
        this.spikes.setColorAt(n++, _c.set(w.color));
      }
    }
    this.upload(this.spikes, n);

    n = 0;
    for (const m of this.mounds) {
      const age = (this.ctx.time - m.born) / MOUND_LIFE;
      if (age >= 1) continue;
      const h = Math.min(1, age * 8) * (1 - age * age) * m.size;
      orient(m.pos, anyTangent(m.pos, _d), _q);
      this.lumps.setMatrixAt(n, _m.compose(m.pos, _q, _s.set(m.size, h, m.size)));
      this.lumps.setColorAt(n++, _c.set(m.color));
    }
    this.upload(this.lumps, n);
  }
  private upload(m: InstancedMesh, count: number) {
    m.count = count;
    m.visible = count > 0;
    if (!count) return;
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor!.needsUpdate = true;
  }
}

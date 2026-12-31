import { BufferAttribute, BufferGeometry, LineBasicMaterial, LineSegments, Vector3 } from 'three';
import { anyTangent, pointAt } from '../core/sphere';
import type { Ctx } from '../core/types';
import { poolEdge, type Layout } from './layout';

const SEG = 24, MAX_VERTS = 60000;

/** Collision circles for ctx.debug.showColliders. */
export class ColliderView {
  readonly lines: LineSegments<BufferGeometry, LineBasicMaterial>;
  private pos = new Float32Array(MAX_VERTS * 3);
  private col = new Float32Array(MAX_VERTS * 3);
  private n = 0;
  private fixed = 0;
  private a = new Vector3();
  private b = new Vector3();
  private t1 = new Vector3();
  private t2 = new Vector3();

  constructor(private ctx: Ctx, private layout: Layout, private radius: number) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(this.pos, 3));
    g.setAttribute('color', new BufferAttribute(this.col, 3));
    this.lines = new LineSegments(g, new LineBasicMaterial({ vertexColors: true, transparent: true, fog: false }));
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 100;
    this.lines.visible = false;
  }

  private segment(r: number, g: number, b: number) {
    if (this.n + 2 > MAX_VERTS) return;
    for (const p of [this.a, this.b]) { p.setLength(this.radius + 0.06).toArray(this.pos, this.n * 3); this.col[this.n * 3] = r; this.col[this.n * 3 + 1] = g; this.col[this.n * 3 + 2] = b; this.n++; }
  }
  private loop(center: Vector3, t1: Vector3, t2: Vector3, edge: (angle: number) => number, seg: number, r: number, g: number, b: number) {
    const dir = new Vector3(), at = (i: number, out: Vector3) => {
      const a = (i / seg) * Math.PI * 2;
      return pointAt(center, dir.copy(t1).multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a)), edge(a), this.radius, out);
    };
    for (let i = 0; i < seg; i++) { at(i, this.a); at(i + 1, this.b); this.segment(r, g, b); }
  }
  private circle(center: Vector3, radius: number, r: number, g: number, b: number) {
    anyTangent(center, this.t1);
    this.t2.crossVectors(center, this.t1).normalize();
    this.loop(center, this.t1, this.t2, () => radius, SEG, r, g, b);
  }

  render() {
    const on = this.ctx.debug.showColliders;
    this.lines.visible = on;
    if (!on) return;
    if (!this.fixed) {
      for (const o of this.layout.obstacles) this.circle(o.pos, o.radius, 0.2, 1, 0.4);
      for (const p of this.layout.pools) this.loop(p.dir.clone().multiplyScalar(this.radius), p.t1, p.t2, (a) => poolEdge(p, this.layout.shape, a), 96, 1, 0.1, 0.9);
      this.fixed = this.n;
    }
    this.n = this.fixed;
    for (const { ctx: { player: p } } of this.ctx.seats) this.circle(p.pos, p.radius, 0.3, 0.8, 1);
    for (const e of this.ctx.enemies.list) if (e.alive) this.circle(e.pos, e.radius, 1, e.targetable ? 0.25 : 0.8, 0.2);
    const g = this.lines.geometry;
    g.setDrawRange(0, this.n);
    g.getAttribute('position').needsUpdate = g.getAttribute('color').needsUpdate = true;
  }

  dispose() { this.lines.geometry.dispose(); this.lines.material.dispose(); }
}

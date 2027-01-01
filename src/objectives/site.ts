import { AdditiveBlending, BufferAttribute, Color, CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Vector3 } from 'three';
import { Marker } from '../combat/marker';
import type { GOAL_IDS } from '../core/assets';
import { anyTangent, orient } from '../core/sphere';
import type { Ctx } from '../core/types';

const BEAM_HEIGHT = 15;
/** Seconds to grow out of the ground. */
const GROW = 0.45;

/** Light that is white at the ground and gone at the top. */
function beamGeometry() {
  const g = new CylinderGeometry(1, 1, BEAM_HEIGHT, 24, 1, true).translate(0, BEAM_HEIGHT / 2, 0), pos = g.getAttribute('position');
  const color = new BufferAttribute(new Float32Array(pos.count * 3), 3);
  for (let i = 0; i < pos.count; i++) { const k = pos.getY(i) > 1 ? 0 : 1; color.setXYZ(i, k, k, k); }
  return g.setAttribute('color', color);
}

/** A model with a circle on the ground that fills up, and a beam of light that shows it from far away. */
export class Site {
  readonly pos = new Vector3();
  readonly model: Object3D;
  /** How far the circle is filled, 0..1. */
  fill = 0;
  /** Brightness of the glowing parts. */
  power = 1;
  /** Brightness of the beam. */
  beamPower = 1;
  ring = true;
  private root = new Object3D();
  private marker = new Marker();
  private beam: Mesh<CylinderGeometry, MeshBasicMaterial>;
  private glows: { material: MeshStandardMaterial; own: number }[] = [];
  private age = 0;
  private time = 0;
  private shown = 0;

  constructor(ctx: Ctx, name: (typeof GOAL_IDS)[number], private radius: number, private color: string, private beamRadius = 0.9) {
    this.model = ctx.assets.get(name);
    this.model.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material as MeshStandardMaterial, glows = material.name.startsWith('glow');
      mesh.castShadow = !glows;
      if (!glows) return;
      const own = material.clone();
      mesh.material = own;
      this.glows.push({ material: own, own: own.emissiveIntensity });
    });
    this.beam = new Mesh(beamGeometry(), new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }));
    this.beam.scale.set(beamRadius, 1, beamRadius);
    this.root.add(this.model, this.marker.mesh, this.beam);
    this.root.visible = false;
    this.paint(color);
    ctx.scene.add(this.root);
  }

  /** Colour of the circle and the beam. `glow`: of the glowing parts too. */
  paint(color: string, glow = false) {
    this.color = color;
    this.marker.setTeam(color);
    this.beam.material.color.set(color);
    if (glow) for (const g of this.glows) g.material.emissive.copy(_c.set(color));
  }
  show(pos: Vector3, forward?: Vector3) {
    this.pos.copy(pos);
    this.root.position.copy(pos);
    orient(pos, forward ?? anyTangent(pos, _v), this.root.quaternion);
    this.fill = this.age = this.shown = 0;
    this.power = 1;
    this.ring = true;
    this.root.visible = true;
  }
  hide() { this.root.visible = false; }

  render(dt: number) {
    if (!this.root.visible) return;
    this.age += dt;
    this.time += dt;
    const grow = Math.min(1, this.age / GROW), out = grow * (2 - grow);
    this.model.scale.setScalar(out);
    this.shown += (this.power - this.shown) * (1 - Math.exp(-6 * dt));
    for (const g of this.glows) g.material.emissiveIntensity = g.own * this.shown;
    this.marker.mesh.visible = this.beam.visible = this.ring;
    this.marker.render(dt, this.pos.length(), true, this.fill, this.radius);
    this.beam.scale.x = this.beam.scale.z = this.beamRadius * (1 + 0.06 * Math.sin(this.time * 2.4));
    this.beam.material.opacity = (0.22 + 0.12 * this.fill) * out * this.beamPower;
  }
}
const _v = new Vector3(), _c = new Color();

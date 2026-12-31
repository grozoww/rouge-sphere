import { PerspectiveCamera, Vector3 } from 'three';
import { anyTangent, toTangent } from './sphere';

/** Follows the player. `forward` / `right` are the tangents that W and D move along. */
export class CameraRig {
  readonly forward = new Vector3(0, 0, -1);
  readonly right = new Vector3(1, 0, 0);
  height = 17;
  back = 12;
  lookAhead = 2.5;
  zoom = 1;
  shakeScale = 1;
  private trauma = 0;
  private t = 0;
  private focus = new Vector3();
  private up = new Vector3();
  private look = new Vector3();

  constructor(readonly camera: PerspectiveCamera) {}

  /** 0..1, adds up. */
  shake(amount: number) { this.trauma = Math.min(1, this.trauma + amount); }

  snap(pos: Vector3) { this.focus.copy(pos); anyTangent(pos, this.forward); this.trauma = 0; this.basis(); }

  private basis() {
    this.up.copy(this.focus).normalize();
    toTangent(this.forward, this.focus).normalize();
    this.right.crossVectors(this.forward, this.up);
  }

  update(target: Vector3, dt: number) {
    const r = target.length();
    this.focus.lerp(target, 1 - Math.exp(-12 * dt)).setLength(r);
    // projecting the old forward onto the new tangent plane keeps the view from spinning at the poles
    this.basis();
    this.t += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    const s = this.trauma * this.trauma * this.shakeScale;
    this.look.copy(this.focus).addScaledVector(this.forward, this.lookAhead);
    this.camera.position.copy(this.focus)
      .addScaledVector(this.up, this.height * this.zoom)
      .addScaledVector(this.forward, -this.back * this.zoom)
      .addScaledVector(this.right, Math.sin(this.t * 47) * s * 0.8)
      .addScaledVector(this.forward, Math.sin(this.t * 61 + 1) * s * 0.8);
    this.camera.up.copy(this.forward);
    this.camera.lookAt(this.look);
  }
}

import { Color, DirectionalLight, Fog, Group, HemisphereLight, Vector3, type PerspectiveCamera } from 'three';
import type { CameraRig } from '../core/camera';
import type { Ctx } from '../core/types';
import type { Theme } from './themes';

const SHADOW_SIZE = { low: 512, medium: 1024, high: 2048 } as const;
/** Half size in metres of the shadowed square around the player. */
const NEAR_EXTENT = 27;

/**
 * The sun hangs over the shoulder of the camera, so the visible side of the planet is always lit.
 * The shadow box is snapped to whole texels: standing still gives perfectly still shadows.
 */
export class Lighting {
  readonly root = new Group();
  readonly fog: Fog;
  private sun: DirectionalLight;
  private rim: DirectionalLight;
  private hemi: HemisphereLight;
  private extent = 0;
  private strength: number;
  private up = new Vector3();
  private right = new Vector3();
  private ahead = new Vector3();
  private dir = new Vector3();
  private anchor = new Vector3();
  private sx = new Vector3();
  private sy = new Vector3();

  constructor(private ctx: Ctx, theme: Theme, private radius: number) {
    const l = theme.light;
    this.sun = new DirectionalLight(l.sun, l.sunIntensity);
    this.rim = new DirectionalLight(l.rim, l.rimIntensity);
    this.hemi = new HemisphereLight(l.sky, l.ground, l.hemiIntensity);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 1.6;
    this.root.add(this.sun, this.sun.target, this.rim, this.rim.target, this.hemi);
    this.fog = new Fog(new Color(theme.fog.color), 20, 100);
    this.strength = theme.fog.strength;
    this.applyQuality();
  }

  applyQuality() {
    // every part of a split screen has its own shadow pass, and fewer pixels to show it
    const q = this.ctx.settings.values.quality, size = SHADOW_SIZE[q] / (this.ctx.seats?.length > 1 ? 2 : 1), shadow = this.sun.shadow;
    this.sun.castShadow = q !== 'low';
    if (shadow.mapSize.x === size) return;
    shadow.mapSize.set(size, size);
    this.resetShadow();
  }
  /** The next frame makes a new shadow map. */
  resetShadow() {
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
  }

  /** Before every picture: the light follows the camera that takes it. */
  view(camera: PerspectiveCamera, rig: CameraRig, player: Vector3) {
    this.applyQuality();
    const R = this.radius, far = this.ctx.game.state === 'menu' || camera.position.length() > R * 2.3;
    if (far) {
      const e = camera.matrixWorld.elements;
      camera.updateMatrixWorld();
      this.up.copy(camera.position).normalize();
      this.right.set(e[0]!, e[1]!, e[2]!);
      this.ahead.set(e[4]!, e[5]!, e[6]!);
      this.anchor.set(0, 0, 0);
      this.dir.copy(this.up).multiplyScalar(0.72).addScaledVector(this.right, -0.75).addScaledVector(this.ahead, 0.5).normalize();
    } else {
      this.up.copy(player).normalize();
      this.right.copy(rig.right);
      this.ahead.copy(rig.forward);
      this.anchor.copy(this.up).multiplyScalar(R).addScaledVector(rig.forward, 4);
      this.dir.copy(this.up).multiplyScalar(1).addScaledVector(this.right, -0.85).addScaledVector(this.ahead, 0.2).normalize();
    }
    const extent = far ? R * 1.12 : NEAR_EXTENT, cam = this.sun.shadow.camera;
    if (extent !== this.extent) {
      this.extent = extent;
      cam.left = cam.bottom = -extent; cam.right = cam.top = extent; cam.near = 1; cam.far = far ? R * 3 + 20 : 80;
      cam.updateProjectionMatrix();
    }
    // same axes as Matrix4.lookAt uses for the shadow camera
    this.sx.crossVectors(this.sun.up, this.dir).normalize();
    this.sy.crossVectors(this.dir, this.sx);
    const texel = (extent * 2) / this.sun.shadow.mapSize.x, a = this.anchor;
    const x = a.dot(this.sx), y = a.dot(this.sy);
    a.addScaledVector(this.sx, Math.round(x / texel) * texel - x).addScaledVector(this.sy, Math.round(y / texel) * texel - y);
    this.sun.target.position.copy(a);
    this.sun.position.copy(a).addScaledVector(this.dir, far ? R * 1.5 + 10 : 45);

    this.rim.target.position.set(0, 0, 0);
    this.rim.position.copy(this.up).multiplyScalar(0.12).addScaledVector(this.right, 0.75).addScaledVector(this.ahead, far ? -0.4 : 0.7).multiplyScalar(50);
    this.hemi.position.copy(this.up);

    const above = camera.position.length() - R, horizon = Math.sqrt(Math.max(1, camera.position.lengthSq() - R * R));
    this.fog.near = above * 1.12;
    this.fog.far = this.fog.near + (horizon * 1.12 - this.fog.near) / Math.max(0.05, this.strength);
  }

  dispose() { this.sun.dispose(); this.rim.dispose(); this.hemi.dispose(); }
}

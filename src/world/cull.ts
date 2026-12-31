import { DynamicDrawUsage, Frustum, Matrix4, Quaternion, Vector3, type Camera, type InstancedMesh } from 'three';

/** The lists are made again after the camera moved this far (metres) or turned this much. MARGIN covers what can happen in between. */
const MOVE = 0.6, TURN = Math.cos(0.012), MARGIN = 1.6;
/** Things this far outside the picture still throw a shadow into it, metres. */
const SHADOW_REACH = 9;

/** What the camera can see of the planet: everything before the horizon and between the four edges of the picture. */
export class CullView {
  readonly dir = new Vector3();
  /** Cosine and sine of the angle between the camera and the horizon, seen from the centre of the planet. */
  cos = 0;
  sin = 0;
  readonly frustum = new Frustum();
  private pos = new Vector3(Infinity, 0, 0);
  private turn = new Quaternion();
  private p0 = 0;
  private p5 = 0;
  private m = new Matrix4();
  private q = new Quaternion();
  private at = new Vector3();

  constructor(private radius: number) {}

  /** Returns true when the camera moved enough for new lists. */
  update(camera: Camera): boolean {
    const p = camera.projectionMatrix.elements;
    this.at.setFromMatrixPosition(camera.matrixWorld);
    this.q.setFromRotationMatrix(camera.matrixWorld);
    if (this.at.distanceToSquared(this.pos) < MOVE * MOVE && Math.abs(this.q.dot(this.turn)) > TURN && p[0] === this.p0 && p[5] === this.p5) return false;
    this.pos.copy(this.at); this.turn.copy(this.q); this.p0 = p[0]!; this.p5 = p[5]!;
    const far = Math.max(this.radius, this.at.length());
    this.dir.copy(this.at).normalize();
    this.cos = this.radius / far;
    this.sin = Math.sqrt(1 - this.cos * this.cos);
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    return true;
  }
}

/** Where a thing stands and how much room it takes, in metres. */
export interface Body { pos: Vector3; height: number; width: number }
const STRIDE = 9;
/** What one camera sees: its own meshes, so the pictures of a split screen do not overwrite each other. */
interface Slot {
  meshes: readonly InstancedMesh[];
  /** Instances in the picture, and those plus the ones that only throw a shadow into it. */
  seen: number;
  cast: number;
}

/**
 * Instanced meshes that only draw what the camera can see. All meshes share the same bodies (the parts of one model).
 * Fill the instances as usual, then hand the meshes over. The order is kept, so `limit` thins them out evenly.
 */
export class Culled {
  limit: number;
  private bodies: Float32Array;
  private full: { matrix: Float32Array; color: Float32Array | null }[];
  private casters: Uint16Array;
  private slots: Slot[] = [];
  private now: Slot;

  constructor(readonly meshes: readonly InstancedMesh[], bodies: readonly Body[], radius: number) {
    this.limit = bodies.length;
    this.casters = new Uint16Array(bodies.length);
    this.bodies = new Float32Array(bodies.length * STRIDE);
    bodies.forEach(({ pos, height, width }, i) => {
      // a thing disappears when even its top is behind the horizon
      const len = pos.length(), beyond = Math.acos(radius / (radius + height)) + (width + MARGIN) / radius, k = (len + height / 2) / len;
      this.bodies.set([pos.x / len, pos.y / len, pos.z / len, Math.cos(beyond), Math.sin(beyond), pos.x * k, pos.y * k, pos.z * k, Math.hypot(width, height / 2) + MARGIN], i * STRIDE);
    });
    for (const mesh of meshes) {
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.instanceColor?.setUsage(DynamicDrawUsage);
    }
    this.full = meshes.map((m) => ({ matrix: (m.instanceMatrix.array as Float32Array).slice(), color: (m.instanceColor?.array as Float32Array | undefined)?.slice() ?? null }));
    this.now = this.slots[0] = this.slot(meshes);
  }

  private slot(meshes: readonly InstancedMesh[]): Slot {
    const s: Slot = { meshes, seen: 0, cast: 0 };
    for (const mesh of meshes) if (mesh.castShadow) {
      mesh.onBeforeShadow = () => { mesh.count = s.cast; };
      mesh.onAfterShadow = () => { mesh.count = s.seen; };
    }
    return s;
  }
  /** The next picture is the one of camera `i`. */
  use(i: number) {
    let next = this.slots[i];
    if (!next) {
      next = this.slots[i] = this.slot(this.meshes.map((m) => m.clone()));
      this.meshes.forEach((m, k) => m.parent?.add(next!.meshes[k]!));
    }
    if (next === this.now) return;
    for (const m of this.now.meshes) m.visible = false;
    for (const m of next.meshes) m.visible = true;
    this.now = next;
  }
  /** Frees the instance buffers. Geometry and material belong to whoever made them. */
  dispose() { for (const s of this.slots) for (const m of s.meshes) m.dispose(); }

  /** New lists for camera `i`. */
  update(view: CullView, i = 0) {
    this.use(i);
    this.fill(view);
  }
  private fill(view: CullView) {
    const { bodies: b, casters } = this, { dir, cos, sin } = view, planes = view.frustum.planes, shadows = this.meshes[0]?.castShadow ?? false;
    let seen = 0, extra = 0;
    for (let i = 0, o = 0; i < this.limit; i++, o += STRIDE) {
      if (b[o]! * dir.x + b[o + 1]! * dir.y + b[o + 2]! * dir.z < cos * b[o + 3]! - sin * b[o + 4]!) continue;
      let inside = b[o + 8]!;
      // the first four planes are the edges of the picture
      for (let k = 0; k < 4; k++) {
        const { normal: n, constant } = planes[k]!;
        inside = Math.min(inside, n.x * b[o + 5]! + n.y * b[o + 6]! + n.z * b[o + 7]! + constant + b[o + 8]!);
      }
      if (inside >= 0) this.copy(i, seen++);
      else if (shadows && inside > -SHADOW_REACH) casters[extra++] = i;
    }
    const { now } = this;
    now.seen = seen;
    now.cast = seen + extra;
    for (let k = 0; k < extra; k++) this.copy(casters[k]!, seen + k);
    for (const mesh of now.meshes) {
      mesh.count = seen;
      for (const [a, size] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]] as const) {
        if (!a) continue;
        a.clearUpdateRanges();
        a.addUpdateRange(0, now.cast * size);
        a.needsUpdate = now.cast > 0;
      }
    }
  }

  private copy(from: number, to: number) {
    for (const [k0, { matrix, color }] of this.full.entries()) {
      const mesh = this.now.meshes[k0]!, m = mesh.instanceMatrix.array;
      for (let k = 0; k < 16; k++) m[to * 16 + k] = matrix[from * 16 + k]!;
      if (!color) continue;
      const c = mesh.instanceColor!.array;
      for (let k = 0; k < 3; k++) c[to * 3 + k] = color[from * 3 + k]!;
    }
  }
}

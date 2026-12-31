import {
  BoxGeometry, BufferGeometry, Color, DynamicDrawUsage, Euler, Frustum, InstancedBufferAttribute, InstancedMesh, Material, Matrix4, MeshStandardMaterial,
  PlaneGeometry, Quaternion, ShaderMaterial, Sphere, Vector3,
} from 'three';
import { orient } from '../core/sphere';
import { PLANETS } from '../core/planets';
import type { Ctx, EnemyId, PlanetId } from '../core/types';
import type { Actor } from './actor';
import { BOMBS, DEATH_TIME, DEFS, ELITE, EMERGE_TIME, SHADOW_PARTS } from './data';
import { clearPose, makePose, poseRoot, posePart, type Pose } from './poses';

interface Part {
  name: string;
  /** Has a shadow in every quality that has shadows. */
  caster: boolean;
  side: number;
  joint: Vector3;
  /** Rest transform without the joint offset. */
  rest: Matrix4;
  mesh: InstancedMesh;
  flat: InstancedBufferAttribute;
  rim: InstancedBufferAttribute;
}
interface Batch { type: EnemyId; parts: Part[]; count: number; capacity: number }

const BARS = 48;
const _root = new Matrix4(), _m = new Matrix4(), _l = new Matrix4(), _q = new Quaternion(), _q2 = new Quaternion(), _e = new Euler();
const _p = new Vector3(), _s = new Vector3(), _up = new Vector3();
const _flat = new Color(), _rim = new Color(), _c = new Color();
const _pose = makePose(), _rp = makePose(), _sphere = new Sphere();
/** One per player. */
const views: { at: Vector3; frustum: Frustum }[] = [];
const eliteGlow = new Color(ELITE.glow).multiplyScalar(1.6);

/** Adds two per-instance emissive colours: `iFlat` everywhere (hit flash, statuses), `iRim` on the silhouette (elites). */
function tintable(material: Material): Material {
  const m = material.clone();
  if (!(m instanceof MeshStandardMaterial)) return m;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 iFlat;\nattribute vec3 iRim;\nvarying vec3 vFlat;\nvarying vec3 vRim;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlat = iFlat;\nvRim = iRim;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFlat;\nvarying vec3 vRim;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vFlat + vRim * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.0);');
  };
  m.customProgramCacheKey = () => 'enemy-tint';
  return m;
}

/** One InstancedMesh per model part. Instances behind the horizon or off screen are not written at all, so mesh-level culling is off. */
export class EnemyRenderer {
  private batches = new Map<EnemyId, Batch>();
  private bars: InstancedMesh;
  private fill: InstancedBufferAttribute;

  constructor(private ctx: Ctx) {
    this.fill = new InstancedBufferAttribute(new Float32Array(BARS * 2), 2);
    const geometry = new PlaneGeometry(1, 0.13);
    geometry.setAttribute('iFill', this.fill);
    this.bars = new InstancedMesh(geometry, new ShaderMaterial({
      transparent: true, depthTest: false,
      vertexShader: `attribute vec2 iFill; varying vec2 vUv; varying vec2 vFill; void main(){
        vUv = uv; vFill = iFill;
        // faces the camera that draws it: a split screen has several
        vec4 at = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
        at.xy += position.xy * vec2(instanceMatrix[0].x, instanceMatrix[1].y);
        gl_Position = projectionMatrix * at;
      }`,
      fragmentShader: `varying vec2 vUv; varying vec2 vFill; void main(){
        vec3 full = mix(vec3(0.95, 0.25, 0.3), vec3(1.0, 0.7, 0.15), vFill.y);
        bool edge = vUv.y < 0.16 || vUv.y > 0.84 || vUv.x < 0.015 || vUv.x > 0.985;
        gl_FragColor = edge || vUv.x > vFill.x ? vec4(0.03, 0.03, 0.06, 0.75) : vec4(full, 1.0);
      }`,
    }), BARS);
    this.bars.frustumCulled = false; this.bars.count = 0; this.bars.visible = false; this.bars.renderOrder = 10;
    ctx.scene.add(this.bars);
    ctx.events.on('settings', () => { for (const b of this.batches.values()) this.applyShadows(b.parts); });
  }
  private applyShadows(parts: readonly Part[]) {
    const all = this.ctx.settings.values.quality === 'high';
    for (const p of parts) p.mesh.castShadow = all || p.caster;
  }

  /** Builds what the planet needs and frees the rest. The swarm type is always needed: bosses and broodmothers birth it. */
  prepare(planet: PlanetId) {
    const def = PLANETS[planet], need = new Set<EnemyId>([def.swarm, ...def.roster, def.boss]);
    for (const [type, batch] of this.batches) if (!need.has(type)) { this.dispose(batch); this.batches.delete(type); }
    // room for a full swarm from the start: growing rebuilds the meshes in the middle of a wave
    for (const type of need) this.batch(type, type === def.swarm ? 64 : 1);
  }

  private batch(type: EnemyId, atLeast: number): Batch {
    let b = this.batches.get(type);
    if (b && b.capacity >= atLeast) return b;
    const boss = type.startsWith('boss_');
    let capacity = b?.capacity ?? (boss ? 2 : 32);
    while (capacity < atLeast) capacity *= 2;
    if (b) this.dispose(b);
    b = { type, count: 0, capacity, parts: this.build(type, boss ? type : `enemy_${type}`, capacity) };
    this.batches.set(type, b);
    return b;
  }

  private build(type: EnemyId, model: string, capacity: number): Part[] {
    const source = this.ctx.assets.parts(model), def = DEFS[type];
    const fallback = source.length === 1 && source[0]!.geometry instanceof BoxGeometry;
    const parts = source.map((part): Part => {
      // shares vertex buffers with the asset; only the per-instance attributes are new
      const geometry = new BufferGeometry();
      geometry.setIndex(part.geometry.index);
      for (const [name, attribute] of Object.entries(part.geometry.attributes)) geometry.setAttribute(name, attribute);
      const flat = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
      const rim = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
      geometry.setAttribute('iFlat', flat); geometry.setAttribute('iRim', rim);
      const material = tintable(part.material);
      const joint = new Vector3().setFromMatrixPosition(part.rest), rest = part.rest.clone().setPosition(0, 0, 0);
      if (fallback) {
        (material as MeshStandardMaterial).color.set(def.color);
        rest.scale(_s.set((def.radius * 2) / 0.8, def.height, (def.radius * 2) / 0.8));
        if (def.flies) joint.y = 1.2;
      }
      const mesh = new InstancedMesh(geometry, material, capacity);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.receiveShadow = true;
      mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false;
      this.ctx.scene.add(mesh);
      const caster = !part.material.name.startsWith('glow') && (fallback || type.startsWith('boss_') || SHADOW_PARTS.has(part.name));
      return { name: part.name, caster, side: joint.x >= 0 ? 1 : -1, joint, rest, mesh, flat, rim };
    });
    this.applyShadows(parts);
    return parts;
  }
  private dispose(b: Batch) {
    for (const p of b.parts) {
      this.ctx.scene.remove(p.mesh);
      (p.mesh.material as Material).dispose();
      p.mesh.geometry.dispose();
      p.mesh.dispose();
    }
  }

  draw(actors: readonly Actor[], dead: readonly Actor[]) {
    const { seats } = this.ctx;
    seats.forEach(({ ctx: { camera } }, i) => {
      const v = (views[i] ??= { at: new Vector3(), frustum: new Frustum() });
      camera.updateMatrixWorld();
      v.at.copy(camera.position);
      v.frustum.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    });
    views.length = seats.length;
    for (const b of this.batches.values()) b.count = 0;
    let bars = 0;
    for (const a of actors) {
      if (!a.alive || !this.visible(a)) continue;
      this.put(a);
      if (bars < BARS && a.hp < a.maxHp && a.sink < 0.5 && !a.boss && (a.elite || a.def.bar)) this.putBar(a, bars++);
    }
    for (const a of dead) if (this.visible(a)) this.put(a);
    for (const b of this.batches.values()) for (const p of b.parts) {
      p.mesh.count = b.count;
      p.mesh.visible = b.count > 0;
      if (!b.count) continue;
      for (const [attribute, size] of [[p.mesh.instanceMatrix, 16], [p.flat, 3], [p.rim, 3]] as const) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, b.count * size);
        attribute.needsUpdate = true;
      }
    }
    this.bars.count = bars;
    this.bars.visible = bars > 0;
    if (bars) { this.bars.instanceMatrix.needsUpdate = true; this.fill.needsUpdate = true; }
  }

  /** In front of the horizon and in the picture of at least one player, with room for shadows that fall into it. */
  private visible(a: Actor) {
    const R = this.ctx.world.radius;
    _sphere.center.copy(a.pos); _sphere.radius = a.def.height * a.size + a.height + 3;
    for (const { at, frustum } of views) {
      const dist = at.length();
      if (dist > R && a.pos.angleTo(at) > Math.acos(R / dist) + Math.acos(R / (R + a.def.height * a.size + a.height + 1))) continue;
      if (frustum.intersectsSphere(_sphere)) return true;
    }
    return false;
  }

  private put(a: Actor) {
    const { time } = this.ctx, R = this.ctx.world.radius, b = this.batch(a.type, (this.batches.get(a.type)?.count ?? 0) + 1), i = b.count++;
    const p = clearPose(_rp), h = a.def.height;
    poseRoot(a, time, p);
    let size = a.size, under = Math.min(a.sink, a.type === 'burrower' ? 0.86 : 1) * h * 1.15;
    if (a.emerge > 0) {
      const k = Math.min(1, a.emerge / (EMERGE_TIME * (a.boss ? 1.6 : 1)));
      if (a.def.flies) size *= 1 - k * k; else under += k * k * h * 1.1;
      p.rz += Math.sin(time * 34 + a.seed * 9) * 0.07 * k;
    }
    if (!a.alive) {
      const k = 1 - Math.max(0, a.dying) / (a.boss ? DEATH_TIME * 3 : DEATH_TIME);
      size *= k < 0.25 ? 1 + k : 1.25 * (1 - (k - 0.25) / 0.75);
      p.ry += k * 1.5;
    }
    _up.copy(a.pos).normalize();
    orient(a.pos, a.fwd, _q).multiply(_q2.setFromEuler(_e.set(p.rx, p.ry, p.rz)));
    // offsets are in the actor's own axes
    _p.set(p.x, p.y, p.z).multiplyScalar(size).applyQuaternion(_q).add(a.pos).addScaledVector(_up, a.height - under * a.size + (a.pos.length() - R));
    _root.compose(_p, _q, _s.set(size * p.sx, size * p.sy, size * p.sz));
    this.tint(a);
    for (const part of b.parts) {
      const q = clearPose(_pose);
      posePart(a, part.name, part.side, time, q);
      this.local(part, q);
      _m.multiplyMatrices(_root, _l);
      _m.toArray(part.mesh.instanceMatrix.array, i * 16);
      _flat.toArray(part.flat.array, i * 3);
      _rim.toArray(part.rim.array, i * 3);
    }
  }
  private local(part: Part, q: Pose) {
    _p.set(part.joint.x + q.x, part.joint.y + q.y, part.joint.z + q.z);
    _l.compose(_p, _q2.setFromEuler(_e.set(q.rx, q.ry, q.rz)), _s.set(q.sx, q.sy, q.sz)).multiply(part.rest);
  }

  private tint(a: Actor) {
    const t = this.ctx.time;
    _flat.setRGB(0, 0, 0);
    _rim.setRGB(0, 0, 0);
    if (a.elite) _rim.copy(eliteGlow);
    if (a.boss && a.phase === 2) _rim.set(a.def.color).multiplyScalar(0.8 + 0.3 * Math.sin(t * 5));
    if (a.wind > 0) _flat.set(a.def.color).multiplyScalar((a.boss ? 0.1 : 0.2) * a.wind);
    if (BOMBS[a.type] && a.wind > 0) _flat.setRGB(1, 0.35, 0.1).multiplyScalar(Math.sin(a.t * a.t * 90) > 0 ? 0.9 : 0.1);
    if (a.frozenT > 0) _flat.add(_c.setRGB(0.15, 0.5, 0.95));
    else if (a.slowT > 0) _flat.add(_c.setRGB(0.03, 0.14, 0.28));
    if (a.burnT > 0) _flat.add(_c.setRGB(0.45, 0.14, 0.01).multiplyScalar(0.7 + 0.3 * Math.sin(t * 22 + a.id)));
    if (a.poisonT > 0) _flat.add(_c.setRGB(0.08, 0.3, 0.02));
    if (a.shockT > 0 && Math.sin(t * 40 + a.id * 2) > 0.3) _flat.add(_c.setRGB(0.4, 0.4, 0.1));
    const flash = a.alive ? a.flash * (a.boss ? 0.35 : 0.8) : 0.7;
    _flat.r += flash; _flat.g += flash; _flat.b += flash;
  }

  private putBar(a: Actor, i: number) {
    _up.copy(a.pos).normalize();
    _p.copy(a.pos).addScaledVector(_up, a.def.height * a.size + a.height + (a.def.flies ? 1.6 : 0.45));
    const w = Math.max(1.1, a.radius * 2.2);
    this.bars.setMatrixAt(i, _m.makeScale(w, 1.3, 1).setPosition(_p));
    this.fill.setXY(i, a.hp / a.maxHp, a.elite ? 1 : 0);
  }
}

import { Box3, BufferAttribute, Color, Group, Material, Mesh, MeshStandardMaterial, Object3D, Quaternion, Vector3, Vector4 } from 'three';
import { orient } from '../core/sphere';
import { Marker } from './marker';
import type { Ctx, PlanetDef, WeaponId } from '../core/types';

const HIPS = 0.75;
/** Where the hands meet, in game axes. See docs/tech/ART.md. */
const GRIP = new Vector3(0, 1.0, 0.45);
const STRIDE = 2.3, SWING = 0.85;
const UPPER = ['body', 'head', 'arm_l', 'arm_r', 'pack'] as const;
type Part = (typeof UPPER)[number] | 'leg_l' | 'leg_r';

type Hero = PlanetDef['hero'];
/** One outfit: all of its nodes, split into legs and everything above the hips. */
interface Body { roots: Object3D[]; parts: Map<Part, { node: Object3D; pos: Vector3; quat: Quaternion }> }
interface Gun { object: Object3D; muzzle: Vector3 }
interface Glow { material: MeshStandardMaterial; color: Color; intensity: number; own: Color; base: Color; lamp: boolean }
export interface Pose { pos: Vector3; aim: Vector3; vel: Vector3; maxSpeed: number; dash: number; dead: boolean; help: number; immune: boolean }

const _q = new Quaternion(), _v = new Vector3(), _axis = new Vector3(), _local = new Vector3();
const WHITE = new Color('#ffffff'), _team = new Color();

/** Model of the player: walk cycle, gun in the hands, flashes and the death pose. Purely visual, except for the muzzle position. */
export class PlayerRig {
  readonly object = new Object3D();
  private tilt = new Group();
  private upper = new Group();
  private holder = new Group();
  private bodies = new Map<Hero, Body>();
  private body!: Body;
  private guns = new Map<WeaponId, Gun>();
  private gun: Gun | null = null;
  private glows: Glow[] = [];
  private phase = 0; private kick = 0; private flash = 0; private deadT = 0; private time = 0; private swap = 0;
  private stride = 0;
  private lean = new Vector3();
  private marker: Marker;
  /** rgb = suit colour, a = 1 when it is used. */
  private team = { value: new Vector4(1, 1, 1, 0) };

  constructor(private ctx: Ctx) {
    this.upper.position.y = HIPS;
    this.tilt.add(this.upper);
    this.object.add(this.tilt);
    this.marker = new Marker();
    this.object.add(this.marker.mesh);
    this.holder.position.copy(GRIP).y -= HIPS;
    this.upper.add(this.holder);
    ctx.scene.add(this.object);
    this.wear('player');
  }

  /** Every planet has its dress code. */
  private wear(hero: Hero) {
    const next = this.bodies.get(hero) ?? this.dress(hero);
    if (next === this.body) return;
    if (this.body) for (const o of this.body.roots) o.visible = false;
    for (const o of next.roots) o.visible = true;
    this.body = next;
  }
  private dress(hero: Hero): Body {
    const model = this.ctx.assets.get(hero), body: Body = { roots: [model], parts: new Map() };
    this.own(model);
    this.tilt.add(model);
    for (const name of [...UPPER, 'leg_l', 'leg_r'] as const) {
      const node = model.getObjectByName(name);
      if (!node) continue;
      if (name !== 'leg_l' && name !== 'leg_r') { this.upper.add(node); body.roots.push(node); node.position.y -= HIPS; }
      body.parts.set(name, { node, pos: node.position.clone(), quat: node.quaternion.clone() });
    }
    this.bodies.set(hero, body);
    return body;
  }

  /** Private material copies, so the hit flash does not leak into other models. */
  private own(root: Object3D) {
    const copies = new Map<Material, Material>();
    root.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      const src = mesh.material as Material;
      let m = copies.get(src);
      if (!m) {
        copies.set(src, (m = src.clone()));
        const std = m as MeshStandardMaterial;
        if (std.emissive) this.glows.push({ material: std, color: std.emissive.clone(), intensity: std.emissiveIntensity, own: std.emissive.clone(), base: std.color.clone(), lamp: src.name === 'glow' });
        if (src.name === 'base') this.paint(m);
      }
      mesh.material = m;
    });
  }

  /** The orange parts of the suit take the team colour. Skin, metal and rubber stay as they are. */
  private paint(m: Material) {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTeam = this.team;
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec4 uTeam;\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>
        float orange = uTeam.a * smoothstep(.25, .5, (diffuseColor.r - diffuseColor.b) / max(diffuseColor.r, .001)) * step(diffuseColor.g, diffuseColor.r);
        diffuseColor.rgb = mix(diffuseColor.rgb, uTeam.rgb * diffuseColor.r, orange);`);
    };
    m.customProgramCacheKey = () => 'suit';
  }

  private loadGun(id: WeaponId): Gun {
    const name = `weapon_${id}`, real = this.ctx.assets.has(name);
    const object = this.ctx.assets.get(name);
    if (!real) object.scale.set(0.16, 0.16, 0.9);
    object.updateMatrixWorld(true);
    const box = new Box3().setFromObject(object), tip = new Vector3();
    let n = 0;
    object.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      const p = mesh.geometry.getAttribute('position') as BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        _v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
        if (_v.z > box.max.z - 0.04) { tip.add(_v); n++; }
      }
    });
    const gun = { object, muzzle: n ? tip.divideScalar(n) : new Vector3(0, 0.05, 0.8) };
    this.holder.add(object);
    this.guns.set(id, gun);
    return gun;
  }

  hold(id: WeaponId | null) {
    const next = id ? this.guns.get(id) ?? this.loadGun(id) : null;
    if (next === this.gun) return;
    if (this.gun) this.gun.object.visible = false;
    if (next) next.object.visible = true;
    this.gun = next;
    this.swap = 1;
  }

  /** World position of the barrel end for the given stance, independent of the walk animation. */
  muzzle(pos: Vector3, aim: Vector3, out: Vector3): Vector3 {
    out.copy(GRIP);
    if (this.gun) out.add(this.gun.muzzle);
    return out.applyQuaternion(orient(pos, aim, _q)).add(pos);
  }

  recoil(amount: number) { this.kick = Math.min(1, Math.max(this.kick, amount)); }
  hit() { this.flash = 1; }
  /** `team`: colour of this player in co-op, null in a solo run. */
  reset(team: string | null) {
    this.wear(this.ctx.world.planet.hero);
    this.marker.setTeam(team);
    if (team) _team.set(team);
    this.team.value.set(_team.r, _team.g, _team.b, team ? 1 : 0);
    for (const g of this.glows) {
      g.color.copy(g.own);
      g.material.color.copy(g.base);
      if (team && g.lamp) { g.color.copy(_team); g.material.color.copy(_team).multiplyScalar(0.12); }
    }
    this.phase = this.kick = this.flash = this.deadT = this.stride = 0;
    this.lean.set(0, 0, 0);
  }

  render(dt: number, moving: boolean, p: Pose) {
    this.time += dt;
    // in the menu the planet changes under the player's feet
    this.wear(this.ctx.world.planet.hero);
    this.object.position.copy(p.pos);
    orient(p.pos, p.aim, this.object.quaternion);

    // velocity in model space: x = side, z = forward
    _local.copy(p.vel).applyQuaternion(_q.copy(this.object.quaternion).invert());
    _local.y = 0;
    if (!moving) _local.set(0, 0, 0);
    const speed = _local.length(), run = Math.min(1, speed / Math.max(1, p.maxSpeed));
    const ease = 1 - Math.exp(-14 * dt);
    this.stride += (run - this.stride) * ease;
    this.phase += (speed * dt * Math.PI) / STRIDE;
    this.lean.lerp(_v.copy(_local).multiplyScalar(speed > 0 ? run / speed : 0), ease);
    // turning around this axis tips the top toward the movement
    _axis.set(this.lean.z, 0, -this.lean.x);
    const lean = _axis.length();
    if (lean > 1e-4) _axis.divideScalar(lean); else _axis.set(1, 0, 0);

    const swing = Math.sin(this.phase) * SWING * this.stride;
    this.turn('leg_l', _axis, swing);
    this.turn('leg_r', _axis, -swing);
    const bob = Math.abs(Math.cos(this.phase)) * 0.07 * this.stride + Math.sin(this.time * 2.4) * 0.012;
    this.upper.position.y = HIPS + bob;
    this.upper.quaternion.setFromAxisAngle(_axis, lean * 0.2 + p.dash * 0.35);
    this.turn('head', _axis, -lean * 0.12);

    this.kick *= Math.exp(-13 * dt);
    this.swap = Math.max(0, this.swap - dt * 6);
    this.holder.position.set(GRIP.x, GRIP.y - HIPS - this.swap * 0.25, GRIP.z - this.kick * 0.2);
    this.holder.rotation.x = -this.kick * 0.22 + this.swap * 0.7;
    _axis.set(1, 0, 0);
    const arms = -this.kick * 0.2 + this.swap * 0.3 + Math.sin(this.phase * 2) * 0.04 * this.stride;
    this.turn('arm_l', _axis, arms);
    this.turn('arm_r', _axis, arms);

    this.deadT = p.dead ? Math.min(1, this.deadT + dt * 1.8) : Math.max(0, this.deadT - dt * 4);
    const d = this.deadT, fall = d < 0.7 ? (d / 0.7) ** 2 : 1 - Math.sin(((d - 0.7) / 0.3) * Math.PI) * 0.08;
    this.tilt.rotation.x = -fall * 1.45;
    this.tilt.position.y = fall * 0.28;
    this.tilt.scale.set(1 - p.dash * 0.1, 1 - p.dash * 0.12, 1 + p.dash * 0.3);

    this.marker.render(dt, p.pos.length(), p.dead, p.help);

    this.flash = Math.max(0, this.flash - dt * 5);
    const blink = p.immune && !p.dead ? 0.25 + 0.25 * Math.sin(this.time * 40) : 0;
    const white = Math.max(this.flash, blink);
    for (const g of this.glows) {
      g.material.emissive.lerpColors(g.color, WHITE, white);
      g.material.emissiveIntensity = g.intensity + (1.2 - g.intensity) * white;
    }
  }

  private turn(name: Part, axis: Vector3, angle: number) {
    const p = this.body.parts.get(name);
    if (p) p.node.quaternion.setFromAxisAngle(axis, angle).multiply(p.quat);
  }
}

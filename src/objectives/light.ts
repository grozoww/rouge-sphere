import { AdditiveBlending, BufferAttribute, CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, Object3D, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { directionTo, surfaceDistance } from '../core/sphere';
import type { Ctx, Enemy, MapMark } from '../core/types';
import { scaleHp } from '../enemies/data';
import { GOAL_COLOR, LIGHT } from './data';
import { findRing, findSpot } from './places';
import type { Puzzle } from './puzzle';
import { Site } from './site';

interface Mirror {
  site: Site;
  mark: MapMark & { hot: boolean };
  /** Every other mirror and the gate, in the order in which the mirror turns to them. */
  stops: { to: Site; angle: number }[];
  at: number;
  /** Where the model looks, and where it is turning to. Only grows, so that it always turns the same way. */
  angle: number;
  aim: number;
  lit: boolean;
}

const TURN = Math.PI * 2;

/** A thin bright tube in a wide soft one, 1 m long along +Z. */
function rayGeometry() {
  const tube = (radius: number, light: number) => {
    const g = new CylinderGeometry(radius, radius, 1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    return g.setAttribute('color', new BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(light), 3));
  };
  return mergeGeometries([tube(0.045, 0.8), tube(0.13, 0.22), tube(0.3, 0.09)]);
}

/** A lamp shines at one of the mirrors. Turn them until the light runs over every mirror and ends at the gate. Enemies burn in it. */
export class Light implements Puzzle {
  readonly sites: readonly Site[];
  private lamp: Site;
  private gate: Site;
  private all: Mirror[];
  /** The ones in this wave: later waves have more. */
  private mirrors: Mirror[] = [];
  private first = 0;
  /** Lamp, then everything the light touches. */
  private path: Site[] = [];
  private rays: Mesh[];
  private grown = 0;
  private lit = 0;
  private best = 0;
  /** Seconds that the light has been at the gate without touching every mirror. */
  private early = 0;
  private burn = 0;
  private middle = new Vector3();
  private victims: Enemy[] = [];

  constructor(private ctx: Ctx) {
    const color = GOAL_COLOR.light;
    this.lamp = new Site(ctx, 'goal_lamp', 1, color);
    this.gate = new Site(ctx, 'goal_gate', LIGHT.gate, color, 1.2);
    this.all = Array.from({ length: LIGHT.more.count }, () => {
      const site = new Site(ctx, 'goal_mirror', LIGHT.radius, color, 0.6);
      return { site, mark: { pos: site.pos, icon: 'mirror', hot: false }, stops: [], at: 0, angle: 0, aim: 0, lit: false };
    });
    this.sites = [this.lamp, this.gate, ...this.all.map((m) => m.site)];
    const geometry = rayGeometry(), material = new MeshBasicMaterial({ color, vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false });
    this.rays = Array.from({ length: this.all.length + 1 }, () => {
      const ray = new Mesh(geometry, material);
      ray.visible = false;
      ctx.scene.add(ray);
      return ray;
    });
  }
  get total() { return this.mirrors.length; }
  get done() { return this.lit; }
  get progress() { return this.total ? (this.lit + this.gate.fill) / (this.total + 1) : 0; }
  private get open() { return this.lit === this.total && this.path.at(-1) === this.gate; }

  begin(home: Vector3) {
    const { ctx, lamp, gate } = this, { rng } = ctx, count = ctx.waves.wave >= LIGHT.more.from ? LIGHT.more.count : LIGHT.count;
    const middle = this.middle.copy(findSpot(ctx, home, LIGHT.start[0], LIGHT.start[1], 1.5));
    this.mirrors = this.all.slice(0, count);
    const sites = [lamp, gate, ...this.mirrors.map((m) => m.site)], forward = new Vector3();
    for (let i = sites.length - 1; i > 0; i--) { const k = rng.int(0, i); [sites[i], sites[k]] = [sites[k]!, sites[i]!]; }
    findRing(ctx, middle, sites.length, LIGHT.spread, LIGHT.clear, LIGHT.jitter).forEach((p, i) => sites[i]!.show(p, directionTo(p, middle, forward)));
    lamp.ring = false;
    for (const m of this.mirrors) {
      m.stops = sites.filter((s) => s !== m.site && s !== lamp).map((to) => ({ to, angle: this.angleTo(m.site, to) })).sort((a, b) => a.angle - b.angle);
    }
    this.first = rng.int(0, count - 1);
    do { for (const m of this.mirrors) m.at = rng.int(0, m.stops.length - 1); this.trace(); } while (this.lit > count - LIGHT.dark);
    for (const m of this.mirrors) m.angle = m.aim = m.stops[m.at]!.angle;
    this.best = this.lit;
    // how the mirrors stand at first is nobody's mistake
    this.early = LIGHT.early;
    this.burn = 0;
    return sites.map((s) => s.pos);
  }
  clear() {
    this.mirrors = [];
    this.path.length = this.lit = 0;
    for (const s of this.sites) s.hide();
    for (const r of this.rays) r.visible = false;
  }
  /** Turn of the model at `from` that makes it look at `to`. Without one it looks at the middle. */
  private angleTo(from: Site, to: Site) {
    const d = directionTo(from.pos, to.pos, _d), f = directionTo(from.pos, this.middle, _f);
    return Math.atan2(d.dot(_r.crossVectors(from.pos, f).normalize()), d.dot(f));
  }

  /** Follows the light from the lamp. It ends at the gate, or at a mirror that it has touched before. */
  private trace() {
    const { path, mirrors } = this;
    path.length = this.lit = 0;
    this.grown = 0;
    for (const m of mirrors) m.lit = m.mark.hot = false;
    path.push(this.lamp);
    for (let next: Mirror | undefined = mirrors[this.first]; next; ) {
      path.push(next.site);
      if (next.lit) return;
      next.lit = next.mark.hot = true;
      this.lit++;
      const to: Site = next.stops[next.at]!.to;
      next = mirrors.find((m) => m.site === to);
      if (!next) path.push(to);
    }
  }

  update(dt: number) {
    const { ctx, gate } = this;
    for (const m of this.mirrors) {
      const { site } = m, on = ctx.seats.some(({ ctx: { player } }) => player.alive && surfaceDistance(player.pos, site.pos, ctx.world.radius) < LIGHT.radius);
      site.fill = Math.max(0, site.fill + (on ? dt : -dt * 2) / LIGHT.time);
      // the light is where it should be: nobody breaks it by standing still
      if (this.open) site.fill = 0;
      if (site.fill < 1) continue;
      site.fill = 0;
      const before = m.stops[m.at]!.angle;
      m.at = (m.at + 1) % m.stops.length;
      m.aim += (m.stops[m.at]!.angle - before + TURN) % TURN;
      this.trace();
      ctx.events.emit('mirror:turned', { pos: site.pos });
      if (this.lit <= this.best) continue;
      this.best = this.lit;
      ctx.events.emit('goal:step', { goal: 'light', pos: site.pos });
    }
    this.scorch(dt);
    const atGate = this.path.at(-1) === gate;
    if (!this.open) {
      // a mirror that turns on past the gate is no mistake
      const before = this.early;
      this.early = atGate ? before + dt : 0;
      if (before < LIGHT.early && this.early >= LIGHT.early) ctx.events.emit('goal:step', { goal: 'light', pos: gate.pos, lost: true });
      gate.fill = 0;
      return false;
    }
    gate.fill = Math.min(1, gate.fill + dt / LIGHT.hold);
    return gate.fill >= 1;
  }
  private scorch(dt: number) {
    const { ctx, path } = this, { burn } = LIGHT;
    if ((this.burn += dt) < burn.every) return;
    this.burn = 0;
    const power = burn.damage * scaleHp(ctx.world.planet.difficulty, ctx.waves.wave, false);
    for (const e of ctx.enemies.query(this.middle, LIGHT.spread + 3, this.victims)) {
      _p.copy(e.pos).setLength(ctx.world.radius + LIGHT.height);
      for (let i = 1; i < path.length; i++) {
        raised(path[i - 1]!, _a); raised(path[i]!, _b).sub(_a);
        const k = Math.min(1, Math.max(0, _d.copy(_p).sub(_a).dot(_b) / _b.lengthSq()));
        if (_d.addScaledVector(_b, -k).length() > e.radius + burn.width) continue;
        ctx.enemies.damage(e, power);
        break;
      }
    }
  }

  marks(_seat: unknown, out: MapMark[]) { if (!this.open) for (const m of this.mirrors) out.push(m.mark); }
  render(dt: number) {
    const { gate, lamp, path } = this, soft = 1 - Math.exp(-12 * dt);
    lamp.power = 1.3;
    gate.power = this.open ? 1.5 + gate.fill : 0.3;
    gate.beamPower = this.open ? 0.9 : 0.4;
    part(gate, 'grid')?.position.setY(-LIGHT.lift * (Math.cos(Math.PI * gate.fill) - 1) / 2);
    for (const m of this.mirrors) {
      m.site.power = m.lit ? 1.6 : 0.6;
      m.site.beamPower = m.lit ? 0.9 : 0.3;
      m.angle += (m.aim - m.angle) * soft;
      const glass = part(m.site, 'mirror'), pointer = part(m.site, 'pointer');
      if (glass) glass.rotation.y = m.angle;
      if (pointer) pointer.rotation.y = m.angle;
    }
    this.grown += dt * LIGHT.speed;
    let rest = this.grown;
    for (const [i, ray] of this.rays.entries()) {
      const from = path[i], to = path[i + 1];
      ray.visible = !!from && !!to && rest > 0;
      if (!ray.visible) continue;
      raised(from!, ray.position);
      const long = raised(to!, _b).distanceTo(ray.position);
      ray.lookAt(_b);
      ray.scale.set(1, 1, Math.min(long, rest));
      rest -= long;
    }
  }
}
const _a = new Vector3(), _b = new Vector3(), _d = new Vector3(), _f = new Vector3(), _p = new Vector3(), _r = new Vector3();
const raised = (site: Site, out: Vector3) => out.copy(site.pos).setLength(site.pos.length() + LIGHT.height);
const part = (site: Site, name: string): Object3D | undefined => site.model.getObjectByName(name);

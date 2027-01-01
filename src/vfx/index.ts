import { Color, Group, Vector3 } from 'three';
import type { Settings } from '../core/settings';
import { quake } from '../core/coop';
import type { Ctx, VfxSystem } from '../core/types';
import { BEACONS, GOAL_COLOR, OFFERS } from '../objectives/data';
import { THEMES } from '../world/themes';
import { Ambient } from './ambient';
import { Beams } from './beams';
import { GORE } from './colors';
import { Decal, Decals } from './decals';
import { Kind, Particles, parse, scatter } from './particles';

const BUDGET: Record<Settings['quality'], number> = { low: 0.35, medium: 0.7, high: 1 };
const SMOKE = new Color('#3a3438'), SOOT = new Color('#050406'), DANGER = '#ff4030';

export function createVfx(ctx: Ctx): VfxSystem {
  const uTime = { value: 0 }, uRadius = { value: 28 }, uPlayer = { value: new Vector3() };
  const sparks = new Particles(4096, uTime, uRadius, uPlayer), decals = new Decals(uTime, uRadius), beams = new Beams(uTime, uRadius), p = sparks.p;
  const root = new Group().add(decals.mesh, sparks.mesh, beams.mesh), up = new Vector3(), v = new Vector3(), at = new Vector3(), wind = new Vector3();
  root.name = 'vfx';
  ctx.scene.add(root);
  let ambient: Ambient | null = null, share = 1;
  /** Per seat: metres since the last dust cloud, seconds left of the dash trail. */
  const walked = [0, 0, 0, 0], dashing = [0, 0, 0, 0];
  const who = (seat = 0) => (ctx.seats.find((s) => s.index === seat) ?? ctx.seats[0]!).ctx;

  /** Fewer particles on low quality, but never none. */
  const amount = (n: number) => Math.max(1, Math.round(n * (0.4 + 0.6 * share)));

  /** `count` particles of one kind thrown from `pos`. */
  function spray(kind: Kind, pos: Vector3, count: number, o: { color: Color; speed: number; size: number; life: number; grow?: number; gravity?: number; drag?: number; dir?: Vector3; focus?: number; lift?: number; spread?: number; alpha?: number }) {
    const speed = o.speed, spread = o.spread ?? 0, lift = o.lift ?? 0.5;
    up.copy(pos).normalize();
    p.kind = kind; p.gravity = o.gravity ?? 0; p.drag = o.drag ?? 2; p.grow = o.grow ?? 0; p.alpha = o.alpha ?? 1;
    for (let i = amount(count); i > 0; i--) {
      scatter(v, o.dir ?? up, o.dir ? (o.focus ?? 0.6) : 0);
      const down = v.dot(up);
      if (down < 0) v.addScaledVector(up, -2 * down);
      v.addScaledVector(up, lift).multiplyScalar(speed * (0.35 + 0.8 * Math.random()));
      p.x = pos.x + v.x * spread; p.y = pos.y + v.y * spread; p.z = pos.z + v.z * spread;
      p.vx = v.x; p.vy = v.y; p.vz = v.z;
      p.color.copy(o.color).multiplyScalar(0.8 + 0.35 * Math.random());
      p.life = o.life * (0.6 + 0.7 * Math.random()); p.size = o.size * (0.6 + 0.8 * Math.random());
      sparks.emit();
    }
  }
  /** One particle that does not move. */
  function flash(kind: Kind, pos: Vector3, color: Color, size: number, life: number, grow = 1.4) {
    p.kind = kind; p.alpha = 1; p.x = pos.x; p.y = pos.y; p.z = pos.z; p.vx = p.vy = p.vz = 0; p.gravity = 0; p.drag = 1; p.grow = grow; p.life = life; p.size = size; p.color.copy(color);
    sparks.emit();
  }
  const raised = (pos: Vector3, height: number) => at.copy(pos).setLength(uRadius.value + height);
  /** Shake that fades with the distance to each player. */
  const shake = (pos: Vector3, power: number) => quake(ctx, power, pos, 24);

  const vfx: VfxSystem = {
    burst(pos, o) {
      const color = parse(o.color), count = o.count ?? 12, speed = o.speed ?? 6, size = o.size ?? 0.14, life = o.life ?? 0.45, dir = o.dir;
      spray(Kind.Spark, pos, count * 0.65, { color, speed: speed * 1.2, size: size * 0.7, life, gravity: 9, drag: 2.5, dir });
      spray(Kind.Glow, pos, count * 0.35, { color, speed: speed * 0.6, size: size * 1.7, life, drag: 3, dir });
    },
    explosion(pos, radius, style) {
      const color = parse(style), c = raised(pos, 0.7);
      // smoke and glow open up around the player, and big blasts stay thin and short everywhere because of the warnings on the ground
      p.clears = true;
      const big = Math.min(1, Math.max(0, (radius - 2.5) / 4)), puff = Math.min(1.1, radius * 0.34);
      flash(Kind.Flash, c, color, Math.min(5, radius * 1.3), 0.2 - 0.06 * big);
      flash(Kind.Glow, c, color, Math.min(6, radius * 1.9), 0.42 - 0.22 * big, 0.7);
      spray(Kind.Smoke, c, Math.min(13, 5 + radius * 3), { color: SMOKE, speed: radius * 1.6, size: puff, life: 0.65 - 0.15 * big, grow: 2.1 - 0.5 * big, gravity: -1.2, drag: 2.6, lift: 0.25, spread: 0.1, alpha: 0.65 - 0.35 * big });
      spray(Kind.Glow, c, 6 + radius * 3, { color, speed: radius * 2.6, size: puff * 0.95, life: 0.5 - 0.2 * big, drag: 4, spread: 0.05 });
      spray(Kind.Spark, c, 8 + radius * 6, { color, speed: 4 + radius * 3.6, size: 0.12, life: 0.6, gravity: 13, drag: 1.8 });
      p.clears = false;
      decals.add(Decal.Scorch, pos, radius * 0.8, 5, SOOT);
      decals.add(Decal.Glow, pos, radius * 1.9, 0.45, color);
      decals.add(Decal.Ring, pos, radius * 1.15, 0.45, color);
      shake(pos, Math.min(0.75, 0.13 + radius * 0.08));
      ctx.audio.play('explosion', { pos, pitch: Math.max(0.65, 1.25 - radius * 0.09), volume: Math.min(1, 0.5 + radius * 0.1) });
    },
    telegraph(pos, radius, duration, style = DANGER) {
      decals.add(Decal.Telegraph, pos, radius, duration, parse(style));
    },
    beam(from, to, o) { beams.add(from, to, parse(o.color), o.width ?? 0.12, o.duration ?? 0.15, !!o.jagged); },
    ring(pos, radius, style, duration = 0.5) { decals.add(Decal.Ring, pos, radius, duration, parse(style)); },
    muzzle(pos, dir, style) {
      const color = parse(style);
      at.copy(pos).addScaledVector(dir, 0.15);
      flash(Kind.Flash, at, color, 0.42, 0.06, 1.3);
      flash(Kind.Glow, at, color, 0.75, 0.08, 0.7);
      spray(Kind.Spark, at, 3, { color, speed: 9, size: 0.06, life: 0.14, drag: 3, dir, focus: 0.8, lift: 0.05 });
    },

    update(dt) {
      uTime.value += dt;
      const dust = parse(THEMES[ctx.world.planet.id].dust);
      for (const { index: i, ctx: { player } } of ctx.seats) {
        const speed = player.vel.length();
        dashing[i]! -= dt;
        if (dashing[i]! > 0) {
          raised(player.pos, 0.8);
          flash(Kind.Glow, at, parse('#8feaff'), 0.55, 0.26, 0.2);
          spray(Kind.Smoke, raised(player.pos, 0.2), 1, { color: dust, speed: 1.2, size: 0.4, life: 0.6, grow: 2, drag: 3 });
        }
        walked[i]! += speed * dt;
        if (walked[i]! > 1.1 && speed > 1) {
          walked[i] = 0;
          spray(Kind.Smoke, raised(player.pos, 0.12), 1.5, { color: dust, speed: 0.7, size: 0.2, life: 0.5, grow: 2.2, drag: 3, spread: 0.2 });
        }
      }
    },
    render(dt) {
      const state = ctx.game.state;
      if (state !== 'playing' && state !== 'paused' && state !== 'inventory') uTime.value += dt;
      sparks.flush(); decals.flush(); beams.flush();
      if (!ambient) return;
      ambient.points.visible = state !== 'menu';
      if (state !== 'menu') ambient.render(state === 'paused' ? 0 : dt, ctx.player.pos, wind.copy(ctx.rig.right), THEMES[ctx.world.planet.id]);
    },
    view({ player }) {
      uPlayer.value.copy(player.pos).setLength(uRadius.value + 0.9);
      ambient?.view(player.pos);
    },
    reset() { sparks.clear(); decals.clear(); beams.clear(); dashing.fill(0); walked.fill(0); },
  };

  function setQuality() {
    share = BUDGET[ctx.settings.values.quality];
    sparks.setBudget(share);
    ambient?.setBudget(share);
  }

  const e = ctx.events;
  e.on('settings', setQuality);
  e.on('planet:loaded', ({ planet }) => {
    uRadius.value = ctx.world.radius;
    if (ambient) { root.remove(ambient.points); ambient.dispose(); }
    ambient = new Ambient(THEMES[planet], ctx.world.radius);
    root.add(ambient.points);
    setQuality();
  });
  e.on('enemy:killed', ({ enemy }) => {
    const [body, accent] = GORE[enemy.type], big = enemy.boss ? 3.2 : enemy.elite ? 1.8 : 1, r = enemy.radius, main = parse(body), hot = parse(accent);
    const c = raised(enemy.pos, Math.max(0.5, r * 0.9)).clone();
    flash(Kind.Flash, c, hot, (0.8 + r) * Math.sqrt(big), 0.12);
    spray(Kind.Chunk, c, 7 * big + r * 4, { color: main, speed: 5 + big, size: 0.1 + r * 0.07, life: 0.75, grow: 0.5, gravity: 17, drag: 0.8, spread: r * 0.1 });
    spray(Kind.Smoke, c, 3 * big + r * 2, { color: main, speed: 1.6 + r, size: 0.35 + r * 0.35, life: 0.5, grow: 1.8, drag: 3 });
    spray(Kind.Spark, c, 6 * big, { color: hot, speed: 8 + big, size: 0.09, life: 0.4, gravity: 10 });
    decals.add(Decal.Glow, enemy.pos, 1.4 + r * 1.6, 0.35, main);
    if (enemy.boss) {
      for (let i = 0; i < 3; i++) decals.add(Decal.Ring, enemy.pos, 7 + i * 5, 0.8 + i * 0.35, hot);
      quake(ctx, 1);
    } else if (enemy.elite) {
      decals.add(Decal.Ring, enemy.pos, 4.5, 0.5, hot);
      shake(enemy.pos, 0.4);
    } else shake(enemy.pos, 0.05 + r * 0.05);
  });
  e.on('player:hit', ({ amount, seat }) => {
    const { player, rig } = who(seat);
    spray(Kind.Spark, raised(player.pos, 1), 9, { color: parse('#ff4a4a'), speed: 7, size: 0.1, life: 0.35, gravity: 8 });
    flash(Kind.Glow, raised(player.pos, 1), parse('#ff3030'), 1.2, 0.16);
    rig.shake(Math.min(0.5, 0.18 + amount * 0.012));
  });
  e.on('player:died', ({ seat }) => { vfx.explosion(who(seat).player.pos, 3, '#7ff0ff'); });
  e.on('player:revived', ({ seat }) => {
    const { pos } = who(seat).player, color = parse('#5aff8a');
    decals.add(Decal.Ring, pos, 4, 0.6, color);
    spray(Kind.Glow, raised(pos, 0.5), 20, { color, speed: 3, size: 0.24, life: 0.8, gravity: -3, drag: 2 });
  });
  e.on('player:healed', ({ amount, seat }) => {
    if (amount >= 5) spray(Kind.Glow, raised(who(seat).player.pos, 0.5), 7, { color: parse('#5aff8a'), speed: 1.6, size: 0.2, life: 0.7, gravity: -3, drag: 2 });
  });
  e.on('player:dash', ({ seat = 0 }) => {
    const { pos } = who(seat).player;
    dashing[seat] = 0.2;
    decals.add(Decal.Ring, pos, 1.8, 0.3, parse('#8feaff'));
    spray(Kind.Smoke, raised(pos, 0.2), 6, { color: parse(THEMES[ctx.world.planet.id].dust), speed: 3, size: 0.4, life: 0.6, grow: 2, drag: 3, lift: 0.1 });
  });
  const celebrate = (pos: Vector3, tint: string, size: number) => {
    const color = parse(tint);
    decals.add(Decal.Ring, pos, size, 0.6, color);
    flash(Kind.Flash, raised(pos, 1), color, 3, 0.18);
    spray(Kind.Glow, raised(pos, 0.6), 30, { color, speed: 6, size: 0.24, life: 0.8, gravity: -3, drag: 2 });
  };
  e.on('goal:step', ({ goal, pos, lost }) => {
    if (!lost) celebrate(pos, GOAL_COLOR[goal], goal === 'beacons' ? BEACONS.wave.radius : 4.5);
    else if (goal === 'signs') celebrate(pos, '#ff3b3b', 6);
  });
  e.on('sign:flash', ({ pos }) => decals.add(Decal.Ring, pos, 2.6, 0.5, parse(GOAL_COLOR.signs)));
  e.on('plate:down', ({ pos }) => decals.add(Decal.Ring, pos, 2.6, 0.4, parse(GOAL_COLOR.plates)));
  e.on('mirror:turned', ({ pos }) => decals.add(Decal.Ring, pos, 2.6, 0.4, parse(GOAL_COLOR.light)));
  e.on('goal:done', ({ goal, pos }) => celebrate(pos, GOAL_COLOR[goal], 16));
  e.on('altar:used', ({ altar, pos }) => celebrate(pos, OFFERS[altar].color, 7));
  e.on('pickup', ({ kind, seat, shared }) => {
    if (shared) return;
    const { pos } = who(seat).player;
    const color = parse(kind === 'health' ? '#5aff8a' : kind === 'chest' ? '#ffd24a' : '#7fe8ff'), chest = kind === 'chest';
    spray(Kind.Glow, raised(pos, 0.8), chest ? 22 : 3, { color, speed: chest ? 4 : 1.8, size: 0.16, life: chest ? 0.9 : 0.3, gravity: -2, drag: 2.5 });
    if (chest) decals.add(Decal.Ring, pos, 4, 0.6, color);
  });
  return vfx;
}

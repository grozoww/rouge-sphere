import { Vector3 } from 'three';
import { randomSeat } from '../core/coop';
import { directionTo, surfaceDistance } from '../core/sphere';
import type { Ctx, Enemy, GoalKind, MapMark, MarkIcon, ObjectiveSystem, Seat } from '../core/types';
import { TEAM, crowdFor, scaleHp, teamScale } from '../enemies/data';
import { AltarSite } from './altar';
import { Cargo } from './cargo';
import { BEACONS, CELLS, GOAL_CHEST, GOAL_COLOR, LIGHT, PLATES, SHIP, SIGNS, altarOn, goalFor, hordeAt, pressureAt } from './data';
import { Light } from './light';
import { findFar, findPlace, findRing, findSpot } from './places';
import { Plates } from './plates';
import type { Puzzle } from './puzzle';
import { Signs } from './signs';
import { Site } from './site';

const PRESSURE: Record<GoalKind, number> = { beacons: BEACONS.pressure, cells: CELLS.pressure, signs: SIGNS.pressure, plates: PLATES.pressure, light: LIGHT.pressure, ship: SHIP.pressure };

/**
 * Goals that make players run: a wave with a goal ends when it is reached, and until then new enemies keep coming.
 * Which wave has which goal is in data.ts.
 */
export function createObjectives(ctx: Ctx): ObjectiveSystem {
  const beacons = Array.from({ length: BEACONS.count }, () => ({ site: new Site(ctx, 'goal_beacon', BEACONS.radius, GOAL_COLOR.beacons), lit: false }));
  const cells = Array.from({ length: CELLS.count }, () => new Cargo(ctx, 'goal_cell', GOAL_COLOR.cells, 0.25));
  const signs = new Signs(ctx), plates = new Plates(ctx), light = new Light(ctx), cargo = [...cells, ...plates.stones];
  const dock = new Site(ctx, 'goal_dock', CELLS.dock.radius, GOAL_COLOR.cells), ship = new Site(ctx, 'goal_ship', SHIP.radius, GOAL_COLOR.ship, 1.6);
  const altar = new AltarSite(ctx), sites = [...beacons.map((b) => b.site), ...cells.map((c) => c.site), ...signs.sites, ...plates.sites, ...light.sites, dock, ship];
  const v = new Vector3(), push = new Vector3(), victims: Enemy[] = [];
  let goal: GoalKind | null = null, finished = false, done = 0, clock = 0, spent = 0, time = 0, clockwork = 0, horde = 0;

  const puzzle = (): Puzzle | null => (goal === 'signs' ? signs : goal === 'plates' ? plates : goal === 'light' ? light : null);
  const near = (a: Vector3, b: Vector3) => surfaceDistance(a, b, ctx.world.radius);
  function inside(pos: Vector3, radius: number) {
    let n = 0;
    for (const { ctx: { player } } of ctx.seats) if (player.alive && near(player.pos, pos) < radius) n++;
    return n;
  }
  function standing() { let n = 0; for (const s of ctx.seats) if (s.ctx.player.alive) n++; return n; }
  const healAll = (share: number) => { for (const { ctx: { player } } of ctx.seats) player.heal(player.stats.maxHp * share); };

  function clear() {
    goal = null;
    finished = false;
    done = clock = spent = horde = 0;
    for (const s of sites) s.hide();
    for (const b of beacons) b.lit = false;
    for (const c of cells) c.clear();
    signs.clear();
    plates.clear();
    light.clear();
    for (const { ctx: { player } } of ctx.seats) player.carrying = false;
    altar.close();
  }
  /** Returns the places of the goal. */
  function begin(kind: GoalKind): Vector3[] {
    goal = kind;
    const home = randomSeat(ctx).ctx.player.pos, riddle = puzzle();
    let keep: Vector3[] = [];
    if (kind === 'beacons') {
      const middle = findPlace(ctx, home, 0, BEACONS.start, 0.5);
      findFar(ctx, middle, BEACONS.count, BEACONS.spread, 2.2).forEach((p, i) => { beacons[i]!.site.show(p); beacons[i]!.site.power = 0.3; });
      keep = beacons.map((b) => b.site.pos);
    } else if (kind === 'cells') {
      dock.show(findPlace(ctx, home, CELLS.dock.min, CELLS.dock.max, 2.2));
      findRing(ctx, dock.pos, CELLS.count, CELLS.distance, 1.5).forEach((p, i) => cells[i]!.show(p));
      keep = [dock.pos, ...cells.map((c) => c.site.pos)];
    } else if (riddle) keep = riddle.begin(home);
    else {
      const spot = findSpot(ctx, home, SHIP.distance - 5, SHIP.distance + 5, 2.5);
      ship.show(spot, directionTo(spot, home, v));
      done = SHIP.chests;
      clock = SHIP.every;
      healAll(SHIP.heal);
    }
    ctx.waves.pressure = PRESSURE[kind];
    ctx.events.emit('goal:start', { goal: kind });
    return keep;
  }
  function finish(pos: Vector3, chests = 1) {
    finished = true;
    for (let i = 0; i < chests; i++) ctx.drops.drop('chest', pos, GOAL_CHEST);
    ctx.events.emit('goal:done', { goal: goal!, pos });
    ctx.waves.skip();
  }
  function step(pos: Vector3, total: number) {
    done++;
    ctx.events.emit('goal:step', { goal: goal!, pos });
    if (done >= total) finish(pos);
  }

  function updateBeacons(dt: number) {
    for (const b of beacons) {
      if (b.lit) continue;
      const { site } = b, n = inside(site.pos, BEACONS.radius);
      site.fill = Math.max(0, site.fill + (n ? (dt * n) / BEACONS.time : -dt / BEACONS.fade));
      site.power = 0.3 + 0.7 * site.fill;
      if (site.fill < 1) continue;
      b.lit = true;
      site.fill = 1;
      site.power = 1.6;
      // room to breathe before the next run
      const { radius, damage, knockback } = BEACONS.wave, power = damage * scaleHp(ctx.world.planet.difficulty, ctx.waves.wave, false);
      for (const e of ctx.enemies.query(site.pos, radius, victims)) ctx.enemies.damage(e, power, { from: site.pos, knockback: directionTo(site.pos, e.pos, push).multiplyScalar(knockback) });
      healAll(BEACONS.heal);
      step(site.pos, beacons.length);
      if (finished) return;
    }
  }

  function updateCells(dt: number) {
    for (const c of cells) {
      if (c.done || !c.update(dt) || near(c.pos, dock.pos) >= CELLS.dock.radius) continue;
      c.putDown();
      c.done = true;
      c.site.hide();
      step(dock.pos, cells.length);
      if (finished) return;
    }
  }

  function callHorde() {
    // 0 = the wave was skipped
    if (!ctx.waves.pressure) return;
    const { pressure, fury, level } = hordeAt(time, crowdFor(ctx.world.planet.id, ctx.waves.wave) * teamScale(ctx.seats.length, TEAM.count));
    ctx.waves.pressure = pressure;
    ctx.waves.fury = fury;
    if (level > horde) ctx.events.emit('horde', { level: (horde = level) });
  }
  function updateShip(dt: number) {
    callHorde();
    if (time < SHIP.delay) return;
    const share = inside(ship.pos, SHIP.radius) / Math.max(1, standing());
    ship.fill = Math.max(0, ship.fill + (share ? (dt * share) / SHIP.time : -dt / SHIP.fade));
    if (ship.fill >= 1) return finish(ship.pos, done);
    if (done <= 0 || (clock -= dt) > 0) return;
    done--;
    clock = SHIP.every;
    ctx.events.emit('goal:step', { goal: 'ship', pos: ship.pos, lost: true });
  }

  ctx.events.on('wave:start', ({ wave, total }) => {
    clear();
    const kind = goalFor(ctx.world.planet.id, wave, total);
    const keep = kind ? begin(kind) : [];
    if (altarOn(wave, total)) altar.place(keep);
  });
  ctx.events.on('enemy:killed', ({ enemy }) => {
    const { wave, total, boss } = ctx.waves;
    if (!enemy.boss || wave < total || boss || goal) return;
    time = 0;
    begin('ship');
  });
  ctx.events.on('wave:cleared', () => {
    altar.close();
    // the debug panel can end a wave before its goal
    if (!finished) clear();
  });
  ctx.events.on('player:throw', ({ seat = 0 }) => cargo.find((c) => c.holder?.index === seat)?.toss());

  const mark = (pos: Vector3, icon: MarkIcon): MapMark => ({ pos, icon });
  const marks = { altar: mark(altar.pos, 'altar'), beacons: beacons.map((b) => mark(b.site.pos, 'beacon')), cells: cells.map((c) => mark(c.site.pos, 'cell')), dock: mark(dock.pos, 'dock'), ship: mark(ship.pos, 'ship') };
  return {
    get goal() { return goal; },
    get done() { return puzzle()?.done ?? done; },
    get total() { return goal === 'beacons' ? beacons.length : goal === 'cells' ? cells.length : goal === 'ship' ? SHIP.chests : puzzle()?.total ?? 0; },
    get progress() {
      if (finished) return 1;
      if (goal === 'ship') return ship.fill;
      if (goal === 'cells') return done / cells.length;
      const riddle = puzzle();
      if (riddle) return riddle.progress;
      let sum = 0;
      for (const b of beacons) sum += b.site.fill;
      return goal ? sum / beacons.length : 0;
    },
    get timeLeft() { return goal === 'ship' && done > 0 ? clock : 0; },
    get altar() { return altar.open ? altar : null; },
    marks(seat, out) {
      out.length = 0;
      if (altar.open) out.push(marks.altar);
      if (finished) return out;
      if (goal === 'beacons') beacons.forEach((b, i) => { if (!b.lit) out.push(marks.beacons[i]!); });
      if (goal === 'ship') out.push(marks.ship);
      puzzle()?.marks(seat, out);
      if (goal === 'cells') {
        const before = out.length;
        if (!seat.ctx.player.carrying) cells.forEach((c, i) => { if (!c.done && !c.holder) out.push(marks.cells[i]!); });
        if (out.length === before) out.push(marks.dock);
      }
      return out;
    },
    reset: clear,

    update(dt) {
      time += dt;
      altar.update(dt);
      if (finished) return;
      spent += dt;
      // 0 = the wave was skipped
      if (goal && goal !== 'ship' && ctx.waves.pressure) ctx.waves.pressure = pressureAt(PRESSURE[goal], spent);
      if (goal === 'beacons') updateBeacons(dt);
      else if (goal === 'cells') updateCells(dt);
      else if (goal === 'ship') updateShip(dt);
      else if (puzzle()?.update(dt)) finish(randomSeat(ctx).ctx.player.pos);
    },
    render(dt) {
      clockwork += dt;
      for (const c of cells) c.render(clockwork);
      signs.render(dt);
      plates.render(dt);
      light.render(dt);
      altar.render(dt);
      for (const s of sites) s.render(dt);
      for (const b of beacons) {
        const crystal = b.site.model.getObjectByName('crystal');
        if (crystal) crystal.rotation.y = clockwork * (b.lit ? 3 : 0.8);
      }
      // the ship waits next to the circle, so that it does not hide the players from the camera above
      const landing = goal === 'ship' ? Math.min(1, time / SHIP.delay) : 1, high = (1 - landing) ** 2 * 26;
      ship.model.position.set(0, SHIP.altitude + high + Math.sin(clockwork * 1.3) * 0.15, -SHIP.aside);
      ship.model.rotation.y = clockwork * 0.25;
    },
  };
}

import { Vector3 } from 'three';
import { reviveAll, updateHelp } from './coop';
import type { SeatDevice } from './input';
import { PLANETS, PLANET_ORDER, planetAfter, seasonalPlanets } from './planets';
import { pointAt } from './sphere';
import type { Ctx, GameFlow, GameState, PlanetDef, PlanetId, RunStats } from './types';

const KEY = 'rouge-sphere:progress';
const emptyRun = (): RunStats => ({ time: 0, kills: 0, damageDealt: 0, damageTaken: 0, scrapEarned: 0, wavesCleared: 0 });

export class Game implements GameFlow {
  state: GameState = 'menu';
  planet: PlanetDef = PLANETS.mossara;
  run = emptyRun();
  unlocked: PlanetId[] = ['mossara'];
  inventorySeat = 0;
  /** Seconds between the last kill and the reward screen, so loot can fly in. */
  private clearTimer = -1;

  /** `setParty` gives every device a player and a part of the screen. */
  constructor(private ctx: Ctx, private setParty: (party: readonly SeatDevice[]) => void) {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]') as PlanetId[];
      // everything up to the furthest planet, also one that joined the journey after the save
      this.unlocked = PLANET_ORDER.slice(0, 1 + Math.max(0, ...saved.map((p) => PLANET_ORDER.indexOf(p))));
    } catch { /* keep default */ }
    this.unlocked.push(...seasonalPlanets(new Date()));
    const e = ctx.events;
    const seat = (i: number | undefined) => ctx.seats.find((x) => x.index === i)?.run;
    e.on('enemy:killed', ({ by }) => { this.run.kills++; const s = seat(by); if (s) s.kills++; });
    e.on('enemy:hit', ({ amount, by }) => { this.run.damageDealt += amount; const s = seat(by); if (s) s.damageDealt += amount; });
    e.on('player:hit', ({ amount, seat: i }) => { this.run.damageTaken += amount; const s = seat(i); if (s) s.damageTaken += amount; });
    e.on('pickup', (p) => { if (p.kind === 'scrap' && !p.shared) this.run.scrapEarned += p.amount; });
    e.on('player:died', ({ seat: i }) => {
      const s = seat(i);
      if (s) s.downs++;
      if (this.state === 'playing' && !this.anyoneUp) this.setState('gameover');
    });
    // the boss is the hard part: falling on the way to the ship does not lose the next planet
    e.on('goal:start', ({ goal }) => { if (goal === 'ship') this.unlockNext(); });
    e.on('wave:cleared', () => {
      if (this.state !== 'playing' || this.clearTimer >= 0) return;
      this.run.wavesCleared++;
      this.clearTimer = 1.6;
      ctx.drops.vacuum();
    });
  }
  private get anyoneUp() { return this.ctx.seats.some((s) => s.ctx.player.alive); }

  private setState(to: GameState) {
    if (to === this.state) return;
    const from = this.state;
    this.state = to;
    this.ctx.events.emit('state', { from, to });
  }
  private save() { try { localStorage.setItem(KEY, JSON.stringify(this.unlocked.filter((p) => PLANET_ORDER.includes(p)))); } catch { /* private mode */ } }

  /** Called by the main loop only while playing. */
  update(dt: number) {
    this.run.time += dt;
    updateHelp(this.ctx, dt);
    if (this.clearTimer < 0) return;
    // the wave is over: whoever is down gets up, also after a step into lava
    reviveAll(this.ctx);
    this.clearTimer -= dt;
    if (this.clearTimer >= 0) return;
    this.clearTimer = -1;
    if (this.ctx.waves.wave < this.planet.waves) return this.setState('reward');
    this.unlockNext();
    this.setState(planetAfter(this.planet.id) ? 'planetclear' : 'victory');
  }
  private unlockNext() {
    const next = planetAfter(this.planet.id);
    if (next && !this.unlocked.includes(next)) { this.unlocked.push(next); this.save(); }
  }

  /** Clears everything on the map but keeps the build. */
  private enter(planet: PlanetId) {
    const c = this.ctx;
    this.planet = PLANETS[planet];
    this.clearTimer = -1;
    for (const s of [c.projectiles, c.enemies, c.waves, c.objectives, c.vfx]) s.reset?.();
    c.world.load(this.planet);
    c.drops.reset?.();
    this.lineUp();
    c.events.emit('planet:loaded', { planet });
  }
  /** A single player starts on the pole, a team in a small square around it. */
  private lineUp() {
    const { seats } = this.ctx, pole = new Vector3(0, this.planet.radius, 0), dir = new Vector3();
    seats.forEach(({ ctx: c }, i) => {
      // left or right, front or back, like their pictures on the screen: at the pole x is ahead and z is right
      if (seats.length > 1) pointAt(pole, dir.set(seats.length > 2 ? (i < 2 ? 1 : -1) : 0, 0, i % 2 ? 1 : -1).normalize(), 1.8, this.planet.radius, c.player.pos);
      else c.player.pos.copy(pole);
      c.rig.snap(pole);
    });
  }
  startRun(planet: PlanetId, party?: readonly SeatDevice[]) {
    const c = this.ctx;
    if (party) this.setParty(party);
    this.run = emptyRun();
    c.time = 0;
    this.enter(planet);
    // order matters: loot resets stats, player fills hp from them, weapons give the starter gun
    for (const seat of c.seats) {
      const { ctx: p, run } = seat;
      seat.away = false;
      p.loot.reset?.(); p.player.reset?.(); p.weapons.reset?.();
      Object.assign(run, { kills: 0, damageDealt: 0, damageTaken: 0, downs: 0, revives: 0 });
      this.giveStarterKit(p, PLANET_ORDER.indexOf(planet));
    }
    c.events.emit('run:start', { planet });
    this.setState('playing');
    c.waves.start(1);
  }
  /** Starting on a later planet skips earlier rewards, so hand out a part of them. */
  private giveStarterKit({ loot, weapons, player, rng }: Ctx, skippedPlanets: number) {
    if (skippedPlanets <= 0) return;
    const rarity = skippedPlanets > 1 ? 'epic' : 'rare';
    const spare = this.planet.weapons.filter((w) => !weapons.slots.some((s) => s?.def.id === w));
    weapons.give(rng.pick(spare), rarity);
    for (const slot of rng.chance(0.5) ? (['suit', 'boots'] as const) : (['helmet', 'core'] as const)) {
      loot.addGear(loot.rollGear(rarity, slot));
    }
    for (let i = 0; i < skippedPlanets * 3; i++) {
      const card = loot.rollChoices().find((c) => c.kind === 'upgrade');
      if (card) loot.applyChoice(card);
    }
    player.heal(player.stats.maxHp);
  }
  continueRun() {
    if (this.state !== 'reward') return;
    this.setState('playing');
    this.ctx.waves.start(this.ctx.waves.wave + 1);
  }
  nextPlanet() {
    if (this.state !== 'planetclear') return;
    const next = planetAfter(this.planet.id)!;
    this.enter(next);
    for (const { ctx: { player } } of this.ctx.seats) player.heal(player.stats.maxHp);
    this.setState('playing');
    this.ctx.waves.start(1);
  }
  pause() { if (this.state === 'playing') this.setState('paused'); }
  openInventory(seat = 0) {
    if (this.state !== 'playing') return;
    this.inventorySeat = seat;
    this.setState('inventory');
  }
  resume() { if (this.state === 'paused' || this.state === 'inventory') this.setState('playing'); }
  quitToMenu() {
    const c = this.ctx;
    this.clearTimer = -1;
    for (const s of [c.projectiles, c.enemies, c.waves, c.objectives, c.vfx, c.drops, ...c.seats.map((x) => x.ctx.loot)]) s.reset?.();
    this.setParty(['any']);
    // takes off the team colour
    c.player.reset?.();
    this.setState('menu');
  }
  unlockAll() { this.unlocked = [...new Set([...PLANET_ORDER, ...this.unlocked])]; this.save(); }
}

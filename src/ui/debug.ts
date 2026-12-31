import GUI from 'lil-gui';
import { PLANETS, PLANET_ORDER } from '../core/planets';
import { BOSS_IDS, ENEMY_IDS, GEAR_SLOTS, RARITIES, WEAPON_IDS, type Ctx, type EnemyId, type GameState, type GearSlot, type PlanetId, type Rarity, type WeaponId } from '../core/types';
import { h } from './dom';
import { hint } from './hints';
import { ENEMY_NAME, RARITY_NAME, SLOT_NAME } from './names';

/** Parts of core/game.ts that are private on purpose. Only the debug panel jumps around like this. */
interface GameInternals { setState(to: GameState): void; enter(planet: PlanetId): void; clearTimer: number }

const flip = <T extends string>(ids: readonly T[], name: (id: T) => string) => Object.fromEntries(ids.map((id) => [name(id), id]));
const STATES: GameState[] = ['playing', 'paused', 'inventory', 'reward', 'planetclear', 'gameover', 'victory', 'menu'];

export function createDebug(ctx: Ctx) {
  const el = h('div', 'debug');
  el.hidden = true;
  let gui: GUI | null = null, frames = 0, clock = 0;
  const readout = h('pre', 'debug-read');

  function build() {
    gui = new GUI({ container: el, title: 'Debug', width: 290 });
    gui.domElement.prepend(readout);
    const close = h('button', 'debug-close', 'Close debug panel ', hint('`', null));
    close.type = 'button';
    close.addEventListener('click', toggle);
    gui.domElement.prepend(close);
    const flow = ctx.game as unknown as GameInternals;
    const inRun = () => { if (ctx.game.state === 'menu') ctx.game.startRun(o.planet); };
    /** The game ignores deaths and wave ends outside of play. */
    const live = () => {
      inRun();
      if (ctx.game.state !== 'playing') flow.setState('playing');
    };
    const each = (fn: (c: Ctx) => void) => { for (const s of ctx.seats) fn(s.ctx); };
    const o = {
      // cheats
      killAll: () => { inRun(); ctx.enemies.killAll(); },
      heal: () => each(({ player: p }) => { p.revive(1); p.heal(p.stats.maxHp); }),
      damage: 25,
      hurt: () => {
        live();
        each(({ player, rig }) => player.takeDamage(o.damage, player.pos.clone().addScaledVector(rig.right, 5)));
      },
      // enemies
      enemy: 'grub' as EnemyId, count: 5, elite: false,
      spawn: () => { inRun(); for (let i = 0; i < o.count; i++) ctx.enemies.spawn(o.enemy, undefined, { elite: o.elite }); },
      // progress
      wave: 1,
      skipWave: () => {
        if (ctx.game.state === 'reward') return ctx.game.continueRun();
        if (ctx.game.state === 'planetclear') return ctx.game.nextPlanet();
        live();
        ctx.waves.skip();
      },
      jump: () => {
        inRun();
        flow.clearTimer = -1;
        for (const s of [ctx.projectiles, ctx.enemies, ctx.waves]) s.reset?.();
        if (ctx.game.state !== 'playing') flow.setState('playing');
        ctx.waves.start(Math.min(o.wave, ctx.world.planet.waves));
      },
      planet: 'mossara' as PlanetId,
      fresh: () => ctx.game.startRun(o.planet),
      travel: () => {
        if (ctx.game.state === 'menu') return ctx.game.startRun(o.planet);
        flow.enter(o.planet);
        if (ctx.game.state !== 'playing') flow.setState('playing');
        ctx.waves.start(1);
      },
      unlock: () => ctx.game.unlockAll(),
      state: 'reward' as GameState,
      goState: () => {
        if (o.state === 'menu') return ctx.game.quitToMenu();
        inRun();
        // through 'playing' first, so that the same state can be entered again
        if (ctx.game.state !== 'playing') flow.setState('playing');
        flow.setState(o.state);
      },
      // items
      weapon: 'scatter' as WeaponId, rarity: 'rare' as Rarity,
      giveWeapon: () => { inRun(); each((c) => c.weapons.give(o.weapon, o.rarity)); },
      upgrade: ctx.loot.upgradeDefs[0]?.id ?? '', stacks: 1,
      giveUpgrade: () => { inRun(); for (let i = 0; i < o.stacks; i++) each((c) => c.loot.giveUpgrade(o.upgrade)); },
      slot: 'any' as GearSlot | 'any', gearRarity: 'any' as Rarity | 'any',
      rollGear: () => {
        inRun();
        each(({ loot }) => loot.addGear(loot.rollGear(o.gearRarity === 'any' ? undefined : o.gearRarity, o.slot === 'any' ? undefined : o.slot)));
      },
      scrap: 100,
      addScrap: () => each(({ loot }) => { loot.scrap += o.scrap; }),
    };

    const cheats = gui.addFolder('Cheats');
    cheats.add(ctx.debug, 'godMode').name('God mode');
    cheats.add(ctx.debug, 'oneHitKill').name('One-hit kill');
    cheats.add(ctx.debug, 'freezeEnemies').name('Freeze enemies');
    cheats.add(ctx.debug, 'noSpawns').name('No spawns');
    cheats.add(ctx.debug, 'noCooldowns').name('No cooldowns');
    cheats.add(ctx.debug, 'showColliders').name('Show colliders');
    cheats.add(ctx.debug, 'timeScale', 0, 3, 0.05).name('Time scale');
    cheats.add(o, 'heal').name('Heal to full');
    cheats.add(o, 'damage', 1, 500, 1).name('Damage');
    cheats.add(o, 'hurt').name('Hurt player from the right');

    const foes = gui.addFolder('Enemies');
    foes.add(o, 'enemy', flip<EnemyId>([...ENEMY_IDS, ...BOSS_IDS], (id) => ENEMY_NAME[id])).name('Type');
    foes.add(o, 'count', 1, 60, 1).name('Count');
    foes.add(o, 'elite').name('Elite');
    foes.add(o, 'spawn').name('Spawn');
    foes.add(o, 'killAll').name('Kill all');

    const run = gui.addFolder('Run');
    run.add(o, 'skipWave').name('Skip wave');
    run.add(o, 'wave', 1, Math.max(...PLANET_ORDER.map((p) => PLANETS[p].waves)), 1).name('Wave');
    run.add(o, 'jump').name('Jump to wave');
    run.add(o, 'planet', flip(PLANET_ORDER, (id) => PLANETS[id].name)).name('Planet');
    run.add(o, 'fresh').name('Start a new run there');
    run.add(o, 'travel').name('Go there, keep the build');
    run.add(o, 'unlock').name('Unlock all planets');
    run.add(o, 'state', STATES).name('Game state');
    run.add(o, 'goState').name('Enter this state');

    const items = gui.addFolder('Items');
    items.add(o, 'weapon', flip(WEAPON_IDS, (id) => ctx.weapons.defs[id].name)).name('Weapon');
    items.add(o, 'rarity', flip(RARITIES, (r) => RARITY_NAME[r])).name('Rarity');
    items.add(o, 'giveWeapon').name('Give weapon');
    if (ctx.loot.upgradeDefs.length) {
      items.add(o, 'upgrade', Object.fromEntries(ctx.loot.upgradeDefs.map((u) => [u.name, u.id]))).name('Upgrade');
      items.add(o, 'stacks', 1, 10, 1).name('Stacks');
      items.add(o, 'giveUpgrade').name('Give upgrade');
    }
    items.add(o, 'slot', { Any: 'any', ...flip(GEAR_SLOTS, (s) => SLOT_NAME[s]) }).name('Gear slot');
    items.add(o, 'gearRarity', { Any: 'any', ...flip(RARITIES, (r) => RARITY_NAME[r]) }).name('Gear rarity');
    items.add(o, 'rollGear').name('Roll gear');
    items.add(o, 'scrap', 10, 1000, 10).name('Scrap');
    items.add(o, 'addScrap').name('Add scrap');

    const cam = gui.addFolder('Camera');
    const rig = Object.fromEntries((['height', 'back', 'lookAhead'] as const).map((k) => [k, ctx.rig[k]])) as typeof camDefaults;
    const setCam = () => each((c) => Object.assign(c.rig, rig));
    cam.add(rig, 'height', 4, 60, 0.5).onChange(setCam).name('Height');
    cam.add(rig, 'back', 0, 50, 0.5).onChange(setCam).name('Back');
    cam.add(rig, 'lookAhead', -10, 20, 0.5).onChange(setCam).name('Look ahead');
    cam.add({ reset: () => { Object.assign(rig, camDefaults); setCam(); refresh(); } }, 'reset').name('Reset camera');
    foes.close(); items.close(); cam.close();
  }
  const camDefaults = { height: ctx.rig.height, back: ctx.rig.back, lookAhead: ctx.rig.lookAhead };
  const refresh = () => { for (const c of gui?.controllersRecursive() ?? []) c.updateDisplay(); };

  /** Only a field you type in may hold the focus. Otherwise the next WASD press would go to the panel. */
  const release = () => {
    const a = document.activeElement;
    if (a instanceof HTMLElement && el.contains(a) && !(a instanceof HTMLInputElement && a.type !== 'checkbox')) a.blur();
  };
  el.addEventListener('click', release);
  el.addEventListener('change', release);
  el.addEventListener('keydown', (e) => {
    if (e.code === 'Enter' || e.code === 'Escape') (document.activeElement as HTMLElement | null)?.blur();
  }, true);

  function toggle() {
    if (!gui) build();
    el.hidden = !el.hidden;
    el.parentElement?.toggleAttribute('data-debug', !el.hidden);
    // the panel swallows keyup, so a key held while it had the focus would stick
    ctx.input.release();
    if (el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    if (!el.hidden) refresh();
  }

  return {
    el,
    toggle,
    isOpen: () => !el.hidden,
    render(dt: number) {
      if (el.hidden) return;
      frames++;
      clock += dt;
      if (clock < 0.25) return;
      const { render } = ctx.renderer.info, { pos } = ctx.player;
      readout.textContent = [
        `state   ${ctx.game.state}, wave ${ctx.waves.wave}/${ctx.waves.total}, left ${ctx.waves.remaining}`,
        `fps     ${Math.round(frames / clock)}`,
        `draw    ${render.calls} calls, ${render.triangles.toLocaleString('en-US')} tris`,
        `actors  ${ctx.enemies.list.length} enemies, ${ctx.projectiles.count} shots`,
        `player  ${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}`,
      ].join('\n');
      frames = clock = 0;
    },
  };
}

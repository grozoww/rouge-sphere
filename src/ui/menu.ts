import { Vector3 } from 'three';
import { PLANETS, PLANET_ORDER, seasonalPlanets } from '../core/planets';
import type { PlanetId } from '../core/types';
import { planetDisc, wordmark } from './art';
import { button, classSink, h, textSink, type Screen, type Shell } from './dom';
import { icon } from './icons';
import { goLandscape } from './fullscreen';
import { ENEMY_NAME } from './names';

const ORBIT = 2.65, ORBIT_TALL = 3.3, TILT = 0.42, TURN = 0.05;

export interface MenuScreen extends Screen {
  readonly planet: PlanetId;
  /** Runs in state `menu` even while settings cover the menu. */
  background(dt: number): void;
}

export function createMenu(shell: Shell, setAccent: (id: PlanetId) => void): MenuScreen {
  const { ctx } = shell;
  let selected: PlanetId = 'mossara', unlockedShown = -1, angle = 0.6;
  /** Frames left before the picked planet is built, so that the picker reacts first. */
  let loadIn = -1;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const eye = new Vector3(), side = new Vector3(), look = new Vector3();

  const tabs = [...PLANET_ORDER, ...seasonalPlanets(new Date())].map((id) => {
    const status = h('span', 'pick-status');
    const b = button(`planet-${id}`, [
      h('span', 'pick-disc', planetDisc(id), icon('lock', 'pick-lock')),
      h('span', 'pick-text', h('strong', '', PLANETS[id].name), status),
    ], () => select(id), { cls: `pick cut ${PLANETS[id].holiday ? 'holiday' : ''}` });
    b.style.setProperty('--p', PLANETS[id].color);
    return { id, b, setStatus: textSink(status) };
  });
  const tagline = h('h2', 'menu-tagline'), about = h('p', 'menu-about'), facts = h('p', 'menu-facts');
  const play = button('play', 'Play', () => {
    if (!ctx.game.unlocked.includes(selected)) return;
    if (ctx.input.mode === 'touch') void goLandscape();
    ctx.game.startRun(selected);
  }, { cls: 'primary cut big', autofocus: true });
  const coop = button('coop', 'Co-op', () => { if (ctx.game.unlocked.includes(selected)) shell.open('coop'); }, { cls: 'cut' });
  const el = h('section', 'screen menu',
    h('h1', 'menu-title', wordmark()),
    h('div', 'picks', ...tabs.map((t) => t.b)),
    h('div', 'menu-planet', tagline, about, facts),
    h('div', 'menu-actions', play, coop,
      button('settings', 'Settings', () => shell.open('settings'), { cls: 'cut' }),
      button('controls', 'Controls', () => shell.open('controls'), { cls: 'cut' })),
  );
  const setPlay = textSink(play), setLocked = classSink(el, 'is-locked');

  function select(id: PlanetId) {
    selected = id;
    if (ctx.world.planet?.id !== id) loadIn = 2;
    refresh();
  }
  function refresh() {
    const { unlocked } = ctx.game, d = PLANETS[selected], open = unlocked.includes(selected);
    unlockedShown = unlocked.length;
    setAccent(selected);
    for (const t of tabs) {
      const free = unlocked.includes(t.id), before = PLANET_ORDER[PLANET_ORDER.indexOf(t.id) - 1];
      t.b.classList.toggle('locked', !free);
      t.b.setAttribute('aria-pressed', String(t.id === selected));
      t.setStatus(PLANETS[t.id].holiday ? 'Until March 1' : free || !before ? `${PLANETS[t.id].waves} waves` : `Clear ${PLANETS[before].name}`);
    }
    tagline.textContent = d.tagline;
    about.textContent = d.description;
    facts.textContent = `Boss: ${ENEMY_NAME[d.boss]}. Enemy strength ×${d.difficulty}.`;
    setPlay(open ? 'Play' : 'Locked');
    setLocked(!open);
    play.disabled = coop.disabled = !open;
  }
  function orbit(dt: number) {
    angle += dt * (calm.matches ? TURN * 0.2 : TURN);
    const R = ctx.world.radius, cam = ctx.camera, tall = cam.aspect < 1, d = R * (tall ? ORBIT_TALL : ORBIT);
    eye.set(Math.sin(angle) * Math.cos(TILT), Math.sin(TILT), Math.cos(angle) * Math.cos(TILT)).multiplyScalar(d);
    side.set(Math.cos(angle), 0, -Math.sin(angle));
    cam.position.copy(eye);
    cam.up.set(0, 1, 0);
    // looking past the left edge moves the planet to the right half, next to the text;
    // on a tall screen it goes up, between the title and the buttons
    if (tall) look.set(0, -R * 0.35, 0); else look.copy(side).multiplyScalar(-R * 0.36 * cam.aspect);
    cam.lookAt(look);
  }

  return {
    el,
    get planet() { return selected; },
    enter() { select(ctx.game.unlocked.includes(ctx.game.planet.id) ? ctx.game.planet.id : 'mossara'); },
    show: refresh,
    update() { if (ctx.game.unlocked.length !== unlockedShown) refresh(); },
    background(dt: number) {
      if (loadIn > 0 && --loadIn === 0) {
        ctx.world.load(PLANETS[selected]);
        // the suit stays on the ground of the new, bigger or smaller planet
        ctx.player.pos.setLength(PLANETS[selected].radius);
        // ...with a gun from there
        ctx.weapons.reset?.();
      }
      orbit(dt);
    },
  };
}

import './ui.css';
import { PAD, type InputMode, type PlayerInput } from '../core/input';
import { PLANETS } from '../core/planets';
import type { Ctx, GameState, PlanetId, UiSystem } from '../core/types';
import { lang } from '../i18n';
import { createControls } from './controls';
import { createDebug } from './debug';
import { Tooltip, attrSink, h, retranslate, type Screen, type ScreenId, type Shell } from './dom';
import { createHud } from './hud';
import { createInventory } from './inventory';
import { createLobby } from './lobby';
import { createMenu } from './menu';
import { canFullscreen, isFullscreen, setFullscreen, watchFullscreen } from './fullscreen';
import { ensureFocus, moveFocus } from './focus';
import { PadMenu } from './pad';
import { createPause } from './pause';
import { createResults } from './results';
import { createReward } from './reward';
import { createSettings } from './settings';

const BASE: Record<GameState, ScreenId | null> = {
  menu: 'menu', playing: null, paused: 'pause', inventory: 'inventory',
  reward: 'reward', planetclear: 'results', gameover: 'results', victory: 'results',
};

export function createUi(ctx: Ctx): UiSystem {
  const root = document.querySelector<HTMLElement>('#ui')!;
  const layer = h('div', 'screens'), tip = new Tooltip(ctx), page = document.documentElement;
  /** Screens opened on top of the one that belongs to the state. */
  let stack: ScreenId[] = [];
  let shown: ScreenId | null = null;
  /** Keys wait here and are handled in render(), after the game step, so one press never does two things. */
  const pressed: string[] = [];
  const pad = new PadMenu(), small = matchMedia('(max-width: 640px), (max-height: 500px)');
  let mode: InputMode | null = null;
  const setPointer = attrSink(page, 'data-pointer'), setCompact = attrSink(page, 'data-compact');

  const setAccent = (id: PlanetId) => page.style.setProperty('--accent', PLANETS[id].color);
  const shell: Shell = {
    ctx, tip,
    open(id) { stack.push(id); sync(); },
    back() {
      if (stack.length) { stack.pop(); sync(); } else ctx.game.resume();
    },
    toggleDebug: () => debug.toggle(),
    owner: ctx.seats[0]!,
  };
  const menu = createMenu(shell, setAccent);
  const reward = createReward(shell), settings = createSettings(shell);
  const screens: Record<ScreenId, Screen> = {
    menu, coop: createLobby(shell, () => menu.planet), settings, controls: createControls(shell), pause: createPause(shell),
    inventory: createInventory(shell), reward, results: createResults(shell),
  };
  const hud = createHud(ctx), debug = createDebug(ctx);
  for (const s of Object.values(screens)) { s.el.hidden = true; layer.append(s.el); }
  root.replaceChildren(hud.el, layer, tip.el, debug.el);

  function hideTop() {
    if (!shown) return;
    screens[shown].el.hidden = true;
    screens[shown].hide?.();
    shown = null;
  }
  function sync() {
    const id = stack.at(-1) ?? BASE[ctx.game.state];
    if (id === shown) return;
    hideTop();
    if (!id) return;
    shown = id;
    pad.screenChanged();
    screens[id].el.hidden = false;
    screens[id].show?.();
    screens[id].el.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }
  function onState() {
    stack = [];
    hideTop();
    tip.hide();
    const { state } = ctx.game, id = BASE[state];
    if (state === 'inventory') shell.owner = ctx.seats[ctx.game.inventorySeat] ?? ctx.seats[0]!;
    root.dataset.state = state;
    ctx.renderer.domElement.style.cursor = state === 'playing' ? 'none' : '';
    if (id) screens[id].enter?.();
    // a button that keeps the focus would swallow Space and Enter in the fight
    else (document.activeElement as HTMLElement | null)?.blur();
    sync();
  }

  function handleKey(code: string) {
    if (code === 'Backquote') return debug.toggle();
    const { state } = ctx.game;
    if (state === 'playing') {
      if (code === 'Escape') ctx.game.pause();
      else if (code === 'Tab') ctx.game.openInventory(ctx.seats.find((s) => s.ctx.input.mode !== 'gamepad')?.index);
      return;
    }
    if (!shown) return;
    const screen = screens[shown];
    if (screen.key?.(code)) return;
    if (code === 'Escape' || code === 'PadB') {
      if (stack.length || state === 'paused' || state === 'inventory') shell.back();
      else if (state === 'reward' && code === 'Escape') shell.open('pause');
    } else if (code === 'Tab' && state === 'reward' && shown === 'reward') shell.open('inventory');
    else if (code.startsWith('Arrow') || code === 'Tab' || code === 'ShiftTab') {
      const before = document.activeElement;
      moveFocus(screen.el, code);
      if (document.activeElement !== before) ctx.audio.play('ui_hover');
    }
    else if (code === 'Enter' || code === 'Space') {
      const el = document.activeElement;
      if (el instanceof HTMLButtonElement && screen.el.contains(el)) el.click();
    }
  }
  /** Whose gamepads move the menu: the owner of an inventory, otherwise everybody. */
  function menuPads(): PlayerInput[] {
    if (ctx.seats.length === 1) return [ctx.input];
    return shown === 'inventory' ? [shell.owner.ctx.input] : ctx.seats.map((s) => s.ctx.input);
  }
  /** One press does one thing, so this stops at the first button. */
  function handlePad(dt: number) {
    const { game } = ctx, pads = menuPads(), down = (...b: (typeof PAD)[keyof typeof PAD][]) => pads.some((p) => b.some((x) => p.padPressed(x)));
    if (game.state === 'playing') {
      if (down(PAD.MENU)) return game.pause();
      const asks = ctx.seats.find(({ ctx: { input } }) => input.padPressed(PAD.VIEW) || input.padPressed(PAD.Y));
      if (asks) game.openInventory(asks.index);
      return;
    }
    if (!shown || screens[shown].ownPads) return;
    if (shown === 'reward' && reward.split) { if (down(PAD.MENU)) shell.open('pause'); return; }
    if (shown === 'inventory' && shell.owner.lost) {
      // the owner cannot close it, so anybody may
      if (ctx.seats.some((s) => [PAD.B, PAD.MENU, PAD.VIEW, PAD.Y].some((b) => s.ctx.input.padPressed(b)))) shell.back();
      return;
    }
    if (debug.isOpen() && down(PAD.B)) return debug.toggle();
    ensureFocus(screens[shown].el);
    if (down(PAD.A)) return handleKey('Enter');
    if (down(PAD.B)) return handleKey('PadB');
    if (down(PAD.X)) return handleKey('PadX');
    if (down(PAD.VIEW, PAD.Y)) return shown === 'reward' || shown === 'inventory' ? handleKey('Tab') : undefined;
    if (down(PAD.MENU)) return game.state === 'paused' ? game.resume() : handleKey('Escape');
    const dir = pad.direction(pads.find((p) => p.padStick.lengthSq() > 0.1 || p.padHeld(PAD.UP) || p.padHeld(PAD.DOWN) || p.padHeld(PAD.LEFT) || p.padHeld(PAD.RIGHT)) ?? pads[0]!, dt);
    if (dir) handleKey(dir);
  }
  /** The device that the hints of the visible menu are for. */
  function menuMode(): InputMode {
    if (ctx.seats.length > 1 && shown === 'inventory') return shell.owner.ctx.input.mode;
    return ctx.seats.length > 1 && ctx.input.mode === 'touch' ? 'mouse' : ctx.input.mode;
  }
  function applyMode() {
    mode = menuMode();
    page.dataset.input = mode;
    tip.hide();
  }
  addEventListener('keydown', (e) => {
    const inDebug = e.target instanceof Node && debug.el.contains(e.target);
    if (inDebug && e.code !== 'Backquote') return;
    if (e.repeat && !e.code.startsWith('Arrow')) { if (e.code === 'Enter' || e.code === 'Space') e.preventDefault(); return; }
    const inMenu = ctx.game.state !== 'playing', slider = e.target instanceof HTMLInputElement && e.code.match(/^Arrow(Left|Right)$/);
    if (slider) return;
    // here and not in handleKey: the browser wants the call inside the key press
    if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { if (canFullscreen()) void setFullscreen(!isFullscreen()); return; }
    if (e.code === 'Tab' || e.code === 'Backquote' || (inMenu && (e.code.startsWith('Arrow') || e.code === 'Enter' || e.code === 'Space'))) e.preventDefault();
    pressed.push(e.code === 'Tab' && e.shiftKey ? 'ShiftTab' : e.code);
  }, true);

  // the browser clicks a focused button on Space keyup by itself, which would be a second click
  addEventListener('keyup', (e) => {
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement && layer.contains(e.target)) e.preventDefault();
  }, true);

  // one listener for every button sound
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button[data-act]');
    if (b && b.dataset.sfx !== 'none') ctx.audio.play((b.dataset.sfx as 'ui_pick' | 'equip' | undefined) ?? 'ui_click');
  });
  let hovered: Element | null = null;
  root.addEventListener('pointerover', (e) => {
    const b = (e.target as Element).closest('button[data-act]:not(:disabled)');
    if (b && b !== hovered && e.pointerType === 'mouse') ctx.audio.play('ui_hover');
    hovered = b;
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.game.pause(); });

  watchFullscreen(() => settings.sync(), () => ctx.game.pause());

  page.lang = lang;
  ctx.events.on('settings', () => {
    if (page.lang === lang) return;
    page.lang = lang;
    retranslate(root);
  });
  ctx.events.on('state', onState);
  ctx.events.on('planet:loaded', (e) => setAccent(e.planet));
  setAccent(ctx.game.planet.id);
  onState();

  return {
    render(dt) {
      if (menuMode() !== mode) applyMode();
      // the bottom corners belong to the thumbs, so the plates move to the top; the parts of a split screen shrink instead
      setCompact(ctx.seats.length === 1 && (mode === 'touch' || small.matches));
      // one player on the mouse, one on a gamepad: the pointer stays
      setPointer(ctx.seats.length > 1 && ctx.seats.some((s) => s.ctx.input.mode === 'mouse'));
      for (const code of pressed.splice(0)) handleKey(code);
      if (mode === 'gamepad' || ctx.seats.length > 1) handlePad(dt);
      const { state } = ctx.game;
      if (state === 'menu') menu.background(dt);
      else hud.render(dt, state === 'playing');
      if (shown) screens[shown].update?.(dt);
      debug.render(dt);
    },
  };
}

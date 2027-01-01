/** On-screen controls for phones. The sticks are only drawn here, core/input.ts reads the fingers. */
import { STICK_RADIUS, type TouchStick } from '../core/input';
import type { Ctx } from '../core/types';
import { t } from '../i18n';
import { classSink, fillSink, h, named, svg } from './dom';
import { icon, type IconId } from './icons';

/** Acts on touch-down, also while other fingers are on the sticks: a second finger never makes a click. */
export function onTouchDown(el: HTMLElement, act: () => void) {
  el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') act(); });
  // no late click: it would land on the screen that this button has just opened
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
}

const octagon = (cls: string) => svg(`<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="M31 3h38l28 28v38L69 97H31L3 69V31z"/></svg>`);

function stickView(stick: TouchStick, side: 'left' | 'right', glyph: IconId) {
  const knob = h('div', 'stick-knob', octagon('stick-shape'), icon(glyph)), el = h('div', `stick stick-${side}`, octagon('stick-shape stick-base'), knob);
  const setActive = classSink(el, 'on');
  let still = true;
  return { el, sync() {
    setActive(stick.active);
    if (!stick.active) {
      if (!still) { el.style.transform = knob.style.transform = ''; still = true; }
      return;
    }
    still = false;
    let dx = stick.x - stick.originX, dy = stick.y - stick.originY;
    const over = Math.hypot(dx, dy) / STICK_RADIUS;
    if (over > 1) { dx /= over; dy /= over; }
    el.style.transform = `translate(${stick.originX.toFixed(1)}px,${stick.originY.toFixed(1)}px)`;
    knob.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
  } };
}

export function createTouchControls(ctx: Ctx) {
  const { input } = ctx;
  const press = (act: string, label: () => string, cls: string, glyph: IconId, fn: () => void, ...kids: Node[]) => {
    const b = h('button', `touch-btn cut ${cls}`, ...kids, icon(glyph));
    b.type = 'button';
    b.dataset.act = act;
    b.tabIndex = -1;
    named(b, label);
    onTouchDown(b, fn);
    return b;
  };
  const cool = h('i', 'dash-fill'), setCool = fillSink(cool, 'Y');
  const dash = press('touch-dash', () => t.ui.dash, 'touch-dash', 'dash', () => input.press('Space'), cool), setReady = classSink(dash, 'ready');
  const left = stickView(input.touchMove, 'left', 'move'), right = stickView(input.touchAim, 'right', 'crit');
  const el = h('div', 'touch-controls', left.el, right.el, dash, h('div', 'touch-top',
    press('touch-inventory', () => t.ui.inventory, '', 'suit', () => { ctx.audio.play('ui_click'); ctx.game.openInventory(); }),
    press('touch-pause', () => t.ui.pause, '', 'pause', () => { ctx.audio.play('ui_click'); ctx.game.pause(); })));
  return { el, sync() {
    left.sync();
    right.sync();
    setCool(1 - ctx.player.dashCooldownFrac);
    setReady(ctx.player.dashCooldownFrac <= 0);
  } };
}

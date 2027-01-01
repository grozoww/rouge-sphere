import type { InputMode } from '../core/input';
import { t } from '../i18n';
import { button, h, type Screen, type Shell } from './dom';
import { keycap, padGlyph, type Glyph } from './hints';
import { icon, type IconId } from './icons';

const withIcon = (id: IconId, label: string) => h('span', 'mouse-key', icon(id), label);
const pads = (...ids: Glyph[]) => ids.map(padGlyph);

const SETS: Record<InputMode, { title: () => string; note: () => string; rows: () => [string, HTMLElement[]][] }> = {
  mouse: { title: () => t.controls.mouse, note: () => t.controls.mouseNote, rows: () => [
    [t.controls.move, [h('span', 'wasd', keycap('W'), keycap('A'), keycap('S'), keycap('D'))]],
    [t.controls.aim, [withIcon('mouse', t.controls.mouseMove)]],
    [t.controls.fire, [withIcon('mouse', t.controls.holdLeft)]],
    [t.controls.dash, [keycap('Space')]],
    [t.controls.switchGun, [keycap('1'), keycap('2'), keycap('3'), withIcon('mouse', t.controls.wheel)]],
    [t.controls.reload, [keycap('R')]],
    [t.controls.gear, [keycap('Tab')]],
    [t.ui.pause, [keycap('Esc')]],
    [t.ui.fullscreen, [keycap('F')]],
    [t.controls.debug, [keycap('`')]],
  ] },
  gamepad: { title: () => t.controls.gamepad, note: () => t.controls.gamepadNote, rows: () => [
    [t.controls.move, pads('L')],
    [t.controls.aim, pads('R')],
    [t.controls.fire, pads('RT')],
    [t.controls.dash, pads('A', 'LT')],
    [t.controls.nextGun, pads('LB', 'RB', 'LEFT', 'RIGHT')],
    [t.controls.reload, pads('X')],
    [t.controls.gear, pads('Y', 'VIEW')],
    [t.ui.pause, pads('MENU')],
    [t.controls.menus, pads('A', 'B')],
    [t.controls.reroll, pads('X')],
  ] },
  touch: { title: () => t.controls.touch, note: () => t.controls.touchNote, rows: () => [
    [t.controls.move, [withIcon('move', t.controls.leftThumb)]],
    [t.controls.aimFire, [withIcon('crit', t.controls.rightThumb)]],
    [t.controls.nearest, [withIcon('thumb', t.controls.thumbOff)]],
    [t.controls.dash, [withIcon('dash', t.controls.bigButton)]],
    [t.controls.switchGun, [withIcon('thumb', t.controls.tapGun)]],
    [t.controls.reload, [withIcon('thumb', t.controls.tapAgain)]],
    [t.controls.gear, [withIcon('suit', t.controls.topRight)]],
    [t.ui.pause, [withIcon('pause', t.controls.topRight)]],
  ] },
};

export function createControls(shell: Shell): Screen {
  const { ctx } = shell;
  const list = h('dl', 'panel-body ctl-body'), note = h('p', 'foot-note');
  const tabs = (Object.keys(SETS) as InputMode[]).map((id) => ({ id, b: button(`controls-${id}`, SETS[id].title, () => pick(id), { cls: 'segment' }) }));
  function pick(id: InputMode) {
    for (const t of tabs) t.b.setAttribute('aria-pressed', String(t.id === id));
    list.replaceChildren(...SETS[id].rows().map(([text, keys]) => h('div', 'ctl-row', h('dt', 'ctl-keys', ...keys), h('dd', '', text))));
    list.scrollTop = 0;
    note.textContent = SETS[id].note();
  }
  const el = h('section', 'screen centered', h('div', 'panel cut controls',
    h('header', 'panel-head', h('h1', '', () => t.ui.controls)),
    h('div', 'segments ctl-tabs', ...tabs.map((t) => t.b)),
    list,
    h('footer', 'panel-foot', note, button('back', () => t.ui.done, () => shell.back(), { cls: 'primary cut', key: 'Esc', autofocus: true })),
  ));
  return { el, show: () => pick(ctx.input.mode) };
}

import type { InputMode } from '../core/input';
import { button, h, type Screen, type Shell } from './dom';
import { keycap, padGlyph, type Glyph } from './hints';
import { icon, type IconId } from './icons';

const named = (id: IconId, label: string) => h('span', 'mouse-key', icon(id), label);
const pads = (...ids: Glyph[]) => ids.map(padGlyph);

const SETS: Record<InputMode, { title: string; note: string; rows: () => [string, HTMLElement[]][] }> = {
  mouse: { title: 'Keyboard', note: 'Menus also work with arrow keys and Enter.', rows: () => [
    ['Move', [h('span', 'wasd', keycap('W'), keycap('A'), keycap('S'), keycap('D'))]],
    ['Aim', [named('mouse', 'Move')]],
    ['Fire', [named('mouse', 'Hold left')]],
    ['Dash through danger', [keycap('Space')]],
    ['Switch weapon', [keycap('1'), keycap('2'), keycap('3'), named('mouse', 'Wheel')]],
    ['Gear and stats', [keycap('Tab')]],
    ['Pause', [keycap('Esc')]],
    ['Fullscreen', [keycap('F')]],
    ['Debug panel', [keycap('`')]],
  ] },
  gamepad: { title: 'Gamepad', note: 'Any Xbox style pad. Press a button to wake it up.', rows: () => [
    ['Move', pads('L')],
    ['Aim', pads('R')],
    ['Fire', pads('RT')],
    ['Dash through danger', pads('A', 'LT')],
    ['Next or previous weapon', pads('LB', 'RB')],
    ['Pick a weapon', pads('LEFT', 'UP', 'RIGHT')],
    ['Gear and stats', pads('Y', 'VIEW')],
    ['Pause', pads('MENU')],
    ['Select and back in menus', pads('A', 'B')],
    ['Reroll cards, scrap gear', pads('X')],
  ] },
  touch: { title: 'Touch', note: 'The sticks appear where your thumbs land.', rows: () => [
    ['Move', [named('move', 'Left thumb')]],
    ['Aim and fire', [named('crit', 'Right thumb')]],
    ['Aim at the nearest enemy', [named('thumb', 'Right thumb off')]],
    ['Dash through danger', [named('dash', 'Big button')]],
    ['Switch weapon', [named('thumb', 'Tap a weapon')]],
    ['Gear and stats', [named('suit', 'Top right')]],
    ['Pause', [named('pause', 'Top right')]],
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
    note.textContent = SETS[id].note;
  }
  const el = h('section', 'screen centered', h('div', 'panel cut controls',
    h('header', 'panel-head', h('h1', '', 'Controls')),
    h('div', 'segments ctl-tabs', ...tabs.map((t) => t.b)),
    list,
    h('footer', 'panel-foot', note, button('back', 'Done', () => shell.back(), { cls: 'primary cut', key: 'Esc', autofocus: true })),
  ));
  return { el, show: () => pick(ctx.input.mode) };
}

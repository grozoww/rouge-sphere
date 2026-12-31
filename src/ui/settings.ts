import type { Settings } from '../core/settings';
import { button, h, type Screen, type Shell } from './dom';
import { canFullscreen, isFullscreen, setFullscreen } from './fullscreen';

type KeysOf<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];
type Row =
  | { kind: 'slider'; key: KeysOf<number>; label: string; hint?: string; min: number; max: number; step: number }
  | { kind: 'toggle'; key: KeysOf<boolean>; label: string; hint?: string }
  | { kind: 'choice'; key: 'quality'; label: string; hint?: string; options: Settings['quality'][] };

const GROUPS: { title: string; rows: Row[] }[] = [
  { title: 'Sound', rows: [
    { kind: 'slider', key: 'master', label: 'Master volume', min: 0, max: 1, step: 0.05 },
    { kind: 'slider', key: 'sfx', label: 'Effects', min: 0, max: 1, step: 0.05 },
    { kind: 'slider', key: 'music', label: 'Music', min: 0, max: 1, step: 0.05 },
  ] },
  { title: 'Combat', rows: [
    { kind: 'toggle', key: 'autoFire', label: 'Auto fire', hint: 'Shoots without holding the button' },
    { kind: 'toggle', key: 'autoAim', label: 'Auto aim', hint: 'Aims at the nearest enemy, not the mouse' },
    { kind: 'toggle', key: 'damageNumbers', label: 'Damage numbers' },
    { kind: 'toggle', key: 'vibration', label: 'Vibration', hint: 'Gamepad rumble and phone buzz' },
  ] },
  { title: 'Picture', rows: [
    { kind: 'choice', key: 'quality', label: 'Quality', hint: 'Lower it if the game stutters', options: ['low', 'medium', 'high'] },
    { kind: 'slider', key: 'cameraZoom', label: 'Camera distance', min: 0.7, max: 1.4, step: 0.05 },
    { kind: 'slider', key: 'screenShake', label: 'Screen shake', min: 0, max: 1.5, step: 0.05 },
    { kind: 'toggle', key: 'showFps', label: 'FPS counter' },
  ] },
];

export function createSettings(shell: Shell): Screen & { sync(): void } {
  const { ctx } = shell, store = ctx.settings;
  const syncs: (() => void)[] = [];
  const sync = () => { for (const s of syncs) s(); };

  function toggle(id: string, label: string, get: () => boolean, flip: () => void): HTMLElement {
    const word = h('span', 'toggle-word');
    const b = button(id, [h('span', 'toggle-track', h('span', 'toggle-knob')), word], flip, { cls: 'toggle' });
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-label', label);
    syncs.push(() => {
      b.setAttribute('aria-checked', String(get()));
      word.textContent = get() ? 'On' : 'Off';
    });
    return h('div', 'set-control', b);
  }
  function control(row: Row): HTMLElement {
    const id = `set-${row.key}`;
    if (row.kind === 'slider') {
      const input = h('input', 'slider'), out = h('output', 'set-value');
      Object.assign(input, { type: 'range', min: String(row.min), max: String(row.max), step: String(row.step), id });
      input.addEventListener('input', () => store.set(row.key, Number(input.value)));
      input.addEventListener('change', () => ctx.audio.play('ui_click'));
      syncs.push(() => {
        const v = store.values[row.key];
        input.value = String(v);
        input.style.setProperty('--at', `${((v - row.min) / (row.max - row.min)) * 100}%`);
        out.textContent = `${Math.round(v * 100)}%`;
      });
      return h('div', 'set-control', input, out);
    }
    if (row.kind === 'toggle') {
      return toggle(id, row.label, () => store.values[row.key], () => store.set(row.key, !store.values[row.key]));
    }
    const buttons = row.options.map((o) => {
      const b = button(`${id}-${o}`, o[0]!.toUpperCase() + o.slice(1), () => store.set(row.key, o), { cls: 'segment' });
      syncs.push(() => b.setAttribute('aria-pressed', String(store.values[row.key] === o)));
      return b;
    });
    return h('div', 'set-control segments', ...buttons);
  }
  const line = (row: Row) => {
    const label = h('label', 'set-label', h('span', '', row.label), row.hint && h('small', '', row.hint));
    if (row.kind === 'slider') label.htmlFor = `set-${row.key}`;
    return h('div', 'set-row', label, control(row));
  };
  /** Not a saved setting: a browser never starts a page in fullscreen. */
  function fullscreenLine() {
    const HINT = 'F turns it on and off at any time', hint = h('small', '', HINT);
    const flip = async () => { hint.textContent = (await setFullscreen(!isFullscreen())) ? HINT : 'The browser wants a click or the F key for this'; };
    syncs.push(() => { hint.textContent = HINT; });
    return h('div', 'set-row', h('label', 'set-label', h('span', '', 'Fullscreen'), hint), toggle('set-fullscreen', 'Fullscreen', isFullscreen, () => void flip()));
  }
  const resetBtn = button('settings-reset', 'Reset to defaults', () => store.reset(), { cls: 'cut' });

  const groups = GROUPS.map((g) => h('section', 'set-group', h('h2', 'panel-sub', g.title), ...g.rows.map(line)));
  if (canFullscreen()) groups[2]!.querySelector('h2')!.after(fullscreenLine());
  const list = h('div', 'panel-body set-body', h('div', 'set-col', groups[0], groups[1]), h('div', 'set-col', groups[2]));
  // left and right change values here, so up and down walk through both columns
  list.dataset.nav = 'list';
  const el = h('section', 'screen centered', h('div', 'panel cut settings',
    h('header', 'panel-head', h('h1', '', 'Settings')),
    list,
    h('footer', 'panel-foot', resetBtn, button('back', 'Done', () => shell.back(), { cls: 'primary cut', key: 'Esc' })),
  ));
  list.querySelector('input')!.dataset.autofocus = '';
  ctx.events.on('settings', sync);
  sync();
  return { el, show: sync, sync };
}

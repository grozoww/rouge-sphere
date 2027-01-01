import type { Settings } from '../core/settings';
import { LANGS, LANG_NAME, t } from '../i18n';
import { button, h, named, type Screen, type Shell } from './dom';
import { icon } from './icons';
import { canFullscreen, isFullscreen, setFullscreen } from './fullscreen';

type KeysOf<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];
type Row =
  | { kind: 'slider'; key: KeysOf<number>; label: () => string; hint?: () => string; min: number; max: number; step: number }
  | { kind: 'toggle'; key: KeysOf<boolean>; label: () => string; hint?: () => string }
  | { kind: 'choice'; key: 'quality'; label: () => string; hint?: () => string; options: Settings['quality'][] };

const GROUPS: { title: () => string; rows: Row[] }[] = [
  { title: () => t.settings.sound, rows: [
    { kind: 'slider', key: 'master', label: () => t.settings.master, min: 0, max: 1, step: 0.05 },
    { kind: 'slider', key: 'sfx', label: () => t.settings.sfx, min: 0, max: 1, step: 0.05 },
    { kind: 'slider', key: 'music', label: () => t.settings.music, min: 0, max: 1, step: 0.05 },
  ] },
  { title: () => t.settings.combat, rows: [
    { kind: 'toggle', key: 'autoFire', label: () => t.settings.autoFire, hint: () => t.settings.autoFireHint },
    { kind: 'toggle', key: 'autoAim', label: () => t.settings.autoAim, hint: () => t.settings.autoAimHint },
    { kind: 'toggle', key: 'damageNumbers', label: () => t.settings.damageNumbers },
    { kind: 'toggle', key: 'vibration', label: () => t.settings.vibration, hint: () => t.settings.vibrationHint },
  ] },
  { title: () => t.settings.picture, rows: [
    { kind: 'choice', key: 'quality', label: () => t.settings.quality, hint: () => t.settings.qualityHint, options: ['low', 'medium', 'high'] },
    { kind: 'slider', key: 'cameraZoom', label: () => t.settings.cameraZoom, min: 0.7, max: 1.4, step: 0.05 },
    { kind: 'slider', key: 'screenShake', label: () => t.settings.screenShake, min: 0, max: 1.5, step: 0.05 },
    { kind: 'toggle', key: 'showFps', label: () => t.settings.showFps },
  ] },
];

export function createSettings(shell: Shell): Screen & { sync(): void } {
  const { ctx } = shell, store = ctx.settings;
  const syncs: (() => void)[] = [];
  const sync = () => { for (const s of syncs) s(); };

  function toggle(id: string, label: () => string, get: () => boolean, flip: () => void): HTMLElement {
    const word = h('span', 'toggle-word');
    const b = button(id, [h('span', 'toggle-track', h('span', 'toggle-knob')), word], flip, { cls: 'toggle' });
    b.setAttribute('role', 'switch');
    named(b, label);
    syncs.push(() => {
      b.setAttribute('aria-checked', String(get()));
      word.textContent = get() ? t.ui.on : t.ui.off;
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
      const b = button(`${id}-${o}`, () => t.settings[o], () => store.set(row.key, o), { cls: 'segment' });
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
    const hint = h('small');
    const flip = async () => { hint.textContent = (await setFullscreen(!isFullscreen())) ? t.settings.fullscreenHint : t.settings.fullscreenRefused; };
    syncs.push(() => { hint.textContent = t.settings.fullscreenHint; });
    return h('div', 'set-row', h('label', 'set-label', h('span', '', () => t.ui.fullscreen), hint), toggle('set-fullscreen', () => t.ui.fullscreen, isFullscreen, () => void flip()));
  }
  const languages = LANGS.map((id) => {
    const b = button(`set-language-${id}`, LANG_NAME[id], () => store.set('language', id), { cls: 'segment' });
    b.lang = id;
    syncs.push(() => b.setAttribute('aria-pressed', String(store.values.language === id)));
    return b;
  });
  const resetBtn = button('settings-reset', () => t.settings.reset, () => store.reset(), { cls: 'cut' });

  const language = h('section', 'set-group', h('h2', 'panel-sub', icon('globe'), () => t.settings.language), h('div', 'set-languages segments', ...languages));
  const groups = GROUPS.map((g) => h('section', 'set-group', h('h2', 'panel-sub', g.title), ...g.rows.map(line)));
  if (canFullscreen()) groups[2]!.querySelector('h2')!.after(fullscreenLine());
  const list = h('div', 'panel-body set-body', h('div', 'set-col', groups[0], groups[1]), h('div', 'set-col', language, groups[2]));
  // left and right change values here, so up and down walk through both columns
  list.dataset.nav = 'list';
  const el = h('section', 'screen centered', h('div', 'panel cut settings',
    h('header', 'panel-head', h('h1', '', () => t.ui.settings)),
    list,
    h('footer', 'panel-foot', resetBtn, button('back', () => t.ui.done, () => shell.back(), { cls: 'primary cut', key: 'Esc' })),
  ));
  list.querySelector('input')!.dataset.autofocus = '';
  ctx.events.on('settings', sync);
  sync();
  return { el, show: sync, sync };
}

/** Button hints. Every hint holds the key and the pad glyph; CSS shows the one for the device in use ([data-input] on <html>). */
import type { InputMode } from '../core/input';
import { h, svg } from './dom';

export type Glyph = 'A' | 'B' | 'X' | 'Y' | 'LB' | 'RB' | 'LT' | 'RT' | 'L' | 'R' | 'LEFT' | 'UP' | 'RIGHT' | 'MENU' | 'VIEW';

/** What the pad uses instead of a key. */
const PAD_FOR: Record<string, Glyph> = { Esc: 'B', Tab: 'Y', R: 'X', Space: 'A', 1: 'LEFT', 2: 'UP', 3: 'RIGHT' };

const DRAWN: Partial<Record<Glyph, string>> = {
  MENU: '<path d="M7 8h10v2H7zM7 11.500h10v2H7zM7 15h10v2H7z"/>',
  VIEW: '<path fill-rule="evenodd" d="M6 7h8v3h4v7h-8v-3H6zM8 9v3h2v-2h2V9z"/>',
};
const ARM = { LEFT: 'M4 9.500h5.500v5H4z', UP: 'M9.500 4h5v5.500h-5z', RIGHT: 'M14.500 9.500H20v5h-5.500z' };
const CROSS = 'M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500z';

export function padGlyph(id: Glyph): HTMLElement {
  const el = h('span', `pad pad-${id.toLowerCase()}`);
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', id);
  const arm = ARM[id as keyof typeof ARM];
  if (arm) el.append(svg(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CROSS}" fill="currentColor" opacity=".35"/><path d="${arm}" fill="currentColor"/></svg>`));
  else if (DRAWN[id]) el.append(svg(`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${DRAWN[id]}</svg>`));
  else el.textContent = id;
  return el;
}
export const keycap = (label: string) => h('kbd', 'key', label);

/** `pad`: null = no hint for the pad, because the focus does the job. */
export function hint(key: string, pad: Glyph | null = PAD_FOR[key] ?? null): HTMLElement {
  return h('span', 'prompt', keycap(key), pad && padGlyph(pad));
}
/** One sentence per device; only the matching one is visible. */
export function modeText(text: Partial<Record<InputMode, string>>): HTMLElement {
  return h('span', '', ...(Object.entries(text) as [InputMode, string][]).map(([mode, t]) => h('span', `for-${mode}`, t)));
}

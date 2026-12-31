/** Focus for keyboard and gamepad: arrows move to the nearest control in that direction, Tab goes in order. */
const SELECTOR = 'button:not(:disabled):not([tabindex="-1"]), input:not(:disabled), [tabindex="0"]';

export interface Box { left: number; right: number; top: number; bottom: number }

/** Index of the best box in the given direction, or -1. Distance along the way counts less than being off to the side. */
export function nearestBox(from: Box, boxes: readonly Box[], dx: number, dy: number): number {
  const fx = (from.left + from.right) / 2, fy = (from.top + from.bottom) / 2;
  let best = -1, bestScore = Infinity;
  boxes.forEach((b, i) => {
    // the distance is measured between edges, the side offset only counts when the boxes do not overlap on that axis
    const ahead = dx ? (dx > 0 ? b.left - from.right : from.left - b.right) : (dy > 0 ? b.top - from.bottom : from.top - b.bottom);
    if (ahead < -2) return;
    const overlap = dx ? Math.min(from.bottom, b.bottom) - Math.max(from.top, b.top) : Math.min(from.right, b.right) - Math.max(from.left, b.left);
    const cx = (b.left + b.right) / 2, cy = (b.top + b.bottom) / 2;
    const score = ahead + (overlap > 0 ? 0 : -overlap * 3) + Math.abs(dx ? cy - fy : cx - fx) * 0.15;
    if (score < bestScore) { bestScore = score; best = i; }
  });
  return best;
}

export const controls = (scope: HTMLElement) => [...scope.querySelectorAll<HTMLElement>(SELECTOR)].filter((el) => el.offsetParent !== null);

function focus(el: HTMLElement) {
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
export const hasFocus = (scope: HTMLElement) => scope.contains(document.activeElement) && (document.activeElement as HTMLElement).offsetParent !== null;

const DELTA: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
/** The control next to `from` in the direction of an arrow code. For players who share a screen: the browser has only one focus. */
export function neighbour(scope: HTMLElement, from: HTMLElement, code: string): HTMLElement | null {
  const [dx, dy] = DELTA[code] ?? [0, 0], rest = controls(scope).filter((el) => el !== from);
  return rest[nearestBox(from.getBoundingClientRect(), rest.map((el) => el.getBoundingClientRect()), dx, dy)] ?? null;
}

/** Puts the focus on the main control of the screen if it is nowhere on it. */
export function ensureFocus(scope: HTMLElement) {
  if (hasFocus(scope)) return;
  const all = controls(scope), first = all.find((el) => 'autofocus' in el.dataset) ?? all[0];
  if (first) focus(first);
}

/** Left / right on a slider, a switch or a row of choices changes its value. */
function adjust(el: Element, dx: number): boolean {
  if (el instanceof HTMLInputElement && el.type === 'range') {
    el.value = String(Number(el.value) + dx * Number(el.step));
    el.dispatchEvent(new Event('input'));
    return true;
  }
  if (el.getAttribute('role') === 'switch') {
    if ((el.getAttribute('aria-checked') === 'true') !== dx > 0) (el as HTMLElement).click();
    return true;
  }
  if (el.classList.contains('segment')) {
    const next = dx > 0 ? el.nextElementSibling : el.previousElementSibling;
    if (next instanceof HTMLElement) { focus(next); next.click(); }
    return true;
  }
  return false;
}

export function moveFocus(scope: HTMLElement, code: string) {
  const now = document.activeElement as HTMLElement;
  const dx = code === 'ArrowRight' ? 1 : code === 'ArrowLeft' ? -1 : 0, dy = code === 'ArrowDown' ? 1 : code === 'ArrowUp' ? -1 : 0;
  if (!hasFocus(scope)) return ensureFocus(scope);
  if (dx && adjust(now, dx)) return;

  // a text-only screen has nothing to focus in its body, so up and down scroll it first
  const body = scope.querySelector('.panel-body');
  if (dy && body && !body.querySelector(SELECTOR)) {
    const room = dy > 0 ? body.scrollHeight - body.clientHeight - body.scrollTop : body.scrollTop;
    if (room > 1) return body.scrollBy({ top: dy * 70 });
  }
  // a row of choices counts as one stop
  const all = controls(scope).filter((el) => !el.classList.contains('segment')
    || (now.parentElement === el.parentElement ? el === now : el.getAttribute('aria-pressed') === 'true'));
  const inOrder = dy !== 0 && scope.querySelector('[data-nav=list]') !== null;
  if (inOrder || !dx && !dy) {
    const step = dy || (code === 'ShiftTab' ? -1 : 1), to = all.indexOf(now) + step;
    const next = all[inOrder ? to : (to + all.length) % all.length];
    if (next) focus(next);
    return;
  }
  const rest = all.filter((el) => el !== now);
  const i = nearestBox(now.getBoundingClientRect(), rest.map((el) => el.getBoundingClientRect()), dx, dy);
  if (i >= 0) focus(rest[i]!);
}

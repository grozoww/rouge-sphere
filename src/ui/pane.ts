/** One player's part of the screen, as a DOM box. */
import type { Seat } from '../core/types';
import { h } from './dom';

/** Room that the content of a pane needs, in rem. In less room everything shrinks together. */
const NEEDS = { w: 50, h: 28 };

export const NO_PAD = 'No gamepad. Press a button on one.';
export const playerName = (index: number) => `Player ${index + 1}`;
export const playerTag = (seat: Seat) => {
  const el = h('span', 'player-tag', playerName(seat.index));
  el.style.setProperty('--seat', seat.color);
  return el;
};

/** Keeps a box on top of the picture of a player. `w` and `h` are its inner size, `scale` how much smaller it is drawn. */
export class Pane {
  w = 1;
  h = 1;
  private key = '';

  constructor(readonly el: HTMLElement, private seat: Seat) {}

  /** `shared`: more than one player. A single one gets the plain screen, without scaling. */
  sync(shared: boolean) {
    const { view, color, ctx } = this.seat, { mode } = ctx.input, key = `${shared} ${view.x} ${view.y} ${view.w} ${view.h} ${mode} ${innerWidth} ${innerHeight}`;
    if (key === this.key) return;
    this.key = key;
    const { el } = this;
    el.classList.toggle('pane', shared);
    if (!shared) {
      el.removeAttribute('style');
      delete el.dataset.input;
      this.w = view.w;
      this.h = view.h;
      return;
    }
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), k = Math.min(1, view.w / (NEEDS.w * rem), view.h / (NEEDS.h * rem));
    this.w = view.w / k;
    this.h = view.h / k;
    el.dataset.input = mode;
    el.style.cssText = `left:${view.x}px;top:${view.y}px;width:${this.w}px;height:${this.h}px;transform:scale(${k});--seat:${color};--short:${Math.min(this.w, this.h)}px`;
  }
}

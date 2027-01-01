import type { Ctx, Seat } from '../core/types';
import { hint } from './hints';

/** Text of an element. Use a function for everything that is built once: it follows the language, see `retranslate`. */
export type Say = string | (() => string);
type Kid = Node | Say | null | undefined | false;

const live = new WeakMap<Node, () => void>();
/** Runs `write` now and after every change of the language. */
function follow<N extends Node>(node: N, write: () => void): N {
  live.set(node, write);
  write();
  return node;
}
/** Writes all texts under `root` again in the language in use. */
export function retranslate(root: Node) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  do live.get(walk.currentNode)?.(); while (walk.nextNode());
}
function liveText(say: () => string) {
  const node = document.createTextNode('');
  return follow(node, () => { node.data = say(); });
}
/** An `aria-label` that follows the language. */
export const named = <E extends Element>(el: E, say: () => string): E => follow(el, () => el.setAttribute('aria-label', say()));

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  for (const k of kids) if (k) el.append(typeof k === 'function' ? liveText(k) : k);
  return el;
}
export function svg(markup: string): SVGElement {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstChild as SVGElement;
}

interface ButtonOpts { cls?: string; key?: string; sfx?: 'ui_pick' | 'equip' | 'none'; autofocus?: boolean; disabled?: boolean }
/** `act` names the button for tests and for styling. Sounds are played by one listener on the root. */
export function button(act: string, label: Kid | Kid[], onClick: () => void, o: ButtonOpts = {}): HTMLButtonElement {
  const b = h('button', `btn ${o.cls ?? ''}`, ...(Array.isArray(label) ? label : [label]), o.key && hint(o.key));
  b.type = 'button';
  b.dataset.act = act;
  if (o.sfx) b.dataset.sfx = o.sfx;
  if (o.autofocus) b.dataset.autofocus = '';
  b.disabled = !!o.disabled;
  b.addEventListener('click', onClick);
  return b;
}
/** Asks once before an action that cannot be undone. The question goes away by itself. */
export function confirmButton(act: string, label: () => string, question: () => string, onYes: () => void, o: ButtonOpts = {}): HTMLButtonElement {
  let timer = 0;
  const text = h('span'), write = () => { text.textContent = timer ? question() : label(); };
  follow(text, write);
  const reset = () => { clearTimeout(timer); timer = 0; write(); b.classList.remove('asking'); };
  const b = button(act, text, () => {
    if (timer) { reset(); return onYes(); }
    timer = window.setTimeout(reset, 2500);
    write();
    b.classList.add('asking');
  }, o);
  b.addEventListener('blur', () => { if (timer) reset(); });
  return b;
}

/** Writes to the DOM only when the value changed. */
export function textSink(el: HTMLElement) {
  let last: string | number | undefined;
  return (v: string | number) => { if (v !== last) { last = v; el.textContent = String(v); } };
}
export function classSink(el: Element, cls: string) {
  let last: boolean | undefined;
  return (on: boolean) => { if (on !== last) { last = on; el.classList.toggle(cls, on); } };
}
export function attrSink(el: Element, name: string) {
  let last: boolean | undefined;
  return (on: boolean) => { if (on !== last) { last = on; el.toggleAttribute(name, on); } };
}
/** Fill along one axis, 0..1. */
export function fillSink(el: HTMLElement, axis: 'X' | 'Y' = 'X') {
  let last = -1;
  return (v: number) => {
    const r = Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
    if (r !== last) { last = r; el.style.transform = `scale${axis}(${r})`; }
  };
}

export type ScreenId = 'menu' | 'settings' | 'controls' | 'coop' | 'pause' | 'inventory' | 'reward' | 'results';
export interface Screen {
  readonly el: HTMLElement;
  /** The game state that owns this screen just began. */
  enter?(): void;
  /** Became the visible screen (also after coming back from another one). */
  show?(): void;
  hide?(): void;
  /** Every frame while visible. */
  update?(dt: number): void;
  /** Return true if the key was used. */
  key?(code: string): boolean;
  /** Reads the gamepads by itself, for screens where every player does their own thing. */
  readonly ownPads?: boolean;
}
export interface Shell {
  readonly ctx: Ctx;
  /** Open a screen on top of the current one. */
  open(id: ScreenId): void;
  /** Close the top screen, or leave pause / inventory. */
  back(): void;
  readonly tip: Tooltip;
  toggleDebug(): void;
  /** Whose inventory is shown. */
  owner: Seat;
}

export class Tooltip {
  readonly el = h('div', 'tip');
  private anchor: Element | null = null;
  constructor(private ctx: Ctx) { this.el.hidden = true; this.el.setAttribute('role', 'tooltip'); }

  /** `beside`: the block the tooltip must not cover, by default the target itself. */
  attach(target: HTMLElement, content: () => HTMLElement, beside: HTMLElement = target) {
    // a finger has no hover: on touch a tap opens the details instead
    const show = () => this.show(target, content(), beside);
    target.addEventListener('pointerenter', () => { if (this.ctx.input.mode === 'mouse') show(); });
    target.addEventListener('focus', () => { if (this.ctx.input.mode !== 'touch') show(); });
    target.addEventListener('pointerleave', () => this.hide(target));
    target.addEventListener('blur', () => this.hide(target));
  }
  private show(anchor: HTMLElement, content: HTMLElement, beside: HTMLElement) {
    this.anchor = anchor;
    this.el.replaceChildren(content);
    this.el.hidden = false;
    const a = beside.getBoundingClientRect(), t = this.el.getBoundingClientRect(), gap = 10;
    const right = a.right + gap + t.width < innerWidth;
    const x = right ? a.right + gap : Math.max(gap, a.left - gap - t.width);
    const y = Math.max(gap, Math.min(anchor.getBoundingClientRect().top, innerHeight - t.height - gap));
    this.el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }
  hide(anchor?: Element) {
    if (anchor && anchor !== this.anchor) return;
    this.anchor = null;
    this.el.hidden = true;
  }
}

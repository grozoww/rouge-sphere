import { PAD, PadReader, standardPads, type SeatDevice } from '../core/input';
import { COOP } from '../core/coop';
import { Party } from '../core/party';
import { PLANETS } from '../core/planets';
import { SEAT_COLORS } from '../core/seats';
import type { PlanetId } from '../core/types';
import { button, h, type Screen, type Shell } from './dom';
import { keycap, padGlyph } from './hints';
import { icon } from './icons';
import { playerName } from './pane';

/** Where 2 to 4 players pick up their controllers. It reads every gamepad by itself, because the menus only know the one used last. */
export function createLobby(shell: Shell, planet: () => PlanetId): Screen {
  const { ctx } = shell, party = new Party(), readers = new Map<number, PadReader>();
  const slots = h('div', 'lobby-slots'), where = h('p', 'lobby-where'), note = h('p', 'lobby-note');
  const start = button('coop-start', 'Start', begin, { cls: 'primary cut big' });
  start.append(h('span', 'lobby-keys', padGlyph('MENU'), keycap('Enter')));
  const el = h('section', 'screen centered', h('div', 'panel cut lobby',
    h('header', 'panel-head', h('h1', '', 'Co-op')),
    h('div', 'panel-body', where, slots, note),
    h('footer', 'panel-foot', button('back', 'Back', () => shell.back(), { cls: 'cut' }), start)));
  const RULES = 'Two to four players on one screen. The keyboard with the mouse can play in a game for two.';

  function begin() {
    if (!party.ready) return say('A co-op game needs at least two players.', true);
    ctx.audio.play('ui_pick');
    ctx.game.startRun(planet(), [...party.devices]);
  }
  function say(text: string, warn = false) {
    note.textContent = text;
    note.classList.toggle('bad', warn);
  }
  function join(d: SeatDevice) {
    const refused = party.join(d);
    ctx.audio.play(refused ? 'ui_click' : 'equip');
    say(refused ?? RULES, !!refused);
    draw();
  }
  function leave(d: SeatDevice) {
    party.leave(d);
    ctx.audio.play('ui_click');
    say(RULES);
    draw();
  }

  function slot(i: number) {
    const d = party.devices[i], seated = d !== undefined;
    const box = h('div', `lobby-slot cut ${seated ? 'on' : ''}`, h('strong', '', playerName(i)));
    box.style.setProperty('--seat', SEAT_COLORS[i]!);
    if (seated) box.append(icon(d === 'keyboard' ? 'mouse' : 'pad'), h('span', '', d === 'keyboard' ? 'Keyboard and mouse' : 'Gamepad'), h('span', 'lobby-hint', d === 'keyboard' ? keycap('Esc') : padGlyph('B'), 'Leave'));
    else {
      const keys = i < COOP.keyboardPlayers && !party.has('keyboard');
      box.append(h('span', 'lobby-hint', padGlyph('A'), keys && 'or', keys && keycap('Enter')), h('span', '', 'to join'));
    }
    return box;
  }
  function draw() {
    slots.replaceChildren(...SEAT_COLORS.map((_, i) => slot(i)));
    start.disabled = !party.ready;
  }

  return {
    el,
    ownPads: true,
    show() {
      party.clear();
      readers.clear();
      where.textContent = `Landing on ${PLANETS[planet()].name}.`;
      say(RULES);
      // whoever opened this screen with a gamepad is in; the button is still down
      for (const pad of standardPads()) {
        const r = new PadReader();
        r.read(pad);
        readers.set(pad.index, r);
        if (r.held(PAD.A)) party.join(pad.index);
      }
      draw();
    },
    update() {
      const pads = standardPads();
      for (const d of [...party.devices]) if (typeof d === 'number' && !pads.some((p) => p.index === d)) { leave(d); say('A gamepad was disconnected.', true); }
      for (const pad of pads) {
        let r = readers.get(pad.index);
        if (!r) readers.set(pad.index, r = new PadReader());
        r.read(pad);
        if (r.pressed(PAD.A)) { if (!party.has(pad.index)) join(pad.index); }
        else if (r.pressed(PAD.MENU)) return begin();
        else if (r.pressed(PAD.B)) { if (party.has(pad.index)) leave(pad.index); else return shell.back(); }
      }
      if (!pads.length && (navigator.getGamepads?.() ?? []).some((p) => p?.connected)) say('The browser does not know the button layout of this gamepad. Try another browser or an Xbox style pad.', true);
    },
    key(code) {
      if (code === 'Enter' || code === 'Space') {
        // a button that was reached with Tab does its own job
        if (document.activeElement instanceof HTMLButtonElement && el.contains(document.activeElement)) return false;
        if (party.ready || party.has('keyboard')) begin(); else join('keyboard');
        return true;
      }
      if (code === 'Escape' && party.has('keyboard')) { leave('keyboard'); return true; }
      return false;
    },
  };
}

import { button, confirmButton, h, type Screen, type Shell } from './dom';
import { formatBig, formatTime } from './format';
import { playerTag } from './pane';

export function createPause(shell: Shell): Screen {
  const { ctx } = shell;
  const where = h('p', 'pause-where'), run = h('p', 'pause-run'), lost = h('div', 'pause-lost');
  let shown = '';
  const el = h('section', 'screen centered', h('div', 'panel cut pause',
    h('header', 'panel-head', h('h1', '', 'Paused')),
    h('div', 'panel-body',
      where, run, lost,
      h('div', 'stack',
        button('resume', 'Resume', () => shell.back(), { cls: 'primary cut', key: 'Esc', autofocus: true }),
        button('settings', 'Settings', () => shell.open('settings'), { cls: 'cut' }),
        button('controls', 'Controls', () => shell.open('controls'), { cls: 'cut' }),
        confirmButton('restart', 'Restart run', 'Lose this run?', () => ctx.game.startRun(ctx.game.planet.id), { cls: 'cut' }),
        confirmButton('quit', 'Quit to menu', 'Lose this run?', () => ctx.game.quitToMenu(), { cls: 'cut' }),
        button('debug', 'Debug panel', () => shell.toggleDebug(), { cls: 'cut quiet' }))),
  ));
  return {
    el,
    show() {
      const { planet, run: r } = ctx.game;
      where.textContent = `${planet.name}, wave ${ctx.waves.wave} of ${ctx.waves.total}`;
      run.textContent = `${formatTime(r.time)} on the clock, ${formatBig(r.kills)} kills`;
      shown = '-';
    },
    /** Whoever leaves this screen has read who is missing. */
    hide() { for (const s of ctx.seats) if (s.lost) s.away = true; },
    update() {
      const gone = ctx.seats.filter((s) => s.lost), key = gone.map((s) => s.index).join();
      if (key === shown) return;
      shown = key;
      lost.replaceChildren(...gone.map((s) => h('p', '', playerTag(s), ' lost the gamepad. Press a button on it, or on another one.')));
    },
  };
}

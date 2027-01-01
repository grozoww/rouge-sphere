import { t } from '../i18n';
import { button, confirmButton, h, type Screen, type Shell } from './dom';
import { formatBig, formatTime } from './format';
import { playerTag } from './pane';

export function createPause(shell: Shell): Screen {
  const { ctx } = shell;
  const where = h('p', 'pause-where'), run = h('p', 'pause-run'), lost = h('div', 'pause-lost');
  let shown = '';
  const el = h('section', 'screen centered', h('div', 'panel cut pause',
    h('header', 'panel-head', h('h1', '', () => t.pause.title)),
    h('div', 'panel-body',
      where, run, lost,
      h('div', 'stack',
        button('resume', () => t.pause.resume, () => shell.back(), { cls: 'primary cut', key: 'Esc', autofocus: true }),
        button('settings', () => t.ui.settings, () => shell.open('settings'), { cls: 'cut' }),
        button('controls', () => t.ui.controls, () => shell.open('controls'), { cls: 'cut' }),
        confirmButton('restart', () => t.pause.restart, () => t.pause.loseRun, () => ctx.game.startRun(ctx.game.planet.id), { cls: 'cut' }),
        confirmButton('quit', () => t.pause.quit, () => t.pause.loseRun, () => ctx.game.quitToMenu(), { cls: 'cut' }),
        button('debug', () => t.pause.debug, () => shell.toggleDebug(), { cls: 'cut quiet' }))),
  ));
  return {
    el,
    show() {
      const { planet, run: r } = ctx.game;
      where.textContent = t.pause.where(planet.id, ctx.waves.wave, ctx.waves.total);
      run.textContent = t.pause.run(formatTime(r.time), formatBig(r.kills));
      shown = '-';
    },
    /** Whoever leaves this screen has read who is missing. */
    hide() { for (const s of ctx.seats) if (s.lost) s.away = true; },
    update() {
      const gone = ctx.seats.filter((s) => s.lost), key = gone.map((s) => s.index).join();
      if (key === shown) return;
      shown = key;
      lost.replaceChildren(...gone.map((s) => h('p', '', playerTag(s), ` ${t.pause.padLost}`)));
    },
  };
}

import { PLANETS, planetAfter } from '../core/planets';
import type { PlanetDef, RunStats } from '../core/types';
import { planetDisc } from './art';
import { button, h, type Screen, type Shell } from './dom';
import { formatBig, formatTime } from './format';
import { ENEMY_NAME, theBoss } from './names';
import { playerTag } from './pane';

/** Late clicks and Space presses from the fight must not close the screen. */
const GUARD = 0.45;

const FACTS: [string, (r: RunStats) => string][] = [
  ['Time', (r) => formatTime(r.time)],
  ['Kills', (r) => formatBig(r.kills)],
  ['Waves cleared', (r) => String(r.wavesCleared)],
  ['Damage dealt', (r) => formatBig(r.damageDealt)],
  ['Damage taken', (r) => formatBig(r.damageTaken)],
  ['Scrap found', (r) => formatBig(r.scrapEarned)],
];

/** Planet clear, game over and victory share one layout. */
export function createResults(shell: Shell): Screen {
  const { ctx } = shell;
  const el = h('section', 'screen centered');
  let age = 0;
  const guarded = (fn: () => void) => () => { if (age >= GUARD) fn(); };

  const table = () => h('dl', 'facts', ...FACTS.map(([label, value]) => h('div', 'fact', h('dt', '', label), h('dd', '', value(ctx.game.run)))));
  /** Co-op: who did what. */
  const team = () => (ctx.seats.length < 2 ? null : h('table', 'team-table',
    h('thead', '', h('tr', '', ...['', 'Kills', 'Damage dealt', 'Damage taken', 'Went down', 'Helped up'].map((t) => h('th', '', t)))),
    h('tbody', '', ...ctx.seats.map((s) => h('tr', '', h('td', '', playerTag(s)),
      ...[s.run.kills, s.run.damageDealt, s.run.damageTaken, s.run.downs, s.run.revives].map((n) => h('td', '', formatBig(n))))))));
  const nextUp = (p: PlanetDef) => h('div', 'next-planet',
    planetDisc(p.id, 'next-disc'),
    h('div', '', h('h2', '', `Next: ${p.name}`), h('p', '', p.description),
      h('p', 'next-facts', `${p.waves} waves. Boss: ${ENEMY_NAME[p.boss]}. Enemy strength ×${p.difficulty}.`)));

  function build() {
    const g = ctx.game, state = g.state;
    const menu = button('menu', 'Main menu', guarded(() => g.quitToMenu()), { cls: 'cut' });
    const retry = (label: string) => button('retry', label, guarded(() => g.startRun(g.planet.id)), { cls: 'primary cut big', autofocus: true });
    let title: string, line: string, extra: Node | null = null, heading: Node | null = null, actions: Node[];
    if (state === 'planetclear') {
      const next = PLANETS[planetAfter(g.planet.id) ?? g.planet.id];
      title = `${g.planet.name} cleared`;
      line = `${theBoss(g.planet.boss)} is down. Your suit is repaired and your gear comes with you.`;
      extra = nextUp(next);
      heading = h('h2', 'panel-sub', 'This run so far');
      actions = [button('next-planet', `Fly to ${next.name}`, guarded(() => g.nextPlanet()), { cls: 'primary cut big', autofocus: true }), menu];
    } else if (state === 'victory') {
      title = g.planet.holiday ? 'The holidays are saved' : 'All planets cleared';
      line = g.planet.holiday ? `${theBoss(g.planet.boss)} is down and the presents are on their way again. Happy New Year!` : `${theBoss(g.planet.boss)} was the last one. The system is quiet.`;
      actions = [retry('Play again'), menu];
    } else {
      const you = ctx.seats.length > 1 ? 'all of you' : 'you';
      title = ctx.seats.length > 1 ? 'Everybody is down' : 'You died';
      line = ctx.waves.boss ? `${theBoss(g.planet.boss)} got ${you} on ${g.planet.name}.` : `Wave ${ctx.waves.wave} of ${ctx.waves.total} on ${g.planet.name} got ${you}.`;
      actions = [retry('Try again'), menu];
    }
    el.replaceChildren(h('div', `panel cut results ${state}`,
      h('header', 'panel-head', h('h1', '', title)),
      h('div', 'panel-body', h('p', 'results-line', line), heading, table(), team(), extra),
      h('footer', 'panel-foot', ...actions)));
  }
  return {
    el,
    enter() { age = 0; build(); },
    update(dt) { age += dt; },
    key: (code) => age < GUARD && (code === 'Enter' || code === 'Space'),
  };
}

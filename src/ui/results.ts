import { PLANETS, planetAfter } from '../core/planets';
import type { PlanetDef, RunStats } from '../core/types';
import { num, t } from '../i18n';
import { planetDisc } from './art';
import { button, h, type Screen, type Shell } from './dom';
import { formatBig, formatTime } from './format';
import { playerTag } from './pane';

/** Late clicks and Space presses from the fight must not close the screen. */
const GUARD = 0.45;

const FACTS: [() => string, (r: RunStats) => string][] = [
  [() => t.results.time, (r) => formatTime(r.time)],
  [() => t.ui.kills, (r) => formatBig(r.kills)],
  [() => t.results.waves, (r) => String(r.wavesCleared)],
  [() => t.results.dealt, (r) => formatBig(r.damageDealt)],
  [() => t.results.damageTaken, (r) => formatBig(r.damageTaken)],
  [() => t.results.scrap, (r) => formatBig(r.scrapEarned)],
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
    h('thead', '', h('tr', '', ...['', t.ui.kills, t.results.dealt, t.results.damageTaken, t.results.downs, t.results.revives].map((name) => h('th', '', name)))),
    h('tbody', '', ...ctx.seats.map((s) => h('tr', '', h('td', '', playerTag(s)),
      ...[s.run.kills, s.run.damageDealt, s.run.damageTaken, s.run.downs, s.run.revives].map((n) => h('td', '', formatBig(n))))))));
  const nextUp = (p: PlanetDef) => h('div', 'next-planet',
    planetDisc(p.id, 'next-disc'),
    h('div', '', h('h2', '', t.results.next(p.id)), h('p', '', t.planets[p.id].about),
      h('p', 'next-facts', t.results.nextFacts(p.waves, p.boss, num(p.difficulty)))));

  function build() {
    const g = ctx.game, state = g.state, { planet } = g;
    const menu = button('menu', t.results.menu, guarded(() => g.quitToMenu()), { cls: 'cut' });
    const retry = (label: string) => button('retry', label, guarded(() => g.startRun(planet.id)), { cls: 'primary cut big', autofocus: true });
    let title: string, line: string, extra: Node | null = null, heading: Node | null = null, actions: Node[];
    if (state === 'planetclear') {
      const next = PLANETS[planetAfter(planet.id) ?? planet.id];
      title = t.results.cleared(planet.id);
      line = t.results.clearedLine(planet.boss);
      extra = nextUp(next);
      heading = h('h2', 'panel-sub', t.results.soFar);
      actions = [button('next-planet', t.results.flyTo(next.id), guarded(() => g.nextPlanet()), { cls: 'primary cut big', autofocus: true }), menu];
    } else if (state === 'victory') {
      title = planet.holiday ? t.results.wonHoliday : t.results.won;
      line = planet.holiday ? t.results.wonHolidayLine(planet.boss) : t.results.wonLine(planet.boss);
      actions = [retry(t.results.again), menu];
    } else {
      const team = ctx.seats.length > 1;
      title = team ? t.results.diedTeam : t.results.died;
      line = ctx.waves.boss ? t.results.diedToBoss(planet.boss, planet.id, team) : t.results.diedToWave(ctx.waves.wave, ctx.waves.total, planet.id, team);
      actions = [retry(t.results.retry), menu];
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

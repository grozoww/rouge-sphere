import { Vector3 } from 'three';
import { SEAT_COLORS } from '../core/seats';
import { directionTo, surfaceDistance } from '../core/sphere';
import { gearName } from '../combat';
import type { GoalKind, Ctx, Enemy, GearItem, MapMark, Seat, WeaponInstance } from '../core/types';
import { lang, num, t } from '../i18n';
import { GOAL_COLOR, LIGHT, OFFERS, SHIP } from '../objectives/data';
import { classSink, fillSink, h, svg, textSink } from './dom';
import { formatBig } from './format';
import { hint, type Glyph } from './hints';
import { gearIcon, icon, weaponIcon, type IconId } from './icons';
import { DamageNumbers } from './numbers';
import { noPad, Pane, playerTag } from './pane';
import { behindPlanet, edgePoint } from './project';
import { createTouchControls, onTouchDown } from './touch';

const GOAL_ICON: Record<GoalKind, IconId> = { beacons: 'beacon', cells: 'cell', signs: 'sign', plates: 'plate', light: 'mirror', ship: 'chest' };
const FEW = 5, MARKS = 8, PLACES = 5, /** Metres from which an altar says what it wants. */ OFFER_RANGE = 9, LOW_HP = 0.3, TOAST_LIFE = 3.6, /** Bigger magazines show no number at the crosshair. */ COUNTED = 20, MAX_TOASTS = 3;

const EDGE = { x: 48, top: 48, bottom: 56 }, EDGE_PLATES = { x: 48, top: 150, bottom: 170 }, EDGE_COMPACT = { x: 40, top: 112, bottom: 108 }, EDGE_TALL = { x: 40, top: 160, bottom: 108 }, EDGE_PANE = { x: 40, top: 70, bottom: 96 },
  /** Goal arrows in a shared picture stay further in than the ones to teammates. */ EDGE_PANE_GOAL = { x: 88, top: 118, bottom: 138 };

export interface Hud {
  readonly el: HTMLElement;
  render(dt: number, playing: boolean): void;
}

/** The boss of the wave, or one that came from the debug panel. */
function currentBoss(ctx: Ctx): Enemy | null {
  if (ctx.waves.boss?.alive) return ctx.waves.boss;
  for (const e of ctx.enemies.list) if (e.boss && e.alive) return e;
  return null;
}

/** Everything about one player, on top of their picture. */
function createPart(seat: Seat, touchable: boolean) {
  const { ctx } = seat, shared = () => ctx.seats.length > 1;
  // ------------------------------------------------ health and dash
  const hpNow = h('b', 'hp-now'), hpMax = h('span', 'hp-max'), hpFill = h('i', 'fill'), hpLag = h('i', 'lag');
  const dashFill = h('i', 'fill');
  const vitals = h('div', 'hud-vitals',
    h('div', 'plate cut hp', h('div', 'hp-read', hpNow, hpMax), h('div', 'bar cells', hpLag, hpFill)),
    h('div', 'plate cut dash', icon('dash'), h('div', 'bar', dashFill), hint('Space')));
  const setHp = textSink(hpNow), setMax = textSink(hpMax), fillHp = fillSink(hpFill), fillLag = fillSink(hpLag);
  const fillDash = fillSink(dashFill), setDashReady = classSink(vitals, 'dash-ready'), setLow = classSink(vitals, 'low');
  let lag = 1, lagWait = 0, lastHp = 1;

  // ------------------------------------------------ weapons
  // a pad goes one by one: its buttons stand at both ends of the row
  const ends: (Glyph | null)[] = ['LB', null, 'RB'];
  const slots = [0, 1, 2].map((i) => {
    const art = h('span', 'gun-art'), level = h('span', 'gun-level'), load = h('i', 'fill'), bar = h('div', 'bar gun-load', load);
    const el = h('div', 'plate cut gun-slot', bar, hint(String(i + 1), ends[i]), art, level);
    onTouchDown(el, () => { if (ctx.weapons.slots[i]) ctx.input.press(ctx.weapons.active === i ? 'KeyR' : `Digit${i + 1}`); });
    const fillLoad = fillSink(load), setHeat = classSink(bar, 'heat'), setBlocked = classSink(bar, 'blocked');
    let seen: WeaponInstance | null | undefined, seenLevel = -1, seenRarity = '', seenLang = lang;
    const setActive = classSink(el, 'active'), setEmpty = classSink(el, 'empty');
    return { el, sync() {
      const w = ctx.weapons.slots[i] ?? null;
      setActive(!!w && ctx.weapons.active === i);
      setEmpty(!w);
      const l = ctx.weapons.loads[i];
      fillLoad(l?.share ?? 0);
      setHeat(l?.feed.kind === 'heat');
      setBlocked(!!l?.blocked);
      if (w === seen && (!w || (w.level === seenLevel && w.rarity === seenRarity && lang === seenLang))) return;
      const isNew = seen !== undefined && !!w && lang === seenLang;
      seen = w;
      art.replaceChildren(...(w ? [weaponIcon(w.def.id)] : []));
      if (seenRarity) el.classList.remove(`r-${seenRarity}`);
      if (w) el.classList.add(`r-${w.rarity}`);
      level.textContent = w ? t.ui.level(w.level) : '';
      seenLevel = w?.level ?? -1;
      seenRarity = w?.rarity ?? '';
      seenLang = lang;
      if (isNew) replay(el, 'changed');
    } };
  });
  const scrap = h('b', ''), setScrap = textSink(scrap);
  const purse = h('div', 'plate cut hud-scrap', icon('scrap'), scrap), arms = h('div', 'gun-row', ...slots.map((s) => s.el));
  const touch = touchable ? createTouchControls(ctx) : null;

  // ------------------------------------------------ toasts
  const toasts = h('div', 'toasts');
  const live: { el: HTMLElement; left: number }[] = [];
  const toast = (item: GearItem) => {
    // the first item for a slot goes on by itself, the rest waits in the bag
    const worn = ctx.loot.equipped[item.slot]?.uid === item.uid;
    const el = h('div', `plate cut toast r-${item.rarity}`, gearIcon(item.slot),
      h('div', '', h('strong', '', gearName(item)), h('small', '', t.gear.kind(item.rarity, item.slot) + (worn ? `, ${t.hud.putOn}` : ''))), !worn && hint('Tab'));
    toasts.append(el);
    live.push({ el, left: TOAST_LIFE });
    if (live.length > MAX_TOASTS) live.shift()!.el.remove();
  };

  // ------------------------------------------------ hurt feedback
  const danger = h('div', 'danger'), hurt = [0, 1, 2, 3].map(() => ({ el: h('div', 'hurt-dir'), left: 0 }));
  const flash = h('div', 'hurt-flash');
  let nextHurt = 0;

  // ------------------------------------------------ pointers and crosshair
  const marks = Array.from({ length: MARKS }, () => {
    const dist = h('span', ''), head = icon('arrow'), el = h('div', 'mark', head, dist);
    return { el, head, setDist: textSink(dist), show: classSink(el, 'on'), setBoss: classSink(el, 'is-boss') };
  });
  const places = Array.from({ length: PLACES }, () => {
    const dist = h('span', ''), head = icon('arrow'), sign = h('span', 'place-sign'), el = h('div', 'mark place', head, sign, dist);
    let seen = '', tint = '';
    return { el, head, setDist: textSink(dist), show: classSink(el, 'on'), setHot: classSink(el, 'hot'), set(id: MapMark['icon'], color: string) {
      if (id !== seen) sign.replaceChildren(icon((seen = id)));
      if (color !== tint) el.style.setProperty('--place', (tint = color));
    } };
  });
  // what the altar next to the player wants, or what to do with the thing in their hands
  const askName = h('strong', ''), askText = h('span', ''), askNote = h('span', 'ask-note'), askSign = h('span', 'ask-sign'), throwHint = h('span', 'ask-throw', hint('Space'), h('span', 'for-touch', icon('dash')), h('span', '', () => t.goals.throwIt));
  const ask = h('div', 'plate cut ask', askSign, h('div', '', askName, askText, askNote), throwHint);
  const setAskName = textSink(askName), setAskText = textSink(askText), setAskNote = textSink(askNote), showAsk = classSink(ask, 'on'), setAskPoor = classSink(ask, 'poor'), setAskCarry = classSink(ask, 'carry'), setAskTurn = classSink(ask, 'turn');
  let askIcon = '', askTint = '';
  const cross = h('div', 'cross', svg('<svg viewBox="0 0 40 40" aria-hidden="true"><g class="ticks" fill="none" stroke="currentColor" stroke-width="3"><path d="M14 6H9L6 9v5M26 6h5l3 3v5M14 34H9l-3-3v-5M26 34h5l3-3v-5"/></g><path d="M20 17.500l2.500 2.500-2.500 2.500-2.500-2.500z" fill="currentColor"/></svg>'));
  // how much the weapon in the hands can still fire, right where the player looks
  const ring = svg('<svg class="cross-load" viewBox="0 0 64 64" aria-hidden="true"><circle class="rail" cx="32" cy="32" r="28" pathLength="100"/><circle class="arc" cx="32" cy="32" r="28" pathLength="100"/></svg>');
  const ringArc = ring.querySelector<SVGElement>('.arc')!, shots = h('span', 'cross-shots'), setShots = textSink(shots), setRing = classSink(cross, 'loaded'), setRingHeat = classSink(cross, 'heat'), setRingBlocked = classSink(cross, 'blocked');
  cross.append(ring, shots);
  let ringShare = -1;
  function loadRing() {
    const l = ctx.weapons.loads[ctx.weapons.active];
    // a cold or full weapon needs no ring
    setRing(!!l && (l.blocked || (l.feed.kind === 'heat' ? l.share > 0.02 : l.share < 0.99)));
    setRingHeat(l?.feed.kind === 'heat');
    setRingBlocked(!!l?.blocked);
    setShots(l && l.feed.kind !== 'heat' && l.feed.shots <= COUNTED && !l.blocked ? Math.floor(l.left + 1e-6) : '');
    const share = Math.round((l?.share ?? 0) * 75);
    if (share !== ringShare) ringArc.style.strokeDasharray = `${(ringShare = share)} 100`;
  }
  const showCross = classSink(cross, 'on'), setCrossHit = classSink(cross, 'hit');
  let kick = 0, hitLeft = 0, overCanvas = true;
  addEventListener('pointermove', (e) => { overCanvas = e.target === ctx.renderer.domElement; });

  // ------------------------------------------------ teammates
  const mates = [0, 1, 2, 3].filter((i) => i !== seat.index).map((index) => {
    const head = icon('arrow'), name = h('span', ''), el = h('div', 'mark mate', head, name);
    el.style.setProperty('--mate', SEAT_COLORS[index]!);
    return { index, el, head, setName: textSink(name), show: classSink(el, 'on'), setDown: classSink(el, 'down') };
  });
  const helpFill = h('i', 'fill'), fillHelp = fillSink(helpFill);
  const down = h('div', 'down-note', h('strong', '', () => t.hud.youAreDown), h('span', '', () => t.hud.helpComes), h('div', 'bar', helpFill));
  const lost = h('div', 'lost-note', noPad);
  const tag = playerTag(seat);

  const numbers = new DamageNumbers(ctx);
  const el = h('div', 'hud-part', danger, flash, ...hurt.map((x) => x.el), numbers.el, ...marks.map((m) => m.el), ...places.map((m) => m.el), ...mates.map((m) => m.el), ask, vitals, purse, arms, ...(touch ? [touch.el] : []), toasts, down, lost, cross);
  vitals.prepend(tag);
  const setPart = classSink(el, 'is-down'), setLost = classSink(el, 'is-lost'), pane = new Pane(el, seat);

  // ------------------------------------------------ events
  const ev = ctx.events, dir = new Vector3(), v = new Vector3(), edge = { x: 0, y: 0 }, aim = { x: 0, y: 0, shown: false };
  /** Screen angle (clockwise from up) of a tangent at the player. */
  const screenAngle = (d: Vector3) => Math.atan2(d.dot(ctx.rig.right), d.dot(ctx.rig.forward));
  ev.on('gear:found', (e) => toast(e.item));
  ev.on('weapon:fired', () => { kick = 1; });
  ev.on('enemy:hit', (e) => { if (!e.blocked && (!shared() || e.by === seat.index)) hitLeft = 0.09; });
  ev.on('player:hit', (e) => {
    if (e.amount >= 1) replay(flash, 'on');
    if (!e.from || directionTo(ctx.player.pos, e.from, dir).lengthSq() === 0) return;
    const slot = hurt[nextHurt]!;
    nextHurt = (nextHurt + 1) % hurt.length;
    slot.left = 0.7;
    slot.el.style.transform = `rotate(${screenAngle(dir).toFixed(3)}rad)`;
  });
  ev.on('run:start', () => {
    numbers.clear();
    lag = lastHp = 1;
    for (const x of live.splice(0)) x.el.remove();
    for (const x of hurt) x.left = 0;
  });

  /** Puts an arrow at the edge of the picture, in the direction of a point behind the horizon. */
  function pointTo(m: { el: HTMLElement; head: Element & ElementCSSInlineStyle; setDist(v: string): void }, pos: Vector3, w: number, hgt: number, pane = EDGE_PANE) {
    directionTo(ctx.player.pos, pos, dir);
    const a = screenAngle(dir), compact = document.documentElement.hasAttribute('data-compact');
    edgePoint(Math.sin(a), -Math.cos(a), w, hgt, shared() ? pane : !compact ? EDGE : hgt > w ? EDGE_TALL : EDGE_COMPACT, edge);
    // the plates sit in the middle of the top edge and in both bottom corners
    const underPlate = edge.y < hgt / 2 ? Math.abs(edge.x - w / 2) < w * 0.26 : Math.abs(edge.x - w / 2) > w * 0.2;
    if (underPlate && !compact && !shared()) edgePoint(Math.sin(a), -Math.cos(a), w, hgt, EDGE_PLATES, edge);
    m.el.style.transform = `translate(${edge.x.toFixed(0)}px,${edge.y.toFixed(0)}px) translate(-50%,-50%)`;
    m.head.style.transform = `rotate(${a.toFixed(2)}rad)`;
    m.setDist(Math.round(surfaceDistance(ctx.player.pos, pos, ctx.world.radius)) + t.units.metres);
  }
  const spots: MapMark[] = [];
  const colorOf = (id: MapMark['icon']) => (id === 'altar' ? OFFERS[ctx.objectives.altar?.kind ?? 'blood'].color : GOAL_COLOR[ctx.objectives.goal ?? 'cells']);
  function mapMarks(w: number, hgt: number) {
    let used = 0;
    for (const s of ctx.player.alive ? ctx.objectives.marks(seat, spots) : []) {
      if (used === PLACES || (ctx.player.carrying && s.icon === 'altar') || inPicture(s.pos, 0.5, ctx.world.radius)) continue;
      const m = places[used++]!;
      m.set(s.icon, colorOf(s.icon));
      m.setHot(!!s.hot);
      pointTo(m, s.pos, w, hgt, EDGE_PANE_GOAL);
      m.show(true);
    }
    for (; used < PLACES; used++) places[used]!.show(false);
  }
  function offers() {
    const { altar } = ctx.objectives, { player } = ctx, { carrying } = player;
    const close = !!altar && !carrying && player.alive && surfaceDistance(player.pos, altar.pos, ctx.world.radius) < OFFER_RANGE;
    const turning = ctx.objectives.goal === 'light' && player.alive && spots.some((s) => s.icon === 'mirror' && surfaceDistance(s.pos, player.pos, ctx.world.radius) < LIGHT.radius);
    showAsk(close || carrying || turning);
    setAskCarry(carrying);
    setAskTurn(turning);
    if (!close && !carrying && !turning) return;
    const stone = ctx.objectives.goal === 'plates', id = turning ? 'mirror' : !carrying ? 'altar' : stone ? 'stone' : 'cell', tint = colorOf(id);
    if (id !== askIcon) askSign.replaceChildren(icon((askIcon = id)));
    if (tint !== askTint) ask.style.setProperty('--place', (askTint = tint));
    if (turning) return setAskName(t.goals.turnMirror);
    if (carrying) return setAskName(stone ? t.goals.carryStone : t.goals.carry);
    const poor = !altar!.canPay(seat);
    setAskPoor(poor);
    setAskNote(poor ? t.goals.poor : t.goals.stand);
    const { kind } = altar!, { offer } = t.goals, price = altar!.price(seat);
    setAskName(t.goals.altar[kind]);
    setAskText(kind === 'duel' ? offer.duel(OFFERS.duel.elites + ctx.seats.length - 1) : kind === 'greed' ? offer.greed(`${num(OFFERS.greed.crowd * 100)}%`) : offer[kind](price));
  }

  function pointers(w: number, hgt: number) {
    let used = 0;
    // with a goal there are always more to come, so the last ones do not matter
    const all = ctx.waves.remaining <= FEW && !ctx.waves.pressure;
    if (all || currentBoss(ctx)) {
      const R = ctx.world.radius;
      for (const e of ctx.enemies.list) {
        if (used === MARKS) break;
        if (!e.alive || (!all && !e.boss) || onScreen(e, R)) continue;
        const m = marks[used++]!;
        pointTo(m, e.pos, w, hgt);
        m.setBoss(e.boss);
        m.show(true);
      }
    }
    for (; used < MARKS; used++) marks[used]!.show(false);
  }
  /** Arrows to teammates who are out of the picture, and a sign over those who need help. */
  function teammates(w: number, hgt: number) {
    const R = ctx.world.radius;
    for (const m of mates) {
      const mate = ctx.seats.find((s) => s.index === m.index)?.ctx.player;
      const seen = !!mate && inPicture(mate.pos, 1, R);
      m.show(!!mate && (!seen || !mate.alive));
      if (!mate || (seen && mate.alive)) continue;
      const dist = Math.round(surfaceDistance(ctx.player.pos, mate.pos, R)) + t.units.metres;
      m.setDown(!mate.alive);
      m.setName(t.hud.mate(m.index + 1, !mate.alive, seen ? undefined : dist));
      if (seen) {
        v.copy(mate.pos).setLength(R + 2.4).project(ctx.camera);
        edge.x = ((v.x + 1) / 2) * w;
        edge.y = ((1 - v.y) / 2) * hgt;
        m.head.style.transform = 'rotate(180deg)';
      } else {
        directionTo(ctx.player.pos, mate.pos, dir);
        const a = screenAngle(dir);
        edgePoint(Math.sin(a), -Math.cos(a), w, hgt, EDGE_PANE, edge);
        m.head.style.transform = `rotate(${a.toFixed(2)}rad)`;
      }
      m.el.style.transform = `translate(${edge.x.toFixed(0)}px,${edge.y.toFixed(0)}px) translate(-50%,-50%)`;
    }
  }
  const onScreen = (e: Enemy, R: number) => inPicture(e.pos, e.boss ? 3 : 1, R);
  function inPicture(pos: Vector3, height: number, R: number) {
    v.copy(pos).setLength(R + height);
    if (behindPlanet(ctx.camera.position, v, R)) return false;
    v.project(ctx.camera);
    return Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.94 && v.z < 1;
  }
  /** Where the crosshair goes. With a stick it glides to the real aim point, which can jump from enemy to enemy. */
  function aimOnScreen(w: number, hgt: number, dt: number): boolean {
    const { input } = ctx;
    if (input.mode === 'mouse') {
      aim.x = ((input.mouse.x + 1) / 2) * w;
      aim.y = ((1 - input.mouse.y) / 2) * hgt;
      aim.shown = true;
      return overCanvas;
    }
    // on a phone without the aim thumb it only marks the enemy that is being shot at
    const idle = input.aimStick.lengthSq() < 0.04;
    v.copy(input.aimPoint).setLength(ctx.world.radius + 0.9);
    if ((input.mode === 'touch' && idle && !ctx.enemies.nearest(input.aimPoint, 1)) || behindPlanet(ctx.camera.position, v, ctx.world.radius)) return (aim.shown = false);
    v.project(ctx.camera);
    const x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * hgt, k = aim.shown ? 1 - Math.exp(-28 * dt) : 1;
    aim.x += (x - aim.x) * k;
    aim.y += (y - aim.y) * k;
    return (aim.shown = true);
  }
  return {
    el,
    render(dt: number, playing: boolean) {
      pane.sync(shared());
      const { w, h: hgt } = pane, step = playing ? dt : 0;
      const { player } = ctx, max = Math.max(1, player.stats.maxHp), hp = Math.min(1, Math.max(0, player.hp / max));

      setHp(Math.max(0, Math.ceil(player.hp)));
      setMax(`/ ${Math.round(max)}`);
      fillHp(hp);
      if (hp < lastHp) lagWait = 0.35;
      lastHp = hp;
      if (hp >= lag) lag = hp;
      else if ((lagWait -= step) <= 0) lag = Math.max(hp, lag - step * 0.9);
      fillLag(lag);
      setLow(hp < LOW_HP);
      danger.style.opacity = hp < LOW_HP ? (0.35 + 0.65 * (1 - hp / LOW_HP)).toFixed(2) : '0';
      fillDash(1 - player.dashCooldownFrac);
      setDashReady(player.dashCooldownFrac <= 0);
      for (const s of slots) s.sync();
      setScrap(formatBig(ctx.loot.scrap));

      for (let i = live.length - 1; i >= 0; i--) {
        const x = live[i]!;
        x.left -= step;
        if (x.left <= 0) { x.el.remove(); live.splice(i, 1); } else if (x.left < 0.25) x.el.classList.add('out');
      }
      for (const x of hurt) {
        x.left = Math.max(0, x.left - step);
        x.el.style.opacity = Math.min(1, x.left / 0.5).toFixed(2);
      }

      ctx.camera.updateMatrixWorld();
      numbers.update(step, w, hgt);
      pointers(w, hgt);
      mapMarks(w, hgt);
      offers();
      teammates(w, hgt);
      setPart(!player.alive);
      if (!player.alive) fillHelp(player.help);
      setLost(seat.lost);

      if (ctx.input.mode === 'touch') touch?.sync();
      const aimed = aimOnScreen(w, hgt, dt);
      showCross(playing && aimed && player.alive);
      if (playing) {
        kick = Math.max(0, kick - dt * 9);
        hitLeft = Math.max(0, hitLeft - dt);
        setCrossHit(hitLeft > 0);
        loadRing();
        cross.style.transform = `translate(${aim.x.toFixed(1)}px,${aim.y.toFixed(1)}px) translate(-50%,-50%) scale(${(1 + kick * 0.22).toFixed(3)})`;
      }
    },
  };
}

/** What all players look at together: wave, boss, big announcements. */
function createShared(ctx: Ctx) {
  // ------------------------------------------------ wave and boss
  const waveText = h('b', ''), waveSign = h('span', 'wave-sign', icon('skull')), left = h('span', 'wave-left'), waveFill = h('i', 'fill');
  const bossName = h('strong', ''), bossHp = h('span', 'boss-hp'), bossFill = h('i', 'fill'), bossLag = h('i', 'lag');
  const boss = h('div', 'plate cut boss', h('div', 'boss-read', bossName, bossHp), h('div', 'bar', bossLag, bossFill));
  const top = h('div', 'hud-top',
    h('div', 'plate cut wave', waveText, h('div', 'bar', waveFill), h('span', 'wave-count', waveSign, left)), boss);
  const setWave = textSink(waveText), setLeft = textSink(left), fillWave = fillSink(waveFill);
  const setBossHp = textSink(bossHp), setBossName = textSink(bossName), fillBoss = fillSink(bossFill), fillBossLag = fillSink(bossLag), showBoss = classSink(boss, 'on');
  const setGoal = classSink(waveFill, 'goal');
  let bossLagV = 1, sign: IconId = 'skull';

  // ------------------------------------------------ banner, toasts, fps
  const bannerBig = h('strong', ''), bannerSmall = h('span', ''), banner = h('div', 'banner', bannerBig, bannerSmall);
  let bannerLeft = 0;
  const showBanner = (big: string, small: string, cls: string, life: number) => {
    bannerBig.textContent = big;
    bannerSmall.textContent = small;
    banner.className = `banner ${cls}`;
    replay(banner, 'on');
    bannerLeft = life;
  };
  const fps = h('div', 'fps'), setFps = textSink(fps), showFps = classSink(fps, 'on');
  let frames = 0, clock = 0;

  // three players leave a quarter of the screen free
  const team = h('div', 'team'), showTeam = classSink(team, 'on'), rows: { set(): void }[] = [];
  function buildTeam() {
    rows.length = 0;
    team.replaceChildren(...ctx.seats.map((seat) => {
      const hp = h('i', 'fill'), fill = fillSink(hp), kills = h('b', ''), setKills = textSink(kills), state = h('span', 'team-state'), setState = textSink(state);
      const row = h('div', 'team-row', playerTag(seat), h('div', 'bar', hp), h('span', 'team-kills', icon('skull'), kills), state), setDown = classSink(row, 'down');
      rows.push({ set() {
        const { player: p } = seat.ctx;
        fill(p.alive ? p.hp / Math.max(1, p.stats.maxHp) : p.help);
        setKills(formatBig(seat.run.kills));
        setState(p.alive ? '' : t.hud.isDown);
        setDown(!p.alive);
      } });
      return row;
    }));
  }
  const ev = ctx.events;
  const goalTask = () => {
    const { goal, total } = ctx.objectives;
    return goal === 'signs' ? t.goals.signs : goal && goal !== 'ship' ? t.goals[goal](total) : null;
  };
  ev.on('wave:start', (e) => (e.boss
    ? showBanner(t.enemy[ctx.world.planet.boss], t.hud.finalWave, 'boss-wave', 2.6)
    : showBanner(t.hud.waveStart(e.wave), e.wave === 1 ? t.planets[ctx.world.planet.id].name : goalTask() ?? t.hud.ofTotal(e.total), '', ctx.objectives.goal ? 2.6 : 1.7)));
  ev.on('goal:step', ({ goal, lost }) => { if (!lost) return; if (goal === 'signs') showBanner(t.goals.wrong, t.goals.watch, '', 1.4); else if (goal === 'light') showBanner(t.goals.shut, t.goals.darkMirror, '', 1.8); });
  ev.on('goal:start', ({ goal }) => { if (goal === 'ship') showBanner(t.goals.shipHere, t.goals.shipRun, 'clear', 2.8); });
  ev.on('horde', ({ level }) => showBanner(level < SHIP.horde.levels ? t.goals.horde : t.goals.hordeMost, t.goals.shipGo, 'horde', 1.8));
  ev.on('santa', ({ first }) => { if (first) showBanner(t.hud.santa, t.hud.santaHint, 'clear', 2.4); });
  ev.on('wave:cleared', () => showBanner(t.hud.waveCleared, '', 'clear', 1.6));
  ev.on('run:start', () => { banner.classList.remove('on'); buildTeam(); });
  function countFps(dt: number) {
    frames++;
    clock += dt;
    if (clock < 0.5) return;
    setFps(`${Math.round(frames / clock)} fps`);
    frames = clock = 0;
  }

  const el = h('div', 'hud-shared', top, team, banner, fps);
  return {
    el,
    render(dt: number, playing: boolean) {
      showFps(ctx.settings.values.showFps);
      countFps(dt);
      const { waves } = ctx, step = playing ? dt : 0;
      setWave(t.hud.wave(waves.wave, waves.total));
      const { goal, done, total, timeLeft, progress } = ctx.objectives, want = goal ? GOAL_ICON[goal] : 'skull';
      if (want !== sign) waveSign.replaceChildren(icon((sign = want)));
      setGoal(!!goal);
      if (goal) waveFill.style.setProperty('--place', GOAL_COLOR[goal]);
      setLeft(goal === 'ship' ? `${done}${timeLeft > 0 ? ` (${Math.ceil(timeLeft)}${t.units.seconds})` : ''}` : goal ? `${done}/${total}` : waves.remaining);
      fillWave(goal ? progress : waves.size ? 1 - waves.remaining / Math.max(waves.size, waves.remaining) : 0);
      const b = currentBoss(ctx);
      showBoss(!!b?.alive);
      if (b?.alive) {
        const f = Math.max(0, b.hp / b.maxHp);
        setBossName(t.enemy[b.type]);
        setBossHp(formatBig(Math.max(0, b.hp)));
        fillBoss(f);
        bossLagV = f > bossLagV ? f : Math.max(f, bossLagV - step * 0.35);
        fillBossLag(bossLagV);
      } else bossLagV = 1;

      if (bannerLeft > 0 && (bannerLeft -= step) <= 0) banner.classList.remove('on');
      showTeam(ctx.seats.length === 3);
      if (ctx.seats.length === 3) for (const x of rows) x.set();
    },
  };
}

export function createHud(ctx: Ctx): Hud {
  const parts: ReturnType<typeof createPart>[] = [], shared = createShared(ctx), el = h('div', 'hud', shared.el), setSplit = classSink(el, 'split');
  function part(seat: Seat) {
    const p = (parts[seat.index] ??= createPart(seat, seat.index === 0));
    if (p.el.parentElement !== el) el.insertBefore(p.el, shared.el);
    return p;
  }
  part(ctx.seats[0]!);
  // before the first event of the run, so that nobody misses it
  ctx.events.on('state', () => {
    for (const p of parts) if (p) p.el.hidden = true;
    for (const s of ctx.seats) part(s).el.hidden = false;
  });
  return {
    el,
    render(dt, playing) {
      setSplit(ctx.seats.length > 1);
      for (const s of ctx.seats) part(s).render(dt, playing);
      shared.render(dt, playing);
    },
  };
}

/** Restarts a CSS animation that is bound to a class. */
function replay(el: HTMLElement, cls: string) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

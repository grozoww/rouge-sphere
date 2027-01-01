import { Vector3 } from 'three';
import { nearestSeat } from '../core/coop';
import type { AudioSystem, Ctx, SfxId } from '../core/types';
import { Music, renderDrums } from './music';
import { SFX } from './sfx';
import { renderSound } from './synth';
import type { TrackId } from './tracks';

const VOICES = 30, VARIANTS = 2;
/** Pitch of every stone in the row, so the order can also be heard. */
const SIGN_NOTES = [1, 1.26, 1.5, 2];
/** At this distance in metres a sound is half as loud. */
const HALF_DISTANCE = 13;

export function createAudio(ctx: Ctx): AudioSystem {
  const buffers = new Map<SfxId, AudioBuffer[]>(), last = new Map<SfxId, number>(), offset = new Vector3();
  let ac: AudioContext | null = null, music: Music | null = null, active = 0, bossWave = false;
  let sfxBus!: GainNode, musicBus!: GainNode, duck!: GainNode, muffle!: BiquadFilterNode;

  // drawing the sounds needs no permission from the browser, so they are ready before the first click
  const drums = renderDrums();
  void (async () => {
    for (const id of Object.keys(SFX) as SfxId[]) {
      const def = SFX[id], list: AudioBuffer[] = [];
      for (let i = 0; i < VARIANTS; i++) list.push(await renderSound(def.play, def.length, 1 + i * def.jitter * 0.4));
      buffers.set(id, list);
    }
  })();

  /** The right track for the current moment. Nobody has to ask for music. */
  function pick(): TrackId | null {
    const s = ctx.game.state;
    if (s === 'gameover') return null;
    if (s === 'menu' || s === 'victory') return 'menu';
    return bossWave ? 'boss' : ctx.world.planet.id;
  }
  const retune = () => audio.music(pick());

  function mix(glide = 0.05) {
    if (!ac) return;
    const v = ctx.settings.values, s = ctx.game.state, t = ac.currentTime;
    sfxBus.gain.setTargetAtTime(v.master * v.sfx, t, glide);
    musicBus.gain.setTargetAtTime(v.master * v.music, t, glide);
    const quiet = s === 'paused' || s === 'inventory', soft = s === 'reward' || s === 'planetclear';
    duck.gain.setTargetAtTime(quiet ? 0.4 : soft ? 0.7 : 1, t, 0.15);
    muffle.frequency.setTargetAtTime(quiet ? 650 : 18000, t, 0.12);
  }

  function unlock() {
    if (!ac) {
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      const live = (ac = new AudioContext({ latencyHint: 'interactive' })), limiter = live.createDynamicsCompressor();
      limiter.threshold.value = -12; limiter.knee.value = 8; limiter.ratio.value = 8; limiter.attack.value = 0.003; limiter.release.value = 0.16;
      limiter.connect(live.destination);
      sfxBus = live.createGain(); musicBus = live.createGain(); duck = live.createGain(); muffle = live.createBiquadFilter();
      sfxBus.gain.value = musicBus.gain.value = 0;
      muffle.type = 'lowpass'; muffle.frequency.value = 18000;
      sfxBus.connect(limiter);
      duck.connect(muffle).connect(musicBus).connect(limiter);
      mix(0.01);
      void drums.then((d) => { music = new Music(live, duck, d); retune(); });
    }
    wake();
  }
  /** iOS reports `interrupted` after a call or an app switch. It may refuse to go on without a touch: the next one tries again. */
  function wake() { if (ac && ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ac?.suspend().catch(() => {}); else wake();
  });
  for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, unlock, { capture: true });

  const audio: AudioSystem = {
    play(id, o = {}) {
      const def = SFX[id], variants = buffers.get(id);
      if (!ac || ac.state !== 'running' || !variants) return;
      const t = ac.currentTime;
      if (t - (last.get(id) ?? -1) < def.gap || (active >= VOICES && !def.vital)) return;
      let volume = def.level * (o.volume ?? 1), pan = 0;
      if (o.pos) {
        // everybody sits in front of the same speakers: the closest player hears it best
        const { player, rig } = nearestSeat(ctx, o.pos).ctx, d = offset.subVectors(o.pos, player.pos).length() / HALF_DISTANCE;
        volume /= 1 + d * d;
        pan = Math.max(-0.8, Math.min(0.8, offset.dot(rig.right) / 18));
        if (volume < 0.012) return;
      }
      last.set(id, t);
      const src = ac.createBufferSource(), gain = ac.createGain(), panner = ac.createStereoPanner();
      src.buffer = variants[Math.floor(Math.random() * variants.length)]!;
      src.playbackRate.value = (o.pitch ?? 1) * (1 + (Math.random() * 2 - 1) * def.jitter);
      gain.gain.value = volume;
      panner.pan.value = pan;
      src.connect(gain).connect(panner).connect(sfxBus);
      active++;
      src.onended = () => { active--; panner.disconnect(); };
      src.start();
    },
    music(next) { music?.set(next); },
    render() {
      if (!music) return;
      music.intensity(ctx.game.state === 'playing' && ctx.waves.remaining > 0 ? 1 : 0);
      music.tick();
    },
  };

  const e = ctx.events, at = (id: SfxId, pos?: Vector3, volume = 1, pitch = 1) => audio.play(id, { pos, volume, pitch });
  e.on('settings', () => mix());
  e.on('state', () => { mix(); retune(); });
  e.on('planet:loaded', () => { bossWave = false; });
  e.on('wave:start', ({ boss }) => { bossWave = boss; at('wave_start', undefined, 1, boss ? 0.75 : 1); retune(); });
  e.on('wave:cleared', () => { bossWave = false; at('wave_clear'); retune(); });
  e.on('weapon:fired', ({ weapon }) => at(`shoot_${weapon.def.id}`));
  e.on('weapon:blocked', ({ feed }) => at(feed === 'clip' ? 'reload' : 'overheat', undefined, feed === 'charge' ? 0.6 : 1, feed === 'charge' ? 1.5 : 1));
  e.on('weapon:ready', () => at('equip', undefined, 0.8, 1.25));
  e.on('horde', ({ level }) => at('boss_roar', undefined, 0.5 + 0.1 * level, 1.5 - 0.15 * level));
  e.on('enemy:hit', ({ enemy, amount, crit, blocked }) => {
    if (blocked) at('hit', enemy.pos, 0.8, 1.9);
    else if (amount > 0) at(crit ? 'crit' : 'hit', enemy.pos, 1, enemy.boss ? 0.75 : 1);
  });
  e.on('enemy:killed', ({ enemy }) => at('enemy_die', enemy.pos, enemy.boss ? 1.6 : enemy.elite ? 1.3 : 1, enemy.boss ? 0.45 : Math.max(0.6, 1.25 - enemy.radius * 0.35)));
  e.on('player:hit', () => at('player_hurt'));
  e.on('player:died', () => at('player_die'));
  e.on('player:revived', () => at('wave_clear', undefined, 0.5, 1.3));
  e.on('player:dash', () => at('dash'));
  e.on('goal:start', ({ goal }) => { if (goal === 'ship') at('sleigh', undefined, 1, 0.6); });
  e.on('mirror:turned', () => at('ui_click', undefined, 1.2, 0.7));
  e.on('goal:step', ({ goal, lost }) => { if (lost) at('explosion', undefined, 0.5, 1.5); else if (goal !== 'signs') at('wave_clear', undefined, 0.7, 1.35); });
  e.on('sign:flash', ({ note }) => at('chime', undefined, 1, SIGN_NOTES[note]));
  e.on('plate:down', () => at('ui_click', undefined, 1.4, 0.5));
  e.on('cargo:taken', () => at('equip'));
  e.on('player:throw', () => at('shoot_disc', undefined, 1, 0.7));
  e.on('altar:used', ({ altar, pos }) => at(altar === 'duel' || altar === 'greed' ? 'boss_roar' : 'chest', pos, 0.8, altar === 'duel' ? 1.5 : 1.2));
  e.on('pickup', ({ kind, shared }) => shared || at(kind === 'chest' ? 'chest' : 'pickup', undefined, kind === 'health' ? 1.5 : 1, kind === 'health' ? 0.75 : 1));
  e.on('gear:found', () => at('chest', undefined, 0.7, 1.2));
  return audio;
}

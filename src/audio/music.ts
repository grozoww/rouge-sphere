import { renderSound, type Synth } from './synth';
import { TRACKS, type Drum, type TrackDef, type TrackId, type Voice } from './tracks';

const DRUMS: Record<Drum, { length: number; level: number; play(s: Synth): void }> = {
  kick: { length: 0.4, level: 0.75, play(s) { s.tone('sine', 150, 43, 0.34, 1, { glide: 0.09 }); s.noise('lowpass', 2500, 400, 0.02, 0.4); } },
  snare: { length: 0.26, level: 0.36, play(s) { s.noise('highpass', 1600, 1100, 0.18, 0.9); s.tone('triangle', 230, 150, 0.11, 0.8); } },
  hat: { length: 0.07, level: 0.14, play(s) { s.noise('highpass', 8500, 9500, 0.05, 1); } },
  tom: { length: 0.42, level: 0.42, play(s) { s.tone('sine', 165, 88, 0.32, 1, { glide: 0.14 }); s.noise('bandpass', 700, 400, 0.05, 0.35); } },
  wood: { length: 0.1, level: 0.22, play(s) { s.tone('sine', 880, 760, 0.06, 1, { fm: [1.6, 0.6] }); } },
  sleigh: { length: 0.2, level: 0.15, play(s) { s.noise('highpass', 7200, 6800, 0.09, 0.8); for (const [f, v] of [[5230, 0.5], [6170, 0.4], [7340, 0.3]] as const) s.tone('sine', f, f * 0.995, 0.16, v, { fm: [1.41, 0.5] }); } },
  metal: { length: 0.8, level: 0.24, play(s) { s.tone('square', 211, 205, 0.55, 0.4, { fm: [1.483, 2.6] }); s.noise('bandpass', 3100, 1700, 0.18, 0.7, { q: 2 }); } },
};
/** Two-operator FM: modulator ratio, depth, seconds. */
const VOICES: Record<Voice, readonly [ratio: number, depth: number, seconds: number]> = {
  bell: [3.5, 1.6, 1.9], pluck: [1, 1.8, 0.42], glass: [5.07, 0.9, 1.3], reed: [2, 2.6, 0.34],
};
const ARP_TONES = [0, 2, 4, 7, 4, 2, 9, 7];
/** How far ahead notes are handed to the audio clock. Frame hitches shorter than this are not heard. */
const LOOKAHEAD = 0.28;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** One playing track. Notes are made up bar by bar from the scale, chords and patterns of the track. */
class Player {
  private out: GainNode;
  private beat: GainNode;
  private wet: GainNode;
  private step = 0;
  private next: number;
  private motif: (number | null)[] = [];
  private walk = 4;
  /** Audio time after which this player can be thrown away. */
  dead = Infinity;

  constructor(private ac: BaseAudioContext, private def: TrackDef, private drums: Map<Drum, AudioBuffer>, dry: AudioNode, reverb: AudioNode, fade: number) {
    this.out = ac.createGain(); this.beat = ac.createGain(); this.wet = ac.createGain();
    this.out.connect(dry);
    this.beat.connect(this.out);
    this.beat.gain.value = def.calmBeat;
    this.wet.gain.value = def.reverb;
    this.out.connect(this.wet).connect(reverb);
    this.out.gain.setValueAtTime(0.0001, ac.currentTime);
    this.out.gain.linearRampToValueAtTime(def.level, ac.currentTime + fade);
    this.next = ac.currentTime + 0.06;
  }

  /** 0 = nobody to fight: drums stay in the background. */
  intensity(value: number) { this.beat.gain.setTargetAtTime(this.def.calmBeat + (1 - this.def.calmBeat) * value, this.ac.currentTime, 0.8); }

  stop(fade: number) {
    const t = this.ac.currentTime, g = this.out.gain, now = g.value;
    g.cancelScheduledValues(t);
    g.setValueAtTime(now, t);
    g.setTargetAtTime(0.0001, t, fade / 3);
    this.dead = t + fade * 1.6;
  }
  dispose() { this.out.disconnect(); this.beat.disconnect(); this.wet.disconnect(); }

  tick(until: number) {
    const len = 60 / this.def.bpm / 4, now = this.ac.currentTime;
    // the tab slept: go on from here instead of playing everything that was missed
    if (this.next < now - 0.1) this.next = now + 0.05;
    while (this.next < until && this.next < this.dead) {
      this.play(this.step, this.next + (this.step % 2 ? len * this.def.swing : 0), len);
      this.step++;
      this.next += len;
    }
  }

  private note(degree: number, octave: number): number {
    const { scale, root } = this.def, n = scale.length, o = Math.floor(degree / n);
    return root + scale[degree - o * n]! + 12 * (o + octave);
  }
  /** Four bars of melody: a random walk over the scale, with rests. */
  private compose() {
    this.motif = Array.from({ length: 32 }, (_, i) => {
      const strong = i % 8 === 0;
      if (Math.random() > this.def.lead.density * (strong ? 1.7 : i % 2 ? 0.55 : 1)) return null;
      this.walk = Math.max(0, Math.min(9, this.walk + Math.round((Math.random() - 0.5) * 5)));
      return strong ? this.walk - (this.walk % 2) : this.walk;
    });
  }

  private play(step: number, t: number, len: number) {
    const { def } = this, { bass, arp, lead } = def, at = step % 16, bar = Math.floor(step / 16), chord = def.chords[bar % def.chords.length]!;
    if (step % 128 === 0) this.compose();
    if (at === 0) this.pad([chord, chord + 2, chord + 4, ...(def.pad.seventh ? [chord + 6] : [])], t, len * 16);
    const b = bass.pattern[at];
    if (b !== '.') this.bass(this.note(chord + (b === '5' ? 4 : b === '8' ? def.scale.length : 0), bass.octave), t, len * bass.hold);
    if (arp.pattern[at] !== '.' && Math.random() < arp.chance) {
      this.voice(arp.voice, this.note(chord + ARP_TONES[(at + bar * 3) % ARP_TONES.length]!, arp.octave), t, arp.level * (0.7 + Math.random() * 0.4), (at % 4) * 0.2 - 0.3);
    }
    // the melody rests every fourth bar
    const m = step % 2 === 0 && bar % 4 !== 3 ? this.motif[(step >> 1) % 32] : null;
    if (m !== null && m !== undefined) this.voice(lead.voice, this.note(m, lead.octave), t, lead.level, 0.15);
    const fill = bar % 8 === 7 && at >= 12;
    for (const [drum, pattern] of Object.entries(def.drums) as [Drum, string][]) {
      const c = pattern[step % pattern.length];
      if (c !== '.' || (fill && drum === def.fill)) this.drum(drum, t, c === 'o' ? 0.45 : 1);
    }
  }

  private pad(degrees: number[], t: number, dur: number) {
    const { ac, def } = this, f = ac.createBiquadFilter(), g = ac.createGain(), end = t + dur + 1.2, level = def.pad.level / degrees.length;
    f.type = 'lowpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(def.pad.cutoff * 0.55, t);
    f.frequency.linearRampToValueAtTime(def.pad.cutoff, t + dur * 0.5);
    f.frequency.linearRampToValueAtTime(def.pad.cutoff * 0.55, end);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + Math.min(1.4, dur * 0.35));
    g.gain.setValueAtTime(level, t + dur * 0.9);
    g.gain.linearRampToValueAtTime(0.0001, end);
    f.connect(g).connect(this.out);
    for (const d of degrees) for (const detune of [-7, 7]) {
      const osc = ac.createOscillator();
      osc.type = def.pad.wave; osc.frequency.value = hz(this.note(d, def.pad.octave)); osc.detune.value = detune + Math.random() * 3;
      osc.connect(f); osc.start(t); osc.stop(end);
    }
  }
  private bass(midi: number, t: number, dur: number) {
    const { ac } = this, { wave, cutoff, bite, level } = this.def.bass, osc = ac.createOscillator(), sub = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    osc.type = wave; osc.frequency.value = sub.frequency.value = hz(midi);
    f.type = 'lowpass'; f.Q.value = bite;
    f.frequency.setValueAtTime(cutoff, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(60, cutoff * 0.25), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(f); sub.connect(f); f.connect(g).connect(this.out);
    for (const o of [osc, sub]) { o.start(t); o.stop(t + dur + 0.02); }
  }
  private voice(kind: Voice, midi: number, t: number, level: number, pan: number) {
    const { ac } = this, [ratio, depth, dur] = VOICES[kind], f = hz(midi);
    const osc = ac.createOscillator(), mod = ac.createOscillator(), md = ac.createGain(), g = ac.createGain(), p = ac.createStereoPanner();
    osc.type = kind === 'reed' ? 'sawtooth' : 'sine';
    osc.frequency.value = f; mod.frequency.value = f * ratio;
    md.gain.setValueAtTime(f * depth, t); md.gain.exponentialRampToValueAtTime(f * 0.02 + 0.01, t + dur * 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    p.pan.value = pan;
    mod.connect(md).connect(osc.frequency); osc.connect(g).connect(p).connect(this.out);
    for (const o of [osc, mod]) { o.start(t); o.stop(t + dur + 0.02); }
  }
  private drum(kind: Drum, t: number, velocity: number) {
    const src = this.ac.createBufferSource(), g = this.ac.createGain();
    src.buffer = this.drums.get(kind)!;
    src.playbackRate.value = 0.97 + Math.random() * 0.06;
    g.gain.value = DRUMS[kind].level * velocity;
    src.connect(g).connect(this.beat);
    src.start(t);
  }
}

export async function renderDrums(): Promise<Map<Drum, AudioBuffer>> {
  const out = new Map<Drum, AudioBuffer>();
  for (const id of Object.keys(DRUMS) as Drum[]) out.set(id, await renderSound(DRUMS[id].play, DRUMS[id].length));
  return out;
}

export class Music {
  private reverb: ConvolverNode;
  private players: Player[] = [];
  private wanted: TrackId | null = null;
  private fight = 0;

  constructor(private ac: BaseAudioContext, private out: AudioNode, private drums: Map<Drum, AudioBuffer>) {
    const rate = ac.sampleRate, n = Math.floor(rate * 2.2), ir = ac.createBuffer(2, n, rate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    this.reverb = ac.createConvolver();
    this.reverb.buffer = ir;
    this.reverb.connect(out);
  }

  /** Cross-fades to another track. */
  set(track: TrackId | null, fade = 2) {
    if (track === this.wanted) return;
    this.wanted = track;
    for (const p of this.players) if (p.dead === Infinity) p.stop(fade);
    if (!track) return;
    const p = new Player(this.ac, TRACKS[track], this.drums, this.out, this.reverb, fade);
    p.intensity(this.fight);
    this.players.push(p);
  }
  intensity(value: number) {
    if (value === this.fight) return;
    this.fight = value;
    for (const p of this.players) p.intensity(value);
  }
  tick(lookahead = LOOKAHEAD) {
    const now = this.ac.currentTime;
    for (let i = this.players.length - 1; i >= 0; i--) {
      const p = this.players[i]!;
      if (now >= p.dead) { p.dispose(); this.players.splice(i, 1); } else p.tick(now + lookahead);
    }
  }
}

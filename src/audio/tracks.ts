import type { PlanetId } from '../core/types';

export type TrackId = 'menu' | PlanetId | 'boss';
export type Drum = 'kick' | 'snare' | 'hat' | 'tom' | 'wood' | 'metal' | 'sleigh';
export type Voice = 'bell' | 'pluck' | 'glass' | 'reed';

/** Patterns are 16ths: '.' = rest, 'x' = hit, 'o' = soft hit, '5' / '8' = fifth / octave of the chord. */
export interface TrackDef {
  bpm: number;
  /** MIDI note */
  root: number;
  scale: readonly number[];
  /** Scale degree of the chord in each bar. */
  chords: readonly number[];
  level: number;
  reverb: number;
  swing: number;
  /** Drum loudness while no enemies are around. */
  calmBeat: number;
  pad: { wave: OscillatorType; octave: number; cutoff: number; level: number; seventh?: boolean };
  bass: { wave: OscillatorType; octave: number; cutoff: number; bite: number; level: number; hold: number; pattern: string };
  arp: { voice: Voice; octave: number; level: number; chance: number; pattern: string };
  lead: { voice: Voice; octave: number; level: number; density: number };
  drums: Partial<Record<Drum, string>>;
  /** Drum that rolls at the end of every eighth bar. */
  fill?: Drum;
}

export const TRACKS: Record<TrackId, TrackDef> = {
  menu: {
    bpm: 68, root: 50, scale: [0, 2, 4, 6, 7, 9, 11], chords: [0, 4, 5, 1], level: 0.62, reverb: 0.55, swing: 0, calmBeat: 1,
    pad: { wave: 'sawtooth', octave: 0, cutoff: 850, level: 0.34, seventh: true },
    bass: { wave: 'sine', octave: -1, cutoff: 300, bite: 0.5, level: 0.3, hold: 12, pattern: 'x...............' },
    arp: { voice: 'bell', octave: 1, level: 0.07, chance: 0.5, pattern: 'x...x.....x...x.' },
    lead: { voice: 'glass', octave: 2, level: 0.05, density: 0.16 }, drums: {},
  },
  mossara: {
    bpm: 98, root: 45, scale: [0, 2, 3, 5, 7, 9, 10], chords: [0, 0, 3, 6, 0, 0, 5, 4], level: 0.62, reverb: 0.3, swing: 0.16, calmBeat: 0.45,
    pad: { wave: 'triangle', octave: 1, cutoff: 1100, level: 0.32, seventh: true },
    bass: { wave: 'triangle', octave: -1, cutoff: 480, bite: 2, level: 0.42, hold: 2.6, pattern: 'x..x..5...x..8..' },
    arp: { voice: 'pluck', octave: 1, level: 0.13, chance: 0.82, pattern: 'x.xx.x.xx.x.xx.x' },
    lead: { voice: 'bell', octave: 2, level: 0.055, density: 0.24 },
    drums: { kick: 'x.....x...x.....', tom: '...x..o....x.oo.', wood: 'o.x.o..xo.x.o.x.', hat: '..o...o...o...o.' }, fill: 'tom',
  },
  ruinara: {
    bpm: 92, root: 43, scale: [0, 1, 4, 5, 7, 8, 10], chords: [0, 0, 1, 0, 3, 0, 6, 1], level: 0.62, reverb: 0.5, swing: 0.1, calmBeat: 0.45,
    pad: { wave: 'triangle', octave: 1, cutoff: 900, level: 0.32, seventh: true },
    bass: { wave: 'triangle', octave: -1, cutoff: 460, bite: 2, level: 0.42, hold: 3, pattern: 'x.....x.x...5...' },
    arp: { voice: 'pluck', octave: 1, level: 0.11, chance: 0.75, pattern: 'x..x..x.x..x.x..' },
    lead: { voice: 'bell', octave: 2, level: 0.06, density: 0.26 },
    drums: { kick: 'x.......x..x....', tom: '..x.x.o...x.x.oo', wood: 'x..o..x..o..x.o.', metal: '............o...' }, fill: 'tom',
  },
  cindral: {
    bpm: 112, root: 40, scale: [0, 1, 3, 5, 7, 8, 10], chords: [0, 0, 1, 0, 0, 0, 5, 1], level: 0.6, reverb: 0.22, swing: 0, calmBeat: 0.4,
    pad: { wave: 'sawtooth', octave: 1, cutoff: 620, level: 0.3 },
    bass: { wave: 'sawtooth', octave: 0, cutoff: 760, bite: 7, level: 0.34, hold: 1.5, pattern: 'x.xx..x.x.xx..5.' },
    arp: { voice: 'reed', octave: 2, level: 0.035, chance: 0.6, pattern: '....x..x....x...' },
    lead: { voice: 'glass', octave: 2, level: 0.045, density: 0.16 },
    drums: { kick: 'x..x..x.x..x....', snare: '........x.......', metal: 'x.....o.....x...', hat: 'o.x.o.x.o.x.o.xx' }, fill: 'snare',
  },
  glacius: {
    bpm: 86, root: 42, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 5, 2, 6, 0, 5, 3, 4], level: 0.64, reverb: 0.6, swing: 0, calmBeat: 0.35,
    pad: { wave: 'sawtooth', octave: 1, cutoff: 980, level: 0.32, seventh: true },
    bass: { wave: 'sine', octave: 0, cutoff: 420, bite: 1, level: 0.4, hold: 5, pattern: 'x.....x...5.....' },
    arp: { voice: 'glass', octave: 2, level: 0.075, chance: 0.75, pattern: 'x.x.x.xxx.x.x.x.' },
    lead: { voice: 'bell', octave: 2, level: 0.06, density: 0.2 },
    drums: { kick: 'x.......x.o.....', snare: '....o.......x...', wood: '..o...o...o..o..', hat: 'o.o.o.o.o.o.o.o.' }, fill: 'wood',
  },
  arkholm: {
    bpm: 104, root: 38, scale: [0, 2, 3, 5, 7, 8, 11], chords: [0, 0, 5, 4, 0, 3, 5, 4], level: 0.6, reverb: 0.48, swing: 0, calmBeat: 0.4,
    pad: { wave: 'sawtooth', octave: 1, cutoff: 820, level: 0.3 },
    bass: { wave: 'triangle', octave: 0, cutoff: 520, bite: 3, level: 0.4, hold: 2, pattern: 'x...x.x.x...5.x.' },
    arp: { voice: 'pluck', octave: 2, level: 0.09, chance: 0.92, pattern: 'x.xxx.x.x.xxx.x.' },
    lead: { voice: 'reed', octave: 2, level: 0.035, density: 0.22 },
    drums: { kick: 'x.......x.......', snare: '....x.oo....x.o.', tom: 'x..o....x..o..oo', metal: '........o.......' }, fill: 'snare',
  },
  yulheim: {
    bpm: 116, root: 43, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 5, 3, 4, 0, 2, 1, 4], level: 0.6, reverb: 0.42, swing: 0.2, calmBeat: 0.5,
    pad: { wave: 'triangle', octave: 1, cutoff: 1250, level: 0.3, seventh: true },
    bass: { wave: 'triangle', octave: -1, cutoff: 560, bite: 1.5, level: 0.42, hold: 2.2, pattern: 'x...5...x...5.8.' },
    arp: { voice: 'bell', octave: 2, level: 0.055, chance: 0.8, pattern: 'x..xx.x.x..xx.x.' },
    lead: { voice: 'glass', octave: 2, level: 0.06, density: 0.34 },
    drums: { kick: 'x.......x.....o.', sleigh: 'x.o.x.o.x.o.x.oo', wood: '....x..o....x.o.', snare: '............o...' }, fill: 'tom',
  },
  boss: {
    bpm: 146, root: 36, scale: [0, 1, 4, 5, 7, 8, 10], chords: [0, 0, 1, 1, 0, 0, 5, 6], level: 0.6, reverb: 0.16, swing: 0, calmBeat: 1,
    pad: { wave: 'sawtooth', octave: 1, cutoff: 1500, level: 0.3 },
    bass: { wave: 'sawtooth', octave: 0, cutoff: 1050, bite: 6, level: 0.34, hold: 1.1, pattern: 'xx8xxx8xxx8xx858' },
    arp: { voice: 'reed', octave: 2, level: 0.05, chance: 0.95, pattern: 'x..x..x.x..x..x.' },
    lead: { voice: 'reed', octave: 2, level: 0.06, density: 0.34 },
    drums: { kick: 'x...x...x...x.x.', snare: '....x.......x..o', hat: '..x...x...x...x.', metal: 'x...............................', tom: '..........o..o..' }, fill: 'snare',
  },
};

import type { SfxId } from '../core/types';
import type { Synth } from './synth';

export interface SfxDef {
  play(s: Synth): void;
  /** Length of the rendered buffer in seconds. */
  length: number;
  /** Loudness in the mix, 0..1. */
  level: number;
  /** Shortest time between two of these, seconds. */
  gap: number;
  /** Random pitch, +- share. */
  jitter: number;
  /** Important sounds always get a voice. */
  vital?: boolean;
}
const seq = (notes: number[], step: number, f: (hz: number, at: number) => void) => notes.forEach((n, i) => f(440 * 2 ** ((n - 69) / 12), i * step));

export const SFX: Record<SfxId, SfxDef> = {
  shoot_blaster: { length: 0.2, level: 0.34, gap: 0.05, jitter: 0.06, play(s) {
    s.tone('square', 980, 190, 0.11, 0.5); s.tone('triangle', 640, 110, 0.15, 0.7); s.noise('highpass', 3500, 1800, 0.035, 0.5);
  } },
  shoot_scatter: { length: 0.4, level: 0.5, gap: 0.07, jitter: 0.06, play(s) {
    const d = s.drive(2.5);
    s.noise('lowpass', 5200, 320, 0.2, 1, { out: d }); s.tone('sine', 210, 44, 0.2, 1, { out: d });
    s.noise('bandpass', 2400, 900, 0.07, 0.8); s.noise('highpass', 3000, 3000, 0.03, 0.25, { at: 0.16 });
  } },
  shoot_pulse: { length: 0.16, level: 0.26, gap: 0.04, jitter: 0.08, play(s) {
    s.tone('sawtooth', 1500, 420, 0.075, 0.5); s.tone('sine', 760, 260, 0.1, 0.7, { fm: [2, 1.4] }); s.noise('highpass', 6000, 4000, 0.02, 0.3);
  } },
  shoot_rail: { length: 0.75, level: 0.56, gap: 0.1, jitter: 0.03, play(s) {
    const d = s.drive(3);
    s.tone('sawtooth', 2600, 70, 0.34, 0.8, { out: d, glide: 0.18 }); s.tone('sine', 130, 38, 0.4, 1, { out: d });
    s.noise('highpass', 7000, 1200, 0.16, 0.7); s.tone('sine', 3300, 2900, 0.6, 0.12, { fm: [1.41, 0.6] });
  } },
  shoot_arc: { length: 0.3, level: 0.32, gap: 0.09, jitter: 0.12, play(s) {
    for (let i = 0; i < 6; i++) {
      const at = i * 0.028 + Math.random() * 0.012;
      s.noise('bandpass', 2600 + Math.random() * 4500, 1500, 0.03, 0.9, { at, q: 3 }); s.tone('sawtooth', 180 + Math.random() * 900, 90, 0.035, 0.35, { at });
    }
    s.tone('square', 118, 100, 0.2, 0.25);
  } },
  shoot_launcher: { length: 0.55, level: 0.5, gap: 0.08, jitter: 0.05, play(s) {
    s.tone('sine', 190, 52, 0.24, 1); s.tone('triangle', 95, 60, 0.14, 0.7); s.noise('lowpass', 900, 250, 0.12, 0.8);
    s.noise('bandpass', 700, 2600, 0.42, 0.35, { at: 0.05, attack: 0.05, q: 1.2 });
  } },
  shoot_flamer: { length: 0.34, level: 0.24, gap: 0.11, jitter: 0.12, play(s) {
    s.noise('lowpass', 700, 1500, 0.32, 1, { attack: 0.06 }); s.noise('bandpass', 260, 420, 0.3, 0.8, { attack: 0.05, q: 1.5 }); s.noise('highpass', 5000, 3500, 0.12, 0.12, { attack: 0.03 });
  } },
  shoot_disc: { length: 0.42, level: 0.36, gap: 0.07, jitter: 0.05, play(s) {
    s.tone('triangle', 520, 1150, 0.3, 0.5, { fm: [1.5, 0.9] }); s.tone('sine', 1900, 2500, 0.34, 0.2, { fm: [2.76, 0.5] }); s.noise('bandpass', 1800, 4200, 0.16, 0.5, { q: 2 });
  } },
  shoot_snowball: { length: 0.22, level: 0.36, gap: 0.05, jitter: 0.08, play(s) {
    s.tone('sine', 170, 420, 0.07, 0.9); s.noise('lowpass', 2600, 700, 0.09, 0.9); s.noise('highpass', 5200, 3800, 0.05, 0.3, { at: 0.03 });
  } },
  shoot_icicle: { length: 0.42, level: 0.34, gap: 0.06, jitter: 0.06, play(s) {
    s.tone('sine', 2300, 3100, 0.3, 0.4, { fm: [2.76, 0.7] }); s.tone('triangle', 1250, 620, 0.09, 0.7); s.noise('highpass', 6500, 5000, 0.05, 0.6);
  } },
  shoot_cane: { length: 0.44, level: 0.36, gap: 0.07, jitter: 0.05, play(s) {
    for (let i = 0; i < 4; i++) s.noise('bandpass', 1500 + i * 350, 2600 + i * 350, 0.06, 0.6, { at: i * 0.075, attack: 0.02, q: 2 });
    s.tone('triangle', 660, 990, 0.12, 0.6); s.tone('sine', 1320, 1320, 0.3, 0.25, { at: 0.05, fm: [2, 0.4] });
  } },
  shoot_gift: { length: 0.5, level: 0.5, gap: 0.08, jitter: 0.05, play(s) {
    s.tone('sine', 220, 62, 0.2, 1); s.noise('lowpass', 1200, 300, 0.12, 0.8);
    for (const [hz, at] of [[784, 0.06], [988, 0.12], [1175, 0.18]] as const) s.tone('triangle', hz, hz, 0.16, 0.3, { at });
  } },
  sleigh: { length: 0.75, level: 0.42, gap: 0.3, jitter: 0.03, vital: true, play(s) {
    for (let i = 0; i < 4; i++) {
      const at = i * 0.16, v = i % 2 ? 0.55 : 1;
      s.noise('highpass', 7000, 6500, 0.07, 0.4 * v, { at });
      for (const f of [4180, 5230, 6170]) s.tone('sine', f, f * 0.995, 0.2, 0.28 * v, { at, fm: [1.41, 0.5] });
    }
  } },
  overheat: { length: 0.7, level: 0.42, gap: 0.2, jitter: 0.05, vital: true, play(s) {
    s.noise('highpass', 7000, 2600, 0.6, 0.8, { attack: 0.02 }); s.noise('bandpass', 3200, 1100, 0.45, 0.5, { q: 2 }); s.tone('square', 420, 120, 0.12, 0.4);
  } },
  reload: { length: 0.4, level: 0.42, gap: 0.1, jitter: 0.04, vital: true, play(s) {
    s.noise('bandpass', 1900, 1200, 0.05, 1, { q: 3 }); s.tone('square', 210, 110, 0.05, 0.5);
    s.noise('bandpass', 1300, 2400, 0.12, 0.5, { at: 0.1, attack: 0.03, q: 2 }); s.noise('bandpass', 2700, 1800, 0.05, 0.9, { at: 0.25, q: 3 });
  } },
  hit: { length: 0.1, level: 0.24, gap: 0.045, jitter: 0.14, play(s) {
    s.tone('triangle', 420, 130, 0.06, 0.9); s.noise('bandpass', 2300, 900, 0.045, 0.8, { q: 1.2 });
  } },
  crit: { length: 0.26, level: 0.36, gap: 0.06, jitter: 0.06, play(s) {
    s.tone('triangle', 620, 120, 0.1, 0.9); s.noise('highpass', 4200, 2500, 0.05, 0.7); s.tone('sine', 2100, 2060, 0.22, 0.45, { fm: [1.41, 0.8] });
  } },
  explosion: { length: 1.15, level: 0.62, gap: 0.075, jitter: 0.1, play(s) {
    const d = s.drive(3.2);
    s.noise('lowpass', 3800, 90, 0.85, 1, { out: d }); s.tone('sine', 125, 30, 0.6, 1, { out: d }); s.noise('highpass', 2500, 900, 0.07, 0.6);
    for (let i = 0; i < 7; i++) s.noise('bandpass', 700 + Math.random() * 2500, 500, 0.05, 0.28, { at: 0.16 + Math.random() * 0.6, q: 2 });
  } },
  enemy_die: { length: 0.42, level: 0.36, gap: 0.05, jitter: 0.16, play(s) {
    s.tone('sawtooth', 330, 58, 0.24, 0.5, { fm: [0.5, 1.2] }); s.noise('lowpass', 2300, 260, 0.17, 0.9);
    s.tone('sine', 190, 640, 0.07, 0.5, { at: 0.03 }); s.tone('sine', 260, 820, 0.06, 0.3, { at: 0.12 });
  } },
  enemy_shoot: { length: 0.3, level: 0.28, gap: 0.07, jitter: 0.1, play(s) {
    s.tone('sine', 250, 640, 0.09, 0.6); s.tone('triangle', 640, 170, 0.18, 0.7, { at: 0.06, fm: [0.5, 0.7] }); s.noise('bandpass', 1100, 500, 0.12, 0.5, { q: 2 });
  } },
  player_hurt: { length: 0.46, level: 0.62, gap: 0.12, jitter: 0.05, vital: true, play(s) {
    const d = s.drive(2.6);
    s.tone('sawtooth', 300, 75, 0.26, 0.8, { out: d }); s.tone('square', 455, 110, 0.18, 0.35, { out: d });
    s.noise('lowpass', 1900, 250, 0.16, 0.9); s.tone('sine', 880, 830, 0.36, 0.16, { at: 0.03 });
  } },
  player_die: { length: 2.1, level: 0.75, gap: 1, jitter: 0, vital: true, play(s) {
    const d = s.drive(2.4);
    s.noise('lowpass', 3000, 70, 1.3, 1, { out: d }); s.tone('sawtooth', 420, 32, 1.7, 0.6, { out: d }); s.tone('sine', 95, 28, 1.4, 1);
    seq([69, 65, 60, 53], 0.2, (hz, at) => s.tone('triangle', hz, hz * 0.94, 0.7, 0.35, { at }));
  } },
  dash: { length: 0.36, level: 0.42, gap: 0.08, jitter: 0.06, play(s) {
    s.noise('bandpass', 650, 3600, 0.24, 1, { attack: 0.03, q: 1.3 }); s.tone('sine', 200, 720, 0.16, 0.45); s.noise('highpass', 5000, 2600, 0.22, 0.18, { at: 0.06 });
  } },
  pickup: { length: 0.22, level: 0.24, gap: 0.045, jitter: 0.04, play(s) {
    seq([84, 91], 0.045, (hz, at) => s.tone('sine', hz, hz, 0.13, 0.7, { at, fm: [2, 0.4] }));
  } },
  chime: { length: 1.2, level: 0.42, gap: 0.05, jitter: 0, vital: true, play(s) {
    s.tone('sine', 523, 522, 1, 0.8, { fm: [3.5, 1.1] }); s.tone('sine', 1046, 1044, 0.6, 0.3, { fm: [2, 0.5] }); s.noise('bandpass', 2400, 1600, 0.04, 0.3, { q: 2 });
  } },
  chest: { length: 1.4, level: 0.55, gap: 0.3, jitter: 0, vital: true, play(s) {
    s.noise('bandpass', 500, 1500, 0.16, 0.6, { q: 3 }); s.tone('sine', 140, 70, 0.15, 0.8);
    seq([72, 76, 79, 84, 88], 0.075, (hz, at) => { s.tone('triangle', hz, hz, 0.7, 0.5, { at: at + 0.1 }); s.tone('sine', hz * 2, hz * 2, 0.5, 0.2, { at: at + 0.1, fm: [2, 0.5] }); });
  } },
  boss_roar: { length: 1.9, level: 0.85, gap: 0.6, jitter: 0.05, vital: true, play(s) {
    const d = s.drive(4);
    for (const [f, at] of [[92, 0], [69, 0.02], [138, 0.05]] as const) s.tone('sawtooth', f * 1.35, f * 0.55, 1.5, 0.6, { out: d, at, attack: 0.12, fm: [0.27, 1.6] });
    s.noise('bandpass', 420, 180, 1.5, 0.9, { out: d, attack: 0.15, q: 2 }); s.tone('sine', 58, 30, 1.7, 1, { attack: 0.05 });
  } },
  wave_start: { length: 1.5, level: 0.5, gap: 0.5, jitter: 0, vital: true, play(s) {
    s.noise('bandpass', 300, 2600, 0.5, 0.3, { attack: 0.4 }); s.tone('sine', 88, 42, 0.9, 1, { at: 0.42 });
    seq([50, 57, 62], 0, (hz) => { s.tone('sawtooth', hz, hz, 0.95, 0.28, { at: 0.42, attack: 0.02 }); s.tone('sawtooth', hz * 1.006, hz * 1.006, 0.95, 0.28, { at: 0.42, attack: 0.02 }); });
  } },
  wave_clear: { length: 1.8, level: 0.5, gap: 0.5, jitter: 0, vital: true, play(s) {
    seq([62, 66, 69, 74, 78], 0.09, (hz, at) => { s.tone('triangle', hz, hz, 1.1, 0.55, { at }); s.tone('sine', hz * 2, hz * 2, 0.7, 0.2, { at, fm: [2, 0.6] }); });
    s.noise('highpass', 6000, 9000, 1, 0.08, { at: 0.3, attack: 0.2 });
  } },
  ui_hover: { length: 0.06, level: 0.12, gap: 0.03, jitter: 0.03, vital: true, play(s) { s.tone('sine', 1250, 1420, 0.045, 0.6); } },
  ui_click: { length: 0.12, level: 0.3, gap: 0.03, jitter: 0.02, vital: true, play(s) {
    s.tone('triangle', 720, 380, 0.07, 0.8); s.noise('highpass', 4000, 3000, 0.015, 0.4); s.tone('sine', 1500, 1500, 0.06, 0.25, { at: 0.02 });
  } },
  ui_pick: { length: 0.9, level: 0.45, gap: 0.1, jitter: 0, vital: true, play(s) {
    s.tone('sine', 170, 60, 0.18, 0.8);
    seq([69, 76, 81], 0.06, (hz, at) => { s.tone('triangle', hz, hz, 0.6, 0.55, { at }); s.tone('sine', hz * 2.005, hz * 2.005, 0.4, 0.2, { at, fm: [1.5, 0.6] }); });
  } },
  equip: { length: 0.36, level: 0.4, gap: 0.06, jitter: 0.04, vital: true, play(s) {
    s.noise('bandpass', 2600, 1700, 0.04, 0.9, { q: 3 }); s.tone('square', 300, 150, 0.05, 0.4);
    s.noise('bandpass', 3800, 3000, 0.05, 0.9, { at: 0.09, q: 4 }); s.tone('triangle', 520, 780, 0.2, 0.5, { at: 0.1 });
  } },
  telegraph: { length: 0.5, level: 0.24, gap: 0.12, jitter: 0.03, play(s) {
    for (let i = 0; i < 3; i++) s.tone('square', 560 + i * 60, 540 + i * 60, 0.08, 0.35, { at: i * 0.12 });
    s.tone('sine', 280, 520, 0.42, 0.6, { attack: 0.1 });
  } },
};

/** Small toolbox to build sounds from oscillators and noise. Works on live and offline contexts. */
type Out = { out?: AudioNode; at?: number; attack?: number };

let noiseCache: { rate: number; data: Float32Array<ArrayBuffer> } | null = null;

export class Synth {
  private noiseBuffer: AudioBuffer;
  constructor(readonly ac: BaseAudioContext, readonly out: AudioNode, private pitch = 1) {
    if (noiseCache?.rate !== ac.sampleRate) noiseCache = { rate: ac.sampleRate, data: new Float32Array(ac.sampleRate * 2).map(() => Math.random() * 2 - 1) };
    this.noiseBuffer = ac.createBuffer(1, noiseCache.data.length, ac.sampleRate);
    this.noiseBuffer.copyToChannel(noiseCache.data, 0);
  }

  private env(gain: number, dur: number, o: Out): { node: GainNode; t: number } {
    const node = this.ac.createGain(), t = o.at ?? 0, a = o.attack ?? 0.002;
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, dur));
    node.connect(o.out ?? this.out);
    return { node, t };
  }

  /** Pitch glides from f0 to f1 while the sound fades. */
  tone(type: OscillatorType, f0: number, f1: number, dur: number, gain: number, o: Out & { fm?: [ratio: number, depth: number]; glide?: number } = {}) {
    const { node, t } = this.env(gain, dur, o), osc = this.ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0 * this.pitch, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(10, f1 * this.pitch), t + (o.glide ?? dur));
    if (o.fm) {
      const mod = this.ac.createOscillator(), depth = this.ac.createGain();
      mod.frequency.setValueAtTime(f0 * o.fm[0] * this.pitch, t);
      depth.gain.setValueAtTime(f0 * o.fm[1], t);
      depth.gain.exponentialRampToValueAtTime(1, t + dur);
      mod.connect(depth).connect(osc.frequency);
      mod.start(t); mod.stop(t + dur + 0.02);
    }
    osc.connect(node);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  /** Filtered noise; the filter moves from f0 to f1. */
  noise(filter: BiquadFilterType, f0: number, f1: number, dur: number, gain: number, o: Out & { q?: number } = {}) {
    const { node, t } = this.env(gain, dur, o), src = this.ac.createBufferSource(), f = this.ac.createBiquadFilter();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    f.type = filter;
    f.Q.value = o.q ?? 0.8;
    f.frequency.setValueAtTime(f0 * this.pitch, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * this.pitch), t + dur);
    src.connect(f).connect(node);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.02);
  }

  /** A node that distorts what is played into it. */
  drive(amount: number): AudioNode {
    const shaper = this.ac.createWaveShaper(), curve = new Float32Array(513);
    for (let i = 0; i < 513; i++) curve[i] = Math.tanh((i / 256 - 1) * amount);
    shaper.curve = curve;
    shaper.connect(this.out);
    return shaper;
  }
}

/** Draws one sound into a buffer once, so playing it later costs almost nothing. The peak is normalised. */
export async function renderSound(recipe: (s: Synth) => void, seconds: number, pitch = 1, rate = 44100): Promise<AudioBuffer> {
  const ac = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate);
  recipe(new Synth(ac, ac.destination, pitch));
  const buffer = await ac.startRendering(), data = buffer.getChannelData(0);
  let peak = 0;
  for (const x of data) peak = Math.max(peak, Math.abs(x));
  const k = peak > 0 ? 0.9 / peak : 1, tail = Math.min(data.length, rate * 0.01);
  for (let i = 0; i < data.length; i++) data[i]! *= k * Math.min(1, (data.length - i) / tail);
  return buffer;
}

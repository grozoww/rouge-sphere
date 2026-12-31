import {
  BufferAttribute, Color, CustomBlending, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Mesh, OneFactor,
  OneMinusSrcAlphaFactor, ShaderMaterial, type IUniform, type Vector3,
} from 'three';

export const enum Kind { Glow, Spark, Smoke, Chunk, Flash }

const STRIDE = 16;
const color = new Color();

export interface Particle {
  kind: Kind;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  color: Color;
  life: number;
  size: number;
  /** size at the end of life = size * grow */
  grow: number;
  gravity: number;
  drag: number;
  /** Opacity, 0..1. */
  alpha: number;
  /** Fades out in front of the player, so a blast never hides them for long. */
  clears: boolean;
}

/**
 * One draw call for every short-lived particle. The CPU only writes a slot when a particle is born;
 * the vertex shader works out the whole flight from the birth data. Old slots are reused in a ring.
 */
export class Particles {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private data: Float32Array;
  private buffer: InstancedInterleavedBuffer;
  private next = 0;
  private from = 0;
  private dirty = 0;
  private limit: number;
  /** Fill this and call emit(). */
  readonly p: Particle = { kind: Kind.Glow, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, color: new Color(), life: 1, size: 1, grow: 0, gravity: 0, drag: 0, alpha: 1, clears: false };

  constructor(private capacity: number, private uTime: IUniform<number>, uRadius: IUniform<number>, uPlayer: IUniform<Vector3>) {
    this.limit = capacity;
    this.data = new Float32Array(capacity * STRIDE);
    this.buffer = new InstancedInterleavedBuffer(this.data, STRIDE, 1);
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    (['aPos:3', 'aBirth:1', 'aVel:3', 'aLife:1', 'aColor:3', 'aKind:1', 'aMove:4'] as const).reduce((offset, spec) => {
      const [name, size] = spec.split(':') as [string, string];
      g.setAttribute(name, new InterleavedBufferAttribute(this.buffer, Number(size), offset));
      return offset + Number(size);
    }, 0);
    g.instanceCount = capacity;
    const material = new ShaderMaterial({
      uniforms: { uTime, uRadius, uPlayer }, transparent: true, depthWrite: false,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */`
        attribute vec3 aPos, aVel, aColor; attribute float aBirth, aLife, aKind; attribute vec4 aMove;
        uniform float uTime, uRadius; uniform vec3 uPlayer;
        varying vec2 vUv; varying vec3 vColor, vClear; varying float vT, vKind, vSeed, vAlpha;
        void main() {
          float kind = floor(aKind + .001), age = uTime - aBirth;
          vUv = position.xy; vColor = aColor; vKind = kind; vAlpha = 1. - (aKind - kind) / .9; vT = age / max(aLife, 1e-4); vSeed = fract(aBirth * 7.13 + aPos.x * 3.7 + aVel.y * 1.9);
          if (aLife <= 0. || vT >= 1. || vT < 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
          float drag = max(abs(aMove.w), .001), reach = (1. - exp(-drag * age)) / drag;
          vec3 up = normalize(aPos), p = aPos + aVel * reach - up * (.5 * aMove.z * age * age);
          float size = aMove.x * mix(1., aMove.y, kind == 2. ? 1. - (1. - vT) * (1. - vT) : vT);
          p = normalize(p) * max(length(p), uRadius + min(size, .12));
          vec4 mv = viewMatrix * vec4(p, 1.); vec2 off = position.xy;
          if (kind == 1.) {
            // stretched along the flight, as seen on screen
            vec3 v = mat3(viewMatrix) * (aVel * exp(-drag * age) - up * aMove.z * age); float len = length(v.xy);
            vec2 d = len > .001 ? v.xy / len : vec2(1., 0.);
            off = d * off.x * (1. + min(len * .16, 5.)) + vec2(-d.y, d.x) * off.y * .5;
          } else {
            float a = vSeed * 6.283 + (kind == 3. ? age * (6. + 8. * vSeed) : age * (vSeed - .5)), c = cos(a), s = sin(a);
            off = mat2(c, s, -s, c) * off;
          }
          mv.xy += off * size;
          // where this point covers the picture, in metres from the player; z = how much to clear by now
          vec3 who = (viewMatrix * vec4(uPlayer, 1.)).xyz;
          vClear = vec3(mv.xy * who.z / mv.z - who.xy, aMove.w < 0. ? smoothstep(.03, .13, age) : 0.);
          gl_Position = projectionMatrix * mv;
          // pull the depth towards the camera, or the ground would cut the sprite in half
          vec4 front = projectionMatrix * (mv + vec4(0., 0., size, 0.));
          gl_Position.z = front.z / front.w * gl_Position.w;
        }`,
      fragmentShader: /* glsl */`
        varying vec2 vUv; varying vec3 vColor, vClear; varying float vT, vKind, vSeed, vAlpha;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          float r = length(vUv), fade = 1. - vT, a, solid = 0.; vec3 c = vColor;
          if (vKind < .5) { a = pow(max(0., 1. - r), 1.6); c = mix(c, vec3(1.), smoothstep(.5, 1., a) * .6); a *= fade; }
          else if (vKind < 1.5) { a = max(0., 1. - r); a = smoothstep(0., .5, a); c = mix(c, vec3(1.), a * .55 * fade); a *= smoothstep(0., .35, fade); }
          else if (vKind < 2.5) {
            float puff = n(vUv * 2.2 + vSeed * 40.) * .6 + n(vUv * 5. + vSeed * 80.) * .4;
            a = smoothstep(1., .35, r + (puff - .5) * .9) * fade * fade * .62; c *= .65 + .6 * puff + .25 * vUv.y; solid = 1.;
          }
          else if (vKind < 3.5) { if (max(abs(vUv.x), abs(vUv.y)) + min(abs(vUv.x), abs(vUv.y)) * .5 > 1.) discard; a = smoothstep(0., .2, fade); c *= .75 + .5 * step(0., vUv.x + vUv.y * .4); solid = 1.; }
          else {
            float ang = atan(vUv.y, vUv.x), spike = pow(abs(cos(ang * 3. + vSeed * 6.)), 6.) * .5 + .5;
            a = max(smoothstep(spike, 0., r), smoothstep(.55, 0., r)); c = mix(c, vec3(1.), smoothstep(.2, .8, a)); a *= fade;
          }
          a *= vAlpha * mix(1., mix(.08, 1., smoothstep(.7, 2., length(vClear.xy))), vClear.z);
          if (a < .004) discard;
          gl_FragColor = vec4(linearToOutputTexel(vec4(c, 1.)).rgb * a, a * solid);
        }`,
    });
    this.mesh = new Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 60;
  }

  /** Only the first `share` of the ring is used on lower quality. */
  setBudget(share: number) {
    this.limit = Math.max(64, Math.round(this.capacity * share));
    this.mesh.geometry.instanceCount = this.limit;
    if (this.next >= this.limit) this.next = 0;
  }

  emit() {
    const { p, data } = this, o = this.next * STRIDE;
    data[o] = p.x; data[o + 1] = p.y; data[o + 2] = p.z; data[o + 3] = this.uTime.value;
    data[o + 4] = p.vx; data[o + 5] = p.vy; data[o + 6] = p.vz; data[o + 7] = p.life;
    data[o + 8] = p.color.r; data[o + 9] = p.color.g; data[o + 10] = p.color.b; data[o + 11] = p.kind + (1 - p.alpha) * 0.9; // the fraction carries the transparency
    data[o + 12] = p.size; data[o + 13] = p.grow; data[o + 14] = p.gravity; data[o + 15] = p.clears ? -Math.max(p.drag, 0.001) : p.drag; // the sign carries `clears`
    if (!this.dirty) this.from = this.next;
    this.dirty++;
    this.next = (this.next + 1) % this.limit;
  }

  /** Upload the slots written since the last frame. */
  flush() {
    if (!this.dirty) return;
    if (this.dirty >= this.limit) this.buffer.addUpdateRange(0, this.limit * STRIDE);
    else {
      const tail = Math.min(this.dirty, this.limit - this.from);
      this.buffer.addUpdateRange(this.from * STRIDE, tail * STRIDE);
      if (tail < this.dirty) this.buffer.addUpdateRange(0, (this.dirty - tail) * STRIDE);
    }
    this.buffer.needsUpdate = true;
    this.dirty = 0;
  }

  clear() {
    this.data.fill(0);
    this.buffer.clearUpdateRanges();
    this.buffer.needsUpdate = true;
    this.next = this.dirty = 0;
  }
}

const cache = new Map<string, Color>();
/** Parsed colour, shared. Do not change the result. */
export function parse(style: string): Color {
  let c = cache.get(style);
  if (!c) cache.set(style, (c = color.clone().set(style)));
  return c;
}
/** Random unit vector mixed with a direction: 0 = any direction, 1 = straight. */
export function scatter(out: Vector3, dir: Vector3, focus: number): Vector3 {
  const z = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - z * z), k = 1 - focus;
  return out.set(Math.cos(a) * r * k + dir.x * focus, z * k + dir.y * focus, Math.sin(a) * r * k + dir.z * focus);
}

import {
  BufferAttribute, CustomBlending, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor,
  ShaderMaterial, type Color, type IUniform, type Vector3,
} from 'three';

export const enum Decal { Telegraph, Ring, Glow, Scorch }

const MAX = 160, RINGS = 10, SEGMENTS = 44;

/** Unit disc as (radius, angle), bent onto the sphere in the vertex shader. */
function disc(): InstancedBufferGeometry {
  const pos: number[] = [], index: number[] = [];
  for (let r = 0; r <= RINGS; r++) for (let s = 0; s <= SEGMENTS; s++) pos.push(r / RINGS, (s / SEGMENTS) * Math.PI * 2, 0);
  const w = SEGMENTS + 1;
  for (let r = 0; r < RINGS; r++) for (let s = 0; s < SEGMENTS; s++) { const a = r * w + s; index.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  return g;
}

/** Circles painted on the ground: warnings, shock rings, light pools, scorch marks. One draw call. */
export class Decals {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private center = new InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  private color = new InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  /** radius, birth, duration, kind */
  private data = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private count = 0;

  constructor(private uTime: IUniform<number>, uRadius: IUniform<number>) {
    const g = disc();
    for (const a of [this.center, this.color, this.data]) a.setUsage(DynamicDrawUsage);
    g.setAttribute('aCenter', this.center); g.setAttribute('aColor', this.color); g.setAttribute('aData', this.data);
    g.instanceCount = 0;
    const material = new ShaderMaterial({
      uniforms: { uTime, uRadius }, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */`
        attribute vec3 aCenter, aColor; attribute vec4 aData; uniform float uTime, uRadius;
        varying vec2 vPolar; varying vec3 vColor; varying float vT, vKind, vSize, vAge;
        void main() {
          vAge = uTime - aData.y; vT = clamp(vAge / aData.z, 0., 1.); vKind = aData.w; vSize = aData.x; vColor = aColor; vPolar = position.xy;
          vec3 up = aCenter, t1 = normalize(cross(abs(up.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), up)), t2 = cross(up, t1);
          float a = position.x * vSize / uRadius;
          vec3 p = (up * cos(a) + (t1 * cos(position.y) + t2 * sin(position.y)) * sin(a)) * (uRadius + .05);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: /* glsl */`
        varying vec2 vPolar; varying vec3 vColor; varying float vT, vKind, vSize, vAge;
        void main() {
          float r = vPolar.x, m = r * vSize; vec3 c = vColor; float a = 0., solid = 0.;
          if (vKind < .5) {
            float line = smoothstep(.16, .06, vSize - m), front = vT * vSize, last = smoothstep(.82, 1., vT);
            float fill = step(m, front), edge = smoothstep(.35, 0., front - m) * fill;
            float dash = smoothstep(.1, .3, sin(vPolar.y * 18. + vAge * 5.)) * smoothstep(.55, .45, vSize - m) * step(.22, vSize - m);
            a = max(line, max(fill * (.26 + .30 * last * (.5 + .5 * sin(vAge * 50.))), max(edge * .75, dash * .5)));
            a = max(a, .10) * smoothstep(0., .06, vT + .02);
            c = mix(c, vec3(1., .95, .85), max(line * .55, edge * .5)); solid = .55;
          } else if (vKind < 1.5) {
            float e = 1. - pow(1. - vT, 3.), front = e * vSize, w = .12 + vSize * .16 * (1. - vT);
            float d = front - m;
            a = smoothstep(w, 0., d) * smoothstep(-.10, 0., d) * (1. - vT); c = mix(c, vec3(1.), a * .6);
          } else if (vKind < 2.5) { a = pow(1. - r, 2.) * (1. - vT) * .85; }
          else { a = smoothstep(1., .25, r * (1. + .10 * sin(vPolar.y * 5.) + .06 * sin(vPolar.y * 11.))) * .5 * smoothstep(1., .5, vT); solid = 1.; }
          if (a < .004) discard;
          gl_FragColor = vec4(linearToOutputTexel(vec4(c, 1.)).rgb * a, a * solid);
        }`,
    });
    this.mesh = new Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 55;
  }

  add(kind: Decal, pos: Vector3, radius: number, duration: number, color: Color) {
    // full: drop the oldest decoration, never a warning
    if (this.count === MAX) { let i = 0; while (i < MAX - 1 && this.data.getW(i) === Decal.Telegraph) i++; this.remove(i); }
    const i = this.count++, len = pos.length();
    this.center.setXYZ(i, pos.x / len, pos.y / len, pos.z / len);
    this.color.setXYZ(i, color.r, color.g, color.b);
    this.data.setXYZW(i, radius, this.uTime.value, Math.max(0.01, duration), kind);
    this.touch();
  }
  private remove(i: number) {
    const last = --this.count;
    if (i !== last) for (const a of [this.center, this.color, this.data]) a.copyAt(i, a, last);
  }
  private touch() {
    this.mesh.geometry.instanceCount = this.count;
    this.center.needsUpdate = this.color.needsUpdate = this.data.needsUpdate = true;
  }
  flush() {
    const before = this.count, now = this.uTime.value;
    for (let i = this.count - 1; i >= 0; i--) if (now - this.data.getY(i) > this.data.getZ(i)) this.remove(i);
    if (this.count !== before) this.touch();
  }
  clear() { this.count = 0; this.touch(); }
}

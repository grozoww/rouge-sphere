import {
  AdditiveBlending, BufferAttribute, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial,
  type Color, type IUniform, type Vector3,
} from 'three';

const MAX = 64, STEPS = 28;
/** Points given on the ground are lifted to chest height, or half of the beam would be inside the planet. */
const MIN_HEIGHT = 0.8;

/** Ribbons that follow the curve of the planet. One draw call. */
export class Beams {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private from = new InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  private to = new InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  private color = new InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  /** width, birth, duration, jagged */
  private data = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private all = [this.from, this.to, this.color, this.data];
  private count = 0;

  constructor(private uTime: IUniform<number>, private uRadius: IUniform<number>) {
    const g = new InstancedBufferGeometry(), pos: number[] = [], index: number[] = [];
    for (let i = 0; i <= STEPS; i++) pos.push(i / STEPS, -1, 0, i / STEPS, 1, 0);
    for (let i = 0; i < STEPS; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(index);
    for (const a of this.all) a.setUsage(DynamicDrawUsage);
    g.setAttribute('aFrom', this.from); g.setAttribute('aTo', this.to); g.setAttribute('aColor', this.color); g.setAttribute('aData', this.data);
    g.instanceCount = 0;
    const material = new ShaderMaterial({
      uniforms: { uTime }, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
      vertexShader: /* glsl */`
        attribute vec3 aFrom, aTo, aColor; attribute vec4 aData; uniform float uTime;
        varying float vSide, vT, vAlong; varying vec3 vColor;
        float h(float n) { return fract(sin(n * 91.7) * 43758.5) * 2. - 1.; }
        float ang;
        vec3 arc(float k) {
          float la = length(aFrom), lb = length(aTo); vec3 a = aFrom / la, b = aTo / lb;
          vec3 d = ang < .001 ? normalize(mix(a, b, k)) : (a * sin((1. - k) * ang) + b * sin(k * ang)) / sin(ang);
          return d * mix(la, lb, k);
        }
        vec3 bolt(float k) {
          vec3 p = arc(k);
          if (aData.w > .5) {
            float dist = max(length(aTo - aFrom), .5), beat = floor(uTime * 28.) + aData.y * 13., i = floor(k * ${STEPS}. + .5);
            float env = sin(k * 3.14159) * min(dist * .09, .75) * step(.001, k) * step(k, .999);
            vec3 up = normalize(p), side = normalize(cross(up, aTo - aFrom + up * .001));
            p += (side * h(i * 1.7 + beat) + up * h(i * 2.3 + beat * 1.3) * .5) * env;
          }
          return p;
        }
        void main() {
          ang = acos(clamp(dot(normalize(aFrom), normalize(aTo)), -1., 1.));
          vT = clamp((uTime - aData.y) / aData.z, 0., 1.); vSide = position.y; vAlong = position.x; vColor = aColor;
          vec3 p = bolt(position.x), t = bolt(min(1., position.x + ${(1 / STEPS).toFixed(5)})) - bolt(max(0., position.x - ${(1 / STEPS).toFixed(5)}));
          vec3 side = normalize(cross(t, cameraPosition - p) + 1e-6);
          gl_Position = projectionMatrix * viewMatrix * vec4(p + side * position.y * aData.x * 2.4 * (1. - vT * .5), 1.);
        }`,
      fragmentShader: /* glsl */`
        varying float vSide, vT, vAlong; varying vec3 vColor;
        void main() {
          float d = abs(vSide), core = smoothstep(.34, .16, d), glow = pow(1. - d, 2.2) * .75, fade = 1. - vT * vT;
          float ends = smoothstep(0., .015, vAlong) * smoothstep(1., .985, vAlong);
          vec3 c = mix(vColor, vec3(1.), .8) * core + vColor * glow;
          gl_FragColor = vec4(linearToOutputTexel(vec4(c * fade, 1.)).rgb * mix(.6, 1., ends), 1.);
        }`,
    });
    this.mesh = new Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 62;
  }

  add(from: Vector3, to: Vector3, color: Color, width: number, duration: number, jagged: boolean) {
    if (this.count === MAX) this.remove(0);
    const i = this.count++, low = this.uRadius.value + MIN_HEIGHT, a = Math.max(1, low / from.length()), b = Math.max(1, low / to.length());
    this.from.setXYZ(i, from.x * a, from.y * a, from.z * a);
    this.to.setXYZ(i, to.x * b, to.y * b, to.z * b);
    this.color.setXYZ(i, color.r, color.g, color.b);
    this.data.setXYZW(i, width, this.uTime.value, Math.max(0.01, duration), jagged ? 1 : 0);
    this.touch();
  }
  private remove(i: number) {
    const last = --this.count;
    if (i !== last) for (const a of this.all) a.copyAt(i, a, last);
  }
  private touch() {
    this.mesh.geometry.instanceCount = this.count;
    for (const a of this.all) a.needsUpdate = true;
  }
  flush() {
    const before = this.count, now = this.uTime.value;
    for (let i = this.count - 1; i >= 0; i--) if (now - this.data.getY(i) > this.data.getZ(i)) this.remove(i);
    if (this.count !== before) this.touch();
  }
  clear() { this.count = 0; this.touch(); }
}

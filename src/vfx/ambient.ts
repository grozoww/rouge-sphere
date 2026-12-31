import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, NormalBlending, Points, ShaderMaterial, Vector3, Vector4 } from 'three';
import type { Theme } from '../world/themes';

/** Edge of the box around the player that the particles wrap in, metres. */
const BOX = 44;
const viewport = new Vector4();

/** Spores, embers or snow in the air around the player. World-anchored: running moves through them. */
export class Ambient {
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  private full: number;
  private drift: Vector3;

  constructor(theme: Theme, radius: number) {
    const a = theme.ambient, seeds = new Float32Array(a.count * 3).map(() => Math.random()), g = new BufferGeometry();
    this.full = a.count;
    g.setAttribute('position', new BufferAttribute(seeds, 3));
    this.drift = new Vector3();
    const material = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uCenter: { value: new Vector3() }, uDrift: { value: this.drift }, uRadius: { value: radius }, uScale: { value: 800 },
        uA: { value: new Color(a.color) }, uB: { value: new Color(a.color2) }, uLook: { value: new Vector3(a.size, a.wobble, a.twinkle) },
      },
      transparent: true, depthWrite: false, blending: a.additive ? AdditiveBlending : NormalBlending,
      vertexShader: /* glsl */`
        uniform float uTime, uRadius, uScale; uniform vec3 uCenter, uDrift, uA, uB, uLook; varying vec3 vColor; varying float vA;
        void main() {
          float seed = fract(position.x * 17.3 + position.y * 31.7);
          vec3 p = position * ${BOX}. + uDrift * (.6 + .8 * seed);
          p += uLook.y * vec3(sin(uTime * (.4 + seed) + position.y * 40.), sin(uTime * (.5 + seed * .7) + position.z * 40.), cos(uTime * (.45 + seed * .8) + position.x * 40.));
          p = mod(p - uCenter, ${BOX}.) - ${BOX / 2}.;
          float edge = 1. - smoothstep(${BOX * 0.36}, ${BOX / 2}., length(p)); p += uCenter;
          float h = length(p) - uRadius;
          vA = edge * smoothstep(.05, .5, h) * smoothstep(13., 7., h) * mix(1., .35 + .65 * sin(uTime * (2. + 5. * seed) + seed * 60.), uLook.z);
          vColor = mix(uA, uB, step(.6, seed));
          vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          if (vA < .01) { gl_Position = vec4(2., 2., 2., 1.); }
          gl_PointSize = max(1.5, uLook.x * (.6 + 1.2 * seed) * uScale / -mv.z);
        }`,
      fragmentShader: 'varying vec3 vColor; varying float vA; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .15, d) * vA; if (a < .01) discard; gl_FragColor = vec4(linearToOutputTexel(vec4(mix(vColor, vec3(1.), smoothstep(.5, 0., d) * .4), 1.)).rgb, a * .85); }',
    });
    this.points = new Points(g, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 58;
    this.points.onBeforeRender = (renderer, _s, camera) => { material.uniforms.uScale!.value = renderer.getCurrentViewport(viewport).w * 0.5 * camera.projectionMatrix.elements[5]!; };
  }

  setBudget(share: number) { this.points.geometry.setDrawRange(0, Math.round(this.full * share)); }

  render(dt: number, center: Vector3, wind: Vector3, theme: Theme) {
    const u = this.points.material.uniforms, len = center.length(), a = theme.ambient;
    u.uTime!.value += dt;
    this.drift.addScaledVector(center, (a.rise * dt) / len).addScaledVector(wind, a.wind * dt);
  }

  /** The box stands around the player of the next picture. */
  view(center: Vector3) { (this.points.material.uniforms.uCenter!.value as Vector3).copy(center); }

  dispose() { this.points.geometry.dispose(); this.points.material.dispose(); }
}

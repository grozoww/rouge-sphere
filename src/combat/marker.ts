import { Color, DoubleSide, Mesh, RingGeometry, ShaderMaterial } from 'three';
import { COOP } from '../core/coop';

/** Radius of the ring under a standing player, metres. */
const FEET = 0.95;

/**
 * Ring on the ground. In co-op under every player in their colour: when they are down it grows to the distance from which a teammate
 * can help, and fills up while they do. The places of the map goals use the same ring with their own size.
 */
export class Marker {
  readonly mesh: Mesh<RingGeometry, ShaderMaterial>;
  private size = FEET;

  constructor() {
    const material = new ShaderMaterial({
      uniforms: { uColor: { value: new Color() }, uSize: { value: FEET }, uRadius: { value: 28 }, uDown: { value: 0 }, uHelp: { value: 0 }, uTime: { value: 0 } },
      transparent: true, depthWrite: false, side: DoubleSide,
      vertexShader: `
        uniform float uSize, uRadius; varying vec2 vAt;
        void main() {
          vAt = position.xy;
          vec2 p = position.xy * uSize;
          // follows the curve of the planet, a little above the ground
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, 0.06 - dot(p, p) / (2.0 * uRadius), p.y, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uSize, uDown, uHelp, uTime; varying vec2 vAt;
        void main() {
          float r = length(vAt), line = 0.13 / uSize, soft = fwidth(r) + 1e-4;
          float ring = smoothstep(1.0 - line - soft, 1.0 - line, r);
          float turn = fract(atan(vAt.x, vAt.y) / 6.2832 + 1.0), done = step(turn, uHelp);
          float dash = step(0.35, fract(turn * 20.0 + uTime * 0.6));
          float a = ring * mix(0.85, max(done, dash * 0.7), uDown);
          a = max(a, uDown * (0.10 + 0.05 * sin(uTime * 5.0) + 0.28 * done));
          gl_FragColor = vec4(uColor, a);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new Mesh(new RingGeometry(0.001, 1, 48, 6), material);
    this.mesh.renderOrder = 1;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  setTeam(color: string | null) {
    this.mesh.visible = color !== null;
    if (color) (this.mesh.material.uniforms.uColor!.value as Color).set(color);
    this.size = FEET;
  }
  render(dt: number, radius: number, down: boolean, help: number, wide: number = COOP.helpRange) {
    if (!this.mesh.visible) return;
    const u = this.mesh.material.uniforms;
    this.size += ((down ? wide : FEET) - this.size) * (1 - Math.exp(-8 * dt));
    u.uSize!.value = this.size;
    u.uRadius!.value = radius;
    u.uDown!.value = down ? 1 : 0;
    u.uHelp!.value = help;
    u.uTime!.value += dt;
  }
}

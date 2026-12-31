import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Points,
  Quaternion, RingGeometry, ShaderMaterial, SphereGeometry, Vector3, Vector4, type IUniform, type WebGLCubeRenderTarget, type WebGLRenderer,
} from 'three';
import { Rng } from '../core/rng';
import { bakeCube } from './bake';
import { LIMB, NOISE } from './glsl';
import type { Theme } from './themes';

const viewport = new Vector4();
const FAR = 480, MOON_DISTANCE = 300, STARS = 1500;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Nebula, stars, aurora, the glow of the atmosphere around the planet, and other worlds. */
export class Sky {
  readonly root = new Group();
  private follow = new Group();
  private uniforms: Record<string, IUniform>;
  private nebula: WebGLCubeRenderTarget | null = null;
  private look: Record<string, IUniform>;
  private trash: { dispose(): void }[] = [];

  constructor(private renderer: WebGLRenderer, theme: Theme, radius: number, seed: number, mapSize: number) {
    const rng = new Rng(seed), s = theme.sky;
    this.look = { uDeep: { value: new Color(s.deep) }, uA: { value: new Color(s.nebulaA) }, uB: { value: new Color(s.nebulaB) }, uSeed: { value: rng.range(0, 50) } };
    this.uniforms = {
      uNebula: { value: null }, uTime: { value: 0 }, uRadius: { value: radius }, uAtmoHeight: { value: s.atmosphereHeight },
      uAtmo: { value: new Color(s.atmosphere) }, uAuroraB: { value: new Color(s.nebulaB).lerp(new Color('#c080ff'), 0.6) },
    };
    this.bake(mapSize);
    this.root.add(this.follow);
    this.follow.add(this.dome(s.aurora), this.stars(rng));
    this.root.add(...this.moons(theme, rng));
  }

  /** Paint the clouds into a cube map. */
  bake(size: number) {
    this.freeMaps();
    this.nebula = bakeCube(this.renderer, size, /* glsl */`
      uniform vec3 uDeep, uA, uB; uniform float uSeed;
      vec4 bake(vec3 d) {
        vec3 p = d * 2.1 + uSeed;
        vec3 w = p + 1.4 * (vec3(fbm(p), fbm(p + 11.), fbm(p + 23.)) - .5);
        float a = smoothstep(.46, .78, fbm(w * 1.15)), b = smoothstep(.48, .80, fbm(w * 1.4 + 40.));
        float band = pow(1. - abs(dot(d, normalize(vec3(.35, .8, -.45)))), 5.), dark = smoothstep(.45, .7, fbm(w * 2.4 + 80.));
        vec3 c = uDeep + uA * a * .75 + uB * b * .7 + (uA + uB) * band * .22;
        c *= 1. - dark * .55;
        return vec4(sqrt(c), 1.);
      }`, this.look);
    this.uniforms.uNebula!.value = this.nebula.texture;
  }

  freeMaps() { this.nebula?.dispose(); this.nebula = null; }

  private dome(aurora: number): Mesh {
    const material = new ShaderMaterial({
      uniforms: this.uniforms, side: BackSide, depthWrite: false, defines: { AURORA: aurora > 0 ? 1 : 0 },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: /* glsl */`
        varying vec3 vDir; uniform samplerCube uNebula; uniform float uTime; uniform vec3 uAuroraB;
        ${NOISE}${LIMB}
        void main() {
          vec3 d = normalize(vDir), near; float alt = rayAltitude(d, near);
          vec3 neb = textureCube(uNebula, d).rgb, col = neb * neb + limbGlow(alt);
          #if AURORA
            // curtains stand on the limb, so they turn with the planet when the player runs
            vec3 n = normalize(near); float bend = vnoise(n * 3. + uTime * .05) * 2.2;
            for (int i = 0; i < 3; i++) {
              float fi = float(i), a = alt - 1.2 - fi * 2.6 - 2.5 * vnoise(n * 4. + fi * 9. + uTime * .06);
              float sheet = smoothstep(0., .9, a) * exp(-max(a, 0.) / (3.2 + fi * 1.2));
              float rays = .35 + .65 * vnoise(vec3(n * (26. + fi * 9.) + bend + fi * 5.) + vec3(0., uTime * .22, 0.));
              float where = smoothstep(.36, .72, vnoise(n * 2.3 + fi * 3.7 + uTime * .02));
              col += mix(vec3(.10, 1., .55), uAuroraB, smoothstep(0., 6., a)) * sheet * rays * where * .62;
            }
          #endif
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (hash13(vec3(gl_FragCoord.xy, 1.)) - .5) / 200.;
        }`,
    });
    const mesh = new Mesh(new SphereGeometry(FAR, 32, 20), material);
    // after the planet, so hidden sky costs nothing
    mesh.renderOrder = 50;
    mesh.frustumCulled = false;
    this.trash.push(mesh.geometry, material);
    return mesh;
  }

  private stars(rng: Rng): Points {
    const pos = new Float32Array(STARS * 3), look = new Float32Array(STARS * 3);
    for (let i = 0; i < STARS; i++) {
      const y = rng.range(-1, 1), a = rng.range(0, Math.PI * 2), r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * r * FAR * 0.98, y * FAR * 0.98, Math.sin(a) * r * FAR * 0.98], i * 3);
      look.set([1.1 + 2.6 * rng.next() ** 6, rng.next(), rng.next()], i * 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(pos, 3));
    geometry.setAttribute('aLook', new BufferAttribute(look, 3));
    const material = new ShaderMaterial({
      uniforms: { uTime: this.uniforms.uTime!, uRadius: this.uniforms.uRadius!, uAtmoHeight: this.uniforms.uAtmoHeight!, uAtmo: this.uniforms.uAtmo!, uScale: { value: 1 } },
      transparent: true, depthWrite: false, blending: AdditiveBlending,
      vertexShader: /* glsl */`
        attribute vec3 aLook; uniform float uTime, uScale; varying vec3 vCol; ${LIMB}
        void main() {
          vec3 n; float alt = rayAltitude(normalize((modelMatrix * vec4(position, 1.)).xyz - cameraPosition), n);
          float tw = .75 + .25 * sin(uTime * (1. + aLook.z * 3.) + aLook.y * 40.);
          vCol = mix(vec3(.65, .78, 1.), vec3(1., .84, .66), aLook.y) * tw * smoothstep(0., uAtmoHeight * 2.2, alt) * min(1., .35 + aLook.x * .3);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = aLook.x * uScale;
        }`,
      fragmentShader: 'varying vec3 vCol; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vCol * smoothstep(1., .1, d), 1.);\n#include <colorspace_fragment>\n}',
    });
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = -5;
    points.onBeforeRender = (renderer) => { material.uniforms.uScale!.value = Math.max(1, renderer.getCurrentViewport(viewport).w / 900); };
    this.trash.push(geometry, material);
    return points;
  }

  private moons(theme: Theme, rng: Rng): (Mesh | InstancedMesh)[] {
    const list = theme.moons, n = list.length, out: (Mesh | InstancedMesh)[] = [];
    const geometry = new SphereGeometry(1, 40, 18), color = new Float32Array(n * 3), dark = new Float32Array(n * 3), light = new Float32Array(n * 3), seed = new Float32Array(n);
    const material = new ShaderMaterial({
      uniforms: { uRadius: this.uniforms.uRadius!, uAtmoHeight: this.uniforms.uAtmoHeight!, uAtmo: this.uniforms.uAtmo! },
      vertexShader: /* glsl */`
        attribute vec3 aColor, aDark, aLight; attribute float aSeed; varying vec3 vN, vP, vW, vColor, vDark, vLight; varying float vSeed;
        void main() { vN = normalize(mat3(instanceMatrix) * normal); vP = position; vColor = aColor; vDark = aDark; vLight = aLight; vSeed = aSeed;
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        varying vec3 vN, vP, vW, vColor, vDark, vLight; varying float vSeed; ${NOISE}${LIMB}
        void main() {
          vec3 view = normalize(cameraPosition - vW), n = normalize(vN), near; vec3 p = vP * 2.2 + vSeed * 30.;
          float warp = fbm(p), bands = vnoise(vec3(vSeed * 9., vP.y * 7. + warp * 2.4, 2.)), craters = fbm(p * 2.2 + warp);
          vec3 col = mix(vDark, vColor, mix(smoothstep(.3, .7, craters), bands, step(.5, fract(vSeed * 7.3))));
          float day = smoothstep(-.12, .55, dot(n, vLight));
          col = col * (.05 + day * 1.05) + vColor * pow(1. - max(0., dot(n, view)), 3.) * (.12 + .7 * day);
          float alt = rayAltitude(-view, near);
          col = mix(limbGlow(alt), col, smoothstep(-.5, uAtmoHeight * 2.5, alt)) + limbGlow(alt) * .5;
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new InstancedMesh(geometry, material, n), m = new Matrix4(), q = new Quaternion(), dir = new Vector3(), side = new Vector3(), sun = new Vector3(), white = new Color(), spin = rng.range(0, Math.PI * 2);
    mesh.frustumCulled = false;
    this.trash.push(geometry, material, mesh);
    list.forEach((def, i) => {
      // even spread over the sky: from any place on the planet something is above some part of the horizon
      const y = 1 - ((i + 0.5) / n) * 2, a = spin + i * GOLDEN, r = Math.sqrt(1 - y * y);
      dir.set(Math.cos(a) * r, y, Math.sin(a) * r);
      side.set(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)).cross(dir).normalize();
      sun.copy(side).addScaledVector(dir, -0.55).normalize();
      m.compose(dir.clone().multiplyScalar(MOON_DISTANCE), q.setFromUnitVectors(new Vector3(0, 1, 0), side), new Vector3().setScalar(def.size));
      mesh.setMatrixAt(i, m);
      white.set(def.color).toArray(color, i * 3); white.set(def.dark).toArray(dark, i * 3); sun.toArray(light, i * 3); seed[i] = rng.next();
      if (def.ring) {
        const ringMat = new ShaderMaterial({
          uniforms: { uColor: { value: new Color(def.ring) }, uSeed: { value: rng.range(0, 9) } }, transparent: true, depthWrite: false, side: DoubleSide,
          vertexShader: 'varying float vR; void main() { vR = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: `varying float vR; uniform vec3 uColor; uniform float uSeed; ${NOISE} void main() { float b = vnoise(vec3(vR * 13., uSeed, 0.)) * .7 + vnoise(vec3(vR * 41., uSeed, 3.)) * .3; float a = smoothstep(1.35, 1.45, vR) * smoothstep(2.25, 2.05, vR) * smoothstep(.2, .7, b); gl_FragColor = vec4(uColor * (.5 + .4 * b), a * .75);\n#include <colorspace_fragment>\n}`,
        });
        const ring = new Mesh(new RingGeometry(1.3, 2.3, 96, 1), ringMat);
        ring.position.copy(dir).multiplyScalar(MOON_DISTANCE);
        ring.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), side.clone().addScaledVector(dir, 0.35).normalize());
        ring.scale.setScalar(def.size);
        ring.renderOrder = -4;
        this.trash.push(ring.geometry, ringMat);
        out.push(ring);
      }
    });
    for (const [name, data, size] of [['aColor', color, 3], ['aDark', dark, 3], ['aLight', light, 3], ['aSeed', seed, 1]] as const) geometry.setAttribute(name, new InstancedBufferAttribute(data, size));
    return [mesh, ...out];
  }

  render(dt: number) { this.uniforms.uTime!.value += dt; }
  view(camera: Vector3) { this.follow.position.copy(camera); }

  dispose() {
    this.freeMaps();
    for (const t of this.trash) t.dispose();
  }
}

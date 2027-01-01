import { Color, Mesh, MeshStandardMaterial, SphereGeometry, Vector3, Vector4, type IUniform, type WebGLCubeRenderTarget, type WebGLRenderer } from 'three';
import type { PlanetId } from '../core/types';
import { bakeCube } from './bake';
import { NOISE } from './glsl';
import { MAX_POOLS, type Pool } from './layout';
import type { PoolShape, Theme } from './themes';

/** `surf(p)`: p is a point on the surface in metres. Colours are linear. Height in metres. */
const SURF: Record<PlanetId, string> = {
  mossara: /* glsl */`
    void surf(vec3 p, out vec3 col, out float height, out float glow, out float rough) {
      vec3 q = p + 2.2 * (vec3(vnoise(p * .3), vnoise(p * .3 + 9.), vnoise(p * .3 + 21.)) - .5);
      float big = fbm(q * .11), mid = fbm(q * .42 + 5.), fine = fbm(p * 2.1);
      float moss = smoothstep(.45, .485, big + (mid - .5) * .30 + (fine - .5) * .10);
      vec3 soil = mix(vec3(.022, .017, .017), vec3(.050, .034, .028), smoothstep(.3, .7, fine));
      vec3 green = mix(vec3(.014, .058, .036), vec3(.050, .125, .038), smoothstep(.35, .7, mid));
      green = mix(green, vec3(.012, .072, .070), smoothstep(.50, .62, fbm(q * .16 + 40.)) * .85);
      vec3 pad = voronoi(q * .8), tuftlet = voronoi(p * 2.6 + 5.);
      float cushion = smoothstep(0., .40, pad.x);
      vec3 stone = voronoi(q * 1.3 + 33.);
      float pebble = smoothstep(.30, .22, stone.z) * step(.55, stone.y) * (1. - moss);
      col = mix(soil, green * (.55 + .30 * pad.y + .5 * cushion) * (.72 + .55 * smoothstep(0., .4, tuftlet.x)), moss);
      col = mix(col, vec3(.060, .062, .056) * (.7 + .6 * stone.y), pebble);
      col *= 1. - .45 * smoothstep(.02, 0., abs(big + (mid - .5) * .30 + (fine - .5) * .10 - .452));
      cushion *= moss;
      float ridge = 1. - abs(2. * vnoise(q * .33 + 3.) - 1.), ridge2 = 1. - abs(2. * vnoise(q * .8 + 13.) - 1.);
      float where = smoothstep(.45, .62, fbm(p * .09 + 70.));
      float vein = smoothstep(.972, .997, ridge) + .55 * smoothstep(.96, .995, ridge2) * smoothstep(.75, .95, ridge);
      float root = smoothstep(.90, .97, ridge);
      col = mix(col, vec3(.022, .030, .026), root * where * .7);
      vec3 dots = voronoi(p * 1.15 + 50.);
      float spot = smoothstep(.16, .05, dots.z) * step(.82, dots.y) * where;
      glow = clamp(vein * where * .62 + spot, 0., 1.);
      height = cushion * .07 + moss * (.05 + .025 * smoothstep(0., .4, tuftlet.x)) + fine * .03 + pebble * .05 - root * where * .03;
      rough = mix(.8, 1., moss);
    }`,
  ruinara: /* glsl */`
    void surf(vec3 p, out vec3 col, out float height, out float glow, out float rough) {
      vec3 q = p + 1.1 * (vec3(vnoise(p * .35), vnoise(p * .35 + 9.), vnoise(p * .35 + 21.)) - .5);
      float fine = fbm(p * 2.3), mid = fbm(q * .45 + 5.), big = fbm(q * .12 + 15.);
      vec3 tuftlet = voronoi(p * 2.4 + 5.);
      vec3 grass = mix(vec3(.040, .070, .020), vec3(.115, .130, .034), smoothstep(.35, .7, mid));
      grass = mix(grass, vec3(.030, .085, .040), smoothstep(.5, .62, fbm(q * .17 + 40.)) * .8);
      grass *= (.75 + .5 * smoothstep(0., .4, tuftlet.x)) * (.8 + .4 * fine);
      // the old paving: some stones are gone, moss fills the joints
      vec3 slab = voronoi(q * .52 + 3.);
      float paved = smoothstep(.47, .51, big + (slab.y - .5) * .16);
      float joint = smoothstep(.03, .085, slab.x + (fine - .5) * .05);
      float worn = smoothstep(.50, .66, fbm(p * .7 + 60.));
      vec3 stone = mix(vec3(.105, .098, .072), vec3(.215, .200, .150), slab.y) * (.72 + .5 * fine);
      stone = mix(stone, vec3(.070, .100, .034), worn * .7);
      vec3 chip = voronoi(q * 1.7 + 11.);
      float hair = (1. - smoothstep(.01, .04, chip.x)) * step(.55, slab.y);
      stone *= 1. - .35 * hair;
      float face = paved * joint;
      col = mix(grass, stone, face);
      col *= 1. - .35 * paved * (1. - joint);
      // a ring or a sun is cut into a few of the stones
      float carved = step(.80, slab.y) * face * (1. - worn), ring = smoothstep(.035, .012, abs(slab.z - .24)) + smoothstep(.06, .03, slab.z);
      glow = clamp(carved * ring, 0., 1.) * .75;
      col *= 1. - .5 * carved * ring;
      height = face * (.085 + .02 * slab.y - .02 * hair) + (1. - paved) * (.04 + .03 * smoothstep(0., .4, tuftlet.x)) + fine * .03 - carved * ring * .03;
      rough = mix(1., .78, face);
    }`,
  cindral: /* glsl */`
    void surf(vec3 p, out vec3 col, out float height, out float glow, out float rough) {
      vec3 q = p + .9 * (vec3(vnoise(p * .7), vnoise(p * .7 + 9.), vnoise(p * .7 + 21.)) - .5);
      vec3 plate = voronoi(q * .30), chip = voronoi(q * .95 + 11.);
      float fine = fbm(p * 2.4), heat = smoothstep(.47, .66, fbm(p * .085 + 31.));
      float width = .012 + .022 * heat;
      float crack = 1. - smoothstep(width * .5, width * 1.6, plate.x);
      float hair = (1. - smoothstep(.012, .05, chip.x)) * smoothstep(.45, .6, fbm(p * .3 + 60.));
      float ash = smoothstep(.5, .68, fbm(p * .2 + 90.));
      col = mix(vec3(.013, .012, .019), vec3(.044, .040, .054), plate.y);
      col *= .7 + .6 * fine;
      col = mix(col, vec3(.074, .066, .074) * (.6 + .6 * fine), ash * .5);
      col = mix(col, vec3(.10, .026, .012), heat * .4 * smoothstep(.22, .0, plate.x));
      col *= mix(.25, 1., smoothstep(0., .10, plate.x)) * mix(.55, 1., 1. - hair);
      glow = clamp(crack * (.10 + .68 * heat) + hair * heat * .32, 0., 1.);
      height = smoothstep(0., .14, plate.x) * .085 + (plate.y - .5) * .02 + (1. - hair) * .02 + fine * .045;
      rough = mix(.62, 1., max(ash, fine));
    }`,
  glacius: /* glsl */`
    void surf(vec3 p, out vec3 col, out float height, out float glow, out float rough) {
      vec3 q = p + 2.6 * (vec3(vnoise(p * .22), vnoise(p * .22 + 9.), vnoise(p * .22 + 21.)) - .5);
      float fine = fbm(p * 1.9), drift = fbm(vec3(q.x, q.y * 1.9, q.z) * .22);
      float snow = smoothstep(.485, .525, fbm(q * .13 + 7.) + (drift - .5) * .5 + (fine - .5) * .06);
      float ripple = sin(q.y * 5.5 + 5. * vnoise(q * .55) + q.x * 1.7) * .5 + .5;
      vec3 sheet = voronoi(q * .24 + 3.), shard = voronoi(q * .8 + 19.);
      float deep = fbm(q * .5 + 30.);
      vec3 ice = mix(vec3(.012, .035, .095), vec3(.035, .105, .20), deep);
      ice *= .75 + .5 * sheet.y;
      float line = 1. - smoothstep(.004, .028, sheet.x), line2 = (1. - smoothstep(.004, .03, shard.x)) * smoothstep(.45, .7, deep);
      float halo = (1. - smoothstep(0., .22, sheet.x));
      ice += vec3(.05, .12, .17) * halo * .55 + vec3(.10, .19, .26) * (line * .8 + line2 * .4);
      vec3 powder = mix(vec3(.066, .108, .185), vec3(.135, .195, .285), smoothstep(.3, .7, drift)) * (.80 + .28 * fine + .14 * ripple);
      col = mix(ice, powder, snow);
      glow = (line * .26 + halo * .05) * (1. - snow) * smoothstep(.42, .62, fbm(p * .1 + 55.));
      height = snow * (.07 + drift * .10 + fine * .02 + ripple * .02) - line * (1. - snow) * .02 + (1. - snow) * (sheet.y - .5) * .015;
      rough = mix(.40 + .2 * fine, .96, snow);
    }`,
  arkholm: /* glsl */`
    void surf(vec3 p, out vec3 col, out float height, out float glow, out float rough) {
      vec3 q = p + .5 * (vec3(vnoise(p * .5), vnoise(p * .5 + 9.), vnoise(p * .5 + 21.)) - .5);
      float fine = fbm(p * 2.3), big = fbm(q * .13 + 31.);
      // cobbles of the yards, with a few big slabs between them
      vec3 cob = voronoi(q * 1.25 + 3.), slab = voronoi(q * .42 + 17.);
      float wide = step(.62, slab.y) * smoothstep(.04, .10, slab.x);
      float joint = mix(smoothstep(.03, .13, cob.x), 1., wide), tone = mix(cob.y, slab.y * .9, wide);
      vec3 stone = mix(vec3(.060, .064, .098), vec3(.150, .158, .215), tone) * (.74 + .5 * fine);
      stone = mix(stone, stone * vec3(1.25, .92, 1.05), smoothstep(.5, .7, fbm(q * .3 + 50.)));
      // gardens where the paving has gone
      vec3 tuftlet = voronoi(p * 2.4 + 5.);
      vec3 grass = mix(vec3(.018, .044, .040), vec3(.046, .086, .058), smoothstep(.35, .7, fbm(q * .45 + 5.)));
      grass *= (.75 + .5 * smoothstep(0., .4, tuftlet.x)) * (.8 + .4 * fine);
      float paved = smoothstep(.43, .47, big + (cob.y - .5) * .10), face = paved * joint;
      col = mix(grass, stone, face) * (1. - .45 * paved * (1. - joint));
      // the curse runs through the joints of a few places
      float cursed = smoothstep(.60, .70, fbm(q * .24 + 70.));
      glow = cursed * paved * (1. - smoothstep(.015, .07, mix(cob.x, slab.x, wide))) * .8;
      // a ring is cut into some of the slabs
      float ring = wide * step(.84, slab.y) * paved * (smoothstep(.04, .015, abs(slab.z - .28)) + smoothstep(.03, .01, abs(slab.z - .18)));
      col *= 1. - .5 * clamp(ring, 0., 1.);
      height = face * (.07 + .025 * tone) + (1. - paved) * (.03 + .03 * smoothstep(0., .4, tuftlet.x)) + fine * .025 - ring * .03;
      rough = mix(1., .66, face);
    }`,
  yulheim: /* glsl */`
    // two rails of a sleigh along a great circle that wanders a little
    float track(vec3 p, vec3 n, float seed) {
      float x = dot(p, normalize(n)) + (vnoise(p * .12 + seed) - .5) * 7.;
      return smoothstep(.10, .05, abs(abs(x) - .46)) * smoothstep(.30, .44, vnoise(p * .22 + seed + 40.));
    }
    void surf(vec3 p, out vec3 col, out float height, out float glow, out float rough) {
      vec3 q = p + 2.4 * (vec3(vnoise(p * .24), vnoise(p * .24 + 9.), vnoise(p * .24 + 21.)) - .5);
      float fine = fbm(p * 2.2), drift = fbm(vec3(q.x, q.y * 1.8, q.z) * .24), big = fbm(q * .12 + 7.);
      float ripple = sin(q.y * 4.6 + 5. * vnoise(q * .5) + q.x * 1.5) * .5 + .5;
      vec3 shade = mix(vec3(.330, .400, .620), vec3(.640, .680, .780), smoothstep(.30, .66, drift));
      shade = mix(shade, vec3(.720, .650, .690), smoothstep(.52, .70, big) * .45);
      col = shade * (.80 + .30 * fine + .10 * ripple);
      // wind has swept a few places down to old blue ice
      float bare = smoothstep(.60, .64, fbm(q * .19 + 60.) + (fine - .5) * .08);
      vec3 sheet = voronoi(q * .55 + 3.);
      float line = 1. - smoothstep(.006, .035, sheet.x);
      col = mix(col, vec3(.050, .110, .210) * (.8 + .5 * sheet.y) + vec3(.12, .18, .24) * line, bare * .85);
      float rail = max(track(p, vec3(.3, 1., .2), 3.), max(track(p, vec3(1., .2, -.4), 17.), track(p, vec3(-.3, .3, 1.), 29.))) * (1. - bare);
      col *= 1. - .42 * rail;
      float spark = smoothstep(.10, .04, voronoi(p * 3.1 + 11.).z) * step(.86, vnoise(p * 7.));
      col += spark * .25;
      glow = 0.;
      height = (1. - bare) * (.08 + drift * .13 + fine * .03 + ripple * .025) - rail * .05;
      rough = mix(.95, .42, bare);
    }`,
};

const POOL_LOOK: Record<PlanetId, string> = {
  mossara: /* glsl */`
    float swirl = vnoise(vec3(uv * .8 + uTime * .12, uTime * .15)) * .65 + vnoise(vec3(uv * 2.1 - uTime * .2, 4.)) * .35;
    col = mix(uPoolDeep, uPoolMid, smoothstep(.25, .75, swirl) * .85 + .1);
    float bub = 0.;
    for (int k = 0; k < 2; k++) {
      vec2 g = uv * (k == 0 ? 1.1 : 2.0) + float(k) * 7.3, id = floor(g); vec3 h = hash33(vec3(id, float(k)));
      float life = fract(uTime * (.25 + .35 * h.z) + h.x * 9.), r = .08 + .30 * life;
      float d = length(fract(g) - .3 - .4 * h.xy);
      bub += smoothstep(.05, .0, abs(d - r)) * (1. - life) + smoothstep(r, r * .4, d) * .25 * (1. - life);
    }
    col += uPoolHot * bub * .55;`,
  ruinara: /* glsl */`
    // quicksand: rings that run to the middle and sink
    float r = length(mid), turn = atan(mid.y, mid.x) + r * 1.1 - uTime * .35;
    float grain = vnoise(vec3(uv * 3.2, uTime * .1)) * .6 + vnoise(vec3(uv * 7.5, 3.)) * .4;
    float ripple = sin(r * 6. + uTime * 2.2 + 2.2 * sin(turn * 2.) + grain * 2.5) * .5 + .5;
    col = mix(uPoolDeep, uPoolMid, .35 + .5 * ripple * (.6 + .4 * grain));
    col *= mix(.25, 1., smoothstep(.1, pool.y * .55, r));
    col += uPoolHot * smoothstep(.80, .98, ripple) * .22 + uPoolHot * smoothstep(.72, .8, grain) * .12;`,
  cindral: /* glsl */`
    vec2 fl = uv * .55 + vec2(vnoise(vec3(uv * .5, uTime * .12)), vnoise(vec3(uv * .5 + 8., uTime * .12))) * 1.6;
    float heat = vnoise(vec3(fl * 1.6, uTime * .16)) * .6 + vnoise(vec3(fl * 3.7 + 3., uTime * .3)) * .4;
    float crust = smoothstep(.50, .40, heat);
    col = mix(uPoolMid, uPoolHot, smoothstep(.55, .78, heat));
    col = mix(col, uPoolDeep * .45, crust * .85);
    col *= 1.15 + .15 * sin(uTime * 1.7 + heat * 8.);`,
  glacius: /* glsl */`
    vec2 g = uv * .85, ip = floor(g), f = fract(g), mr = vec2(0.); float md = 8., cr = 8.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y); vec2 r = o + hash33(vec3(ip + o, 3.)).xy - f; float d = dot(r, r); if (d < md) { md = d; mr = r; } }
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y); vec2 r = o + hash33(vec3(ip + o, 3.)).xy - f; if (dot(r - mr, r - mr) > 1e-4) cr = min(cr, dot(.5 * (mr + r), normalize(r - mr))); }
    float pulse = .6 + .4 * sin(uTime * 1.6 - length(uv) * 1.4), deepn = smoothstep(0., -1.6, s);
    float mist = vnoise(vec3(uv * .7 + uTime * .1, uTime * .2));
    float plate = smoothstep(.06, .30, cr);
    col = mix(uPoolMid * (1.05 + .35 * pulse), uPoolDeep, plate * (.62 + .3 * deepn)) + uPoolHot * mist * mist * .30;
    col += uPoolHot * (1. - smoothstep(.0, .07, cr)) * (.35 + .65 * pulse);`,
  arkholm: /* glsl */`
    // the cursed moat: dark water, slow swirls and wisps of light on it
    float r = length(mid); vec2 fl = uv * .7 + vec2(vnoise(vec3(uv * .6, uTime * .14)), vnoise(vec3(uv * .6 + 8., uTime * .14))) * 1.5;
    float wave = vnoise(vec3(fl * 1.5, uTime * .2)) * .65 + vnoise(vec3(fl * 3.6, uTime * .34)) * .35;
    float wisp = smoothstep(.05, .0, abs(wave - .5)) * (.6 + .4 * sin(uTime * 1.4 + r * 2.));
    col = mix(uPoolDeep, uPoolMid, smoothstep(.38, .72, wave) * .8);
    col += uPoolHot * (wisp * .55 + smoothstep(.72, .84, wave) * .35);`,
  yulheim: /* glsl */`
    // hot cocoa: cream swirls, bubbles and marshmallows that drift around
    float a0 = length(mid) * .9 - uTime * .25; vec2 turn = mat2(cos(a0), -sin(a0), sin(a0), cos(a0)) * mid + pool.x * 13.7;
    float swirl = vnoise(vec3(turn * .7, uTime * .08)) * .6 + vnoise(vec3(turn * 1.9 + 4., uTime * .12)) * .4;
    col = mix(uPoolDeep, uPoolMid, smoothstep(.25, .7, swirl));
    col = mix(col, uPoolHot * .62, smoothstep(.63, .70, swirl) * .7);
    vec2 drift = vec2(uTime * .05, sin(uTime * .3) * .1), g = uv * .75 + drift, id = floor(g); vec3 h = hash33(vec3(id, 5.));
    // they melt before they reach the rim
    float melt = smoothstep(pool.y * .78, pool.y * .55, length((id + .3 + .4 * h.xy - drift) / .75 - pool.x * 13.7));
    if (h.z > .35 && melt > .05) {
      vec2 m = (fract(g) - .3 - .4 * h.xy) / melt; float t = h.x * 6. + uTime * .3 * (h.y - .5); m = mat2(cos(t), -sin(t), sin(t), cos(t)) * m;
      float box = length(max(abs(m) - .07, 0.)) - .05;
      col = mix(col, uPoolDeep * .5, smoothstep(.07, .0, box - .03) * .7);
      col = mix(col, vec3(.95, .86, .84) * (.85 + .15 * smoothstep(.05, -.05, m.y)), smoothstep(.02, .0, box));
    }`,
};

const c = (hex: string) => new Color(hex);

export class Ground {
  readonly mesh: Mesh<SphereGeometry, MeshStandardMaterial>;
  private uniforms: Record<string, IUniform>;
  private maps: WebGLCubeRenderTarget[] = [];

  constructor(private renderer: WebGLRenderer, private id: PlanetId, private radius: number, private theme: Theme, pools: readonly Pool[], shape: PoolShape, mapSize: number) {
    const slots = <T>(f: (p: Pool | undefined) => T) => Array.from({ length: MAX_POOLS }, (_, i) => f(pools[i]));
    const g = theme.glow;
    this.uniforms = {
      uTime: { value: 0 }, uColorMap: { value: null }, uReliefMap: { value: null }, uPlanetR: { value: radius },
      uVein: { value: c(g.vein) }, uPoolDeep: { value: c(g.poolDeep) }, uPoolMid: { value: c(g.poolMid) }, uPoolHot: { value: c(g.poolHot) }, uScorch: { value: c(g.scorch) },
      uRim: { value: c(theme.sky.atmosphere) },
      uPools: { value: slots((p) => (p ? new Vector4(p.dir.x, p.dir.y, p.dir.z, p.radius) : new Vector4(0, 0, 0, 0))) },
      uPoolT: { value: slots((p) => (p ? new Vector4(p.t1.x, p.t1.y, p.t1.z, Math.cos((p.reach + 1.6) / radius)) : new Vector4(0, 0, 0, 2))) },
      uPoolP: { value: slots((p) => new Vector3(...(p?.phase ?? [0, 0, 0]))) },
      uPoolA: { value: new Vector3(...shape) },
    };
    this.bake(mapSize);
    this.mesh = new Mesh(new SphereGeometry(radius, 128, 80), this.material());
    this.mesh.receiveShadow = true;
    this.mesh.name = 'ground';
  }

  /** Paint colour and relief into cube maps. Called again when the quality setting changes. */
  bake(size: number) {
    this.freeMaps();
    const uniforms = { uR: { value: this.radius } }, surf = `uniform float uR;${SURF[this.id]}`;
    const color = bakeCube(this.renderer, size, `${surf} vec4 bake(vec3 d) { vec3 c; float h, g, r; surf(d * uR, c, h, g, r); return vec4(sqrt(clamp(c, 0., 1.)), g); }`, uniforms);
    const relief = bakeCube(this.renderer, size, `${surf} vec4 bake(vec3 d) {
      vec3 c; float h, hx, hy, g, r, r0; const float e = .05;
      vec3 t = normalize(cross(abs(d.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), d)), b = cross(d, t);
      surf(d * uR, c, h, g, r0); surf(d * uR + t * e, c, hx, g, r); surf(d * uR + b * e, c, hy, g, r);
      return vec4(normalize(d - (t * (hx - h) + b * (hy - h)) / e * .85) * .5 + .5, r0); }`, uniforms);
    this.maps = [color, relief];
    this.uniforms.uColorMap!.value = color.texture;
    this.uniforms.uReliefMap!.value = relief.texture;
  }

  freeMaps() { for (const m of this.maps) m.dispose(); this.maps = []; }

  private material(): MeshStandardMaterial {
    const mat = new MeshStandardMaterial({ roughness: 1, metalness: 0 });
    mat.customProgramCacheKey = () => `ground-${this.id}`;
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGround;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', /* glsl */`#include <common>
          varying vec3 vGround;
          uniform samplerCube uColorMap, uReliefMap;
          uniform float uTime, uPlanetR;
          uniform vec3 uVein, uPoolDeep, uPoolMid, uPoolHot, uScorch, uRim, uPoolA;
          uniform vec4 uPools[${MAX_POOLS}], uPoolT[${MAX_POOLS}]; uniform vec3 uPoolP[${MAX_POOLS}];
          ${NOISE}
          // signed distance to the nearest pool edge in metres (negative inside); mid = metres from its centre, pool = its number and radius
          float poolField(vec3 d, out vec2 mid, out vec2 pool) {
            float best = 9.; mid = pool = vec2(0.);
            for (int i = 0; i < ${MAX_POOLS}; i++) {
              float ca = dot(d, uPools[i].xyz);
              if (ca < uPoolT[i].w) continue;
              vec3 t2 = cross(uPools[i].xyz, uPoolT[i].xyz); vec2 q = vec2(dot(d, uPoolT[i].xyz), dot(d, t2));
              float a = atan(q.y, q.x), along = acos(min(ca, 1.)) * uPlanetR; vec3 ph = uPoolP[i];
              float edge = uPools[i].w * (1. + uPoolA.x * sin(2. * a + ph.x) + uPoolA.y * sin(3. * a + ph.y) + uPoolA.z * sin(5. * a + ph.z));
              if (along - edge < best) { best = along - edge; mid = normalize(q + 1e-6) * along; pool = vec2(float(i), uPools[i].w); }
            }
            return best;
          }`)
        .replace('#include <map_fragment>', /* glsl */`
          vec3 gDir = normalize(vGround);
          vec4 gCol = textureCube(uColorMap, gDir), gRel = textureCube(uReliefMap, gDir);
          vec2 mid, pool; float s = poolField(gDir, mid, pool);
          // every pool shows another part of the pattern
          vec2 uv = mid + pool.x * 13.7;
          float inPool = smoothstep(.03, -.03, s);
          diffuseColor.rgb = gCol.rgb * gCol.rgb * (.86 + .28 * vnoise(vGround * 5.5));
          diffuseColor.rgb = mix(diffuseColor.rgb, uScorch, smoothstep(.9, .0, s) * .8);
          diffuseColor.rgb *= 1. - inPool;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(gRel.a, .35, inPool);')
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(mix(gRel.xyz * 2. - 1., gDir, inPool), 0.)).xyz);')
        .replace('#include <emissivemap_fragment>', /* glsl */`
          float pulse = .72 + .28 * sin(uTime * 1.3 + vnoise(vGround * .35) * 14.);
          totalEmissiveRadiance = uVein * gCol.a * gCol.a * pulse * (1. - inPool);
          if (s < 1.5) {
            vec3 col = vec3(0.);
            if (s < .05) { ${POOL_LOOK[this.id]} }
            float breathe = .8 + .2 * sin(uTime * 2.2);
            float lip = smoothstep(.13, .05, abs(s + .07));
            totalEmissiveRadiance += col * inPool + uPoolHot * lip * 1.25 * breathe + uPoolMid * smoothstep(1.4, 0., s) * smoothstep(-.2, .0, s) * .22 * breathe;
          }
          float facing = 1. - max(0., dot(normalize(vViewPosition), normalize((viewMatrix * vec4(gDir, 0.)).xyz)));
          totalEmissiveRadiance += uRim * (pow(facing, 4.) * .30 + pow(facing, 14.) * .7);`);
    };
    return mat;
  }

  render(dt: number) { this.uniforms.uTime!.value += dt; }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.freeMaps();
  }
}

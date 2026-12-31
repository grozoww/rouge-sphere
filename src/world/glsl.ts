/** Noise shared by the sky, the ground bake and the ground material. */
export const NOISE = /* glsl */`
vec3 hash33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float hash13(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= .5; } return s / .96875; }
// x: distance to the nearest cell border, y: random id of the cell, z: distance to the cell point
vec3 voronoi(vec3 p) {
  vec3 i = floor(p), f = fract(p), mr = vec3(0.), mg = vec3(0.); float md = 8.;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(x, y, z), r = g + hash33(i + g) - f; float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  float e = 8.;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(x, y, z), r = g + hash33(i + g) - f;
    if (dot(r - mr, r - mr) > 1e-5) e = min(e, dot(.5 * (mr + r), normalize(r - mr)));
  }
  return vec3(e, hash13(i + mg + 7.7), sqrt(md));
}
`;

/** Atmosphere seen past the edge of the planet. `alt` is how high above the ground a view ray passes. */
export const LIMB = /* glsl */`
uniform float uRadius; uniform float uAtmoHeight; uniform vec3 uAtmo;
float rayAltitude(vec3 dir, out vec3 closest) {
  closest = cameraPosition + dir * max(0., -dot(cameraPosition, dir));
  return length(closest) - uRadius;
}
vec3 limbGlow(float alt) {
  float a = max(alt, 0.);
  return uAtmo * (exp(-a / (uAtmoHeight * .28)) * .5 + exp(-a / uAtmoHeight) * .30 + exp(-a / (uAtmoHeight * 5.)) * .1);
}
`;

/** Direction of a cube map texel, as the GL spec lays the faces out. `st` is -1..1. */
export const CUBE_DIR = /* glsl */`
uniform int uFace; varying vec2 vSt;
vec3 cubeDir() {
  vec2 s = vSt;
  if (uFace == 0) return normalize(vec3(1., -s.y, -s.x));
  if (uFace == 1) return normalize(vec3(-1., -s.y, s.x));
  if (uFace == 2) return normalize(vec3(s.x, 1., s.y));
  if (uFace == 3) return normalize(vec3(s.x, -1., -s.y));
  if (uFace == 4) return normalize(vec3(s.x, -s.y, 1.));
  return normalize(vec3(-s.x, -s.y, -1.));
}
`;

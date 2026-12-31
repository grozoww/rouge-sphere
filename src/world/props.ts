import { InstancedMesh, Matrix4, Vector3, type IUniform, type Material } from 'three';
import type { ModelPart } from '../core/assets';
import { Culled } from './cull';
import type { PropPlacement } from './layout';

/** Only what stands this low can be bumped into; leaves and caps above it do not count. */
const BASE_HEIGHT = 0.4, SECTORS = 16;

/** Radius of the base of a prop in metres at scale 1: its outline near the ground, averaged over all sides. */
export function footprint(parts: readonly ModelPart[]): number {
  const v = new Vector3(), outline = new Float32Array(SECTORS);
  for (const part of parts) {
    const pos = part.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(part.rest);
      if (v.y > BASE_HEIGHT) continue;
      const s = Math.floor((Math.atan2(v.z, v.x) / (Math.PI * 2) + 1) * SECTORS) % SECTORS;
      outline[s] = Math.max(outline[s]!, Math.hypot(v.x, v.z));
    }
  }
  const used = outline.filter((r) => r > 0);
  return used.length ? Math.max(0.3, used.reduce((a, r) => a + r, 0) / used.length) : 0.7;
}

/** Room a prop takes at scale 1, measured from its foot. */
function bounds(parts: readonly ModelPart[]): { height: number; width: number } {
  const v = new Vector3();
  let height = 0, width = 0;
  for (const part of parts) {
    const pos = part.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(part.rest);
      height = Math.max(height, v.y);
      width = Math.max(width, Math.hypot(v.x, v.z));
    }
  }
  return { height, width };
}

/** Makes a prop see-through (dither) where it would hide the player from the camera. */
function seeThrough(source: Material, uPlayer: IUniform<Vector3>): Material {
  const mat = source.clone();
  mat.customProgramCacheKey = () => 'prop-see-through';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPlayer = uPlayer;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uPlayer;')
      .replace('#include <clipping_planes_fragment>', /* glsl */`#include <clipping_planes_fragment>
        vec3 seeP = (viewMatrix * vec4(uPlayer, 1.)).xyz, seeF = -vViewPosition;
        if (seeF.z > seeP.z + 1.) {
          float away = length(seeF.xy - seeP.xy * (seeF.z / seeP.z));
          float keep = mix(.22, 1., smoothstep(.9, 1.9, away));
          if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > keep) discard;
        }`);
  };
  return mat;
}

/** One InstancedMesh for every part of every prop type. Geometry belongs to ctx.assets and is never disposed here. */
export function buildProps(kinds: readonly (readonly ModelPart[])[], placements: readonly PropPlacement[], radius: number, uPlayer: IUniform<Vector3>): { fields: Culled[]; dispose(): void } {
  const fields: Culled[] = [], materials = new Map<Material, Material>(), m = new Matrix4(), scale = new Vector3();
  kinds.forEach((parts, kind) => {
    const mine = placements.filter((p) => p.kind === kind);
    if (!mine.length) return;
    const { height, width } = bounds(parts);
    const meshes = parts.map((part) => {
      let mat = materials.get(part.material);
      if (!mat) materials.set(part.material, (mat = seeThrough(part.material, uPlayer)));
      const mesh = new InstancedMesh(part.geometry, mat, mine.length);
      mine.forEach((p, i) => mesh.setMatrixAt(i, m.compose(p.pos, p.quat, scale.setScalar(p.scale)).multiply(part.rest)));
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    });
    fields.push(new Culled(meshes, mine.map((p) => ({ pos: p.pos, height: height * p.scale, width: width * p.scale })), radius));
  });
  return { fields, dispose() { for (const f of fields) f.dispose(); for (const x of materials.values()) x.dispose(); } };
}

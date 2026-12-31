import {
  BufferAttribute, BufferGeometry, Camera, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, NoColorSpace, Scene, ShaderMaterial,
  WebGLCubeRenderTarget, type IUniform, type WebGLRenderer,
} from 'three';
import { CUBE_DIR, NOISE } from './glsl';

/**
 * Runs `vec4 bake(vec3 dir)` once for every texel of a cube map. Heavy noise is paid at load time,
 * and the frame only does texture lookups.
 */
export function bakeCube(renderer: WebGLRenderer, size: number, body: string, uniforms: Record<string, IUniform> = {}): WebGLCubeRenderTarget {
  const target = new WebGLCubeRenderTarget(size, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace, depthBuffer: false });
  target.texture.anisotropy = 4;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const material = new ShaderMaterial({
    uniforms: { ...uniforms, uFace: { value: 0 } },
    vertexShader: 'varying vec2 vSt; void main() { vSt = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `${CUBE_DIR}${NOISE}${body}\nvoid main() { gl_FragColor = bake(cubeDir()); }`,
    depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false,
  });
  const mesh = new Mesh(geometry, material), scene = new Scene().add(mesh), camera = new Camera();
  mesh.frustumCulled = false;
  const before = renderer.getRenderTarget();
  for (let face = 0; face < 6; face++) {
    material.uniforms.uFace!.value = face;
    material.uniformsNeedUpdate = true;
    renderer.setRenderTarget(target, face);
    renderer.render(scene, camera);
  }
  renderer.setRenderTarget(before);
  geometry.dispose();
  material.dispose();
  return target;
}

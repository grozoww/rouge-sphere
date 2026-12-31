import { BoxGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { Rng } from '../src/core/rng';
import { anyTangent, randomOnSphere, rotateTangent } from '../src/core/sphere';
import { Culled, CullView, type Body } from '../src/world/cull';

const R = 28, COUNT = 900;
const rng = new Rng(11);
const bodies: Body[] = Array.from({ length: COUNT }, () => ({ pos: randomOnSphere(rng, R), height: rng.range(0.2, 5), width: rng.range(0.2, 2) }));

function field() {
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), COUNT), m = new Matrix4();
  bodies.forEach((b, i) => mesh.setMatrixAt(i, m.makeTranslation(b.pos.x, b.pos.y, b.pos.z)));
  mesh.castShadow = true;
  return { mesh, culled: new Culled([mesh], bodies, R), view: new CullView(R) };
}
function drawn(mesh: InstancedMesh): Set<number> {
  const out = new Set<number>(), p = new Vector3(), m = new Matrix4();
  for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); p.setFromMatrixPosition(m); out.add(bodies.findIndex((b) => b.pos.distanceToSquared(p) < 1e-6)); }
  return out;
}
/** Is any point of the body in the picture and not behind the planet? */
function visible(b: Body, cam: PerspectiveCamera): boolean {
  const up = b.pos.clone().normalize(), t1 = anyTangent(b.pos), p = new Vector3(), ray = new Vector3();
  for (const h of [0, 0.5, 1]) for (let k = 0; k < 8; k++) {
    p.copy(b.pos).addScaledVector(up, h * b.height).addScaledVector(rotateTangent(t1.clone(), b.pos, (k / 8) * Math.PI * 2), b.width);
    ray.copy(p).sub(cam.position);
    const far = ray.length(), along = -cam.position.dot(ray.normalize()), miss = Math.sqrt(Math.max(0, cam.position.lengthSq() - along * along));
    if (miss < R - 0.01 && along < far) continue;
    p.project(cam);
    if (Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z < 1) return true;
  }
  return false;
}
function place(cam: PerspectiveCamera, player: Vector3, turn: number, menu: boolean) {
  const up = player.clone().normalize(), ahead = rotateTangent(anyTangent(player), player, turn);
  if (menu) cam.position.copy(up).multiplyScalar(R * 2.65); else cam.position.copy(player).addScaledVector(up, 17).addScaledVector(ahead, -12);
  cam.up.copy(ahead);
  cam.lookAt(menu ? new Vector3() : player.clone().addScaledVector(ahead, 2.5));
  cam.updateMatrixWorld();
}

describe.each([['wide', 16 / 9, 50], ['portrait', 390 / 844, 78]])('%s screen', (_name, aspect, fov) => {
  test('everything the camera can see is drawn, also just before the lists are renewed', () => {
    const { mesh, culled, view } = field(), cam = new PerspectiveCamera(fov, aspect, 0.1, 600), step = new Vector3();
    let missing = 0, seen = 0, shown = 0;
    for (let n = 0; n < 40; n++) {
      place(cam, randomOnSphere(rng, R), rng.range(0, 6.28), n % 4 === 0);
      expect(view.update(cam)).toBe(true);
      culled.update(view);
      const list = drawn(mesh);
      shown += list.size;
      for (let k = 0; k < 6; k++) {
        if (k) {
          cam.position.add(step.set(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)).setLength(0.25));
          cam.rotateY(rng.range(-0.004, 0.004));
          cam.updateMatrixWorld();
          if (view.update(cam)) break;
        }
        bodies.forEach((b, i) => { if (visible(b, cam)) { seen++; if (!list.has(i)) missing++; } });
      }
    }
    expect(seen).toBeGreaterThan(1000);
    expect(missing).toBe(0);
    // and it is worth it: most of the planet is left out
    expect(shown / 40 / COUNT).toBeLessThan(0.45);
  });
});

test('shadow pass draws at least what the picture draws, and the count is put back', () => {
  const { mesh, culled, view } = field(), cam = new PerspectiveCamera(50, 0.5, 0.1, 600);
  place(cam, new Vector3(0, R, 0), 0, false);
  view.update(cam);
  culled.update(view);
  const count = mesh.count, none = [] as unknown as Parameters<InstancedMesh['onBeforeShadow']>;
  mesh.onBeforeShadow(...none);
  expect(mesh.count).toBeGreaterThan(count);
  mesh.onAfterShadow(...none);
  expect(mesh.count).toBe(count);
});

test('a standing camera needs no new lists, a new screen shape does', () => {
  const { view } = field(), cam = new PerspectiveCamera(50, 1.7, 0.1, 600);
  place(cam, new Vector3(0, R, 0), 0, false);
  expect(view.update(cam)).toBe(true);
  expect(view.update(cam)).toBe(false);
  cam.aspect = 0.5;
  cam.updateProjectionMatrix();
  expect(view.update(cam)).toBe(true);
});

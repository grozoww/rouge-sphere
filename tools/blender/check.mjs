#!/usr/bin/env node
// Validates public/models/*.glb against docs/tech/ART.md, reading the files the way the game does (accessors, node transforms).
// node tools/blender/check.mjs [--dir folder] [names...]
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const types = readFileSync(root + 'src/core/types.ts', 'utf8'), assets = readFileSync(root + 'src/core/assets.ts', 'utf8');
const ids = (src, name) => [...src.slice(src.indexOf(`${name} = `)).split(/\] as const|\} as const/)[0].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
const LEGS = ['leg_l', 'leg_r'], ARMS = ['arm_l', 'arm_r'];
// height, parts; a [min, max] pair is a range
const SPEC = {
  player: [1.8, 'body', 'head', ...ARMS, ...LEGS, 'pack'],
  enemy_grub: [0.6, 'body', 'seg_1', 'seg_2', 'jaw'], enemy_spitter: [1.4, 'body', 'head', ...LEGS, 'sac'], enemy_hopper: [1.1, 'body', ...LEGS, ...ARMS],
  enemy_brute: [2.6, 'body', 'head', ...ARMS, ...LEGS], enemy_dasher: [1.2, 'body', 'head', 'leg_fl', 'leg_fr', 'leg_bl', 'leg_br'], enemy_bomber: [1.2, 'body', ...LEGS, 'fuse'],
  enemy_shielder: [1.8, 'body', 'head', 'shield', ...LEGS], enemy_burrower: [1.8, 'body', 'jaw_l', 'jaw_r', 'seg_1'], enemy_broodmother: [2.2, 'body', 'sac', 'head', ...LEGS],
  enemy_floater: [1.4, 'body', 'eye', 'tentacle_1', 'tentacle_2', 'tentacle_3'],
  boss_hive: [5, 'body', 'head', 'sac', ...ARMS, ...LEGS], boss_magma: [5.5, 'body', 'head', ...ARMS, ...LEGS, 'core'], boss_frost: [5, 'body', 'head', 'jaw', 'wing_l', 'wing_r', 'seg_1', 'seg_2'],
  player_elf: [1.98, 'body', 'head', ...ARMS, ...LEGS, 'pack'],
  enemy_goblin: [0.95, 'body', 'head', ...ARMS, ...LEGS], enemy_snowman: [1.75, 'body', 'head', ...ARMS], enemy_yulecat: [1.45, 'body', 'head', 'tail', 'leg_fl', 'leg_fr', 'leg_bl', 'leg_br'],
  enemy_icegolem: [2.7, 'body', 'head', ...ARMS, ...LEGS], enemy_krampus: [2.4, 'body', 'head', ...ARMS, ...LEGS], enemy_present: [1.15, 'body', 'lid', ...LEGS], enemy_wraith: [1.7, 'body', 'head', ...ARMS],
  boss_humbug: [5.2, 'body', 'head', 'sac', ...ARMS, ...LEGS],
  enemy_sentinel: [2.3, 'body', 'head', ...ARMS, ...LEGS], enemy_totem: [2, 'body', 'seg_1', 'seg_2'], enemy_mask: [1.5, 'body', 'jaw', 'wing_l', 'wing_r'],
  boss_titan: [5.6, 'body', 'head', ...ARMS, ...LEGS, 'core'],
  enemy_rat: [0.62, 'body', 'head', 'tail'], enemy_archer: [1.85, 'body', 'head', ...ARMS, ...LEGS, 'weapon'], enemy_gargoyle: [1.8, 'body', 'head', 'wing_l', 'wing_r'], enemy_knight: [2.45, 'body', 'head', ...ARMS, ...LEGS, 'weapon'],
  boss_king: [5.7, 'body', 'head', ...ARMS, ...LEGS, 'core', 'weapon'],
  santa_sleigh: [2.4, 'body'], santa_reindeer: [2, 'body', 'leg_fl', 'leg_fr', 'leg_bl', 'leg_br'], santa_gift: [0.8, 'body'],
  goal_beacon: [3.3, 'body', 'crystal'], goal_cell: [0.95, 'body'], goal_dock: [1.5, 'body'], goal_altar: [3, 'body', 'orb'], goal_ship: [2.9, 'body'],
  goal_sign: [2.9, 'body', 'glyph_1', 'glyph_2', 'glyph_3', 'glyph_4'], goal_plate: [0.8, 'body', 'plate'], goal_stone: [1, 'body'],
  goal_lamp: [3, 'body'], goal_mirror: [2.5, 'body', 'mirror', 'pointer'], goal_gate: [3.5, 'body', 'grid'],
  pickup_scrap: [0.4, 'body'], pickup_health: [0.5, 'body'], pickup_chest: [0.8, 'body', 'lid'],
};
const BUDGET = { player: 6000, enemy: 2500, boss: 9000, weapon: 1500, prop: 1200, pickup: 600, santa: 4000, goal: 2500 };
const FRONT = ['head', 'jaw', 'eye', 'shield', 'jaw_l'];   // these must sit on the +Z side
const all = ['player', 'player_elf', ...ids(types, 'WEAPON_IDS').map((w) => 'weapon_' + w), ...ids(types, 'ENEMY_IDS').map((e) => 'enemy_' + e), ...ids(types, 'BOSS_IDS'), ...ids(assets, 'PROP_IDS'), ...ids(assets, 'PICKUP_IDS'), ...ids(assets, 'SANTA_IDS'), ...ids(assets, 'GOAL_IDS')];
const argv = process.argv.slice(2), d = argv.indexOf('--dir'), dir = d < 0 ? root + 'public/models' : argv.splice(d, 2)[1];
const names = argv.length ? argv : all;
const CENTRED = ['body', 'head', 'jaw', 'eye', 'shield', 'sac', 'core', 'pack', 'lid', 'fuse'];
const FAR = ['body', 'weapon', 'pointer'];   // these turn around a joint outside of them: a weapon in two hands turns with the shoulders
const GRIP = [0.08, 1.02, 0.46];   // left hand of the player, the right one is mirrored

const COMP = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }, WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

/** Throws with a readable message when the file is damaged. */
function read(file) {
  const b = readFileSync(file);
  if (b.length < 28 || b.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB');
  if (b.readUInt32LE(8) !== b.length) throw new Error(`header says ${b.readUInt32LE(8)} bytes, the file has ${b.length}`);
  const len = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + len)), bin = b.subarray(28 + len);
  const values = (index) => {
    const a = g.accessors[index], v = g.bufferViews[a.bufferView], n = WIDTH[a.type], [size, get] = COMP[a.componentType], stride = v.byteStride ?? n * size, off = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    return Array.from({ length: a.count }, (_, k) => Array.from({ length: n }, (_, c) => bin[get](off + k * stride + c * size)));
  };
  const parts = g.scenes[g.scene ?? 0].nodes.map((i) => {
    const n = g.nodes[i], t = n.translation ?? [0, 0, 0], err = [], p = { name: n.name, t, tris: 0, mats: new Set(), pts: [], err, prims: 0 };
    if (n.children || n.rotation || n.scale || n.matrix || n.mesh === undefined) err.push('nested, rotated or scaled node, or no mesh');
    for (const q of g.meshes[n.mesh]?.primitives ?? []) {
      const pos = values(q.attributes.POSITION), idx = q.indices === undefined ? null : values(q.indices), mat = g.materials?.[q.material]?.name;
      p.prims++; p.tris += (idx ?? pos).length / 3; p.mats.add(mat);
      if (pos.some((v) => !v.every(Number.isFinite))) err.push(`${mat}: broken positions`);
      if (idx?.some(([k]) => k >= pos.length)) err.push(`${mat}: index out of range`);
      if (q.attributes.NORMAL === undefined) err.push(`${mat}: no normals`);
      else if (values(q.attributes.NORMAL).some((v) => !(Math.abs(Math.hypot(...v) - 1) < 0.05))) err.push(`${mat}: normals are not unit length`);
      if (mat === 'base' && q.attributes.COLOR_0 === undefined) err.push('base without vertex colours');
      for (const v of pos) p.pts.push(v.map((c, k) => c + t[k]));
    }
    p.lo = [0, 1, 2].map((c) => p.pts.reduce((m, v) => Math.min(m, v[c]), Infinity)); p.hi = [0, 1, 2].map((c) => p.pts.reduce((m, v) => Math.max(m, v[c]), -Infinity));
    return p;
  });
  return { g, parts, size: b.length };
}
/** Material names and what each one must do. */
function materials(g, name) {
  const allowed = ['base', 'glow', ...(name.startsWith('boss_') ? ['glow_2'] : []), ...(name === 'player' ? ['glass'] : [])], err = [];
  for (const m of g.materials ?? []) {
    const lit = Math.max(...(m.emissiveFactor ?? [0])) * (m.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1);
    if (!allowed.includes(m.name)) err.push(`unknown material "${m.name}"`);
    else if (m.name.startsWith('glow') ? !(lit > 0.2) : lit > 0) err.push(`${m.name}: emission is ${lit.toFixed(2)}`);
    if ((m.alphaMode === 'BLEND') !== (m.name === 'glass')) err.push(`${m.name}: alphaMode ${m.alphaMode ?? 'OPAQUE'}`);
  }
  if (!g.materials?.length) err.push('no materials');
  return err;
}
let bad = 0, total = 0;
for (const name of names) {
  const file = `${dir}/${name}.glb`;
  if (!existsSync(file)) { bad++; console.log(`FAIL ${name}: missing file`); continue; }
  let model; try { model = read(file); } catch (e) { bad++; console.log(`FAIL ${name}: damaged file, ${e.message}`); continue; }
  const { g, parts, size } = model, err = materials(g, name), kind = name.split('_')[0], spec = SPEC[name], pts = parts.flatMap((p) => p.pts), tris = parts.reduce((s, p) => s + p.tris, 0);
  if (!pts.length) { bad++; console.log(`FAIL ${name}: no geometry`); continue; }
  const lo = [0, 1, 2].map((c) => pts.reduce((m, p) => Math.min(m, p[c]), Infinity)), hi = [0, 1, 2].map((c) => pts.reduce((m, p) => Math.max(m, p[c]), -Infinity)), h = hi[1] - lo[1];
  const want = spec?.slice(1) ?? (kind === 'weapon' ? ['body'] : null), have = parts.map((p) => p.name);
  if (want && [...want].sort().join() !== [...have].sort().join()) err.push(`parts ${have} != ${want}`);
  if (tris > BUDGET[kind]) err.push(`${tris} tris > ${BUDGET[kind]}`);
  if (g.materials?.length > 4) err.push(`${g.materials.length} materials`);
  if (g.images?.length || g.animations?.length || g.skins?.length) err.push('images, animations or skins inside');
  for (const p of parts) {
    if (p.mats.size > 2 || p.prims > 2) err.push(`${p.name}: ${p.prims} primitives`);
    err.push(...p.err.map((e) => `${p.name}: ${e}`));
    const x = (p.lo[0] + p.hi[0]) / 2, z = (p.lo[2] + p.hi[2]) / 2;
    if (spec && CENTRED.includes(p.name) && Math.abs(x) > h * 0.05) err.push(`${p.name} is ${x.toFixed(2)} m off the centre line`);
    if (/^leg_/.test(p.name) && Math.abs(p.lo[1]) > h * 0.03) err.push(`${p.name}: sole at ${p.lo[1].toFixed(2)}, not on the ground`);
    const twin = parts.find((o) => o !== p && o.name === p.name.replace(/l$/, 'r'));
    if (twin) {
      const gap = Math.max(...[p.lo[0] + twin.hi[0], p.hi[0] + twin.lo[0], ...[1, 2].flatMap((c) => [p.lo[c] - twin.lo[c], p.hi[c] - twin.hi[c]]), p.t[0] + twin.t[0], p.t[1] - twin.t[1], p.t[2] - twin.t[2]].map(Math.abs));
      if (gap > h * 0.02) err.push(`${p.name} and ${twin.name} are not mirror images (${gap.toFixed(2)} m)`);
    }
    if (kind === 'player' && /^arm_/.test(p.name)) {   // the hand is the frontmost piece of the arm
      const hand = p.pts.filter((v) => v[2] > p.hi[2] - 0.15), want = [p.name === 'arm_l' ? GRIP[0] : -GRIP[0], GRIP[1], GRIP[2]], off = Math.hypot(...want.map((w, c) => hand.reduce((m, v) => m + v[c], 0) / hand.length - w));
      if (!(off < 0.12)) err.push(`${p.name}: hand is ${off.toFixed(2)} m away from the grip`);
    }
    if (FRONT.includes(p.name) && kind !== 'player' && z < 0.05) err.push(`${p.name} is not in front (+Z)`);
    if (/_(l|fl|bl)$/.test(p.name) && x < 0.02) err.push(`${p.name} is not on the left (+X)`);
    if (/_(r|fr|br)$/.test(p.name) && x > -0.02) err.push(`${p.name} is not on the right (-X)`);
    const near = Math.hypot(...[0, 1, 2].map((c) => { return Math.max(p.lo[c] - p.t[c], 0, p.t[c] - p.hi[c]); }));
    if (!FAR.includes(p.name) && near > h * 0.05) err.push(`${p.name}: joint is ${near.toFixed(2)} m away from the mesh`);
  }
  if (spec && Math.abs(h - spec[0]) > spec[0] * 0.03) err.push(`height ${h.toFixed(2)} != ${spec[0]}`);
  if (kind === 'prop') {
    if (h < 1 || h > 3.55) err.push(`height ${h.toFixed(2)}`);
    const foot = Math.max(...pts.filter((p) => p[1] < 0.15).map((p) => Math.hypot(p[0], p[2]))); if (foot > (/_(wall|pillar)/.test(name) ? 1.4 : 1.1)) err.push(`footprint ${foot.toFixed(2)}`);
  }
  if (kind === 'weapon') { const len = hi[2] - lo[2]; if (len < 0.68 || len > 1.35) err.push(`length ${len.toFixed(2)}`); if (hi[2] < -lo[2]) err.push('barrel does not point to +Z'); }
  else if (['enemy_floater', 'enemy_wraith', 'enemy_mask'].includes(name)) { if (Math.abs((lo[1] + hi[1]) / 2 - 1.2) > 0.15) err.push(`centre at ${((lo[1] + hi[1]) / 2).toFixed(2)}`); }
  else if (Math.abs(lo[1]) > 0.02) err.push(`base at ${lo[1].toFixed(2)}`);
  if (err.length) bad++; total += size;
  console.log(`${err.length ? 'FAIL' : 'ok  '} ${name.padEnd(19)} ${String(tris).padStart(5)} tris  ${(hi[0] - lo[0]).toFixed(2)}x${h.toFixed(2)}x${(hi[2] - lo[2]).toFixed(2)} m  ${(size / 1024).toFixed(0)} KB  ${have.length} parts${err.length ? '\n       ' + err.join('\n       ') : ''}`);
}
console.log(`${names.length - bad}/${names.length} ok, ${(total / 1024 / 1024).toFixed(2)} MB`); process.exit(bad ? 1 : 0);

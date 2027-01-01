# Models

`public/models/<name>.glb`, names are listed in `MODEL_NAMES` in `src/core/assets.ts`. Built by scripts in `tools/blender/`:
`/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python tools/blender/build.py -- [names...]`

- Metres. In game: +Y up, **+Z forward**. In Blender that is +Z up, **-Y forward** (the glTF exporter converts it, `export_yup=True`).
- Origin on the ground between the feet, centre of the footprint. Weapons: origin at the grip, barrel along forward.
- Each animated part is ONE mesh object with the name from the table; the object origin is its joint (hip, shoulder, hinge). Code rotates parts around it. Parts are direct children of the scene root: no nesting, no armatures, no baked animation.
- Colour: at most 2 materials per part, `base` (vertex colours or flat colours, rough) and `glow` (emissive). At most 4 materials per model. No image textures.
- Budget (triangles): player 6k, enemy 2.5k, boss 9k, weapon 1.5k, prop 1.2k, pickup 600, goal 2.5k.

| Model | Size (height) | Parts |
|---|---|---|
| player | 1.8 | body, head, arm_l, arm_r, leg_l, leg_r, pack. Hands meet in front of the chest at about (x 0, y 1.0, z 0.45) in game axes, where the weapon is attached |
| weapon_* (blaster scatter pulse rail arc launcher flamer disc) | length 0.7..1.3 | body, and empty-free: the muzzle is the furthest +Z point |
| enemy_grub | 0.6 | body, seg_1, seg_2 (tail), jaw |
| enemy_spitter | 1.4 | body, head, leg_l, leg_r, sac |
| enemy_hopper | 1.1 | body, leg_l, leg_r (big folded hind legs), arm_l, arm_r |
| enemy_brute | 2.6 | body, head, arm_l, arm_r, leg_l, leg_r |
| enemy_dasher | 1.2 | body, head, leg_fl, leg_fr, leg_bl, leg_br |
| enemy_bomber | 1.2 | body (swollen glowing sac), leg_l, leg_r, fuse |
| enemy_shielder | 1.8 | body, head, shield (in front, big), leg_l, leg_r |
| enemy_burrower | 1.8 | body, jaw_l, jaw_r, seg_1 (lower body, goes into the ground) |
| enemy_broodmother | 2.2 | body, sac (egg sack at the back), head, leg_l, leg_r |
| enemy_floater | 1.4, model hovers 1.2 above the origin | body, eye, tentacle_1, tentacle_2, tentacle_3 |
| boss_hive | 5 | body, head, sac, arm_l, arm_r, leg_l, leg_r |
| boss_magma | 5.5 | body, head, arm_l, arm_r, leg_l, leg_r, core |
| boss_frost | 5 | body, head, jaw, wing_l, wing_r, seg_1, seg_2 |
| player_elf | 1.8 | same parts and hands as player |
| weapon_* of the holiday planet (snowball icicle cane gift) | length 0.7..1.3 | body |
| enemy_goblin | 0.95 | body, head, arm_l, arm_r, leg_l, leg_r |
| enemy_snowman | 1.75 | body, head, arm_l, arm_r |
| enemy_present | 1.15 | body, lid (joint at the back edge, negative rx opens it), leg_l, leg_r |
| enemy_yulecat | 1.45 | body, head, tail, leg_fl, leg_fr, leg_bl, leg_br |
| enemy_wraith | 1.7, floats | body, head, arm_l, arm_r |
| enemy_krampus, enemy_icegolem | 2.4, 2.7 | body, head, arm_l, arm_r, leg_l, leg_r |
| boss_humbug | 5.2 | body, head, sac (sack of presents), arm_l, arm_r, leg_l, leg_r |
| enemy_rat | 0.6 | body, head, tail |
| enemy_archer, enemy_knight | 1.85, 2.45 | body, head, arm_l, arm_r, leg_l, leg_r, weapon (both hands hold it; its joint is at the height of the shoulders, so it turns with the arms) |
| enemy_gargoyle | 1.8 | body, head, wing_l, wing_r |
| boss_king | 5.7 | body, head, arm_l, arm_r, leg_l, leg_r, core, weapon (same as the knight) |
| santa_sleigh, santa_gift | 2.4, 0.8 | body |
| santa_reindeer | 2 | body, leg_fl, leg_fr, leg_bl, leg_br |
| prop_fir, prop_lavvu, prop_lamp, prop_gifts | 1..4 | one or more meshes, names free |
| prop_mushroom, prop_fern, prop_pod, prop_rock_moss | 1.2..3.5 | one or more meshes, names free |
| prop_basalt, prop_vent, prop_bones, prop_obsidian | 1..3.5 | same |
| prop_crystal, prop_icespike, prop_frozen_tree, prop_rock_ice | 1..3.5 | same |
| prop_column, prop_gate, prop_idol, prop_obelisk | 1.5..4 | same |
| prop_wall, prop_wall_broken, prop_pillar | 2.5, 2.3, 3 | same. A piece of wall is 2.2 m long and lies along X |
| prop_armor, prop_brazier, prop_barrels, prop_cypress | 1.75..3.4 | same |
| prop_keep_wall, prop_keep_wall_banner, prop_keep_pillar | 2.6, 2.6, 3.3 | same. Walls as above |
| goal_beacon | 3.3 | body, crystal (spins) |
| goal_altar | 3 | body, orb (spins) |
| goal_cell, goal_dock, goal_ship | 1, 1.5, 2.9 | body |
| goal_sign | 2.9 | body, glyph_1 to glyph_4 (the game shows one of them) |
| goal_plate | 0.8 | body, plate (goes down) |
| goal_stone | 1 | body |
| goal_lamp | 3 | body. Its light is 1.6 m high, as in the mirror and the gate |
| goal_mirror | 2.5 | body, mirror and pointer (both turn, and look along -Y in Blender) |
| goal_gate | 3.5 | body, grid (goes up) |
| pickup_scrap, pickup_health, pickup_chest | 0.4, 0.5, 0.8 | body; the chest also has lid |

Prop footprint radius at ground level about 0.7 (trunk / base); the top may be wider.

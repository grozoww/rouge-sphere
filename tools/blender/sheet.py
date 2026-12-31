"""Contact sheet of finished GLBs (EEVEE, headless).
Blender --background --factory-startup --python tools/blender/sheet.py -- out.png view cols size [real] names...
view: front | back | game (steep game camera) | sil (black silhouettes from the game camera). `real` keeps true relative sizes."""
import bpy, sys, math, os
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; out, view, cols, size = a[0], a[1], int(a[2]), int(a[3]); names = a[4:]
real = names[0] == 'real'; names = names[1:] if real else names
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/models')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
D = {'front': (.55, -1, .5), 'back': (.7, 1, .8), 'game': (.45, -.6, .95), 'sil': (.45, -.6, .95)}[view]; d = Vector(D).normalized()
right = Vector((0, 0, 1)).cross(d).normalized(); up = d.cross(right); CELL = 2.0; rows = math.ceil(len(names) / cols); boxes = []
for i, n in enumerate(names):
    bpy.ops.import_scene.gltf(filepath=os.path.join(root, n + '.glb')); obs = [o for o in bpy.context.selected_objects]; bpy.context.view_layer.update()
    vs = [o.matrix_world @ v.co for o in obs if o.type == 'MESH' for v in o.data.vertices]
    c = Vector([(min(v[k] for v in vs) + max(v[k] for v in vs)) / 2 for k in range(3)]); r = max(max(abs((v - c).dot(right)), abs((v - c).dot(up))) for v in vs); boxes.append((obs, c, r))
R = max(b[2] for b in boxes)
for i, (obs, c, r) in enumerate(boxes):
    k = .93 / (R if real else r); p = right * ((i % cols) - (cols - 1) / 2) * CELL - up * ((i // cols) - (rows - 1) / 2) * CELL
    e = bpy.data.objects.new('pivot', None); bpy.context.collection.objects.link(e)
    for o in obs:
        if o.parent is None: o.parent = e
    e.scale = (k, k, k); e.location = p - c * k
sc = bpy.context.scene; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = CELL * max(cols, rows); cam.location = d * 60; cam.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); cam.data.clip_end = 200
sc.render.resolution_x, sc.render.resolution_y = size * cols, size * rows; sc.render.filepath = os.path.abspath(out); sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
if view == 'sil':
    m = bpy.data.materials.new('k'); t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (0, 0, 0, 1); q = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], q.inputs[0])
    sc.view_layers[0].material_override = m; bg.inputs[0].default_value = (.8, .8, .8, 1)
else:
    bg.inputs[0].default_value = (.17, .2, .3, 1); bg.inputs[1].default_value = 1.1
    for v, en, col in (((.9, -.5, 1.2), 3.2, (1, .95, .88)), ((-1, .6, .4), 1.2, (.55, .7, 1))):
        L = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); L.data.energy = en; L.data.color = col; L.rotation_euler = Vector(v).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(L)
sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 12
os.makedirs(os.path.dirname(sc.render.filepath), exist_ok=True); bpy.ops.render.render(write_still=True)

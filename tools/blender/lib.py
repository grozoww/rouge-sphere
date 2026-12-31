"""Small modelling kit on top of bmesh. Blender axes: +Z up, -Y forward, +X = the creature's left."""
import bpy, bmesh, math, random, zlib
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

BASE, GLOW, GLOW2, GLASS = 0, 1, 2, 3


# ---------- colour ----------
def C(h):
    if not isinstance(h, str): return Vector(h)
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return Vector([c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in v])

def clamp(t, a=0.0, b=1.0): return max(a, min(b, t))
def ss(a, b, t): t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t)

class grad:
    """Gradient through the given colours along an axis. Bounds default to those of the shape."""
    def __init__(self, *cols, axis='z', lo=None, hi=None):
        self.c, self.i, self.lo, self.hi = [C(c) for c in cols], 'xyz'.index(axis), lo, hi
    def bind(self, bm):
        zs = [v.co[self.i] for v in bm.verts]
        lo = min(zs) if self.lo is None else self.lo; hi = max(zs) if self.hi is None else self.hi
        def f(p, n):
            t = clamp((p[self.i] - lo) / max(hi - lo, 1e-6)) * (len(self.c) - 1); k = min(int(t), len(self.c) - 2)
            return self.c[k].lerp(self.c[k + 1], t - k)
        return f

def updown(top, under, k=0.0, soft=0.5):
    """Back colour on faces that look up, belly colour on those that look down."""
    a, b = C(under), C(top)
    return lambda p, n: a.lerp(b, ss(k - soft, k + soft, n.z))

def bind(spec, bm):
    if isinstance(spec, grad): return spec.bind(bm)
    if callable(spec): return spec
    c = C(spec); return lambda p, n: c


# ---------- shapes ----------
class S:
    def __init__(self, bm):
        self.bm = bm
        self.lay = bm.loops.layers.float_color.get('col') or bm.loops.layers.float_color.new('col')
        bm.normal_update()
    # transforms
    def mat(self, m):
        self.bm.transform(m)
        if m.determinant() < 0: bmesh.ops.reverse_faces(self.bm, faces=self.bm.faces)
        self.bm.normal_update(); return self
    def at(self, x=0, y=0, z=0): return self.mat(Matrix.Translation((x, y, z)))
    def rot(self, x=0, y=0, z=0): return self.mat(Euler([math.radians(a) for a in (x, y, z)]).to_matrix().to_4x4())
    def size(self, x, y=None, z=None):
        y = x if y is None else y; z = x if z is None else z
        return self.mat(Matrix.Diagonal((x, y, z, 1)))
    def aim(self, d, up=(0, 0, 1)):
        """Turn the local +Z axis to direction d."""
        return self.mat(Vector(d).to_track_quat('Z', 'Y').to_matrix().to_4x4())
    def warp(self, fn):
        for v in self.bm.verts: v.co = Vector(fn(v.co.copy()))
        self.bm.normal_update(); return self
    def rough(self, amp, freq=1.5, seed=0.0):
        self.bm.normal_update()
        off = Vector((seed * 7.3, seed * 3.1, seed * 5.7))
        d = [(v, v.normal * amp * noise.noise(v.co * freq + off)) for v in self.bm.verts]
        for v, o in d: v.co += o
        self.bm.normal_update(); return self
    def jitter(self, amp, seed=1):
        r = random.Random(seed)
        for v in self.bm.verts: v.co += Vector([r.uniform(-amp, amp) for _ in range(3)])
        self.bm.normal_update(); return self
    def copy(self): return S(self.bm.copy())
    def mirror(self): return self.copy().mat(Matrix.Diagonal((-1, 1, 1, 1)))
    # topology
    def bevel(self, w, seg=1, angle=28):
        e = [e for e in self.bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(angle)]
        if e and w > 0: bmesh.ops.bevel(self.bm, geom=e, offset=w, offset_type='OFFSET', segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
        self.bm.normal_update(); return self
    def cut(self, pred):
        """Delete faces whose centre matches."""
        bmesh.ops.delete(self.bm, geom=[f for f in self.bm.faces if pred(f.calc_center_median())], context='FACES'); return self
    def slice(self, co, no, fill=True):
        """Cut with a plane, drop the side the normal points to."""
        bm = self.bm; r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True)
        if fill:
            e = [x for x in r['geom_cut'] if isinstance(x, bmesh.types.BMEdge)]
            if e: bmesh.ops.contextual_create(bm, geom=e)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update(); return self
    def thick(self, t):
        """Turn an open skin into a shell; t > 0 grows outwards, t < 0 inwards."""
        self.bm.normal_update()
        bmesh.ops.solidify(self.bm, geom=self.bm.faces[:], thickness=-t)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces); self.bm.normal_update(); return self
    def subdiv(self, n=1):
        return self.mods(('SUBSURF', dict(levels=n, render_levels=n)))
    def mods(self, *mods):
        me = bpy.data.meshes.new('t'); self.bm.to_mesh(me); ob = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(ob)
        for kind, props in mods:
            md = ob.modifiers.new(kind, kind)
            for k, v in props.items(): setattr(md, k, v)
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); out = bpy.data.meshes.new_from_object(ev)
        bm = bmesh.new(); bm.from_mesh(out); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); bpy.data.meshes.remove(out)
        self.__init__(bm); return self
    def tris(self): return sum(len(f.verts) - 2 for f in self.bm.faces)
    def decimate(self, tris, sym=True):
        t = self.tris()
        return self if t <= tris else self.mods(('TRIANGULATE', {}), ('DECIMATE', dict(ratio=tris / t, use_symmetry=sym, symmetry_axis='X')))
    def facing(self, d):
        """Open skins have no inside: make this one show its front to direction d."""
        self.bm.normal_update()
        if sum((f.normal * f.calc_area() for f in self.bm.faces), Vector((0, 0, 0))).dot(Vector(d)) < 0: bmesh.ops.reverse_faces(self.bm, faces=self.bm.faces)
        self.bm.normal_update(); return self
    # look
    def flat(self):
        for f in self.bm.faces: f.smooth = False
        return self
    def smooth(self, angle=50):
        for f in self.bm.faces: f.smooth = True
        for e in self.bm.edges: e.smooth = not (len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(angle))
        return self
    def col(self, spec, face=False):
        f = bind(spec, self.bm)
        for fc in self.bm.faces:
            cc = f(fc.calc_center_median(), fc.normal) if face else None
            for l in fc.loops:
                c = cc if face else f(l.vert.co, l.vert.normal if fc.smooth else fc.normal)
                l[self.lay] = (c[0], c[1], c[2], 1)
        return self
    def paint(self, pred, spec):
        f = bind(spec, self.bm)
        for fc in self.bm.faces:
            p = fc.calc_center_median()
            if pred(p, fc.normal):
                for l in fc.loops: l[self.lay] = (*f(l.vert.co, fc.normal), 1)
        return self
    def glow(self, idx=GLOW, pred=None):
        for fc in self.bm.faces:
            if pred is None or pred(fc.calc_center_median(), fc.normal): fc.material_index = idx
        return self


def sph(rx=1, ry=None, rz=None, u=12, v=8, pw=1.0):
    """Ellipsoid; pw < 1 makes it boxier (superellipsoid)."""
    ry = rx if ry is None else ry; rz = rx if rz is None else rz
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1)
    p = lambda a: math.copysign(abs(a) ** pw, a)
    for w in bm.verts:
        w.co = Vector((p(w.co.x) * rx, p(w.co.y) * ry, p(w.co.z) * rz))
    return S(bm).smooth()

def ico(r=1, sub=1):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); return S(bm).flat()

def box(x, y, z, bev=0.0, taper=(1, 1), seg=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for w in bm.verts:
        k = taper if w.co.z > 0 else (1, 1); w.co = Vector((w.co.x * x * k[0], w.co.y * y * k[1], w.co.z * z))
    return S(bm).bevel(bev, seg).smooth()

def rings(rs, cap0, cap1):
    """Skin a list of vertex rings (each a list of points, or a single point)."""
    bm = bmesh.new(); rr = [[bm.verts.new(p) for p in r] for r in rs]
    for a, b in zip(rr, rr[1:]):
        n = max(len(a), len(b))
        for i in range(n):
            j = (i + 1) % n
            q = [a[i], a[j]] if len(a) > 1 else [a[0]]
            q += [b[j], b[i]] if len(b) > 1 else [b[0]]
            bm.faces.new(q)
    if cap0 and len(rr[0]) > 2: bm.faces.new(rr[0][::-1])
    if cap1 and len(rr[-1]) > 2: bm.faces.new(rr[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return S(bm)

def spline(pts, n):
    """Catmull-Rom through pts (any dimension), n samples."""
    P = [Vector(p) for p in pts]; out = []
    for i in range(n):
        t = i / (n - 1) * (len(P) - 1); k = min(int(t), len(P) - 2); t -= k
        a, b = P[k], P[k + 1]; z = P[k - 1] if k else a * 2 - b; c = P[k + 2] if k + 2 < len(P) else b * 2 - a
        out.append(0.5 * ((2 * a) + (b - z) * t + (2 * z - 5 * a + 4 * b - c) * t * t + (3 * a - z - 3 * b + c) * t ** 3))
    return out

def tube(pts, rad, n=8, caps='rr', up=(0, 0, 1), res=0, pw=1.0, phase=0.0):
    """Sweep. rad: number, or list of numbers / (side, up) pairs. caps: r round, f flat, o open per end. A zero radius gives a point."""
    P = [Vector(p) for p in pts]
    R = rad if isinstance(rad, (list, tuple)) else [rad] * len(P)
    R = [Vector(r) if isinstance(r, (tuple, list)) else Vector((r, r)) for r in R]
    if res:
        P = spline(P, res); R = [Vector((max(0, r[0]), max(0, r[1]))) for r in spline(R, res)]
    T = [(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized() for i in range(len(P))]
    y = Vector(up); 
    if abs(y.dot(T[0])) > 0.95: y = Vector((0, 1, 0)) if abs(T[0].y) < 0.9 else Vector((1, 0, 0))
    pw_ = lambda a: math.copysign(abs(a) ** pw, a)
    rs = []
    def ring(p, x, y, r, k=1.0):
        return [p + x * pw_(math.cos(a)) * r[0] * k + y * pw_(math.sin(a)) * r[1] * k for a in (2 * math.pi * (i + phase) / n for i in range(n))]
    for i, (p, t, r) in enumerate(zip(P, T, R)):
        y = (y - t * y.dot(t)).normalized(); x = y.cross(t)
        if max(r) < 1e-5: rs.append([p]); continue
        m = min(r)
        if i == 0 and caps[0] == 'r': rs += [[p - t * m * 0.8], ring(p - t * m * 0.5, x, y, r, 0.68)]
        rs.append(ring(p, x, y, r))
        if i == len(P) - 1 and caps[1] == 'r': rs += [ring(p + t * m * 0.5, x, y, r, 0.68), [p + t * m * 0.8]]
    return rings(rs, caps[0] == 'f', caps[1] == 'f').smooth()

def lathe(prof, n=12, phase=0.0, caps='ff'):
    """prof: [(radius, z), ...] or [(rx, ry, z), ...] around Z."""
    rs = []
    for p in prof:
        rx, ry, z = p if len(p) == 3 else (p[0], p[0], p[1])
        rs.append([Vector((0, 0, z))] if rx < 1e-5 else [Vector((math.cos(a) * rx, math.sin(a) * ry, z)) for a in (2 * math.pi * (i + phase) / n for i in range(n))])
    return rings(rs, caps[0] == 'f', caps[1] == 'f').smooth()

def spike(a, b, r, n=5, bend=(0, 0, 0), res=4, flat=1.0, up=(0, 0, 1)):
    """Horn from a to a sharp tip b; bend moves the middle."""
    a, b = Vector(a), Vector(b); m = (a + b) / 2 + Vector(bend)
    pts = spline([a, m, b], res); rad = [(r * (1 - (i / (res - 1)) ** 1.3), r * flat * (1 - (i / (res - 1)) ** 1.3)) for i in range(res)]
    rad[-1] = (0, 0)
    return tube(pts, rad, n, 'fr', up).smooth(65)

def ext(poly, w, bev=0.0, seg=1):
    """Side profile [(forward, up), ...] extruded to width w along X, centred."""
    bm = bmesh.new(); vs = [bm.verts.new((-w / 2, -f, z)) for f, z in poly]; f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(w, 0, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return S(bm).bevel(bev, seg).smooth()

def slab(poly, t, bev=0.0):
    """Flat outline [(x, z), ...] in the XZ plane, thickness t along Y, centred."""
    bm = bmesh.new(); vs = [bm.verts.new((x, -t / 2, z)) for x, z in poly]; f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, t, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return S(bm).bevel(bev).smooth()

def torus(R, r, n=16, m=6, sz=1.0):
    pts = [[Vector((math.cos(a) * (R + math.cos(b) * r), math.sin(a) * (R + math.cos(b) * r), math.sin(b) * r * sz)) for b in (2 * math.pi * (j + .5) / m for j in range(m))] for a in (2 * math.pi * i / n for i in range(n))]
    s = rings(pts + [pts[0]], False, False); bmesh.ops.remove_doubles(s.bm, verts=s.bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(s.bm, faces=s.bm.faces)
    return s.smooth()

def comb(rx, ry, rz, sub=3, inset=.2, depth=-.08, wall=None, cell=None):
    """Honeycomb ellipsoid: the dual of an icosphere with every cell inset (depth < 0) or raised.
    wall: colour or None = glow. cell(centre): colour or None = glow."""
    src = ico(1, sub).bm; bm = bmesh.new(); src.faces.index_update(); src.faces.ensure_lookup_table()
    cv = [bm.verts.new(Vector((c.x * rx, c.y * ry, c.z * rz))) for c in (f.calc_center_median().normalized() for f in src.faces)]
    for v in src.verts:
        n = v.co.normalized(); t = n.orthogonal().normalized(); u = n.cross(t); ang = lambda f: math.atan2((f.calc_center_median() - v.co).dot(u), (f.calc_center_median() - v.co).dot(t))
        bm.faces.new([cv[f.index] for f in sorted(v.link_faces, key=ang)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); cells = bm.faces[:]
    bmesh.ops.inset_individual(bm, faces=cells, thickness=inset, depth=depth); inner = set(cells); s = S(bm).flat()
    for f in s.bm.faces:
        c = cell(f.calc_center_median()) if f in inner else wall
        if c is None: f.material_index = GLOW
        else:
            for l in f.loops: l[s.lay] = (*C(c), 1)
    return s

def rock(rx, ry, rz, seed=0, pts=16, bev=0.0, pw=0.75):
    """Convex chunk: hull of jittered points on a boxy ellipsoid."""
    r = random.Random(seed); bm = bmesh.new()
    for i in range(pts):
        z = 1 - 2 * (i + .5) / pts; a = i * 2.39996 + r.uniform(-.35, .35); q = math.sqrt(1 - z * z); k = r.uniform(.86, 1.06)
        d = [math.copysign(abs(c) ** pw, c) * k for c in (q * math.cos(a), q * math.sin(a), z)]
        bm.verts.new((d[0] * rx, d[1] * ry, d[2] * rz))
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(12), verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return S(bm).bevel(bev, 1, 20).flat()

def crystal(a, b, r, n=6, tip=0.35, seed=0, base=0.75):
    """Faceted shard from a to b."""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; q = random.Random(seed)
    s = lathe([(r * base, 0), (r, L * (1 - tip) * 0.55), (r * 0.9, L * (1 - tip)), (0, L)], n, q.random())
    ox, oy = q.uniform(-.35, .35) * r, q.uniform(-.35, .35) * r
    s.warp(lambda p: (p.x + ox * (p.z / L) ** 4, p.y + oy * (p.z / L) ** 4, p.z + (p.x * .25 if p.z > L * .3 and p.z < L * .99 else 0)))
    return s.aim(d).at(*a).flat()

def fuse(shapes, voxel, tris, smooth=4, sharp=60, sym=True):
    """Melt shapes into one skin; colours blend between the sources."""
    trees = [BVHTree.FromBMesh(s.bm) for s in shapes]; cols = []
    for s in shapes:
        s.bm.faces.ensure_lookup_table(); cols.append([[(l.vert.co.copy(), Vector(l[s.lay][:3])) for l in f.loops] for f in s.bm.faces])
    out = join(shapes).mods(('REMESH', dict(mode='VOXEL', voxel_size=voxel)), ('SMOOTH', dict(factor=0.5, iterations=smooth))).decimate(tris, sym)
    cache = {}
    for v in out.bm.verts:
        acc, tot = Vector((0, 0, 0)), 0.0
        for t, c in zip(trees, cols):
            co, no, i, d = t.find_nearest(v.co)
            if co is None: continue
            w = 1 / (d + voxel * 0.35) ** 4; fw = [(1 / ((p - co).length + 1e-4), q) for p, q in c[i]]; k = sum(a for a, _ in fw)
            acc += sum((q * (a / k) for a, q in fw), Vector((0, 0, 0))) * w; tot += w
        cache[v.index] = acc / tot
    out.bm.verts.index_update()
    for f in out.bm.faces:
        for l in f.loops: l[out.lay] = (*cache[l.vert.index], 1)
    return out.smooth(sharp)

def join(shapes):
    bm = bmesh.new(); bm.loops.layers.float_color.new('col')
    for s in shapes:
        me = bpy.data.meshes.new('t'); s.bm.to_mesh(me); bm.from_mesh(me); bpy.data.meshes.remove(me)
    return S(bm)

def both(*shapes): return [x for s in shapes for x in (s, s.mirror())]


# ---------- model ----------
class Part:
    def __init__(self, joint): self.joint, self.shapes = Vector(joint), []
    def add(self, *shapes):
        for s in shapes: self.shapes += s if isinstance(s, (list, tuple)) else [s]
        return self

class Model:
    def __init__(self, name, height=None, glow='#66ffcc', glow2=None, strength=1.6, strength2=None, ao=1.0, ground=True, rough=0.72):
        self.name, self.height, self.ground, self.ao, self.rough = name, height, ground, ao, rough
        self.glows = {GLOW: (glow, strength), GLOW2: (glow2 or glow, strength2 or strength)}; self.parts = {}
    def part(self, name, joint=(0, 0, 0)): self.parts[name] = p = Part(joint); return p
    def mirror(self, src, dst):
        """dst = src reflected to the other side."""
        a = self.parts[src]; p = self.part(dst, (-a.joint.x, a.joint.y, a.joint.z)); p.shapes = [s.mirror() for s in a.shapes]; return p

    def build(self, path):
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        for pool in (bpy.data.meshes, bpy.data.materials):
            for x in list(pool): pool.remove(x)
        bms = {k: join(p.shapes).bm for k, p in self.parts.items()}
        zs = [v.co.z for bm in bms.values() for v in bm.verts]; lo, hi = min(zs), max(zs)
        if self.height:
            k = self.height / (hi - lo); z0 = lo if self.ground else 0
            m = Matrix.Scale(k, 4) @ Matrix.Translation((0, 0, -z0))
            for bm in bms.values(): bm.transform(m)
            for p in self.parts.values(): p.joint = m @ p.joint
        self.occlude(bms)
        mats = {}
        for name, bm in bms.items():
            j = self.parts[name].joint; bm.transform(Matrix.Translation(-j))
            used = sorted({f.material_index for f in bm.faces})
            for f in bm.faces: f.material_index = used.index(f.material_index)
            me = bpy.data.meshes.new(name); bm.to_mesh(me); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
            for u in used:
                if u not in mats: mats[u] = self.material(u)
                me.materials.append(mats[u])
            ob = bpy.data.objects.new(name, me); ob.location = j; bpy.context.collection.objects.link(ob)
            md = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); md.keep_sharp = True; md.weight = 60
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True, export_animations=False, export_skins=False, export_morph=False,
                                  export_materials='EXPORT', export_vertex_color='MATERIAL', export_texcoords=False, export_cameras=False, export_lights=False, export_extras=False)
        return sum(len(f.verts) - 2 for bm in bms.values() for f in bm.faces)

    def material(self, u):
        m = bpy.data.materials.new({BASE: 'base', GLOW: 'glow', GLOW2: 'glow_2', GLASS: 'glass'}[u]); m.use_backface_culling = True
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); inp = b.inputs
        inp['Metallic'].default_value = 0; inp['Roughness'].default_value = self.rough
        if u == BASE:
            a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'col'; nt.links.new(a.outputs['Color'], inp['Base Color'])
        elif u == GLASS:
            inp['Base Color'].default_value = (*C('#bfe9ff'), 1); inp['Alpha'].default_value = 0.17; inp['Roughness'].default_value = 0.06; m.surface_render_method = 'BLENDED'
        else:
            h, k = self.glows[u]; c = C(h); c -= Vector((1, 1, 1)) * min(c) * 0.75; k *= 0.62   # the game's ACES curve washes bright colours out
            inp['Base Color'].default_value = (*(c * 0.12), 1); inp['Emission Color'].default_value = (*c, 1); inp['Emission Strength'].default_value = k
        return m

    def occlude(self, bms):
        """Ray-cast occlusion of the rest pose, tinted cool, plus a soft light from above, multiplied into the vertex colours."""
        vs, fs = [], []
        for bm in bms.values():
            bm.normal_update(); bm.verts.index_update(); o = len(vs); vs += [v.co.copy() for v in bm.verts]
            fs += [[v.index + o for v in f.verts] for f in bm.faces if f.material_index != GLASS]
        tree = BVHTree.FromPolygons(vs, fs); size = max((max(v[i] for v in vs) - min(v[i] for v in vs)) for i in range(3)); reach = size * 0.28
        r = random.Random(5); dirs = []
        for i in range(28):
            z = math.sqrt((i + .5) / 28); a = i * 2.39996; q = math.sqrt(1 - z * z); dirs.append(Vector((q * math.cos(a), q * math.sin(a), z)))
        shade = Vector((0.30, 0.22, 0.42))
        for bm in bms.values():
            lay = bm.loops.layers.float_color['col']; cache = {}
            for f in bm.faces:
                if f.material_index != BASE: continue
                for l in f.loops:
                    n = l.vert.normal if f.smooth else f.normal; key = (l.vert.index, round(n.x, 1), round(n.y, 1), round(n.z, 1))
                    if key not in cache:
                        q = n.to_track_quat('Z', 'Y'); org = l.vert.co + n * size * 0.004; occ = 0
                        for d in dirs:
                            w = q @ d; hit = tree.ray_cast(org, w, reach); h = hit[3]
                            if self.ground and w.z < -0.05 and self.height:
                                g = -org.z / w.z
                                if g < reach and (h is None or g < h): h = g + reach * 0.3
                            if h is not None: occ += max(0, 1 - h / reach)
                        cache[key] = clamp(1 - occ / len(dirs) * 1.25 * self.ao)
                    a = cache[key]; c = l[lay]
                    if min(c[:3]) > 0.999: continue   # pure white = painted highlight, stays bright
                    k = 0.9 + 0.16 * n.z
                    l[lay] = tuple(clamp(c[i] * (shade[i] + (1 - shade[i]) * a) * k) for i in range(3)) + (1,)


REGISTRY = {}
def model(fn): REGISTRY[fn.__name__] = fn; return fn
def seed_of(name): return zlib.crc32(name.encode())

from lib import *

# ---------- mossara ----------
MOSS, STEM = updown('#3fae5a', '#1d3b3f', .25, .5), grad('#1b5a5c', '#7fe0c0')

def shroom(x, y, h, r, lean, cap, n=12):
    top = Vector((x + lean[0], y + lean[1], h)); s = tube([(x, y, 0), (x + lean[0] * .25, y + lean[1] * .25, h * .5), top], [r * .3, r * .17, r * .2], 7, 'ff', res=5).col(STEM)
    c = lathe([(r * .9, -.08 * r), (r, .0), (r * .9, .27 * r), (r * .6, .5 * r), (r * .25, .62 * r), (0, .64 * r)], n, caps='oo').rough(.05 * r, 2, x + h).col(cap)
    g = lathe([(r * .9, -.08 * r), (r * .5, .06 * r), (r * .2, .0)], n, caps='oo').facing((0, 0, -1)).glow()
    tilt = dict(x=-lean[1] * 22, y=lean[0] * 22); out = [s]
    q = random.Random(int(h * 100)); spots = []
    for i in range(5):
        a = i * 2.4 + q.random(); k = (.3, .72, .62, .78, .5, .74)[i]; z = .6 - .42 * k ** 2.2
        spots.append(sph(r * q.uniform(.12, .18), r * .15, r * .05, 6, 4).rot(x=0, y=k * 40).rot(z=math.degrees(a)).at(math.cos(a) * k * r, math.sin(a) * k * r, z * r).glow())
    return out + [p.rot(**tilt).at(*top) for p in [c, g] + spots]

@model
def prop_mushroom():
    m = Model('prop_mushroom', 3.2, glow='#4dffd0', strength=1.4); b = m.part('body'); cap = grad('#5a1470', '#c02a9c', '#ff6ac8')
    b.add(shroom(0, .05, 2.5, 1.15, (.12, .1), cap, 12), shroom(-.42, -.3, 1.25, .55, (-.25, -.12), cap, 10), shroom(.42, -.32, .75, .36, (.12, -.12), cap, 9))
    b.add(rock(.62, .6, .16, 5, 13).at(0, 0, .04).col(MOSS)); return m

@model
def prop_fern():
    m = Model('prop_fern', 1.7, glow='#ff5ad0', strength=1.5); b = m.part('body'); q = random.Random(3)
    for i in range(8):   # arching fronds with saw-tooth edges
        a = i * 45 + q.uniform(-8, 8); R, H = ((.98, .85), (.7, 1.35))[i % 2]; N = 4; bm = bmesh.new()
        sp = spline([(.06, .05), (R * .3, H * .75), (R * .72, H), (R * 1.1, H * .74)], N + 1); mid = [bm.verts.new((p[0], 0, p[1])) for p in sp]
        for s in (1, -1):
            W = lambda t: .27 * math.sin(math.pi * (.16 + .8 * t)); ed = [bm.verts.new((sp[k][0], s * W(k / N) * .62, sp[k][1] - W(k / N) * .2)) for k in range(N)] + [mid[N]]
            for k in range(N):
                t = (k + .8) / N; p = sp[k].lerp(sp[k + 1], .95); tip = bm.verts.new((p[0], s * W(t) * 1.25, p[1] - W(t) * .5))
                f = [mid[k], mid[k + 1], ed[k + 1], tip, ed[k]] if k < N - 1 else [mid[k], mid[N], tip, ed[k]]; bm.faces.new(f if s < 0 else f[::-1])
        lf = S(bm).thick(.03).flat().col(grad('#0f4a4a', '#1f9a6a', '#8dff8f', axis='x'))
        b.add(lf.rot(z=a), sph(.065, u=4, v=4).at(sp[-1][0], 0, sp[-1][1]).rot(z=a).glow())
    b.add(sph(.25, .25, .22, 7, 4).at(0, 0, .1).col('#1b5a5c'), *[tube([(0, 0, .2), (.1 * c, .1 * s, .9), (.22 * c, .22 * s, 1.25 + z)], [.03, .022, .018], 4, 'ff').col('#1f9a6a') for c, s, z in ((1, .3, 0), (-.6, .7, .2), (-.2, -1, .1))], *[sph(.1, u=6, v=4).at(.22 * c, .22 * s, 1.28 + z).glow() for c, s, z in ((1, .3, 0), (-.6, .7, .2), (-.2, -1, .1))])
    return m

@model
def prop_pod():
    m = Model('prop_pod', 1.9, glow='#b6ff4a', strength=1.4); b = m.part('body')
    b.add(sph(.5, .5, .56, 12, 8).at(0, 0, .95).glow())
    for i in range(5):
        a = i * 72; pet = tube([(.2, 0, .32), (.6, 0, .6), (.78, 0, 1.1), (.78, 0, 1.55), (1.08, 0, 1.9)], [(.16, .05), (.34, .07), (.33, .06), (.2, .05), (0, 0)], 6, 'ff', up=(1, 0, 0), res=8)
        b.add(pet.rot(z=a + 20).col(grad('#1d3b3f', '#8a1f7a', '#ff6ac8')))
    b.add(lathe([(.62, 0), (.5, .1), (.3, .3), (.28, .5)], 10).rough(.08, 3).col(MOSS))
    for i in range(5): a = math.radians(i * 72 + 56); c, s = math.cos(a), math.sin(a); b.add(tube([(c * .3, s * .3, .2), (c * .75, s * .75, .28), (c * 1.02, s * 1.02, .0)], [.1, .075, 0], 6, 'rf', res=5).col(STEM))
    return m

@model
def prop_rock_moss():
    m = Model('prop_rock_moss', 1.4, glow='#4dffd0', strength=1.4); b = m.part('body'); stone = grad('#1c2f3a', '#3d6a6c')
    rs = [rock(.72, .62, .62, 4, 18, .05).at(0, .05, .45), rock(.42, .4, .4, 9, 14, .04).at(.58, -.32, .24), rock(.34, .36, .3, 6, 13, .04).at(-.52, -.42, .18)]
    for s in rs: b.add(s.col(stone).paint(lambda p, n: n.z > .55, '#3fae5a'))
    b.add(sph(.6, .5, .17, 12, 6).rough(.12, 3).at(-.02, .06, .98).col(updown('#7dea6a', '#1f7a4a', .2)), sph(.3, .28, .1, 9, 5).at(.58, -.32, .6).col('#5fd05f'))
    b.add(shroom(.3, .2, 1.32, .2, (.05, .02), grad('#8a1f7a', '#ff6ac8'), 8)[:3], shroom(.02, -.08, 1.25, .14, (-.04, -.04), grad('#8a1f7a', '#ff6ac8'), 7)[:3], shroom(-.45, -.7, .42, .15, (-.03, -.06), grad('#8a1f7a', '#ff6ac8'), 7)[:3])
    return m

# ---------- cindral ----------
BASALT = updown('#6a5a62', '#241a22', .35, .6)

@model
def prop_basalt():
    m = Model('prop_basalt', 2.8, glow='#ff6a1a', strength=1.6); b = m.part('body'); q = random.Random(8); R = .27
    hs = {(0, 0): 2.8, (1, 0): 2.1, (0, 1): 2.35, (-1, 1): 1.5, (-1, 0): 1.85, (0, -1): 1.15, (1, -1): .8, (2, -1): .45, (-2, 1): .55}
    for (i, j), h in hs.items():
        x, y = R * 1.78 * (i + j / 2), R * 1.54 * j; c = lathe([(R, 0), (R, h - .06), (R * .82, h)], 6, .5).col(grad('#1a1218', '#3a2c34', '#5c4c54')).flat()
        c.paint(lambda p, n: n.z > .5, '#8a7a80'); b.add(c.rot(x=q.uniform(-3, 3), y=q.uniform(-3, 3)).at(x, y, 0))
    b.add(lathe([(.86, .02), (.6, .1), (0, .12)], 12, caps='oo').at(.05, .02).facing((0, 0, 1)).glow(), *[rock(.17, .15, .13, i, 10).at(math.cos(a) * .78, math.sin(a) * .74, .07).col(BASALT) for i, a in enumerate((.3, 1.7, 2.9, 4.1, 5.4))])
    return m

@model
def prop_vent():
    m = Model('prop_vent', 1.5, glow='#ff5a12', strength=1.8); b = m.part('body')
    cone = lathe([(.95, 0), (.74, .22), (.6, .62), (.45, 1.05), (.4, 1.32), (.27, 1.3), (.22, 1.05)], 14, caps='oo').rough(.12, 2.6, 2).flat().col(grad('#1a1218', '#3a2a30', '#7a4a3a'))
    b.add(cone, lathe([(.33, 1.2), (0, 1.27)], 14, caps='oo').facing((0, 0, 1)).glow())
    for i, a in enumerate((20, 100, 165, 250, 310)):   # lava runs
        t = math.radians(a); c, s = math.cos(t), math.sin(t); k = (1, .55, .9, .7, 1)[i]
        b.add(tube([(c * r, s * r, z) for r, z in ((.33, 1.36), (.45, 1.16), (.56, .85), (.66, .52), (.8, .22), (.98, .02))][:3 + round(3 * k)], [.05, .07, .06, .07, .08, .1][:3 + round(3 * k)], 5, 'rr').glow())
    b.add(*[rock(.22, .2, .2, 30 + i, 11, .02).at(math.cos(a) * .86, math.sin(a) * .86, .1).col(BASALT) for i, a in enumerate((1.05, 2.3, 3.6, 4.9))]); return m

@model
def prop_bones():
    m = Model('prop_bones', 2.0, glow='#ff6a1a', strength=1.6); b = m.part('body'); bone = grad('#5a3a34', '#d8c0a0', '#fff0d8')
    b.add(tube([(0, .95, .1), (0, .55, .22), (0, .0, .28), (0, -.5, .22)], [.06, .11, .13, .11], 7, res=7).col('#b89a80'))
    for i, (y, h, w) in enumerate(((.62, 1.25, .5), (.3, 1.75, .62), (-.02, 2.0, .68), (-.34, 1.7, .62))):
        b.add(*both(tube([(.05, y, .25), (w, y + .04, h * .28), (w * 1.05, y - .02, h * .7), (w * .32, y - .12, h)], [.075, .085, .07, 0], 5, 'rf', res=7).col(bone)))
        b.add(spike((0, y, .32), (0, y + .12, .62), .07, 4, res=3).col(bone))
    sk = [tube([(0, -.55, .42), (0, -.82, .46), (0, -1.12, .28)], [(.24, .22), (.25, .2), (.13, .1)], 9, res=6).col(bone), *both(spike((.18, -.6, .55), (.5, -.35, .95), .09, 5, (.12, 0, 0)).col(bone), sph(.075, .06, .07, 7, 5).at(.155, -.93, .5).glow())]
    b.add(*[s.rot(z=8).at(-.08, .05, 0) for s in sk], sph(.8, .95, .16, 11, 6).rough(.12, 2.5).flat().col(BASALT)); return m

@model
def prop_obsidian():
    m = Model('prop_obsidian', 2.6, glow='#ff7a2a', strength=1.7, rough=.28); b = m.part('body')
    for i, (p, e, r) in enumerate((((0, .05, -.1), (.1, .15, 2.6), .36), ((-.25, -.1, -.1), (-.75, -.35, 1.7), .25), ((.3, -.05, -.1), (.95, -.1, 1.45), .24), ((.1, .3, -.1), (.35, .95, 1.25), .2), ((.05, -.3, -.1), (.2, -.85, .95), .19), ((-.25, .25, -.1), (-.75, .7, .85), .17))):
        s = crystal(p, e, r, 5, .5, i + 3).col(grad('#1c1026', '#2c1f45', '#6a52a0')); b.add(s)
        d = (Vector(e) - Vector(p)); b.add(tube([Vector(p) + d * .15 + Vector((0, -r * .93, 0)), Vector(p) + d * .55 + Vector((r * .1, -r * .9, 0))], [.03, .008], 4).glow())
    b.add(*[rock(.24, .2, .14, 50 + i, 10).at(math.cos(a) * .62, math.sin(a) * .62, .06).col(BASALT) for i, a in enumerate((.5, 1.9, 3.2, 4.4, 5.5))], lathe([(.72, .02), (.3, .12), (0, .14)], 10, caps='oo').facing((0, 0, 1)).glow()); return m

# ---------- glacius ----------
ICE = grad('#4a6ad0', '#9ad8ff', '#f4fdff')

@model
def prop_crystal():
    m = Model('prop_crystal', 2.7, glow='#a86aff', strength=1.4, rough=.35); b = m.part('body'); vio = grad('#3a2a9a', '#8a6af0', '#e6d8ff')
    b.add(crystal((0, .05, -.1), (.08, .1, 2.7), .4, 6, .4, 2).col(vio), crystal((.05, .05, .3), (.12, -.62, 1.75), .23, 6, .4, 3).glow())
    for i, (p, e, r) in enumerate((((-.25, 0, -.1), (-.95, -.15, 1.75), .27), ((.28, .05, -.1), (.98, .2, 1.5), .26), ((-.05, .3, -.1), (-.25, .95, 1.35), .22), ((-.2, -.3, -.1), (-.6, -.85, .85), .17), ((.3, -.25, -.1), (.8, -.65, .8), .16))): b.add(crystal(p, e, r, 6, .4, 10 + i).col(vio if i % 2 else ICE))
    b.add(rock(.66, .62, .17, 3, 14).at(0, 0, .03).col(updown('#e8f6ff', '#5a7ac0', .2))); return m

@model
def prop_icespike():
    m = Model('prop_icespike', 3.1, glow='#6ae0ff', strength=1.3, rough=.3); b = m.part('body')
    def fang(x, y, h, r, bx, by, n=7):
        return tube([(x, y, -.1), (x + bx * .15, y + by * .15, h * .4), (x + bx * .5, y + by * .5, h * .78), (x + bx, y + by, h)], [r, r * .72, r * .36, 0], n, 'ff', res=6).rough(.1, 2, x).flat().col(ICE)
    b.add(fang(0, 0, 3.1, .5, .75, .1), fang(-.4, .15, 1.9, .3, -.35, .25, 6), fang(.28, -.38, 1.35, .26, .5, -.35, 6), fang(-.2, -.45, .95, .2, -.3, -.35, 5), fang(.2, .5, .9, .2, .1, .4, 5))
    b.add(lathe([(.8, 0), (.68, .1), (.4, .2), (0, .24)], 12, caps='oo').rough(.1, 3).col(updown('#ffffff', '#8fb4ee', .3)), *[tube([(x, y, z), (x * 1.1 + .05, y * 1.05, z + L)], [.03, .006], 4).glow() for x, y, z, L in ((.12, -.46, .35, 1.1), (-.42, -.2, .2, .7), (.5, .05, .25, .9))]); return m

@model
def prop_frozen_tree():
    m = Model('prop_frozen_tree', 3.4, glow='#7fe8ff', strength=1.4, rough=.45); b = m.part('body'); bark = grad('#2a2a5c', '#5a5aa8', '#a8b8f0')
    b.add(tube([(0, 0, -.05), (.06, .02, .7), (-.08, .05, 1.5), (.05, .0, 2.3)], [.3, .17, .14, .08], 8, 'ff', res=8).col(bark), *[tube([(0, 0, .3), (c * .38, s * .38, .1), (c * .7, s * .7, -.02)], [.13, .08, 0], 5, 'rf', res=4).col('#2a2a5c') for c, s in ((1, .2), (-.6, .8), (-.4, -.9), (.6, -.8))])
    tips = [((-.02, .04, 1.2), (.85, -.25, 1.85), 0), ((-.06, .04, 1.45), (-.95, -.05, 2.15), 1), ((0, .04, 1.65), (.15, .9, 2.25), 2), ((.0, .02, 1.85), (-.2, -.8, 2.3), 3), ((.05, 0, 2.2), (.12, .05, 2.75), 4)]
    for p, e, i in tips:
        mid = (Vector(p) + Vector(e)) / 2 - Vector((0, 0, .12)); b.add(tube([p, mid, e], [.08, .06, .04], 6, 'rr', res=5).col(bark))
        r = (.55, .58, .5, .48, .6)[i]; k = rock(r, r, r * .55, 70 + i, 15).at(e[0], e[1], e[2] + .12).col(ICE).paint(lambda p, n: n.z > .6, '#ffffff'); b.add(k)
        for j in range(3): a = j * 2.1 + i; x, y = e[0] + math.cos(a) * r * .65, e[1] + math.sin(a) * r * .65; b.add(spike((x, y, e[2]), (x, y, e[2] - .5 - .12 * j), .06, 4, res=3).glow())
    b.add(lathe([(.75, 0), (.6, .08), (.25, .14)], 11).col('#e8f6ff')); return m

@model
def prop_rock_ice():
    m = Model('prop_rock_ice', 1.3, glow='#a86aff', strength=1.3, rough=.5); b = m.part('body'); st = grad('#2f3f86', '#6f8fd8')
    b.add(rock(.75, .62, .6, 14, 18, .05).at(0, .05, .42).col(st), rock(.4, .38, .36, 15, 14, .04).at(-.58, -.35, .2).col(st), rock(.3, .3, .26, 16, 12, .03).at(.62, -.4, .15).col(st))
    b.add(sph(.62, .5, .2, 12, 6).rough(.12, 3, 2).at(0, .06, .95).col(updown('#ffffff', '#a9c6f5', .1)), sph(.3, .28, .12, 9, 5).at(-.58, -.35, .53).col('#f4fdff'))
    b.add(crystal((.3, -.35, .3), (.55, -.75, .95), .13, 6, .4, 5).glow(), crystal((.42, -.3, .3), (.85, -.5, .75), .1, 6, .4, 6).col('#c9b0ff'), crystal((-.3, .4, .3), (-.6, .85, .9), .12, 6, .4, 7).glow()); return m

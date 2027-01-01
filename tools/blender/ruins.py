"""The temple planet: props, stone enemies, the golem and the things of the two puzzles."""
from lib import *

STONE, DARK, PALE = grad('#4a4a44', '#8a8672', '#b8b294'), grad('#2c302e', '#55584c'), grad('#7a7662', '#cfc8a8')
MOSS, LEAF = updown('#74b84a', '#2f6a3c', .2), grad('#2a6a3a', '#7fc850')
JADE, SIGN, PLATE = '#35ffd0', '#ff9a4a', '#ff7ac8'

def mossy(s, k=.6, col=STONE):
    """Cut stone with moss on everything that looks up."""
    return s.col(col).paint(lambda p, n: n.z > k, MOSS)
def block(x, y, z, bev=.03, taper=(1, 1)): return box(x, y, z, bev, taper).flat()
def around(n, r, off=0.0): return [(math.degrees(a), math.cos(a) * r, math.sin(a) * r) for a in (2 * math.pi * (i + off) / n for i in range(n))]
def vine(pts, r=.035): return tube(pts, [r] * (len(pts) - 1) + [0], 4, 'ff', res=len(pts) * 2).col(LEAF)

# ---------- walls: a piece is 2.2 m along X, its neighbours touch it ----------
def courses(b, rows, cut=None):
    """Rows of big blocks. `cut(x, row)` leaves a block out."""
    z = .0
    for r, (h, n) in enumerate(rows):
        w = 2.3 / n; shift = (r % 2) * w * .5
        for i in range(n + (r % 2)):
            x0, x1 = max(-1.15, -1.15 + i * w - shift), min(1.15, -1.15 + (i + 1) * w - shift)
            if x1 - x0 < .1 or cut and cut((x0 + x1) / 2, r): continue
            d = 1.16 + .07 * ((i * 7 + r * 5) % 3)
            b.add(mossy(block(x1 - x0 - .03, d, h - .02, .045).at((x0 + x1) / 2, 0, z + h / 2), .75, PALE if (i * 3 + r) % 5 == 2 else STONE))
        z += h
    return z
@model
def prop_wall():
    m = Model('prop_wall', 2.5, glow=JADE, strength=1.1); b = m.part('body')
    b.add(box(2.28, 1.0, 2.0, 0).at(0, 0, 1.0).col(DARK))
    z = courses(b, ((.62, 2), (.55, 3), (.55, 2), (.5, 3)))
    b.add(mossy(block(2.3, 1.42, .26, .05).at(0, 0, z + .12), .5))
    for y, s in ((.62, 1), (-.62, -1)): b.add(box(.9, .05, .07, 0).at(.15 * s, y * 1.01, 1.42).glow(), box(.07, .05, .3, 0).at(-.3 * s, y * 1.01, 1.27).glow())
    b.add(vine([(.7, .66, 2.5), (.78, .72, 1.9), (.62, .7, 1.2), (.8, .72, .5)], .05), vine([(-.8, -.66, 2.5), (-.7, -.72, 1.8), (-.9, -.7, 1.1)], .05))
    return m
@model
def prop_wall_broken():
    m = Model('prop_wall_broken', 2.3, glow=JADE, strength=1.1); b = m.part('body')
    b.add(box(2.28, 1.0, 1.1, 0).at(0, 0, .55).col(DARK))
    courses(b, ((.62, 2), (.55, 3), (.55, 2), (.5, 3)), lambda x, r: r == 2 and x > .3 or r == 3 and x > -.5)
    b.add(mossy(block(.62, .5, .42, .05).rot(z=24, y=12).at(.55, .1, 1.38), .5), mossy(block(.4, .36, .3, .04).rot(z=-20).at(.1, -.85, .15), .5))
    b.add(vine([(-.2, .6, 1.75), (.1, .72, 1.3), (-.05, .7, .7), (.1, .72, .2)], .05))
    return m
@model
def prop_pillar():
    m = Model('prop_pillar', 3.0, glow=JADE, strength=1.4); b = m.part('body')
    b.add(mossy(block(1.75, 1.75, .34, .05).at(0, 0, .17)), block(1.42, 1.42, 2.1, .06, (.94, .94)).at(0, 0, 1.38).col(STONE).paint(lambda p, n: abs(p.z - 1.38) < .2 and abs(n.z) < .5, PALE))
    b.add(mossy(block(1.7, 1.7, .3, .05).at(0, 0, 2.55), .5), mossy(block(1.2, 1.2, .3, .06, (.7, .7)).at(0, 0, 2.85), .5))
    for a, x, y in around(4, .715): b.add(box(.06, .34, .34, 0).rot(x=45).rot(z=a).at(x, y, 1.75).glow())
    b.add(vine([(.8, .3, 2.6), (.82, .5, 1.9), (.76, .2, 1.2), (.86, .4, .5)], .05))
    return m

# ---------- props ----------
@model
def prop_column():
    m = Model('prop_column', 3.1, glow=JADE, strength=1.4); b = m.part('body')
    b.add(mossy(block(1.3, 1.3, .18, .04).at(0, 0, .09)), mossy(block(1.02, 1.02, .2, .04).rot(z=3).at(0, 0, .27)))
    for i, (z, h, r, x, y) in enumerate(((.37, .72, .42, 0, 0), (1.1, .74, .4, .02, -.01), (1.85, .7, .385, .05, .03))):
        b.add(lathe([(r * .94, z), (r, z + .05), (r, z + h - .05), (r * .94, z + h)], 10).flat().rot(z=i * 14).at(x, y).col(PALE if i == 1 else STONE))
    b.add(lathe([(.36, 2.56), (.38, 2.62), (.38, 3.3)], 10).slice((0, 0, 2.95), (.45, -.2, 1)).flat().at(.05, .03).col(STONE).paint(lambda p, n: n.z > .5, MOSS))
    b.add(torus(.425, .035, 10, 4).at(0, 0, 1.09).glow())
    b.add(lathe([(.36, -.28), (.38, -.24), (.38, .24), (.36, .28)], 10).flat().rot(x=90, z=35).at(.52, -.52, .34).col(STONE).paint(lambda p, n: n.z > .7, MOSS))
    b.add(vine([(.45, .1, .35), (.3, .38, .9), (-.2, .42, 1.5), (-.42, .05, 2.1), (-.2, -.36, 2.7)], .045), vine([(.35, -.25, 2.8), (.5, -.3, 2.3), (.44, -.22, 1.7)]))
    return m

@model
def prop_gate():
    m = Model('prop_gate', 3.2, glow=JADE, strength=1.5); b = m.part('body')
    b.add(mossy(block(1.9, .9, .16, .04).at(0, 0, .08)))
    for s, h in ((1, 2.45), (-1, 2.3)):
        b.add(*[mossy(block(.42, .5, h / 3 - .02, .035).rot(z=s * (i * 3 - 2)).at(s * .64, 0, .16 + h / 3 * (i + .5)), .8) for i in range(3)])
    b.add(mossy(block(1.95, .6, .34, .05).rot(y=2).at(.02, 0, 2.74)), mossy(block(1.1, .5, .26, .05).rot(y=3).at(-.12, 0, 3.02)))
    b.add(block(.92, .2, 2.3, .02).at(0, .08, 1.3).col(DARK))
    # the sign on the closed door
    b.add(torus(.24, .035, 12, 4).rot(x=90).at(0, -.05, 1.6).glow(), box(.07, .05, .34).at(0, -.05, 1.6).glow(), *both(box(.05, .05, .5).rot(y=24).at(.2, -.05, .95).glow()), box(.3, .05, .05).at(0, -.05, 2.15).glow())
    b.add(vine([(-.5, -.32, 2.9), (-.56, -.38, 2.3), (-.48, -.33, 1.6), (-.58, -.32, 1.1)]), vine([(.3, -.3, 2.9), (.34, -.36, 2.4), (.28, -.2, 1.95)]), vine([(.72, .2, 3.0), (.9, .1, 2.2), (.88, .2, 1.2), (.95, .15, .2)], .045))
    b.add(*[rock(.17, .15, .13, 20 + i, 10).at(x, y, .2).col(STONE) for i, (x, y) in enumerate(((.5, -.42), (-.85, .3)))])
    return m

@model
def prop_idol():
    m = Model('prop_idol', 2.3, glow=JADE, strength=1.6); b = m.part('body')
    face = [
        sph(.72, .66, .95, 14, 10, .62).at(0, 0, 1.15).col(STONE), block(1.2, .3, .2, .05).rot(x=-8).at(0, -.56, 1.52).col(PALE), ext([(.5, 1.5), (.86, 1.02), (.8, .92), (.5, .92)], .26, .04).col(PALE),
        *both(box(.24, .1, .11, .02).at(.32, -.64, 1.3).glow()), block(.66, .2, .12, .04).at(0, -.63, .74).col(PALE), block(.6, .18, .1, .03).at(0, -.61, .59).col(STONE),
        block(1.5, 1.34, .24, .05).at(0, 0, 1.84).col(PALE), mossy(block(1.15, 1.05, .26, .06).at(0, .02, 2.08)), *both(block(.24, .5, .62, .05).at(.76, .02, 1.15).col(PALE), torus(.14, .05, 8, 4).rot(y=90).at(.86, -.1, .78).col(STONE)),
    ]
    b.add(*[s.rot(x=7, y=-6).at(0, 0, .02) for s in face])
    b.add(mossy(rock(.95, .9, .24, 7, 16, .04).at(0, .05, .08), .5), vine([(-.5, -.5, 2.1), (-.66, -.66, 1.5), (-.6, -.6, .9), (-.7, -.5, .3)], .045), vine([(.66, -.3, 2.0), (.8, -.45, 1.4), (.76, -.4, .9)]))
    return m

@model
def prop_obelisk():
    m = Model('prop_obelisk', 3.3, glow=JADE, strength=1.6); b = m.part('body')
    b.add(mossy(block(1.35, 1.35, .2, .05).at(0, 0, .1)), mossy(block(1.0, 1.0, .22, .05).rot(z=-4).at(0, 0, .31)))
    b.add(lathe([(.5, .42), (.36, 2.3)], 4, .5).slice((0, 0, 2.05), (.3, .25, 1)).flat().bevel(.03).col(grad('#3c4440', '#7c8070', '#a8a68c')))
    b.add(lathe([(.34, 2.35), (.3, 2.85), (0, 3.25)], 4, .5).slice((0, 0, 2.5), (-.3, -.25, -1)).flat().bevel(.02).rot(y=5).col(PALE))   # the tip floats
    for a in range(0, 360, 90):
        side = [box(.045, .05, .9).at(0, -.305, 1.3), box(.24, .05, .045).at(0, -.29, 1.5), *both(box(.045, .05, .26).rot(y=40).at(.09, -.315, 1.05)), torus(.08, .022, 8, 4).rot(x=90).at(0, -.27, 1.8)]
        b.add(*[s.rot(z=a).glow() for s in side])
    b.add(vine([(.5, -.5, .4), (.42, -.2, 1.0), (.3, .3, 1.5), (-.2, .3, 1.9)], .045), *[rock(.2, .17, .14, 40 + i, 10).at(math.cos(a) * .78, math.sin(a) * .78, .1).col(STONE) for i, a in enumerate((.6, 2.9, 4.4))])
    return m

# ---------- enemies ----------
@model
def enemy_sentinel():
    m = Model('enemy_sentinel', 2.3, glow=JADE, strength=1.9)
    b = m.part('body', (0, 0, .95))
    b.add(block(.78, .5, .3, .05).at(0, 0, 1.0).col(DARK), block(.34, .1, .5, .03).at(0, -.27, .8).col('#b8453a'), block(.28, .1, .42, .03).at(0, .27, .82).col('#b8453a'))
    b.add(block(.84, .56, .66, .07, (1.25, 1.1)).at(0, 0, 1.46).col(STONE), mossy(block(1.14, .66, .2, .05).at(0, .02, 1.82)))
    b.add(torus(.15, .035, 10, 4).rot(x=90).at(0, -.32, 1.5).glow(), box(.05, .05, .2).at(0, -.32, 1.5).glow(), *both(block(.1, .1, .4, .02).rot(y=-8).at(.36, -.3, 1.45).col(PALE)))
    h = m.part('head', (0, 0, 1.9))
    h.add(block(.44, .42, .44, .06).at(0, -.06, 2.06).col(PALE), block(.5, .14, .12, .03).at(0, -.27, 2.17).col(STONE), *both(box(.13, .05, .06).at(.12, -.28, 2.07).glow()), block(.12, .12, .18, .03).at(0, -.3, 2.0).col(STONE), block(.3, .08, .07, .02).at(0, -.27, 1.9).col(DARK))
    for x, r, l in ((0, 0, .34), (.17, 24, .3), (-.17, -24, .3), (.3, 46, .24), (-.3, -46, .24)):   # crown of stone feathers
        h.add(block(.14, .08, l, .025).at(0, 0, l / 2).rot(y=r).at(x * .8, .04, 2.24).col(grad('#2f8a78', '#58c8a8')))
    a = m.part('arm_l', (.62, 0, 1.76))
    a.add(mossy(block(.36, .46, .34, .06).rot(y=10).at(.7, 0, 1.78)), tube([(.7, 0, 1.68), (.78, 0, 1.3), (.78, -.08, .98)], [.13, .12, .12], 7).col(DARK))
    a.add(block(.34, .38, .46, .06, (.85, .85)).at(.79, -.1, .9).col(STONE), block(.38, .42, .08, .03).at(.79, -.1, 1.1).col(PALE), box(.05, .3, .05).at(.965, -.1, .92).glow(), block(.28, .32, .16, .05).at(.79, -.12, .62).col(DARK))
    m.mirror('arm_l', 'arm_r')
    l = m.part('leg_l', (.23, 0, .95))
    l.add(tube([(.23, 0, .95), (.25, -.03, .5)], [.15, .14], 7).col(DARK), block(.32, .36, .42, .05, (.85, .85)).at(.26, 0, .36).col(STONE), block(.34, .12, .14, .03).at(.26, -.17, .54).col(PALE), block(.34, .52, .16, .04).at(.26, -.07, .08).col(STONE))
    m.mirror('leg_l', 'leg_r'); return m

def totem_face(z, w, col, wide=False):
    """One head of the pole."""
    return [block(w, w * .92, .5, .07).at(0, 0, z + .26).col(col), block(w * 1.04, .16, .1, .03).at(0, -w * .44, z + .42).col(PALE), *both(box(.13, .05, .1).at(w * .24, -w * .47, z + .32).glow()),
            block(.12, .14, .18, .03).at(0, -w * .5, z + .25).col(PALE), box(.34 if wide else .24, .05, .09).at(0, -w * .47, z + .11).glow()]

@model
def enemy_totem():
    m = Model('enemy_totem', 2.0, glow=JADE, strength=1.9)
    b = m.part('body', (0, 0, 0))
    b.add(*[s.at(0, 0, .12) for s in totem_face(0, .74, STONE, True)], *both(block(.24, .42, .16, .04).at(.24, -.08, .08).col(DARK)), *both(block(.12, .3, .3, .04).at(.42, 0, .36).col('#b8453a')))
    for i, (z, w, col) in enumerate(((.66, .66, grad('#2f7a6c', '#4fb89c')), (1.18, .58, grad('#a8503a', '#d8864a')))):
        s = m.part(f'seg_{i + 1}', (0, 0, z)); s.add(*totem_face(z, w, col, i == 0))
    s.add(mossy(block(.66, .6, .09, .03).at(0, 0, 1.73)), *both(ext([(-.1, 1.3), (.1, 1.3), (.05, 1.66), (-.18, 1.8)], .5, .02).at(.5).col(grad('#3a9a84', '#8fe8c8')), block(.16, .07, .3, .02).rot(y=20).at(.14, .02, 1.88).col(grad('#a8503a', '#f0b45a'))), block(.16, .08, .3, .02).at(0, .02, 1.92).col(grad('#a8503a', '#ffd070')))
    return m

@model
def enemy_mask():
    m = Model('enemy_mask', 1.5, glow=JADE, strength=2.0, ground=False)
    b = m.part('body', (0, 0, 1.2)); wood = grad('#8a5a2c', '#d8a050')
    b.add(sph(.46, .2, .56, 14, 8, .8).at(0, 0, 1.28).col(wood), block(.72, .14, .13, .04).rot(x=-12).at(0, -.19, 1.5).col('#f0d8a0'), ext([(.16, 1.46), (.36, 1.16), (.3, 1.08), (.14, 1.1)], .14, .03).col('#f0d8a0'))
    b.add(*both(sph(.12, .07, .09, 8, 5).rot(y=-18).at(.2, -.19, 1.36).glow(), block(.08, .05, .3, .015).rot(y=14).at(.33, -.15, 1.16).col('#d83a3a'), spike((.14, -.17, 1.0), (.17, -.25, .82), .045, 4, res=3).col('#fff4d8')))
    for i, r in enumerate((0, 22, -22, 44, -44)):   # feathers
        L = .46 - abs(r) * .003; b.add(slab([(-.05, 0), (.05, 0), (.085, L * .65), (0, L), (-.085, L * .65)], .035).rot(y=r).at(math.sin(math.radians(r)) * .4, .04, 1.3 + math.cos(math.radians(r)) * .46).col(grad(*(('#c02f3a', '#ff7a4a'), ('#1f8a7a', '#5affc8'), ('#1f8a7a', '#5affc8'), ('#d89a2a', '#ffe070'), ('#d89a2a', '#ffe070'))[i])))
    j = m.part('jaw', (0, -.06, .98))
    j.add(block(.42, .2, .16, .05).at(0, -.1, .87).col(wood), block(.34, .08, .07, .02).at(0, -.17, .92).col('#d83a3a'), box(.26, .1, .05).at(0, -.1, .97).glow())
    w = m.part('wing_l', (.4, .02, 1.25))
    for i, (r, L) in enumerate(((62, .5), (88, .58), (114, .46))):
        w.add(slab([(-.05, 0), (.05, 0), (.09, L * .7), (0, L), (-.09, L * .7)], .035).rot(y=r).at(.4, .03, 1.25).col(grad(*(('#d89a2a', '#ffe070'), ('#1f8a7a', '#5affc8'), ('#c02f3a', '#ff7a4a'))[i], axis='x')))
    for p in m.parts.values(): p.joint.z -= .26; p.shapes = [s.at(0, 0, -.26) for s in p.shapes]
    m.mirror('wing_l', 'wing_r'); return m

# ---------- the golem ----------
@model
def boss_titan():
    m = Model('boss_titan', 5.6, glow=JADE, glow2=SIGN, strength=1.8, strength2=2.1)
    b = m.part('body', (0, .1, 2.1))
    b.add(block(1.5, 1.1, .5, .08).at(0, .1, 2.05).col(DARK), block(1.25, .95, .4, .07).at(0, .1, 2.42).col(STONE))
    for i, (z, w, d) in enumerate(((2.75, 2.1, 1.35), (3.12, 2.5, 1.6), (3.5, 2.9, 1.8))):   # a temple that grows upwards
        b.add(mossy(block(w, d, .36, .06).at(0, .15, z), .7, (STONE, PALE, STONE)[i]))
    b.add(mossy(block(3.1, 1.7, .22, .06).at(0, .18, 3.8)), mossy(block(1.7, 1.2, .26, .06).at(0, .3, 4.02)))
    b.add(*both(block(.3, .34, 1.1, .05).at(.62, -.74, 3.2).col(PALE)), block(1.66, .36, .2, .05).at(0, -.78, 3.78).col(PALE), *[block(.7, .24, .13, .02).at(0, -.72 - i * .05, 2.56 - i * .14).col(PALE) for i in range(4)])
    b.add(*[box(.16, .05, .16).at(x, -.96, 3.78).glow() for x in (-.6, -.3, 0, .3, .6)], *both(*[box(.05, .05, .5).rot(y=r).at(1.05 + i * .2, -.77, 3.5).glow() for i, r in enumerate((20, -20))]))
    # jungle on its back: a small tree and hanging roots
    b.add(tube([(.55, .75, 4.0), (.7, .85, 4.5), (.55, .95, 4.95)], [.14, .1, .07], 6, 'ff', res=5).col('#5a4430'), *[rock(r, r, r * .7, 60 + i, 14).at(x, y, z).col(grad('#2a6a3a', '#8fd85a')) for i, (x, y, z, r) in enumerate(((.5, .95, 5.1, .46), (.95, .8, 4.85, .32), (.2, 1.1, 4.85, .3)))])
    b.add(*[vine([(x, y, 3.9), (x * 1.04, y * 1.06, 3.3), (x * .98, y, 2.7 - k)], .05) for x, y, k in ((1.5, -.4, .1), (-1.45, -.55, .3), (-.9, 1.12, .5), (.4, 1.15, .2), (-1.5, .5, 0))])
    c = m.part('core', (0, -.5, 3.2))
    c.add(ico(.46, 2).at(0, -.56, 3.2).glow(GLOW2), torus(.52, .06, 16, 5).rot(x=90).at(0, -.72, 3.2).col(PALE))
    h = m.part('head', (0, -.3, 4.1))
    h.add(block(1.0, .9, .86, .1).at(0, -.42, 4.5).col(STONE), block(1.14, .26, .2, .05).at(0, -.84, 4.72).col(PALE), *both(box(.26, .08, .12).rot(y=-10).at(.26, -.9, 4.53).glow(GLOW2), block(.2, .6, .7, .05).at(.58, -.38, 4.45).col(PALE)))
    h.add(ext([(.86, 4.66), (1.08, 4.36), (1.02, 4.26), (.84, 4.28)], .24, .04).col(PALE), block(.74, .2, .2, .05).at(0, -.84, 4.16).col(DARK), *[box(.1, .06, .12).at(x, -.95, 4.17).col('#f4ecd0') for x in (-.24, -.08, .08, .24)])
    h.add(mossy(block(1.24, 1.0, .18, .05).at(0, -.4, 4.98)), *[block(.2, .12, l, .03).at(0, 0, l / 2).rot(y=r).at(x, -.5, 5.04).col(grad('#2f8a78', '#6affd0')) for x, r, l in ((0, 0, .56), (.26, 16, .5), (-.26, -16, .5), (.48, 34, .4), (-.48, -34, .4))])
    a = m.part('arm_l', (1.6, .15, 3.7))
    a.add(mossy(block(.95, 1.1, .8, .1).rot(y=12).at(1.85, .15, 3.72)), block(1.06, 1.2, .16, .05).rot(y=12).at(1.92, .15, 4.1).col(PALE))
    for i, (z, r, y) in enumerate(((3.08, .36, .1), (2.66, .38, .02), (2.24, .36, -.08))):   # drums of a column
        a.add(lathe([(r * .9, -.2), (r, -.14), (r, .14), (r * .9, .2)], 10).flat().at(2.06, y, z).col(PALE if i == 1 else STONE))
    a.add(torus(.37, .05, 10, 4).at(2.06, .06, 2.87).glow(), torus(.37, .05, 10, 4).at(2.06, -.03, 2.45).glow())
    a.add(block(.98, 1.02, .9, .1).at(2.08, -.2, 1.6).col(STONE), block(1.06, 1.1, .18, .05).at(2.08, -.2, 1.96).col(PALE), *[block(.24, .34, .36, .05).at(1.78 + i * .3, -.66, 1.3).col(DARK) for i in range(3)], box(.06, .5, .08).at(2.58, -.2, 1.6).glow(), box(.06, .08, .4).at(2.58, -.2, 1.6).glow())
    m.mirror('arm_l', 'arm_r')
    l = m.part('leg_l', (.58, .1, 2.0))
    l.add(lathe([(.34, 1.0), (.38, 1.1), (.38, 1.9), (.34, 2.0)], 9).flat().at(.62, .1).col(DARK), block(.86, .9, .84, .1, (.88, .88)).at(.68, .05, .78).col(STONE), block(.7, .2, .3, .05).at(.67, -.42, 1.12).col(PALE), mossy(block(1.0, 1.3, .36, .07).at(.7, -.1, .18), .7), *[block(.26, .26, .24, .04).at(.4 + i * .3, -.74, .13).col(PALE) for i in range(3)])
    m.mirror('leg_l', 'leg_r'); return m

# ---------- puzzles ----------
@model
def goal_sign():
    m = Model('goal_sign', 2.9, glow=SIGN, strength=1.9); b = m.part('body')
    b.add(lathe([(1.3, 0), (1.3, .08), (1.18, .14)], 8, .5, caps='of').flat().col(STONE), torus(.98, .05, 24, 4, .6).at(0, 0, .15).glow())
    for a, x, y in around(4, 1.22): b.add(mossy(block(.34, .5, .26, .05).at(1.3, 0, .13).rot(z=a), .8))
    # the game shows one of the four
    Z = 2.45; bar = lambda x, z, l, r=0: box(.13, .13, l, .02).rot(y=r).at(x, 0, Z + z)
    shapes = [
        [bar(0, -.3, .9, 90), *both(bar(.22, .05, .88, -32))],
        [torus(.36, .075, 16, 5).rot(x=90).at(0, 0, Z), sph(.13, u=8, v=6).at(0, 0, Z)],
        [bar(0, 0, .9), bar(0, .12, .7, 90), *both(bar(.3, -.05, .34))],
        [bar(0, .36, .7, 90), bar(0, 0, .96, 40), bar(0, -.36, .7, 90)],
    ]
    for i, s in enumerate(shapes): m.part(f'glyph_{i + 1}', (0, 0, Z)).add(*[x.glow() for x in s])
    return m

@model
def goal_plate():
    m = Model('goal_plate', .8, glow=PLATE, strength=1.8); b = m.part('body')
    for a in range(0, 360, 90):
        b.add(mossy(block(2.5, .3, .2, .05).at(0, -1.35, .1).rot(z=a), .8), block(.42, .42, .5, .05, (.8, .8)).at(1.35, -1.35, .25).rot(z=a).col(PALE), lathe([(.12, .55), (.16, .66), (0, .85)], 4, caps='oo').flat().at(1.35, -1.35).rot(z=a).glow())
    p = m.part('plate', (0, 0, .2))
    p.add(block(2.3, 2.3, .16, .05).at(0, 0, .2).col(PALE), torus(.62, .05, 20, 4, .6).at(0, 0, .28).glow(), *[box(.5, .09, .05).at(.88, 0, .28).rot(z=a).glow() for a in range(45, 405, 90)])
    return m

@model
def goal_stone():
    m = Model('goal_stone', 1.0, glow=PLATE, strength=1.8); b = m.part('body')
    b.add(block(.92, .92, .82, .1).at(0, 0, .5).col(STONE), *[block(1.0, 1.0, .14, .05).at(0, 0, z).col(PALE) for z in (.14, .86)])
    for a in range(0, 360, 90): b.add(torus(.17, .035, 10, 4).rot(x=90).at(0, -.47, .5).rot(z=a).glow())
    b.add(sph(.3, .26, .07, 8, 4).at(.12, .1, .94).col(MOSS)); return m

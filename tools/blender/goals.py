"""Places and things of the map goals. Nothing solid stands in the middle: players walk through, the big pieces float above them."""
from lib import *

STONE, METAL, DARK = grad('#232a3c', '#56617e'), grad('#4b5570', '#b9c4dc'), '#1a2030'

def ring_of(n, r, off=0.0): return [(math.degrees(a), math.cos(a) * r, math.sin(a) * r) for a in (2 * math.pi * (i + off) / n for i in range(n))]

@model
def goal_beacon():
    m = Model('goal_beacon', 3.3, glow='#35d6ff', strength=1.8); b = m.part('body')
    b.add(torus(1.35, .16, 24, 6, .55).at(0, 0, .05).col(METAL), torus(1.05, .05, 24, 5, .6).at(0, 0, .05).glow())
    for a, x, y in ring_of(4, 1, .5):
        claw = tube([(1.3, 0, 0), (1.72, 0, .5), (1.62, 0, 1.15), (1.15, 0, 1.6)], [(.2, .12), (.19, .12), (.13, .09), (0, 0)], 6, 'ff', up=(0, 1, 0), res=8)
        b.add(claw.rot(z=a).col(STONE), box(.07, .1, .42, .02).rot(y=8).at(1.84, 0, .72).rot(z=a).glow())
    c = m.part('crystal', (0, 0, 2.75))
    c.add(lathe([(0, 2.2), (.3, 2.62), (.3, 2.86), (0, 3.3)], 6, caps='oo').flat().glow())
    c.add(torus(.5, .045, 20, 5).rot(x=18).at(0, 0, 2.74).col(METAL))
    return m

@model
def goal_cell():
    m = Model('goal_cell', .95, glow='#ffc53a', strength=1.9); b = m.part('body')
    b.add(lathe([(.2, .14), (.24, .3), (.24, .65), (.2, .81)], 10).glow())
    for z, s in ((0, 1), (.95, -1)): b.add(lathe(sorted([(.24, z), (.34, z + .06 * s), (.34, z + .15 * s), (.22, z + .2 * s)], key=lambda p: p[1]), 10).col(METAL))
    for a, x, y in ring_of(4, .3): b.add(box(.07, .09, .7, .015).at(x, y, .475).col(DARK))
    return m

@model
def goal_dock():
    m = Model('goal_dock', 1.5, glow='#ffc53a', strength=1.7); b = m.part('body')
    b.add(lathe([(1.5, 0), (1.42, .07), (1.1, .07)], 8, .5, caps='oo').col(METAL), torus(.55, .07, 16, 5, .6).at(0, 0, .04).glow())
    for a, x, y in ring_of(3, 1, .75): b.add(box(.9, .1, .03).at(1.02, 0, .05).rot(z=a).glow())
    for a, x, y in ring_of(3, 1, .25):
        b.add(ext([(-.2, 0), (.22, 0), (.1, .9), (-.3, 1.5), (-.34, 1.1)], .34, .04).rot(z=90).at(1.5, 0, 0).rot(z=a).col(STONE), box(.05, .16, .5, .02).rot(y=-14).at(1.27, 0, .68).rot(z=a).glow())
    return m

@model
def goal_altar():
    m = Model('goal_altar', 3, glow='#b678ff', strength=1.7); b = m.part('body')
    for i, (a, x, y) in enumerate(ring_of(5, 1, .25)):
        h = (1.25, .85, 1.1, .7, .95)[i]
        b.add(rock(.3, .24, h * .62, i + 3, 14, .03).at(1.75, 0, h * .42).rot(z=a).col(STONE), box(.05, .1, h * .42, .02).at(1.47, 0, h * .5).rot(z=a).glow())
    b.add(torus(1.1, .06, 20, 5, .5).at(0, 0, .04).glow(), torus(1.35, .14, 20, 5, .4).at(0, 0, .02).col(STONE))
    o = m.part('orb', (0, 0, 2.6))
    o.add(lathe([(0, 2.2), (.36, 2.6), (0, 3)], 4, caps='oo').flat().glow())
    return m

@model
def goal_ship():
    m = Model('goal_ship', 2.9, glow='#7dffb0', strength=1.7); b = m.part('body')
    b.add(lathe([(.9, 0), (1.5, .18), (3.3, .85), (3.55, 1.1), (3.3, 1.32), (1.7, 1.75), (1.45, 1.9)], 20).col(grad('#3a2f6e', '#8d7be0', '#d9d2ff')))
    b.add(lathe([(.85, -.04), (.6, -.1), (0, -.12)], 16, caps='oo').facing((0, 0, -1)).glow(), torus(3.5, .1, 30, 5, .9).at(0, 0, 1.1).col('#f0b440'))
    b.add(sph(1.35, 1.35, 1.05, 16, 8).at(0, 0, 1.85).col(grad('#173a52', '#46a8c8', '#c8f6ff')), torus(1.42, .11, 20, 5).at(0, 0, 1.88).col('#f0b440'))
    for a, x, y in ring_of(10, 2.55): b.add(sph(.17, .17, .09, 7, 4).at(x, y, .6).glow())
    for a, x, y in ring_of(3, 1, .25): b.add(ext([(-.7, 0), (.6, 0), (-.1, .95), (-.75, 1.15)], .16, .03).rot(z=90).at(2.5, 0, 1.4).rot(z=a).col(grad('#c92f5a', '#ff7a8a')))
    return m

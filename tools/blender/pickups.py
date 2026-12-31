from lib import *

@model
def pickup_scrap():
    m = Model('pickup_scrap', .4, glow='#ffd23c', strength=1.6); b = m.part('body')
    n = 8; pts = []
    for i in range(n):
        for da, r in ((-.3, .15), (-.17, .205), (.17, .205), (.3, .15)): a = 2 * math.pi * (i + da) / n; pts.append((math.cos(a) * r, math.sin(a) * r))
    b.add(slab(pts, .1, .012).at(0, 0, .21).col(grad('#8a5a1c', '#ffcf5a')), tube([(0, -.075, .21), (0, .075, .21)], [.085, .085], 8, 'ff').bevel(.01).glow())
    b.add(box(.1, .07, .1, .015).rot(x=20, y=25).at(.14, -.1, .07).col('#7d86a8'), box(.13, .05, .06, .012).rot(y=-20, z=40).at(-.13, -.09, .05).col('#5b6286'))
    return m

@model
def pickup_health():
    m = Model('pickup_health', .5, glow='#ff3f6e', strength=1.6); b = m.part('body')
    b.add(lathe([(.13, 0), (.17, .02), (.17, .07), (.13, .09)], 10).col(grad('#c9ccd6', '#ffffff')), lathe([(.13, .39), (.17, .41), (.17, .46), (.1, .5)], 10).col(grad('#c9ccd6', '#ffffff')))
    b.add(lathe([(.125, .08), (.14, .16), (.14, .32), (.125, .4)], 10).glow())
    w, t = .035, .1; cross = [(-w, -t), (w, -t), (w, -w), (t, -w), (t, w), (w, w), (w, t), (-w, t), (-w, w), (-t, w), (-t, -w), (-w, -w)]
    b.add(slab(cross, .34, .008).at(0, 0, .24).col('#ffffff'))
    return m

@model
def pickup_chest():
    m = Model('pickup_chest', .8, glow='#ffc53a', strength=1.8); b = m.part('body', (0, 0, 0))
    W, D = 1.0, .66
    b.add(box(W, D, .42, .05).at(0, 0, .25).col(grad('#2a1c5c', '#5a3fc4')), box(W * .9, D * .86, .06).at(0, 0, .455).glow())
    b.add(*both(box(.13, D + .06, .47, .03).at(.34, 0, .245).col(grad('#8a5a1c', '#f0b440'))), *[box(.16, .16, .1, .03).at(x, y, .05).col('#1c1538') for x in (-.44, .44) for y in (-.27, .27)])
    l = m.part('lid', (0, D / 2, .48))
    prof = [(D / 2 * math.cos(a), .48 + .32 * math.sin(a)) for a in (math.pi * i / 5 for i in range(6))]
    l.add(ext([(f, z) for f, z in prof], W, .03).col(grad('#4a33a8', '#8a68ff')))
    l.add(*both(ext([(f * 1.08, .47 + (z - .48) * 1.1) for f, z in prof], .13).at(.34).col(grad('#a86f22', '#ffcf5a'))))
    l.add(box(.24, .1, .24, .04).at(0, -.345, .5).col('#f0b440'), box(.09, .05, .1, .015).at(0, -.4, .5).glow(), sph(.075, .1, .035, 6, 4).at(0, 0, .805).glow())
    return m

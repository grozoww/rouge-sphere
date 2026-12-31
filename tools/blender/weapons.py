from lib import *

GUN, GUN2, GRIP = '#2b2f4a', '#4a5075', '#171829'

def base(name, glow, strength=1.8, **k):
    m = Model(name, glow=glow, strength=strength, ground=False, ao=.8, **k); return m, m.part('body')

def grip(z=0): return ext([(-.055, .03), (.045, .03), (.03, -.12), (-.085, -.12)], .06, .015).at(0, 0, z).col(GRIP)
def barrel(f0, f1, r, z, n=10, r1=None): return tube([(0, -f0, z), (0, -f1, z)], [r, r1 or r], n, 'ff').bevel(.008, 1, 60)
def coil(f, r, z, t=.03, w=.02): return torus(r, w, 12, 6, t / w * .5).rot(x=90).at(0, -f, z)
def ring_y(prof, z, n=12, phase=0): return lathe([(r, f) for r, f in prof], n, phase).rot(x=90).at(0, 0, z)

@model
def weapon_blaster():
    m, b = base('weapon_blaster', '#35e8ff')
    b.add(grip(), ext([(-.16, .02), (.3, .02), (.36, .07), (.34, .17), (.1, .21), (-.12, .2), (-.18, .12)], .13, .025).col(grad('#dfe3ee', '#ffffff')))
    b.add(ext([(-.02, .18), (.26, .165), (.2, .235), (.02, .24)], .06, .015).col('#ff7a1f'), barrel(.3, .46, .05, .115).col(GUN2), ring_y([(.045, .44), (.07, .46), (.07, .52), (.05, .54)], .115, 10).col(GUN))
    b.add(ring_y([(.04, .5), (.042, .55), (0, .57)], .115, 10).glow(), *both(box(.02, .2, .035, .006).at(.066, -.12, .12).glow()))
    return m

@model
def weapon_scatter():
    m, b = base('weapon_scatter', '#ffb02e')
    b.add(grip(), ext([(-.24, -.02), (-.2, -.06), (-.06, .02), (.2, .0), (.24, .05), (.2, .2), (-.05, .2), (-.24, .11)], .15, .025).col(grad('#7a2418', '#c4442a')))
    for x in (-.058, .058):
        b.add(tube([(x, -.16, .13), (x * 1.25, -.6, .13)], [.055, .062], 8, 'ff').col(GUN2), tube([(x * 1.25, -.57, .13), (x * 1.3, -.66, .13)], [.078, .092], 8, 'ff').bevel(.01).col(GUN), tube([(x * 1.3, -.64, .13), (x * 1.3, -.668, .13)], [.06, .055], 8, 'ff').glow())
    b.add(box(.2, .15, .1, .025).at(0, -.38, .08).col(GRIP), *[box(.17, .025, .03, .006).at(0, .02 - i * .06, .205).glow() for i in range(3)])
    return m

@model
def weapon_pulse():
    m, b = base('weapon_pulse', '#6dff5a')
    b.add(grip(), grip().at(0, -.3, .02), ext([(-.3, .0), (-.1, .04), (.36, .03), (.42, .08), (.4, .18), (-.05, .2), (-.12, .16), (-.3, .15)], .12, .022).col(grad('#20303f', '#3b5a66')))
    b.add(ext([(.0, .19), (.34, .17), (.3, .25), (.04, .27)], .05, .012).col('#d9e2e6'), ext([(.06, .03), (.17, .03), (.14, -.16), (.05, -.14)], .075, .015).glow())
    for i in range(3): b.add(coil(.46 + i * .07, .06, .115, .03, .018).col('#d9e2e6'))
    b.add(barrel(.38, .7, .036, .115).col(GUN), ring_y([(.05, .66), (.062, .68), (.062, .73), (.045, .75)], .115, 8).col(GUN2), ring_y([(.035, .74), (0, .77)], .115, 8).glow())
    return m

@model
def weapon_rail():
    m, b = base('weapon_rail', '#b46bff', 2.0)
    b.add(grip(), ext([(-.38, -.03), (-.33, -.05), (-.06, .04), (.3, .02), (.34, .07), (.3, .19), (-.1, .22), (-.38, .14)], .12, .022).col(grad('#1c1838', '#3a2f73')))
    for s in (1, -1): b.add(ext([(.2, .11 + s * .035), (.84, .11 + s * .035), (.9, .11 + s * .06), (.84, .11 + s * .1), (.2, .11 + s * .085)], .06, .012).col('#cfc9ea'))
    b.add(barrel(.2, .88, .022, .11, 6).glow(), *[box(.1, .04, .2, .012).at(0, -f, .11).col('#3a2f73') for f in (.42, .6)])
    b.add(tube([(0, .1, .27), (0, -.16, .27)], [.035, .042], 8, 'ff').bevel(.008).col(GUN), box(.03, .05, .06).at(0, -.03, .225).col(GUN), tube([(0, -.155, .27), (0, -.168, .27)], [.032, .025], 8, 'ff').glow(), *both(box(.02, .28, .03, .005).at(.062, .1, .12).glow()))
    return m

@model
def weapon_arc():
    m, b = base('weapon_arc', '#4f9dff', 2.0)
    b.add(grip(), ext([(-.2, .02), (.18, .0), (.26, .06), (.24, .2), (.0, .24), (-.18, .2), (-.24, .1)], .17, .035).col(grad('#4d3a12', '#d79a2b')))
    b.add(sph(.075, u=10, v=8).at(0, .02, .24).glow(), torus(.085, .02, 12, 6).at(0, .02, .22).col(GUN))
    b.add(barrel(.22, .5, .032, .12, 8).col(GUN2), *[coil(.3 + i * .07, .07 - i * .008, .12, .03, .018).col('#e8b04a') for i in range(3)])
    for i in range(3):
        a = math.radians(90 + i * 120); d = lambda r, f: (math.cos(a) * r, -f, .12 + math.sin(a) * r)
        b.add(tube([d(.03, .46), d(.12, .54), d(.12, .64), d(.05, .72)], [.02, .024, .02, .008], 6, res=6).col(GUN))
    b.add(sph(.055, u=10, v=8).at(0, -.63, .12).glow())
    return m

@model
def weapon_launcher():
    m, b = base('weapon_launcher', '#ff4438')
    b.add(grip(), tube([(0, .36, .16), (0, -.5, .16)], [.115, .115], 12, 'ff').col(grad('#33451f', '#6f8c3a')))
    b.add(ring_y([(.115, -.32), (.15, -.42), (.13, -.42), (.08, -.36)], .16).col(GUN), ring_y([(.12, .42), (.155, .45), (.155, .58), (.13, .6), (.1, .6), (.1, .5)], .16).col(GUN))
    b.add(ring_y([(.092, .5), (.085, .56), (.045, .63), (0, .655)], .16, 10).glow(), ring_y([(.122, .1), (.128, .11), (.128, .2), (.122, .21)], .16).col('#f2c22e'), ring_y([(.122, -.2), (.128, -.19), (.128, -.12), (.122, -.11)], .16).col('#f2c22e'))
    b.add(box(.07, .2, .1, .02).at(.13, -.08, .22).col(GUN2), box(.05, .02, .06).at(.13, .025, .225).glow(), box(.1, .26, .08, .02).at(0, -.05, .035).col(GUN), grip().at(0, -.28, .03))
    return m

@model
def weapon_flamer():
    m, b = base('weapon_flamer', '#ff8a1f', 1.9)
    b.add(grip(), ext([(-.22, .02), (.26, .02), (.32, .08), (.28, .17), (-.18, .19), (-.24, .1)], .12, .025).col(grad('#5a1f1a', '#a83a24')))
    b.add(*both(lathe([(0, -.2), (.05, -.185), (.075, -.14), (.075, .0), (.075, .07), (.075, .12), (.05, .165), (.02, .18), (.02, .21), (0, .21)], 10).rot(x=90).at(.08, .1, .245).col(lambda p, n: C('#f2c22e') if .03 < p.y < .1 else C('#c9ccd6'), face=True)))
    b.add(barrel(.28, .56, .045, .1).col(GUN2), tube([(0, -.24, .21), (0, -.4, .2), (0, -.52, .13)], .02, 6, res=5).col('#e8b04a'))
    b.add(ring_y([(.05, .5), (.075, .53), (.115, .7), (.1, .7), (.06, .6)], .1, 10).col(GUN), ring_y([(.085, .67), (.05, .72), (0, .74)], .1, 10).glow(), sph(.03, u=8, v=6).at(0, -.62, .0).glow(), tube([(0, -.4, .06), (0, -.6, .0)], .014, 5).col(GUN))
    return m

@model
def weapon_disc():
    m, b = base('weapon_disc', '#ff3fc0', 1.9)
    b.add(grip(), ext([(-.2, .02), (.24, .02), (.3, .06), (.28, .13), (-.16, .16), (-.22, .1)], .12, .025).col(grad('#1f2348', '#444c92')))
    b.add(*both(ext([(.1, .07), (.36, .06), (.62, .075), (.66, .1), (.6, .13), (.3, .135), (.1, .13)], .045, .012).warp(lambda p: (p.x + .15 * math.sin(clamp((-p.y - .08) / .5) * math.pi * .8), p.y, p.z)).col('#cfd4ee')))
    b.add(lathe([(.0, .145), (.05, .145), (.06, .16), (.045, .185), (0, .19)], 10).at(0, -.36, 0).col(GUN))
    disc = []
    for i in range(20):
        r = .175 if i % 2 else .135; disc.append((math.cos(i * math.pi / 10 + (.12 if i % 2 else 0)) * r, math.sin(i * math.pi / 10 + (.12 if i % 2 else 0)) * r))
    b.add(slab(disc, .022).rot(x=90).at(0, -.36, .155).glow(), *both(box(.02, .16, .03, .005).at(.062, .06, .09).glow()))
    return m

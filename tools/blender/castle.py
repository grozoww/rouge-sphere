"""The castle planet: walls, props, the cursed garrison, the king and the things of the light puzzle."""
from lib import *
from ruins import block, around

STONE, DARK, PALE = grad('#3b4058', '#6a7189', '#8f97ae'), grad('#1e2133', '#3a3f56'), grad('#7d859c', '#c3c9d8')
STEEL, IRON, GOLD = grad('#3f465c', '#8d97b0', '#c8d2e6'), grad('#20232f', '#4a5064'), grad('#a8741e', '#f6cf62')
RED, BONE, WOOD = grad('#5a0f26', '#b3243f'), grad('#b0a584', '#efe8cc'), grad('#3a2519', '#74492c')
FIRE, CURSE, LIGHT = '#ff9a3c', '#a674ff', '#fff0b4'

def plate(rings, n=12, col=STEEL): return lathe(rings, n).smooth(35).col(col)
def flame(x, y, z, k=1.0):
    """Three tongues of fire."""
    return [s.size(k).at(x, y, z).glow() for s in (spike((0, 0, 0), (.02, 0, .5), .15, 6, (.04, 0, 0), 4), spike((.07, .04, 0), (.15, .05, .3), .09, 5, res=3), spike((-.07, -.03, 0), (-.13, -.06, .34), .09, 5, res=3))]
def banner(w, h, y, z, s=1):
    """Cloth with two points, a gold edge and a crown on it. `s` = -1 looks to the back."""
    cloth = slab([(-w / 2, 0), (w / 2, 0), (w / 2, -h), (w / 4, -h + .16), (0, -h), (-w / 4, -h + .16), (-w / 2, -h)], .05)
    crown = slab([(-.17, -.1), (.17, -.1), (.2, .12), (.09, .0), (0, .16), (-.09, .0), (-.2, .12)], .04).at(0, -.035 * s, -h * .42)
    return [x.at(0, y, z) for x in (cloth.col(RED), box(w + .1, .08, .07, .01).col(GOLD), crown.col(GOLD))]

# ---------- walls: a piece is 2.2 m along X, its neighbours touch it ----------
def curtain(b, top=2.1):
    """Three courses of cut stone and a row of teeth on top."""
    b.add(box(2.28, 1.0, top, 0).at(0, 0, top / 2).col(DARK), block(2.3, 1.36, .34, .05).at(0, 0, .17).col(STONE))
    for r in range(3):
        n, z = 3 - r % 2, .34 + r * .53
        for i in range(n):
            w = 2.3 / n; b.add(block(w - .035, 1.14 + .05 * ((i + r) % 2), .5, .035).at(-1.15 + w * (i + .5), 0, z + .265).col(PALE if (i * 2 + r) % 4 == 1 else STONE))
    b.add(block(2.3, 1.38, .2, .04).at(0, 0, top - .02).col(PALE))
    for x in (-.77, .0, .77): b.add(block(.44, 1.3, .42, .04).at(x, 0, top + .28).col(STONE))
@model
def prop_keep_wall():
    m = Model('prop_keep_wall', 2.6, glow=FIRE, strength=1.6); b = m.part('body'); curtain(b)
    # arrow slits with light behind them
    for y in (.6, -.6): b.add(box(.1, .05, .62, 0).at(.38, y * 1.005, 1.15).glow(), box(.34, .05, .1, 0).at(.38, y * 1.005, 1.2).glow())
    return m
@model
def prop_keep_wall_banner():
    m = Model('prop_keep_wall_banner', 2.6, glow=FIRE, strength=1.9); b = m.part('body'); curtain(b)
    for s in (1, -1):
        b.add(*banner(.86, 1.5, -.7 * s, 1.98, s))
        b.add(tube([(.8 * s, -.6 * s, 1.2), (.8 * s, -.84 * s, 1.42)], .045, 5).col(IRON), *flame(.8 * s, -.84 * s, 1.44, .62))
    return m
@model
def prop_keep_pillar():
    """A small round tower."""
    m = Model('prop_keep_pillar', 3.3, glow=FIRE, strength=1.6); b = m.part('body')
    b.add(lathe([(.98, 0), (.98, .28), (.86, .36), (.82, 2.3), (.98, 2.44), (.98, 2.66)], 10).flat().col(STONE), lathe([(.84, 1.28), (.87, 1.32), (.87, 1.48), (.84, 1.52)], 10).flat().col(PALE))
    for a, x, y in around(5, .84): b.add(block(.28, .5, .36, .035).at(.84, 0, 2.82).rot(z=a).col(PALE))
    for a, x, y in around(4, .8, .5): b.add(box(.05, .1, .5, 0).at(.82, 0, 1.95).rot(z=a).glow())
    b.add(tube([(0, 0, 2.6), (0, 0, 3.3)], .035, 5).col(IRON), slab([(0, 0), (.62, -.14), (.0, -.3)], .03).at(.03, 0, 3.28).col(RED))
    return m

# ---------- props ----------
@model
def prop_armor():
    """An empty suit of armour on a pedestal."""
    m = Model('prop_armor', 2.9, glow=CURSE, strength=1.5); b = m.part('body')
    b.add(block(1.35, 1.35, .2, .05).at(0, 0, .1).col(STONE), block(1.05, 1.05, .46, .05, (.92, .92)).at(0, 0, .43).col(PALE), box(.5, .05, .16, .01).at(0, -.52, .43).col(GOLD))
    up = .66
    b.add(*both(tube([(.17, 0, up + .05), (.18, -.02, up + .42), (.16, 0, up + .82)], [.13, .11, .13], 7).col(STEEL), block(.2, .36, .12, .03).at(.17, -.06, up + .06).col(IRON)))
    b.add(plate([(.2, .17, up + .76), (.27, .2, up + .86), (.36, .26, up + 1.22), (.3, .22, up + 1.44), (.12, .12, up + 1.5)]), box(.4, .36, .09, .02).at(0, 0, up + .84).col(GOLD))
    b.add(*both(sph(.17, .17, .13, 8, 5).at(.38, 0, up + 1.38).col(STEEL), tube([(.42, 0, up + 1.3), (.45, -.08, up + 1.02), (.14, -.3, up + .98)], [.09, .08, .08], 6).col(IRON)))
    b.add(plate([(.17, up + 1.5), (.19, up + 1.62), (.17, up + 1.78), (.07, up + 1.88)], 9), box(.24, .06, .04).at(0, -.16, up + 1.67).glow(), spike((0, .05, up + 1.84), (0, .42, up + 1.72), .07, 5, (0, 0, .14), 5).col(RED))
    b.add(block(.1, .035, 1.25, .01).at(0, -.34, up + .46).col(STEEL), box(.42, .07, .07, .015).at(0, -.34, up + 1.1).col(GOLD), tube([(0, -.34, up + 1.1), (0, -.34, up + 1.34)], .035, 5).col(WOOD))
    return m
@model
def prop_brazier():
    m = Model('prop_brazier', 1.9, glow=FIRE, strength=2.2); b = m.part('body')
    b.add(lathe([(.62, 0), (.62, .12), (.5, .18)], 8, caps='of').flat().col(STONE))
    for a, x, y in around(3, 1): b.add(tube([(.5, 0, .1), (.26, 0, .6), (.44, 0, 1.06)], .05, 5).rot(z=a).col(IRON))
    b.add(lathe([(.2, .82), (.5, 1.0), (.58, 1.24), (.5, 1.24), (.3, 1.06)], 10, caps='oo').flat().col(IRON), torus(.57, .05, 12, 5).at(0, 0, 1.24).col(GOLD))
    b.add(*[rock(.16, .14, .1, i, 9).at(math.cos(i * 1.6) * .24, math.sin(i * 1.6) * .24, 1.18).col('#1b1418') for i in range(4)], *flame(0, 0, 1.18, 1.35))
    return m
@model
def prop_barrels():
    m = Model('prop_barrels', 1.75, glow=FIRE, strength=1.5); b = m.part('body')
    def barrel(h, r): return [lathe([(r * .84, 0), (r, h * .35), (r, h * .65), (r * .84, h)], 10).flat().col(WOOD), *[torus(r * k, .03, 10, 4).at(0, 0, h * z).col(IRON) for z, k in ((.14, .93), (.86, .93))]]
    for (x, y, h, r) in ((-.42, .1, .95, .38), (.4, .36, .85, .34)): b.add(*[s.at(x, y) for s in barrel(h, r)])
    b.add(*[s.at(0, 0, -.35).rot(x=90, z=24).at(.38, -.48, .33) for s in barrel(.7, .32)])
    crate = [box(.66, .66, .6, .02).col(WOOD), *[box(.72, .72, .08, .01).at(0, 0, z).col(IRON) for z in (-.26, .26)]]
    b.add(*[s.rot(z=12).at(-.4, .1, 1.26) for s in crate], box(.13, .13, .17, .02).at(-.32, .02, 1.66).glow(), tube([(-.32, .02, 1.56), (-.32, .02, 1.6)], .1, 6, 'ff').col(IRON))
    return m
@model
def prop_cypress():
    """A tall garden tree, cut in rings."""
    m = Model('prop_cypress', 3.4, glow=CURSE, strength=1.3); b = m.part('body'); leaf = updown('#3f6a5a', '#16282e', .1)
    b.add(block(1.15, 1.15, .36, .05).at(0, 0, .18).col(STONE), block(.95, .95, .1, .02).at(0, 0, .36).col('#1c1a22'), tube([(0, 0, .3), (0, 0, .9)], .1, 6).col(WOOD))
    for i, (z, r, h) in enumerate(((.62, .52, .95), (1.25, .46, .95), (1.9, .37, .85), (2.5, .26, .9))):
        b.add(lathe([(r * .55, z), (r, z + .16), (r * .86, z + h * .55), (r * .3, z + h)] if i < 3 else [(r * .6, z), (r, z + .16), (r * .6, z + .5), (0, z + h)], 9, i * .4, 'fo').rough(.05, 4, i).flat().col(leaf))
    b.add(*[ico(.055, 1).at(math.cos(a) * r, math.sin(a) * r, z).glow() for a, r, z in ((.4, .53, .95), (2.5, .46, 1.55), (4.4, .48, 1.5), (5.6, .37, 2.2), (1.5, .27, 2.8))])
    return m

# ---------- enemies ----------
@model
def enemy_rat():
    m = Model('enemy_rat', .62, glow=CURSE, strength=2.2); fur = updown('#a79cc8', '#5a5078', .1)
    b = m.part('body', (0, 0, .2))
    b.add(tube([(0, .42, .24), (0, .2, .33), (0, -.1, .3), (0, -.3, .27)], [.1, .25, .22, .14], 9).col(fur), *[spike((0, y, z), (0, y + .14, z + .17), .07, 4, res=3).glow() for y, z in ((-.1, .48), (.06, .52), (.22, .5))])
    b.add(*both(*[tube([(.13, y, .2), (.2, y - .03, .08), (.19, y - .12, .03)], [.07, .045, .05], 5).col('#c88a98') for y in (-.16, .24)]))
    h = m.part('head', (0, -.26, .3))
    h.add(tube([(0, -.24, .31), (0, -.42, .3), (0, -.62, .22)], [.15, .13, .045], 8).col(fur), sph(.04, u=6, v=4).at(0, -.67, .22).col('#e8909c'))
    h.add(*both(sph(.1, .035, .1, 8, 5).rot(y=20).at(.13, -.24, .47).col('#c88a98'), sph(.055, u=6, v=4).at(.09, -.46, .36).glow()), box(.05, .03, .08).at(0, -.6, .14).col(BONE))
    t = m.part('tail', (0, .44, .24)); t.add(tube([(0, .42, .24), (.08, .66, .16), (-.06, .9, .2), (.02, 1.08, .34)], [.05, .04, .028, 0], 5, 'fr', res=7).col('#c88a98'))
    return m

@model
def enemy_archer():
    """A dead crossbowman."""
    m = Model('enemy_archer', 1.85, glow=CURSE, strength=2.2)
    b = m.part('body', (0, 0, .8))
    b.add(tube([(0, .02, .8), (0, .03, 1.1), (0, 0, 1.36)], .06, 6).col(BONE), *[torus(.18 - i * .012, .032, 10, 4, 1).size(1, .78, 1).at(0, 0, 1.3 - i * .1).col(BONE) for i in range(3)], sph(.17, .12, .09, 8, 5).at(0, 0, .82).col(BONE))
    b.add(lathe([(.31, .25, .98), (.25, .2, 1.3), (.13, .13, 1.44)], 10, caps='oo').cut(lambda p: p.y < -.06 and abs(p.x) < .13).thick(.03).col(RED), lathe([(.3, .24, .6), (.22, .18, .86)], 9, caps='oo').thick(.03).jitter(.012, 4).col(RED), box(.46, .38, .08, .02).at(0, 0, .88).col(GOLD))
    b.add(tube([(-.12, .2, .95), (.16, .24, 1.5)], [.1, .1], 7, 'ff').col(WOOD), *[tube([(.1 + i * .05, .24, 1.45), (.13 + i * .055, .26, 1.68)], .015, 4).col(BONE) for i in range(3)])
    h = m.part('head', (0, 0, 1.42))
    h.add(sph(.17, .18, .17, 10, 7).at(0, -.1, 1.6).col(BONE), block(.17, .14, .1, .02).at(0, -.19, 1.47).col(BONE), *both(sph(.045, .03, .045, 6, 4).at(.07, -.26, 1.6).glow()))
    h.add(lathe([(.3, 1.62), (.21, 1.67), (.17, 1.82), (0, 1.87)], 10, caps='oo').at(0, -.07).thick(.015).col(STEEL))
    a = m.part('arm_l', (.24, 0, 1.34))
    a.add(sph(.1, .1, .08, 7, 4).at(.27, 0, 1.36).col(STEEL), tube([(.27, 0, 1.32), (.33, -.1, 1.08), (.12, -.4, 1.12)], [.045, .04, .04], 6).col(BONE))
    m.mirror('arm_l', 'arm_r')
    w = m.part('weapon', (0, 0, 1.34))
    w.add(block(.09, .8, .1, .02).at(0, -.5, 1.16).col(WOOD), tube([(-.46, -.66, 1.18), (-.24, -.84, 1.19), (0, -.88, 1.19), (.24, -.84, 1.19), (.46, -.66, 1.18)], [.018, .035, .045, .035, .018], 5).col(IRON), *both(tube([(.45, -.66, 1.19), (0, -.42, 1.22)], .01, 3).col(BONE)), spike((0, -.4, 1.235), (0, -1.0, 1.235), .03, 4, res=3).glow())
    l = m.part('leg_l', (.11, 0, .8))
    l.add(tube([(.11, 0, .8), (.13, -.04, .44), (.13, .02, .1)], [.05, .05, .04], 6).col(BONE), block(.13, .28, .1, .03).at(.13, -.06, .05).col(IRON), lathe([(.07, .12), (.09, .34)], 7).at(.13, 0).col(IRON))
    m.mirror('leg_l', 'leg_r'); return m

@model
def enemy_gargoyle():
    m = Model('enemy_gargoyle', 1.8, glow=CURSE, strength=2.2); skin = updown('#c9cfe0', '#6a7189', .1)
    b = m.part('body', (0, .05, .5))
    b.add(tube([(0, .3, .5), (0, .12, .68), (0, -.06, .98), (0, -.12, 1.2)], [.2, .3, .36, .2], 9).flat().col(skin), block(.34, .1, .4, .04).rot(x=14).at(0, -.38, .96).col(PALE), *[spike((0, .22 - i * .09, .72 + i * .2), (0, .46 - i * .09, .84 + i * .2), .06, 4, res=3).col(DARK) for i in range(3)])
    b.add(*both(tube([(.24, .1, .5), (.38, -.18, .44), (.3, -.02, .12)], [.17, .13, .09], 7).flat().col(skin), *[spike((.3 + k, -.04, .07), (.3 + k * 1.6, -.28, .02), .05, 4, res=3).col(DARK) for k in (-.08, .0, .08)]))
    b.add(*both(tube([(.32, -.1, 1.12), (.48, -.26, .82), (.32, -.5, .7)], [.12, .09, .08], 6).flat().col(skin), *[spike((.32 + k, -.5, .7), (.3 + k * 1.3, -.68, .58), .035, 4, res=3).col(DARK) for k in (-.06, .0, .06)]))
    b.add(tube([(0, .34, .46), (.16, .62, .3), (.05, .86, .44)], [.1, .06, .03], 5, res=5).col(skin), spike((.05, .84, .42), (-.02, 1.04, .6), .08, 4, res=3).col(DARK))
    h = m.part('head', (0, -.14, 1.2))
    h.add(block(.36, .36, .32, .08).at(0, -.26, 1.36).col(skin), block(.26, .2, .14, .04).at(0, -.46, 1.27).col(PALE), block(.4, .12, .08, .03).rot(x=-10).at(0, -.42, 1.46).col(skin), *both(box(.13, .06, .08).rot(y=-16).at(.1, -.45, 1.39).glow(), spike((.13, -.2, 1.48), (.3, .04, 1.8), .07, 5, (.07, .0, -.02), 5).col(DARK), spike((.18, -.2, 1.36), (.38, -.12, 1.44), .06, 4, res=3).col(skin), spike((.08, -.54, 1.22), (.09, -.58, 1.34), .025, 4, res=3).col(BONE)))
    w = m.part('wing_l', (.16, .12, 1.14))
    w.add(tube([(.16, .14, 1.12), (.6, .26, 1.6), (1.12, .3, 1.5)], [.07, .055, .025], 5).flat().col(skin))
    w.add(slab([(.14, 1.1), (.6, 1.58), (1.12, 1.48), (1.02, 1.08), (.84, 1.16), (.72, .84), (.54, 1.0), (.34, .76)], .035).at(0, .27, 0).col(grad('#6a3fae', '#b48cf0')))
    for p in ((1.02, 1.08), (.72, .84), (.34, .76)): w.add(tube([(.6, .27, 1.58), (p[0], .27, p[1])], [.03, .012], 4).col(skin))
    m.mirror('wing_l', 'wing_r'); return m

def sword(m, z, hand, tip, w, t, guard):
    """A long blade for both hands. It hangs on the height of the shoulders, so it turns with the arms."""
    a, b = Vector(hand), Vector(tip); d = (b - a).normalized(); p = m.part('weapon', (0, 0, z)); L = (b - a).length
    blade = lathe([(w, 0), (w, L * .86), (0, L)], 4).size(1, t, 1).flat()
    return p, [s.aim(d).at(*a) for s in (blade.at(0, 0, 0).col(STEEL), box(guard, w * 1.4, w * 1.1, w * .2).col(GOLD), tube([(0, 0, -w * 5), (0, 0, 0)], w * .5, 6).col(WOOD), sph(w * .9, u=7, v=5).at(0, 0, -w * 5.4).col(GOLD), box(w * .35, w * t * 2.5, L * .62).at(0, 0, L * .4).glow())]
@model
def enemy_knight():
    m = Model('enemy_knight', 2.45, glow=CURSE, strength=2.1)
    b = m.part('body', (0, 0, 1.0))
    b.add(plate([(.28, .22, .94), (.34, .27, 1.08), (.5, .37, 1.52), (.44, .32, 1.8), (.2, .18, 1.9)]), lathe([(.46, .38, .66), (.32, .26, 1.02)], 10, caps='oo').thick(.04).smooth(35).col(IRON), box(.62, .54, .1, .02).at(0, 0, 1.08).col(GOLD), block(.3, .05, .62, .02).at(0, -.36, .8).col(RED))
    b.add(slab([(-.42, 1.84), (.42, 1.84), (.58, .5), (.3, .36), (.1, .5), (-.14, .34), (-.36, .48), (-.58, .4)], .05).rot(x=-7).at(0, .48, -.03).col(RED), *both(ext([(.34, 1.3), (.42, 1.6), (.3, 1.74)], .05, .01).at(.02).col(GOLD)))
    h = m.part('head', (0, 0, 1.86))
    h.add(plate([(.2, 1.88), (.23, 2.0), (.22, 2.2), (.12, 2.36), (0, 2.4)], 10).at(0, -.12), ext([(.25, 1.94), (.44, 2.06), (.27, 2.24)], .1, .02).col(STEEL), box(.32, .06, .05).at(0, -.32, 2.13).glow(), *both(spike((.2, -.12, 2.22), (.44, -.1, 2.5), .06, 5, (.08, 0, -.04), 5).col(BONE)))
    h.add(spike((0, -.12, 2.38), (0, .3, 2.24), .09, 5, (0, .0, .24), 6).col(RED))
    a = m.part('arm_l', (.46, 0, 1.66))
    a.add(sph(.25, .26, .19, 10, 6).at(.54, 0, 1.72).col(STEEL), torus(.22, .03, 10, 4).size(1, 1, .8).at(.56, 0, 1.63).col(GOLD), tube([(.56, 0, 1.6), (.56, -.1, 1.24), (.1, -.42, 1.06)], [.13, .12, .1], 7).col(STEEL), sph(.12, u=7, v=5).at(.57, -.1, 1.26).col(IRON))
    m.mirror('arm_l', 'arm_r')
    p, parts = sword(m, 1.66, (0, -.48, 1.06), (0, -1.5, .22), .1, .35, .52); p.add(*parts)
    l = m.part('leg_l', (.2, 0, 1.0))
    l.add(tube([(.2, 0, 1.0), (.22, -.03, .54), (.22, 0, .14)], [.16, .13, .13], 8).col(STEEL), sph(.13, .1, .13, 7, 5).at(.22, -.1, .56).col(GOLD), block(.24, .5, .15, .05).at(.22, -.09, .075).col(IRON))
    m.mirror('leg_l', 'leg_r'); return m

# ---------- the king ----------
@model
def boss_king():
    m = Model('boss_king', 5.7, glow=CURSE, glow2=LIGHT, strength=2.0, strength2=2.3)
    b = m.part('body', (0, 0, 2.1))
    b.add(plate([(.66, .5, 2.0), (.8, .62, 2.3), (1.2, .86, 3.2), (1.1, .78, 3.8), (.5, .44, 4.08)], 14), lathe([(1.12, .92, 1.2), (.78, .62, 2.16)], 12, caps='oo').thick(.08).smooth(35).col(IRON))
    b.add(*[block(.5, .08, .9 - abs(i) * .12, .04).rot(x=-14).rot(z=i * 32).at(math.sin(i * .56) * .92, -math.cos(i * .56) * .82, 1.62).col(RED if i % 2 == 0 else STEEL) for i in (-2, -1, 0, 1, 2)], lathe([(.84, .66, 2.14), (.9, .72, 2.22), (.9, .72, 2.36), (.84, .66, 2.44)], 14).col(GOLD))
    # the cape and its fur
    cape = slab([(-1.1, 3.95), (1.1, 3.95), (1.42, 2.2), (1.62, .5), (1.1, .22), (.72, .5), (.3, .16), (-.14, .46), (-.6, .14), (-1.0, .46), (-1.6, .3), (-1.42, 2.2)], .1)
    b.add(cape.rot(x=-9).at(0, 1.44, .0).col(RED), *[sph(.3, .27, .24, 8, 5).at(math.cos(t) * 1.02, .06 + math.sin(t) * .74, 3.92 - .1 * abs(math.cos(t))).col(updown('#f4f0e6', '#a8a4b8')) for t in (math.pi * (i / 9 * 1.5 - .25) for i in range(10))])
    b.add(*both(ext([(.62, 2.7), (.9, 3.3), (.8, 3.6), (.66, 3.5)], .12, .03).at(.62).col(GOLD)))
    c = m.part('core', (0, -.66, 3.2))
    c.add(ico(.36, 2).size(1, .62, 1.15).at(0, -.84, 3.2).glow(GLOW2), torus(.42, .07, 14, 5).rot(x=90).at(0, -.84, 3.2).col(GOLD), *[spike((math.cos(t) * .42, -.84, 3.2 + math.sin(t) * .42), (math.cos(t) * .68, -.8, 3.2 + math.sin(t) * .68), .07, 4, res=3).col(GOLD) for t in (math.pi * i / 4 for i in range(8))])
    h = m.part('head', (0, -.1, 4.06))
    h.add(sph(.46, .46, .52, 12, 8).at(0, -.2, 4.56).col(DARK), *both(sph(.11, .07, .08, 8, 5).rot(y=-16).at(.18, -.62, 4.62).glow()), lathe([(.5, 4.3), (.55, 4.62), (.52, 4.84)], 12, caps='oo').cut(lambda p: p.y < -.28 and abs(p.x) < .36).thick(.05).at(0, -.18).smooth(35).col(STEEL))
    h.add(*[spike((x, -.58, 4.36 - abs(x) * .1), (x * 1.3, -.82 - (.3 - abs(x)) * .3, 3.5 + abs(x) * .9), .13, 5, (0, -.1, 0), 5).col(updown('#e8e4f0', '#8a86a8', 0)) for x in (-.3, -.15, 0, .15, .3)])
    h.add(lathe([(.56, 4.82), (.6, 4.9), (.6, 5.02), (.57, 5.06)], 14, caps='oo').thick(.06).at(0, -.18).col(GOLD))
    for i, (a, x, y) in enumerate(around(8, .58)):
        L = .62 if i % 2 == 0 else .4; h.add(spike((x, y - .18, 5.02), (x * 1.16, y * 1.16 - .18, 5.02 + L), .13, 4, res=3).col(GOLD))
        if i % 2 == 0: h.add(ico(.075, 1).at(x * 1.05, y * 1.05 - .18, 4.95).glow())
    a = m.part('arm_l', (1.2, 0, 3.6))
    a.add(sph(.6, .62, .46, 12, 7).at(1.42, 0, 3.72).col(STEEL), torus(.54, .07, 14, 5).size(1, 1, .8).at(1.46, 0, 3.5).col(GOLD), *[spike((1.42 + k * .2, 0, 4.06 - abs(k) * .1), (1.56 + k * .5, .0, 4.56 - abs(k) * .2), .13, 5, res=4).col(GOLD) for k in (-.5, .6)])
    a.add(tube([(1.46, 0, 3.4), (1.44, -.24, 2.62), (.24, -1.06, 2.26)], [.32, .3, .25], 9).col(STEEL), sph(.3, u=9, v=6).at(1.46, -.24, 2.66).col(IRON), *[torus(.29, .05, 10, 4).aim((-1.2, -.82, -.36)).at(1.44 - 1.2 * k, -.24 - .82 * k, 2.62 - .36 * k).col(GOLD) for k in (.35, .75)])
    m.mirror('arm_l', 'arm_r')
    p, parts = sword(m, 3.6, (0, -1.16, 2.26), (0, -3.3, .5), .24, .32, 1.35); p.add(*parts)
    l = m.part('leg_l', (.46, 0, 2.05))
    l.add(tube([(.46, 0, 2.05), (.52, -.06, 1.1), (.52, 0, .3)], [.38, .31, .32], 10).col(STEEL), sph(.31, .24, .3, 9, 6).at(.52, -.24, 1.16).col(GOLD), block(.6, 1.16, .34, .1).at(.52, -.2, .17).col(IRON), spike((.52, -.72, .16), (.52, -1.06, .3), .17, 5, res=4).col(GOLD))
    m.mirror('leg_l', 'leg_r'); return m

# ---------- the light puzzle: light travels at a height of 1.6 m ----------
@model
def goal_lamp():
    """Where the light comes from."""
    m = Model('goal_lamp', 3.0, glow=LIGHT, strength=2.4); b = m.part('body')
    b.add(lathe([(1.0, 0), (1.0, .16), (.8, .24), (.62, .4), (.5, 1.0), (.66, 1.12)], 8, .5).flat().col(STONE), lathe([(.5, .98), (.72, 1.1), (.72, 1.2)], 8, .5, 'of').flat().col(GOLD))
    for a, x, y in around(4, .56, .5): b.add(tube([(.56, 0, 1.16), (.6, 0, 1.6), (.5, 0, 2.1)], .05, 5).rot(z=a).col(GOLD))
    b.add(ico(.4, 2).at(0, 0, 1.6).glow(), lathe([(.66, 2.08), (.6, 2.18), (.24, 2.56), (.1, 2.66)], 8, .5).flat().col(RED), spike((0, 0, 2.62), (0, 0, 3.0), .09, 6, res=3).col(GOLD), torus(.64, .05, 12, 4).at(0, 0, 2.1).col(GOLD))
    return m
@model
def goal_mirror():
    """`mirror` looks along -Y and turns; `pointer` shows where it sends the light."""
    m = Model('goal_mirror', 2.5, glow=LIGHT, strength=1.9); b = m.part('body')
    b.add(lathe([(.9, 0), (.9, .12), (.74, .2)], 12, caps='of').flat().col(STONE), torus(.68, .035, 20, 4, .6).at(0, 0, .2).glow(), lathe([(.3, .18), (.14, .36), (.12, .7), (.22, .8)], 8).flat().col(GOLD))
    s = m.part('mirror', (0, 0, 1.6))
    s.add(torus(.72, .085, 20, 6).rot(x=90).at(0, 0, 1.6).col(GOLD), lathe([(.68, -.03), (.68, .03)], 20).rot(x=90).at(0, 0, 1.6).col(STEEL), lathe([(.62, 0), (.0, .06)], 20, caps='oo').rot(x=90).at(0, -.04, 1.6).facing((0, -1, 0)).glow(), spike((0, 0, 2.3), (0, 0, 2.5), .09, 5, res=3).col(GOLD))
    s.add(*both(tube([(.1, .04, .78), (.62, .06, .9), (.84, .03, 1.3), (.8, 0, 1.6)], .05, 5, res=6).col(GOLD), sph(.1, u=7, v=5).at(.8, 0, 1.6).col(GOLD)))
    p = m.part('pointer', (0, 0, .2)); p.add(slab([(-.1, 0), (-.1, .7), (-.34, .7), (0, 1.35), (.34, .7), (.1, .7), (.1, 0)], .06).rot(x=90).at(0, -.95, .1).glow())
    return m
@model
def goal_gate():
    """The closed gate. `grid` goes up when the light has opened it."""
    m = Model('goal_gate', 3.5, glow=LIGHT, strength=2.0); b = m.part('body')
    for s in (1, -1):
        b.add(lathe([(.52, 0), (.52, .2), (.42, .28), (.4, 2.3), (.52, 2.42), (.52, 2.6)], 8, .5).flat().at(s * 1.05, 0).col(STONE), lathe([(.6, 2.6), (.0, 3.3)], 8, .5).flat().at(s * 1.05, 0).col(RED), sph(.07, u=6, v=4).at(s * 1.05, 0, 3.32).col(GOLD), torus(.43, .05, 10, 4).at(s * 1.05, 0, 1.2).col(GOLD))
    b.add(block(1.7, .62, .5, .05).at(0, 0, 2.5).col(PALE), *[block(.3, .66, .24, .03).at(x, 0, 2.86).col(STONE) for x in (-.5, 0, .5)])
    b.add(torus(.24, .05, 14, 5).rot(x=90).at(0, -.34, 2.46).col(GOLD), ico(.18, 1).size(1, .6, 1).at(0, -.35, 2.46).glow(), ico(.18, 1).size(1, .6, 1).at(0, .35, 2.46).glow())
    g = m.part('grid', (0, 0, 0))
    g.add(*[block(.08, .1, 2.2, .02).at(x, 0, 1.14).col(IRON) for x in (-.5, -.25, 0, .25, .5)], *[block(1.24, .07, .08, .02).at(0, 0, z).col(IRON) for z in (.5, 1.0, 2.1)], ico(.26, 2).at(0, 0, 1.6).glow(), torus(.34, .05, 14, 5).rot(x=90).at(0, 0, 1.6).col(GOLD))
    return m

"""Models of the winter holiday planet: elf suit, folklore enemies, Baron Humbug, weapons, props and the sleigh."""
from lib import *
from player import SKIN, SKIN2

RED, RED2, GREEN, GREEN2, GOLD, FUR = '#d81f2c', '#8a0f22', '#1d8a42', '#0d4a2a', '#ffc53a', '#fbf8f0'
SNOW, COAL, WOOD, LEATHER = updown('#ffffff', '#9db6e8', -.25, .7), '#1c1a26', grad('#4a2a1c', '#8a5a34'), '#3a2018'

def bands(a, b, w, axis='z', off=0.0):
    """Crisp stripes; use with col(..., face=True)."""
    k, ca, cb = 'xyz'.index(axis), C(a), C(b)
    return lambda p, n: ca if math.floor((p[k] + off) / w) % 2 == 0 else cb

def twist(a, b, w, k=2.0, c=(0, 0)):
    """Candy cane spiral around the Z axis."""
    ca, cb = C(a), C(b)
    return lambda p, n: ca if math.floor((p.z / w + math.atan2(p.y - c[1], p.x - c[0]) / math.pi * k / 2)) % 2 == 0 else cb

def zig(prof, n, amp, at):
    """Lathe whose ring at height `at` runs in points."""
    return lathe(prof, n * 2, caps='oo').warp(lambda p: (p.x, p.y, p.z + (amp * math.cos(n * math.atan2(p.y, p.x)) if abs(p.z - at) < 1e-4 else 0)))

def bow(x, y, z, k, col=RED, detail=10):
    """Ribbon bow: two loops and two tails, seen from the front and from above."""
    out = both(torus(.1, .028, detail, 5 if detail > 8 else 3, 1.6).size(1, .7, 1).rot(x=90, y=28).at(.115, 0, .06), box(.05, .02, .14, .006).rot(y=-32).at(.06, -.012, -.06))
    out = [s.col(col) for s in out] + [sph(.05, u=6, v=5).glow()]
    return [s.size(k).at(x, y, z) for s in out]

def tufts(pts, L, r, col, down=(0, 0, -.6), n=4):
    """Locks of fur: spikes from points along their direction from the centre axis."""
    return [spike(p, Vector(p) + (Vector(d) + Vector(down)).normalized() * L, r, n, (0, 0, .15 * L), 3).col(col) for p, d in pts]

def around(cx, cy, z, rx, ry, n, off=0.0, skip=lambda a: False):
    out = []
    for i in range(n):
        a = 2 * math.pi * (i + off) / n
        if not skip(a): out.append(((cx + math.cos(a) * rx, cy + math.sin(a) * ry, z), (math.cos(a), math.sin(a), 0)))
    return out

# ---------- hero ----------
@model
def player_elf():
    m = Model('player_elf', 1.98, glow='#ffd23c', strength=1.7)
    green = grad(GREEN2, GREEN, GREEN)
    b = m.part('body', (0, 0, .56))
    b.add(zig([(.35, .30, .50), (.27, .225, .70), (.32, .26, .86), (.31, .25, 1.0), (.2, .18, 1.09)], 9, .035, .50).col(green), lathe([(.33, .28, .53), (.16, .14, .5)], 16, caps='oo').facing((0, 0, -1)).col(GREEN2))
    b.add(lathe([(.285, .235, .67), (.315, .265, .685), (.315, .265, .75), (.285, .235, .765)], 14, .5).col(COAL), box(.15, .05, .12, .02).at(0, -.27, .717).col(GOLD), box(.08, .04, .055, .008).at(0, -.285, .717).col(COAL))
    b.add(*[sph(.03, u=8, v=5).at(0, -.262 + abs(z - .9) * .1, z).col(GOLD) for z in (.84, .94)])
    b.add(zig([(.37, .985), (.24, 1.09), (.17, 1.13)], 9, .035, .985).col(grad(RED2, RED)).thick(.02), *[sph(.028, u=6, v=5).at(math.cos(a) * .375, math.sin(a) * .375, .945).col(GOLD) for a in (math.pi * (2 * i + 1) / 9 for i in range(9))])

    h = m.part('head', (0, 0, 1.09)); H = []
    H.append(sph(.235, .22, .2, 14, 10).warp(lambda p: (p.x * (1 + .4 * max(0, p.z + .02)), p.y * (1 + .3 * max(0, p.z)), p.z * (1 if p.z > 0 else 1.1))).at(0, 0, 1.375).col(grad(SKIN2, SKIN, SKIN, '#b7ff9d')))
    H += both(sph(.1, .055, .12, 12, 7).rot(y=-14).rot(x=-12, z=26).at(.115, -.19, 1.39).col('#0b0a1c'))
    shine = sph(.026, .012, .032, 8, 5).at(.133, -.247, 1.437).col('#ffffff'); H += [shine.copy().at(x) for x in (0, -.23)]
    H.append(tube([(-.06, -.232, 1.262), (0, -.24, 1.238), (.06, -.232, 1.262)], [.007, .013, .007], 5).col('#164a38'))
    H += both(spike((.21, .0, 1.38), (.5, .1, 1.53), .085, 6, (.03, -.02, .02), 5, .45).col(grad(SKIN, SKIN2, axis='x')), spike((.24, -.022, 1.385), (.42, .055, 1.485), .045, 5, (.02, -.012, .015), 4, .4).col('#49b85c'))
    h.add(tube([(0, 0, 1.08), (0, 0, 1.24)], [.11, .1], 8, 'ff').col(SKIN2), *[s.at(0, 0, -1.2).size(1.36).at(0, 0, 1.2) for s in H])
    hat = tube([(0, .02, 1.6), (0, .04, 1.76), (.02, .15, 1.92), (.05, .36, 1.94), (.06, .52, 1.78)], [(.325, .31), (.26, .25), (.17, .16), (.1, .1), (.055, .055)], 14, 'fr', up=(0, -1, 0), res=9)
    h.add(hat.col(grad(RED2, RED, RED)), sph(.075, u=10, v=7).at(.062, .55, 1.70).glow())
    h.add(zig([(.33, .315, 1.545), (.365, .35, 1.56), (.40, .385, 1.70)], 8, .045, 1.70).thick(.022).col(grad(GREEN2, GREEN)).at(0, .02, 0))

    a = m.part('arm_l', (.33, .01, .99))
    a.add(sph(.15, .15, .135, 10, 6).at(.35, .01, 1.0).col(green), *[spike((.4, y, 1.05), (.53, y * 1.5, 1.0), .06, 4, (0, 0, .03), 3).col(RED) for y in (-.08, .02, .12)])
    a.add(tube([(.36, .01, .97), (.40, -.10, .86), (.30, -.27, .89), (.17, -.38, .97)], [.105, .1, .092, .085], 9, res=6).col(grad(GREEN, GREEN)))
    a.add(torus(.095, .042, 10, 6).aim((-.65, -.55, .4)).at(.205, -.35, .947).col(FUR))
    a.add(sph(.1, .105, .095, 8, 6).at(.095, -.43, 1.0).col(RED), tube([(.09, -.38, 1.07), (.035, -.43, 1.09)], .034, 6).col(RED))
    m.mirror('arm_l', 'arm_r')

    l = m.part('leg_l', (.15, 0, .56))
    l.add(tube([(.145, 0, .58), (.165, -.02, .38), (.17, .01, .14)], [.135, .115, .105], 10, 'ff', res=9).col(bands(RED, FUR, .055), face=True))
    l.add(tube([(.175, .13, .09), (.175, -.02, .1), (.175, -.2, .085), (.175, -.36, .11), (.175, -.42, .22), (.175, -.33, .28)], [(.1, .085), (.13, .1), (.12, .08), (.075, .06), (.05, .05), (.03, .03)], 9, res=11).warp(lambda p: (p.x, p.y, max(0, p.z))).col(grad(GREEN2, GREEN)))
    l.add(zig([(.125, .17), (.165, .27)], 6, .03, .27).thick(.02).at(.172, .01).col(GREEN), sph(.045, u=8, v=6).at(.175, -.30, .30).col(GOLD))
    m.mirror('leg_l', 'leg_r')

    k = m.part('pack', (0, .22, .85))
    k.add(box(.46, .27, .42, .02).at(0, .36, .85).col(FUR), box(.5, .31, .1, .015).at(0, .36, 1.05).col('#efe6d2'))
    k.add(box(.1, .29, .43, .008).at(0, .36, .855).col(RED), box(.47, .1, .43, .008).at(0, .36, .855).col(RED), box(.11, .33, .11, .008).at(0, .36, 1.053).col(RED), box(.52, .11, .11, .008).at(0, .36, 1.053).col(RED), bow(0, .36, 1.14, 1.05))
    return m

# ---------- enemies ----------
def glare(x, y, z, r, tilt=18, flat=.6):
    """Angry glowing eyes."""
    return both(sph(r, r * .5, r * flat, 8, 5).rot(y=tilt).at(x, y, z).glow())

@model
def enemy_goblin():
    """Kallikantzaros: the soot goblin that comes up for the twelve nights."""
    m = Model('enemy_goblin', .95, glow='#ff4a2a', strength=1.9)
    fur, skin = grad('#17131f', '#3d2f4a'), grad('#5a2a24', '#a8543a')
    b = m.part('body', (0, .02, .3))
    b.add(tube([(0, .06, .3), (0, .1, .46), (0, -.02, .6)], [(.13, .12), (.17, .15), (.1, .09)], 8, res=5).col(fur), *tufts(around(0, .08, .5, .13, .12, 6, .5), .13, .055, fur), sph(.1, .05, .11, 7, 5).at(0, -.07, .43).col(skin))
    b.add(tube([(0, .18, .34), (0, .38, .28), (.05, .5, .42), (.02, .46, .55)], [.03, .024, .018, .012], 5, res=6).col(skin), spike((.02, .47, .52), (0, .42, .7), .06, 4, res=3).col(fur))
    h = m.part('head', (0, -.04, .62))
    h.add(sph(.2, .18, .16, 10, 7).at(0, -.08, .7).col(skin), *glare(.09, -.24, .73, .055, 20), spike((0, -.22, .68), (0, -.4, .6), .05, 5, (0, 0, .03)).col('#c9603f'))
    h.add(tube([(-.12, -.205, .64), (0, -.245, .6), (.12, -.205, .64)], [.012, .026, .012], 5).col('#fff0d0'), *both(spike((.15, -.02, .74), (.48, .08, .88), .085, 5, (0, 0, -.03), 4, .4).col(grad('#a8543a', '#5a2a24', axis='x')), spike((.09, -.06, .83), (.13, -.02, 1.0), .04, 5).col('#ffe3b0')))
    h.add(*[spike((x, y, .83), (x * 1.4, y + .12, .97), .05, 4, res=3).col(fur) for x, y in ((0, -.05), (.04, .03), (-.04, .03))])
    a = m.part('arm_l', (.14, -.01, .55))
    a.add(tube([(.13, 0, .55), (.26, -.06, .42), (.22, -.22, .34)], [.05, .042, .045], 6, res=5).col(fur), *[spike((.22 + x, -.23, .34), (.22 + x * 1.8, -.34, .28), .025, 4, res=3).col('#fff0d0') for x in (-.03, .03)])
    m.mirror('arm_l', 'arm_r')
    l = m.part('leg_l', (.08, .05, .32))
    l.add(tube([(.08, .05, .33), (.13, -.05, .2), (.12, .06, .08)], [.075, .055, .035], 6, res=5).col(fur), box(.09, .13, .06, .015).at(.12, .02, .03).col('#2a1a14'))
    m.mirror('leg_l', 'leg_r'); return m

@model
def enemy_snowman():
    m = Model('enemy_snowman', 1.75, glow='#59d0ff', strength=1.8)
    b = m.part('body', (0, 0, .1))
    b.add(sph(.46, .44, .4, 14, 10).rough(.03, 3, 1).warp(lambda p: (p.x, p.y, max(-.34, p.z))).at(0, 0, .34).col(SNOW), sph(.34, .32, .3, 12, 9).rough(.02, 4, 2).at(0, 0, .86).col(SNOW))
    b.add(*[sph(.04, .03, .04, 6, 5).at(0, y, z).col(COAL) for y, z in ((-.325, .92), (-.32, .8), (-.42, .52))], *both(sph(.045, .05, .045, 6, 4).at(.31, -.02, .95).col('#8a5a34')))
    b.add(torus(.215, .065, 14, 6).at(0, 0, 1.09).col(bands(RED, FUR, .1, 'x'), face=True), box(.12, .05, .34, .015).rot(y=10).at(.13, -.27, .93).col(bands(RED, FUR, .07), face=True))
    h = m.part('head', (0, 0, 1.1))
    h.add(sph(.25, .24, .23, 12, 9).at(0, 0, 1.3).col(SNOW), *glare(.095, -.225, 1.345, .05, 20, .8), spike((0, -.21, 1.28), (.02, -.54, 1.24), .055, 6).col(grad('#ff9a3c', '#e8641c', axis='y')))
    h.add(*[sph(.02, .015, .02, 5, 4).at(x, -.225 + abs(x) * .28, 1.185 - .035 * math.cos(x * 14)).col(COAL) for x in (-.11, -.055, 0, .055, .11)], *both(box(.12, .04, .03, .008).rot(y=-22 + 44).at(.1, -.232, 1.41).col(COAL)))
    h.add(lathe([(.2, 1.44), (.17, 1.72), (.17, 1.74)], 10).rot(x=-5).col(grad('#4a5075', '#8b93b8')), torus(.2, .02, 12, 5).at(0, .12, 1.46).rot(x=-5).at(0, -.12, 0).col('#c9ccd6'), tube([(-.19, .02, 1.5), (-.2, -.1, 1.38), (0, -.27, 1.52), (.2, -.1, 1.38), (.19, .02, 1.5)], .01, 4, res=9).col('#c9ccd6'))
    a = m.part('arm_l', (.3, 0, .95))
    a.add(tube([(.28, 0, .95), (.5, -.06, 1.04), (.66, -.2, 1.22)], [.035, .028, .02], 5, res=5).col(WOOD), *[tube([(.6, -.14, 1.14), (.6 + x, -.24 + y, 1.3 + z)], [.018, .008], 4).col(WOOD) for x, y, z in ((-.05, 0, .02), (.16, .06, -.04), (.08, -.1, 0))])
    m.mirror('arm_l', 'arm_r'); return m

@model
def enemy_yulecat():
    """Jolakotturinn: the huge cat of Iceland that eats whoever got no new clothes."""
    m = Model('enemy_yulecat', 1.45, glow='#8dff5a', strength=2.0)
    fur, tip = updown('#4a4468', '#100e1a', .1, .8), '#8b86b0'
    b = m.part('body', (0, .1, .75))
    b.add(tube([(0, .62, .74), (0, .35, .8), (0, 0, .76), (0, -.35, .84), (0, -.5, .92)], [(.15, .15), (.24, .25), (.22, .22), (.28, .29), (.18, .18)], 11, res=9).col(fur))
    b.add(*[spike((x, y, z), (x * 1.5, y + .2, z + .13), .08, 4, res=3).col(grad('#1c1830', tip, axis='y')) for x, y, z in ((0, -.35, 1.08), (.12, -.26, 1.04), (-.12, -.26, 1.04), (0, -.12, .99), (0, .1, .96), (0, .32, 1.0))], *tufts(around(0, -.42, .78, .24, .14, 9, .5, lambda a: math.sin(a) > .4), .22, .075, grad(tip, '#2a2440')))
    h = m.part('head', (0, -.45, .95))
    h.add(sph(.27, .24, .23, 12, 8).at(0, -.66, 1.05).col(fur), sph(.14, .12, .09, 8, 6).at(0, -.86, .97).col('#6a6590'), sph(.035, .03, .025, 6, 4).at(0, -.975, 1.0).col('#ff8aa0'))
    h.add(*glare(.115, -.855, 1.1, .068, 24, .75), *both(sph(.014, .012, .042, 5, 4).at(.115, -.892, 1.1).col('#05060a'), spike((.14, -.62, 1.2), (.24, -.6, 1.48), .11, 4, (.02, 0, 0), 4, .6).col(fur), spike((.05, -.93, .93), (.055, -.96, .82), .024, 4, res=3).col('#ffffff')))
    h.add(*both(*[tube([(.1, -.92, .96), (.34, -.95, .97 + z)], [.008, .003], 3).col('#ffffff') for z in (-.05, .04)], *tufts([((.22, -.6, .98), (1, .2, -.3)), ((.2, -.56, .88), (.7, .3, -.8))], .18, .07, tip, (0, 0, 0))))
    def leg(n, x, y, knee, foot, r):
        l = m.part(n, (x, y, .72)); l.add(tube([(x, y, .72), knee, foot], [r, r * .62, .058], 7, res=6).col(fur), sph(.095, .13, .06, 8, 5).at(foot[0], foot[1] - .05, .06).col('#6a6590'), *[spike((foot[0] + dx, foot[1] - .14, .05), (foot[0] + dx * 1.2, foot[1] - .24, .01), .02, 4, res=3).col('#ffffff') for dx in (-.045, .045)])
    leg('leg_fl', .16, -.34, (.2, -.28, .4), (.19, -.38, .08), .13); leg('leg_bl', .16, .44, (.22, .3, .42), (.2, .56, .08), .16)
    m.mirror('leg_fl', 'leg_fr'); m.mirror('leg_bl', 'leg_br')
    t = m.part('tail', (0, .66, .8))
    t.add(tube([(0, .6, .78), (0, .9, .86), (0, 1.08, 1.12), (0, 1.02, 1.36)], [.07, .09, .1, .06], 7, res=7).col(grad('#1c1830', '#4a4468', tip)))
    return m

@model
def enemy_icegolem():
    m = Model('enemy_icegolem', 2.7, glow='#4fd8ff', strength=1.8, rough=.4)
    ice, deep = grad('#3f6ac8', '#8fd0ff', '#f2fcff'), grad('#24408f', '#5a94e0')
    cap = lambda p, n: C('#ffffff') if n.z > .5 else C('#6aa6ec').lerp(C('#2d4fa6'), clamp(.5 - n.z * .6))
    b = m.part('body', (0, .05, 1.05))
    b.add(rock(.5, .4, .34, 4, 15, .03).at(0, .05, 1.0).col(deep), rock(.8, .56, .52, 9, 18, .04).at(0, .1, 1.62).col(cap), sph(.3, .2, .28, 8, 6).at(0, -.38, 1.56).glow())
    b.add(*[rock(.17, .13, .15, 30 + i, 10).at(math.cos(t) * .33, -.5, 1.57 + math.sin(t) * .32).col(ice) for i, t in enumerate(math.radians(a) for a in (20, 90, 160, 230, 310))])
    b.add(*[crystal(p, e, r, 6, .45, 5 + i).col(ice) for i, (p, e, r) in enumerate((((0, .4, 1.8), (0, .85, 2.7), .2), ((.35, .35, 1.8), (.7, .72, 2.5), .17), ((-.35, .35, 1.8), (-.7, .72, 2.5), .17), ((.1, .5, 1.5), (.2, 1.05, 1.95), .15)))])
    h = m.part('head', (0, -.3, 2.0))
    h.add(rock(.27, .27, .25, 12, 14, .03).at(0, -.42, 2.12).col(cap), box(.42, .12, .1, .03).rot(x=16).at(0, -.65, 2.2).col('#f2fcff'), *glare(.11, -.68, 2.1, .062, 14), *both(crystal((.17, -.36, 2.25), (.36, -.28, 2.62), .08, 5, .5, 3).col(ice)))
    h.add(*[spike((x, -.6, 1.99), (x, -.63, 1.82 - .05 * (abs(x) < .06)), .04, 4, res=3).col('#ffffff') for x in (-.12, -.04, .04, .12)])
    a = m.part('arm_l', (.72, .08, 1.9))
    a.add(rock(.36, .36, .3, 21, 13, 0).at(.86, .08, 1.98).col(cap), tube([(.86, .05, 1.8), (1.05, -.05, 1.35), (1.04, -.2, .9)], [.17, .15, .17], 7, res=4).flat().col(deep), rock(.36, .38, .42, 22, 14, 0).at(1.05, -.3, .6).col(cap))
    a.add(*[crystal((1.05 + x, -.35, .6), (1.05 + x * 2.2, -.86, .42), .1, 5, .5, 40 + i).col(ice) for i, x in enumerate((-.15, .02, .19))], crystal((.98, .1, 2.15), (1.25, .2, 2.62), .13, 5, .5, 9).col(ice), torus(.2, .045, 9, 4).at(1.045, -.17, .98).glow())
    m.mirror('arm_l', 'arm_r')
    l = m.part('leg_l', (.3, .06, .9))
    l.add(rock(.24, .25, .3, 31, 12, .03).at(.34, .04, .68).col(deep), rock(.31, .37, .25, 32, 15, .04).at(.38, -.03, .24).col(cap), *[crystal((.38 + x, -.28, .16), (.38 + x * 1.4, -.52, .04), .08, 5, .5, 50 + i).col(ice) for i, x in enumerate((-.12, .1))])
    m.mirror('leg_l', 'leg_r'); return m

@model
def enemy_krampus():
    m = Model('enemy_krampus', 2.4, glow='#ff8a1f', strength=1.9)
    fur, skin, horn = grad('#140d12', '#3a2226', '#5a3430'), grad('#6a1a1c', '#b0382c'), grad('#2a2024', '#8a7a6a', '#e8d8b8')
    b = m.part('body', (0, .05, .95))
    b.add(tube([(0, .1, .9), (0, .12, 1.15), (0, .02, 1.5), (0, -.08, 1.75)], [(.27, .24), (.29, .26), (.42, .33), (.24, .2)], 11, res=7).col(fur), sph(.26, .1, .24, 9, 6).at(0, -.25, 1.42).col(skin))
    b.add(*tufts(around(0, .04, 1.62, .36, .28, 8, .5), .3, .12, fur), *tufts(around(0, .1, 1.18, .27, .24, 8), .3, .11, fur), torus(.3, .045, 10, 4).rot(x=12).at(0, .08, 1.12).col('#6b6f86'), sph(.09, u=8, v=6).at(0, -.24, 1.05).col(GOLD))
    b.add(tube([(0, .3, .98), (0, .62, .8), (.08, .86, 1.0), (.03, .84, 1.24)], [.05, .04, .032, .02], 5, res=7).col(skin), spike((.03, .84, 1.18), (0, .78, 1.42), .08, 4, res=3).col(fur))
    # the basket for naughty children, empty for now
    b.add(lathe([(.2, 1.15), (.29, 1.72), (.25, 1.72), (.17, 1.2)], 8, caps='fo').col(bands('#8a5a34', '#5a3820', .095), face=True).rot(x=-8).at(0, .67, .05), torus(.285, .03, 8, 4).rot(x=-8).at(0, .43, 1.75).col('#a8703f'))
    h = m.part('head', (0, -.1, 1.78))
    h.add(tube([(0, -.05, 1.86), (0, -.22, 1.95), (0, -.46, 1.84)], [(.2, .2), (.2, .19), (.11, .1)], 9, res=5).col(skin), *glare(.105, -.37, 1.985, .082, 22, .7), spike((0, -.4, 1.76), (0, -.52, 1.42), .13, 6, (0, .02, 0), 4).col(fur))
    h.add(tube([(0, -.5, 1.8), (0, -.64, 1.72), (.02, -.66, 1.52), (.0, -.74, 1.4)], [(.035, .02), (.045, .015), (.035, .012), (.012, .008)], 5, res=6).col('#ff4a6a'), *both(spike((.05, -.5, 1.79), (.055, -.54, 1.7), .022, 4, res=3).col('#fff0d0'), spike((.17, -.08, 1.98), (.42, .02, 2.04), .07, 5, flat=.5).col(skin)))
    h.add(*both(tube([(.1, -.16, 2.08), (.24, .04, 2.34), (.34, .36, 2.36), (.34, .5, 2.14), (.38, .42, 1.98)], [.075, .07, .055, .035, 0], 6, 'ff', res=8).col(bands('#c9b89a', '#5a4a44', .06, 'y'), face=True)), *tufts([((x, .0, 2.08), (x, 1, .3)) for x in (-.05, .05)], .26, .1, fur))
    a = m.part('arm_l', (.38, .02, 1.65))
    a.add(tube([(.36, .02, 1.65), (.6, .02, 1.32), (.58, -.26, 1.08)], [.14, .1, .1], 8, res=5).col(fur), sph(.1, .11, .09, 7, 5).at(.57, -.32, 1.05).col(skin), *tufts([((.42, .05, 1.7), (1, .2, .1)), ((.5, .06, 1.5), (1, .5, 0)), ((.62, .06, 1.3), (.8, .8, 0))], .22, .09, fur))
    a.add(*[spike((.57 + x, -.38, 1.04), (.57 + x * 1.7, -.54, .96), .032, 4, res=3).col('#e8d8b8') for x in (-.06, 0, .06)])
    m.mirror('arm_l', 'arm_r')
    l = m.part('leg_l', (.18, .1, .95))
    l.add(tube([(.18, .1, .95), (.27, -.12, .62), (.26, .18, .34), (.26, .06, .1)], [.17, .15, .08, .07], 7, res=7).col(fur), *tufts([((.27, .02, .34), (.5, .3, 0)), ((.27, .1, .3), (0, 1, 0)), ((.2, .06, .3), (-.5, .2, 0))], .2, .07, fur), box(.18, .26, .12, .03, (.75, .7)).at(.26, .0, .06).col('#1a1210'))
    m.mirror('leg_l', 'leg_r'); return m

@model
def enemy_present():
    m = Model('enemy_present', 1.15, glow='#ff5a2a', strength=1.9)
    paper, dark = '#7a3ad0', '#ffd23c'
    b = m.part('body', (0, 0, .3))
    b.add(box(.66, .62, .5, .03).at(0, 0, .5).col(grad('#4a1c94', paper)), box(.15, .64, .51, .01).at(0, 0, .502).col(dark), box(.68, .15, .51, .01).at(0, 0, .502).col(dark), box(.56, .52, .05).at(0, 0, .755).glow())
    b.add(*both(sph(.085, .04, .1, 8, 6).rot(y=16).at(.17, -.315, .58).col('#fff6e0'), sph(.036, .025, .045, 6, 5).at(.155, -.348, .575).col('#160709')), box(.4, .035, .1, .02).at(0, -.318, .39).col('#1a0826'))
    b.add(*[spike((x, -.33, .345 if i % 2 else .435), (x, -.335, .42 if i % 2 else .36), .034, 4, res=3).col('#fff6e0') for i, x in enumerate((-.15, -.09, -.03, .03, .09, .15))])
    f = m.part('lid', (0, .3, .78))
    f.add(box(.74, .7, .14, .025).at(0, 0, .85).col(grad(paper, '#a86aff')), box(.16, .71, .145, .01).at(0, 0, .851).col(dark), box(.75, .16, .145, .01).at(0, 0, .851).col(dark), bow(0, 0, .96, 1.15, dark))
    l = m.part('leg_l', (.17, 0, .28))
    l.add(tube([(.17, 0, .3), (.23, -.02, .15), (.22, .01, .06)], [.07, .055, .055], 7, res=4).col('#2a1040'), box(.19, .31, .1, .03, (.8, .75)).at(.225, -.05, .05).col('#d81f2c'))
    m.mirror('leg_l', 'leg_r'); return m

@model
def enemy_wraith():
    """Frost widow: a snowstorm in the shape of somebody who got lost in it."""
    m = Model('enemy_wraith', 1.7, glow='#a6f2ff', strength=1.7, ground=False)
    robe = grad('#5a7ad8', '#a8c8f8', '#f2faff')
    b = m.part('body', (0, 0, 1.3))
    b.add(zig([(.4, .36, .62), (.26, .24, 1.0), (.21, .18, 1.3), (.27, .2, 1.5), (.12, .11, 1.64)], 8, .13, .62).col(robe), zig([(.3, .27, .5), (.2, .18, .95)], 7, .1, .5).col('#3f5ab8'), sph(.12, .1, .3, 8, 6).at(0, 0, .85).glow())
    b.add(*[spike((x, .12, 1.52), (x * 2.6, .42, 1.9 - abs(x)), .07, 4, (0, .05, 0)).col(grad('#a8dcff', '#ffffff')) for x in (-.24, -.09, .09, .24)])
    h = m.part('head', (0, -.02, 1.62))
    h.add(sph(.17, .16, .19, 10, 7).at(0, -.05, 1.76).col('#cfe2ff'), *glare(.07, -.19, 1.78, .048, 20, .9), sph(.03, .02, .06, 6, 5).at(0, -.195, 1.66).col('#0b1640'))
    h.add(sph(.225, .23, .25, 11, 8).cut(lambda p: p.y < -.06 and p.z < .16).thick(.025).at(0, .0, 1.79).col(robe))
    b.add(*both(*[tube([(.12, .1, 1.7), (.2 + i * .05, .3, 1.5 - i * .1), (.14 + i * .06, .5, 1.3 - i * .14)], [.05, .04, 0], 4, 'ff', res=5).col('#e8f4ff') for i in range(2)]))
    for q in h.shapes: q.at(0, -.09, 0)
    a = m.part('arm_l', (.24, 0, 1.46))
    a.add(tube([(.22, 0, 1.46), (.42, -.12, 1.32), (.42, -.4, 1.36)], [.075, .1, .13], 7, 'ro', res=5).col(robe), *[spike((.42 + x, -.38, 1.36), (.42 + x * 2, -.62, 1.4 - abs(x)), .024, 4, res=3).col('#cfe2ff') for x in (-.05, 0, .05)])
    m.mirror('arm_l', 'arm_r'); return m

# ---------- boss ----------
@model
def boss_humbug():
    """Baron Humbug, who steals presents because the bells gave him a headache."""
    m = Model('boss_humbug', 5.2, glow='#ff5a1f', glow2='#ffc23a', strength=1.8, strength2=1.9)
    fur, pale, brass = grad('#1f0d2c', '#4a1f5c', '#7a3a86'), grad('#8a6a8c', '#c9a6b8'), grad('#7a4a14', '#e8a83a', '#fff0b8')
    coat = grad('#14202c', '#234052')
    b = m.part('body', (0, .1, 1.5))
    b.add(sph(1.2, 1.02, 1.12, 16, 11).at(0, 0, 2.2).col(fur), sph(.9, .72, .7, 14, 9).at(0, .02, 3.15).col(fur), sph(.86, .5, .84, 12, 9).at(0, -.6, 2.12).col(pale))
    b.add(*tufts(around(0, 0, 1.75, 1.08, .92, 15, .5), .62, .24, fur), *tufts(around(0, .02, 3.25, .84, .68, 12), .66, .24, fur), *tufts(around(0, .1, 2.5, 1.12, .92, 14, .5, lambda a: math.sin(a) < -.35), .58, .24, fur))
    # a waistcoat that stopped fitting years ago
    b.add(sph(1.27, 1.12, 1.12, 16, 10).cut(lambda p: p.z > .72 or p.z < -.42 or (p.y < 0 and abs(p.x) < .34 + .28 * (p.z + .42))).thick(.05).at(0, -.01, 2.3).col(coat), *both(*[sph(.09, .05, .09, 8, 5).at(.55 + i * .13, -1.06 + i * .02, 1.98 + i * .4).glow(GLOW2) for i in range(2)]))
    b.add(tube([(.5, -1.08, 2.2), (.25, -1.2, 1.98), (-.1, -1.2, 2.0), (-.42, -1.12, 2.25)], .035, 5, res=8).col('#ffc53a'), lathe([(0, -.04), (.17, -.04), (.17, .04), (0, .04)], 12).rot(x=90).at(-.45, -1.17, 2.1).col('#ffc53a'))
    b.add(torus(.56, .19, 16, 7).at(0, -.12, 3.5).col(bands('#234052', '#c9ccd6', .3, 'x'), face=True), box(.36, .12, 1.1, .04).rot(y=8, x=-10).at(.38, -.76, 3.02).col(bands('#234052', '#c9ccd6', .22), face=True))
    h = m.part('head', (0, -.2, 3.6))
    h.add(sph(.66, .6, .58, 14, 10).at(0, -.34, 4.0).col(fur), sph(.46, .34, .3, 12, 8).at(0, -.78, 3.78).col(pale), sph(.16, .13, .12, 9, 6).at(0, -1.12, 3.92).col('#8a2440'))
    h.add(*both(sph(.17, .1, .12, 9, 6).rot(y=20).at(.24, -.83, 4.12).glow(), box(.46, .22, .13, .04).rot(y=26, z=-10).at(.27, -.86, 4.3).col('#1f0d2c'), spike((.3, -.85, 3.72), (.36, -1.0, 4.02), .08, 5).col('#fff0d0'), spike((.55, -.25, 4.0), (1.15, .0, 4.12), .2, 6, (0, 0, .05), 5, .5).col(fur)))
    h.add(tube([(-.32, -.98, 3.72), (0, -1.12, 3.6), (.32, -.98, 3.72)], [.03, .055, .03], 5, res=6).col('#1a0814'), *both(*[spike((x, -.98 + x * .2, 3.66), (x * 1.5, -1.12, 3.22 + x * .3), .13, 5, res=3).col(grad('#c9a6b8', '#f2e2ea')) for x in (.12, .34)]), spike((0, -1.0, 3.62), (0, -1.18, 3.0), .14, 5, res=3).col(grad('#c9a6b8', '#f2e2ea')))
    h.add(*both(tube([(.34, -.3, 4.42), (.78, -.22, 4.62), (1.02, -.3, 4.98), (.86, -.42, 5.32), (.62, -.5, 5.4)], [.17, .16, .12, .07, 0], 8, 'ff', res=10).col(brass), torus(.165, .045, 10, 5).aim((.9, .1, .5)).at(.5, -.27, 4.5).col('#5a3410'), sph(.09, u=8, v=6).at(1.05, -.31, 4.86).glow()))
    h.add(lathe([(.36, 4.5), (.36, 4.53), (.24, 4.54), (.26, 5.0), (.0, 5.02)], 12).rot(x=0).col(coat), torus(.255, .045, 12, 5).at(0, 0, 4.6).col('#8a2440'), *tufts([((x, .15, 4.35), (x, 1, .2)) for x in (-.35, -.12, .12, .35)], .55, .2, fur))
    s = m.part('sac', (0, .8, 3.0))
    s.add(sph(1.25, 1.05, 1.25, 15, 11).rough(.1, 1.1, 4).at(0, 1.65, 2.55).col(grad('#5a3420', '#a8703f', '#c9905a')), lathe([(.42, 3.55), (.3, 3.78), (.52, 4.12), (.46, 4.1), (.25, 3.8)], 12, caps='oo').at(0, 1.4, 0).col('#a8703f'), torus(.33, .07, 12, 5).at(0, 1.4, 3.77).col('#e8d8b8'))
    for x, y, z, k, c, rx, ry in ((-.02, 1.35, 4.2, .52, '#d81f2c', 14, 20), (.36, 1.6, 4.05, .42, '#1d8a42', -20, 34), (-.4, 1.55, 4.02, .4, '#3a7ae0', 10, -30)):   # stolen
        s.add([q.rot(x=rx, y=ry).at(x, y, z) for q in (box(k, k, k, .02).col(c), box(k * .24, k * 1.03, k * 1.03).col('#ffd23c'), box(k * 1.03, k * .24, k * 1.03).col('#ffd23c'))])
    for x, z, k, c in ((.55, 2.7, .3, '#4a6a8c'), (-.6, 2.2, .34, '#8a2440'), (.1, 1.9, .26, '#3f7a4a')):   # patches
        d = Vector((x / 1.25, 0, (z - 2.55) / 1.25)); y = 1.65 + 1.05 * math.sqrt(max(0, 1 - d.length_squared)); nrm = Vector((d.x / 1.25, (y - 1.65) / 1.1, d.z / 1.25))
        s.add(box(k * 2, k * 1.8, .06, .02).aim(nrm).at(x, y, z).col(c))
    s.add(*[sph(.05, .05, .05, 6, 4).at(x, y, z).glow(GLOW2) for x, y, z in ((1.0, 2.2, 3.0), (-.95, 2.3, 2.9), (.7, 2.45, 1.9))])
    a = m.part('arm_l', (.85, 0, 3.25))
    a.add(tube([(.8, 0, 3.25), (1.45, .05, 2.75), (1.62, -.35, 2.0), (1.5, -.75, 1.45)], [.42, .34, .3, .33], 10, res=8).col(fur), *tufts([((1.0, .1, 3.4), (1, .3, .2)), ((1.35, .2, 3.0), (1, .5, 0)), ((1.65, .1, 2.6), (1, .5, 0)), ((1.8, -.2, 2.2), (1, .3, 0)), ((1.2, -.2, 2.9), (.3, -1, 0)), ((1.6, -.02, 2.0), (.3, 1, 0))], .6, .24, fur))
    a.add(torus(.33, .09, 12, 5).aim((-.2, -.6, -.8)).at(1.56, -.6, 1.7).col('#e8a83a'), sph(.38, .4, .34, 10, 7).at(1.45, -.92, 1.22).col(pale), *[tube([(1.45 + x, -1.18, 1.2), (1.45 + x * 1.3, -1.5, 1.05), (1.45 + x * 1.2, -1.5, .8)], [.12, .11, .09], 6, res=4).col(pale) for x in (-.24, 0, .24)], *[spike((1.45 + x * 1.2, -1.5, .82), (1.45 + x * 1.2, -1.58, .52), .075, 5, res=3).col('#2a1420') for x in (-.24, 0, .24)])
    m.mirror('arm_l', 'arm_r')
    l = m.part('leg_l', (.55, .05, 1.35))
    l.add(tube([(.55, .05, 1.4), (.72, -.08, .85), (.7, .05, .35)], [.46, .4, .3], 10, res=5).col(fur), *tufts(around(.7, .02, .62, .34, .34, 8), .36, .17, fur))
    l.add(tube([(.72, .25, .2), (.72, -.2, .22), (.74, -.75, .2), (.76, -1.02, .34), (.76, -1.0, .6)], [(.28, .2), (.32, .24), (.27, .19), (.13, .11), (.05, .05)], 9, res=9).warp(lambda p: (p.x, p.y, max(0, p.z))).col(grad('#14202c', '#234052')), box(.3, .1, .2, .03).at(.73, -.42, .42).col('#e8a83a'))
    m.mirror('leg_l', 'leg_r'); return m

# ---------- weapons ----------
def held(name, glow, strength=1.8):
    m = Model(name, glow=glow, strength=strength, ground=False, ao=.8); b = m.part('body')
    b.add(ext([(-.055, .03), (.045, .03), (.03, -.12), (-.085, -.12)], .06, .015).col(LEATHER)); return m, b
def along(prof, z, n=12): return lathe(prof, n).rot(x=-90).at(0, 0, z)   # [(radius, y), ...]

@model
def weapon_snowball():
    m, b = held('weapon_snowball', '#8fe6ff')
    b.add(ext([(-.24, -.02), (-.2, -.05), (-.05, .02), (.2, .01), (.24, .06), (.2, .17), (-.05, .18), (-.24, .1)], .13, .025).col(WOOD), along([(.075, -.14), (.08, -.4), (.12, -.62), (.13, -.66), (.105, -.66), (.07, -.5)], .11).col(grad('#c98a2e', '#ffd56a')), along([(.095, -.62), (0, -.6)], .11).glow())
    b.add(lathe([(.05, .18), (.14, .3), (.155, .32), (.13, .32), (.04, .22)], 10, caps='oo').at(0, -.05).col(GREEN), *[sph(r, u=8, v=6).at(x, y, z).col(SNOW) for x, y, z, r in ((.045, -.09, .33, .075), (-.05, -.05, .335, .07), (.03, .01, .33, .07), (0, -.05, .4, .065))])
    b.add(*[torus(.09, .018, 12, 5).rot(x=90).at(0, y, .11).col(RED) for y in (-.24, -.46)]); return m

@model
def weapon_icicle():
    m, b = held('weapon_icicle', '#6adcff', 1.6)
    b.add(ext([(-.3, .0), (-.24, -.04), (-.05, .03), (.42, .04), (.46, .08), (.4, .12), (-.1, .14), (-.3, .1)], .085, .02).col(WOOD), *both(tube([(.03, -.4, .1), (.2, -.36, .11), (.36, -.2, .12), (.42, -.1, .12)], [.032, .03, .022, .012], 6, res=7).col(grad('#dff2ff', '#8fc4f0', axis='x')), tube([(.41, -.11, .12), (.0, .06, .15)], .007, 4).col('#fbf8f0')))
    b.add(crystal((0, .08, .165), (0, -.78, .165), .052, 6, .6, 3).glow(), crystal((.03, -.36, .13), (.1, -.52, .22), .035, 5, .5, 1).col('#dff2ff'), crystal((-.03, -.36, .13), (-.1, -.52, .22), .035, 5, .5, 2).col('#dff2ff'), box(.1, .07, .1, .015).at(0, -.4, .09).col(RED)); return m

@model
def weapon_cane():
    m, b = held('weapon_cane', '#ff6a80')
    hook = tube([(0, .3, .1), (0, -.55, .1), (0, -.72, .15), (0, -.78, .27), (0, -.7, .38), (0, -.57, .36)], .055, 9, res=26)
    b.add(hook.col(bands(RED, FUR, .062, 'y'), face=True), box(.12, .3, .1, .025).at(0, -.02, .06).col(GREEN), along([(.07, -.16), (.082, -.18), (.082, -.23), (.07, -.25)], .1, 10).col('#ffc53a'), bow(0, -.2, .2, .8, GREEN), sph(.045, u=8, v=6).at(0, -.56, .355).glow()); return m

@model
def weapon_gift():
    m, b = held('weapon_gift', '#ffc23a')
    b.add(along([(0, .36), (.11, .34), (.13, .28), (.115, .2), (.12, -.42), (.165, -.56), (.17, -.6), (.14, -.6), (.1, -.44)], .16).col(lambda p, n: C(RED) if math.floor((p.y + p.x * .9 + 5) / .11) % 2 else C(GREEN), face=True))
    b.add(*[torus(r, .02, 12, 5).rot(x=90).at(0, y, .16).col('#ffc53a') for y, r in ((.2, .12), (-.4, .125), (-.59, .16))], [q.rot(y=12).at(0, -.56, .165) for q in (box(.17, .17, .17, .012).col('#f4f1ff'), box(.045, .175, .175).glow(), box(.175, .175, .045).glow())])
    b.add(ext([(-.2, .0), (.14, .02), (.14, .08), (-.2, .08)], .09, .02).col(WOOD), ext([(.26, .06), (.33, .06), (.3, -.1), (.22, -.1)], .055, .012).col(LEATHER), bow(0, -.08, .3, .8, '#ffc53a')); return m

# ---------- props ----------
@model
def prop_fir():
    m = Model('prop_fir', 3.4, glow='#ffcf5a', strength=1.7); b = m.part('body')
    b.add(tube([(0, 0, -.05), (0, 0, .7)], [.17, .13], 7, 'ff').col(WOOD), lathe([(.62, 0), (.5, .07), (.2, .12)], 11).rough(.05, 3, 1).col('#f2f8ff'))
    tiers = ((.42, 1.02, 1.0), (.98, .84, .92), (1.5, .66, .84), (1.98, .47, .76), (2.42, .3, .72))
    for i, (z, r, hgt) in enumerate(tiers):
        n = 8 if i < 3 else 6
        b.add(zig([(r, z), (r * .62, z + hgt * .4), (r * .2, z + hgt)], n, .1, z).rot(z=i * 23).col(grad('#ffffff', '#e4f2f4', '#2f8a5c', '#1b5e44', '#174f3c')), lathe([(r * .92, z + .03), (.1, z + .16)], n * 2, caps='oo').facing((0, 0, -1)).col('#0d3a30'))
        for j in range(5 if i < 3 else 3):   # string lights, two colours of baubles
            a = j * 2 * math.pi / (5 if i < 3 else 3) + i * .9; p = (math.cos(a) * r * .84, math.sin(a) * r * .84, z + .13)
            b.add(sph(.07, u=5, v=4).at(*p).glow() if (i + j) % 2 else sph(.075, u=5, v=4).at(*p).col(RED if j % 2 else '#3a7ae0'))
    star = [(math.cos(math.pi / 2 + k * math.pi / 5) * (.2 if k % 2 == 0 else .085), math.sin(math.pi / 2 + k * math.pi / 5) * (.2 if k % 2 == 0 else .085)) for k in range(10)]
    b.add(slab(star, .07).at(0, 0, 3.2).glow()); return m

@model
def prop_lavvu():
    """The pointed tent of the Sami, with a fire inside."""
    m = Model('prop_lavvu', 2.9, glow='#ff9a3c', strength=1.6); b = m.part('body')
    b.add(lathe([(.99, 0), (.8, .55), (.16, 2.15)], 12, caps='oo').col(lambda p, n: C('#b8323a') if .42 < p.z < .62 else (C('#e8d6b0') if p.z < 1.7 else C('#8a6a4a')), face=True))
    b.add(lathe([(1.0, .0), (.98, .16), (.86, .42)], 12, caps='oo').rough(.04, 4, 2).col('#f2f8ff'), lathe([(.52, 1.27), (.48, 1.42), (.19, 2.1)], 12, caps='oo').thick(.035).col(SNOW).cut(lambda p: p.y < -.05 and abs(p.x) < .2))
    b.add(*[tube([(math.cos(a) * .2, math.sin(a) * .2, 2.05), (-math.cos(a) * .2, -math.sin(a) * .2, 2.85)], .028, 5).col(WOOD) for a in (0, 1.05, 2.1, 3.14, 4.2, 5.2)])
    b.add(slab([(-.24, .02), (.24, .02), (.05, 1.15), (-.05, 1.15)], .04).rot(x=-21.8).at(0, -.985, .02).glow(), *both(slab([(.2, .0), (.3, .0), (.1, 1.25), (.03, 1.25)], .06).rot(x=-21.8).at(0, -.98, .02).col('#234a8c')))
    b.add(*[tube([(-.8 + i * .06, -.5 - i * .1, .07), (-.42 + i * .02, -.86 - i * .08, .07)], .06, 6, 'ff').col(WOOD) for i in range(2)]); return m

@model
def prop_lamp():
    m = Model('prop_lamp', 2.7, glow='#ffc24a', strength=1.9); b = m.part('body')
    b.add(lathe([(.5, 0), (.42, .1), (.24, .2)], 11).rough(.04, 3, 5).col('#f2f8ff'), tube([(0, 0, .1), (0, 0, 1.9)], .09, 8, 'oo', res=14).col(twist(RED, FUR, .17), face=True))
    b.add(lathe([(.1, 1.88), (.2, 1.94), (.2, 1.98)], 6).col('#2a3050'), lathe([(.16, 1.98), (.2, 2.34)], 6).glow(), *[tube([(math.cos(a) * .17, math.sin(a) * .17, 1.97), (math.cos(a) * .215, math.sin(a) * .215, 2.36)], .02, 4).col('#2a3050') for a in (math.pi / 3 * i for i in range(6))])
    b.add(lathe([(.3, 2.34), (.22, 2.44), (.05, 2.6), (0, 2.7)], 6).col('#2a3050'), lathe([(.27, 2.41), (.24, 2.5), (.08, 2.63), (0, 2.66)], 9).col('#ffffff'), bow(0, -.13, 1.72, 1.5, GREEN, 7), *both(tube([(.04, 0, 1.8), (.42, 0, 1.86), (.5, 0, 1.74)], .022, 5, res=5).col('#2a3050'), sph(.085, .085, .1, 8, 6).at(.5, 0, 1.63).col(GOLD), sph(.035, u=5, v=3).at(.5, 0, 1.53).glow())); return m

@model
def prop_gifts():
    m = Model('prop_gifts', 1.35, glow='#ffd23c', strength=1.6); b = m.part('body')
    b.add(rock(.72, .66, .3, 7, 15, .05).at(0, .05, .12).col(updown('#ffffff', '#a9c0ee', .0)))
    for x, y, z, s, c, r, turn in ((-.3, .08, .56, .52, RED, FUR, 14), (.32, .16, .5, .42, '#2f5fc4', '#ffd23c', -22), (.08, -.42, .4, .34, GREEN, RED, 34), (-.06, .12, 1.0, .36, '#7a3ad0', '#ffd23c', -8)):
        q = [box(s, s, s).col(c), box(s * .2, s * 1.03, s * 1.03).col(r), box(s * 1.03, s * .2, s * 1.03).col(r)] + bow(0, 0, s * .56, s * 1.6, r, 6); b.add([k.rot(z=turn).at(x, y, z) for k in q])
    b.add(sph(.34, .3, .12, 8, 4).at(-.42, -.32, .3).col('#ffffff'), sph(.3, .26, .1, 8, 4).at(.45, -.2, .28).col('#ffffff')); return m

# ---------- the sleigh ----------
@model
def santa_sleigh():
    m = Model('santa_sleigh', 2.4, glow='#ffd23c', strength=1.7); b = m.part('body')
    side = [(-1.15, .5), (.55, .42), (.95, .62), (1.12, 1.0), (.98, 1.28), (.8, 1.05), (.5, .86), (-.2, .86), (-.75, 1.1), (-1.2, 1.62), (-1.42, 1.6), (-1.35, 1.0)]
    b.add(*both(ext(side, .09, .02).at(.56).col(grad(RED2, RED, RED)), tube([(.57, -1.12, 1.0), (.57, -.98, 1.3), (.57, -.8, 1.07), (.57, -.5, .88), (.57, .2, .88), (.57, .75, 1.12), (.57, 1.2, 1.64), (.57, 1.42, 1.62)], .045, 6, res=16).col(GOLD)))
    b.add(ext([(-1.2, .5), (.55, .42), (.9, .6), (1.05, .95), (.95, .95), (.6, .62), (-1.1, .62)], 1.1).col(RED2), ext([(-1.2, .5), (-1.35, 1.0), (-1.3, 1.55), (-1.15, 1.5), (-1.05, .5)], 1.1).col(RED), box(1.05, .5, .3, .06).at(0, .05, .78).col('#5a2a1c'), box(1.05, .16, .7, .06).rot(x=-12).at(0, .36, 1.1).col('#5a2a1c'))
    b.add(*both(tube([(.52, 1.3, .07), (.52, -.9, .05), (.52, -1.4, .2), (.52, -1.58, .55), (.52, -1.38, .75)], [.05] * 5, 6, res=12).col(GOLD), *[tube([(.52, y, .06), (.54, y, .5)], .035, 5).col(GOLD) for y in (-.7, 0, .8)], sph(.11, u=8, v=6).at(.62, -.98, 1.0).glow(), sph(.09, u=8, v=6).at(.62, 1.2, 1.2).glow()))
    # sack
    b.add(sph(.56, .46, .6, 12, 9).rough(.05, 2, 3).at(0, .85, 1.2).col(grad('#1f5a34', '#3f9a5a')), lathe([(.2, 1.72), (.16, 1.8), (.28, 1.98), (.12, 1.8)], 10, caps='oo').at(0, .85, 0).col('#3f9a5a'), torus(.17, .035, 10, 5).at(0, .85, 1.79).col(GOLD), [q.rot(y=20, z=20).at(.3, .72, 1.75) for q in (box(.3, .3, .3, .02).col('#2f5fc4'), box(.07, .31, .31).col(GOLD))], [q.rot(y=-16, z=-14).at(-.3, .8, 1.72) for q in (box(.27, .27, .27, .02).col('#7a3ad0'), box(.065, .28, .28).col(GOLD))])
    # driver
    b.add(sph(.4, .34, .42, 12, 8).at(0, .02, 1.25).col(RED), torus(.36, .06, 12, 5).at(0, .0, 1.06).col(COAL), sph(.2, .19, .2, 10, 7).at(0, -.1, 1.78).col('#f0b48c'), sph(.27, .2, .3, 10, 8).at(0, -.17, 1.58).col('#ffffff'), sph(.06, u=6, v=5).at(0, -.3, 1.78).col('#e87a5a'), *both(sph(.028, .02, .034, 6, 4).at(.075, -.28, 1.83).col(COAL), sph(.09, .05, .045, 6, 4).at(.075, -.29, 1.72).col('#ffffff')))
    b.add(torus(.2, .06, 12, 6).at(0, -.06, 1.92).col('#ffffff'), tube([(0, -.05, 1.92), (0, .02, 2.14), (.1, .2, 2.24), (.22, .32, 2.1)], [.19, .13, .08, .05], 9, res=6).col(RED), sph(.075, u=8, v=6).at(.24, .34, 2.03).col('#ffffff'))
    b.add(*both(tube([(.32, -.02, 1.42), (.48, -.3, 1.24), (.26, -.62, 1.22)], [.13, .11, .09], 8, res=5).col(RED), torus(.09, .04, 8, 5).aim((-.5, -.8, 0)).at(.3, -.57, 1.22).col('#ffffff'), sph(.085, u=7, v=5).at(.2, -.68, 1.22).col(COAL))); return m

@model
def santa_reindeer():
    m = Model('santa_reindeer', 2.0, glow='#ffd23c', strength=1.7)
    coat = updown('#8a5a3a', '#e8d2b0', -.35, .5); b = m.part('body', (0, 0, .95))
    b.add(tube([(0, .62, .95), (0, .3, 1.0), (0, -.2, .98), (0, -.5, 1.05), (0, -.72, 1.35), (0, -.82, 1.52)], [(.17, .18), (.23, .24), (.22, .24), (.2, .23), (.12, .14), (.11, .12)], 9, res=10).col(coat), tube([(0, -.76, 1.55), (0, -.95, 1.55), (0, -1.16, 1.46)], [.13, .12, .085], 8, res=5).col(coat), sph(.05, .04, .04, 6, 4).at(0, -1.23, 1.48).col(COAL))
    b.add(*both(sph(.03, u=6, v=4).at(.105, -.93, 1.61).col(COAL), spike((.1, -.76, 1.64), (.3, -.7, 1.72), .05, 4, flat=.5).col(coat)), spike((0, .74, 1.02), (0, .92, 1.1), .07, 5).col('#ffffff'), sph(.16, .1, .2, 7, 5).at(0, -.62, 1.12).col('#fbf0dc'))
    b.add(*both(tube([(.06, -.76, 1.66), (.22, -.58, 1.8), (.34, -.62, 2.0)], [.032, .026, .012], 5, res=5).col('#d8b888'), tube([(.2, -.6, 1.78), (.24, -.8, 1.92)], [.022, .01], 4).col('#d8b888'), tube([(.12, -.7, 1.71), (.12, -.92, 1.8)], [.02, .009], 4).col('#d8b888')))
    b.add(torus(.2, .035, 12, 5).rot(x=50).at(0, -.6, 1.17).col(RED), torus(.245, .03, 12, 5).rot(x=90).at(0, -.12, .98).col(RED), *[sph(.045, u=6, v=5).at(x, -.74, 1.02 + abs(x) * .5).glow() for x in (-.13, 0, .13)], box(.36, .4, .05, .02).at(0, -.05, 1.22).col(RED))
    for n, x, y, d in (('leg_fl', .13, -.42, -.04), ('leg_bl', .13, .5, .06)):
        m.part(n, (x, y, .9)).add(tube([(x, y, .92), (x + .01, y + d, .5), (x, y - d * .4, .1)], [.095, .05, .035], 6, res=5).col(coat), box(.09, .12, .1, .02, (.75, .75)).at(x, y - .01, .05).col(COAL))
    m.mirror('leg_fl', 'leg_fr'); m.mirror('leg_bl', 'leg_br'); return m

@model
def santa_gift():
    m = Model('santa_gift', .8, glow='#ffd23c', strength=1.6); b = m.part('body')
    b.add(box(.6, .6, .5, .02).at(0, 0, .25).col(grad(RED2, RED)), box(.14, .61, .51).at(0, 0, .252).col(FUR), box(.61, .14, .51).at(0, 0, .252).col(FUR), bow(0, 0, .57, 1.3, FUR)); return m

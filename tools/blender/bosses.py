from lib import *

def grow(part, k, about=None):
    c = Vector(about or part.joint)
    for s in part.shapes: s.at(*-c).size(k).at(*c)

@model
def boss_hive():
    m = Model('boss_hive', 5.0, glow='#b8ff2e', glow2='#ff3f9a', strength=1.7, strength2=1.8)
    shell, skin, bone = grad('#3a0a3c', '#8a1a6a', '#d03a8c'), grad('#1f0a2e', '#4a1550'), grad('#8a3a5c', '#ffe3b0')
    b = m.part('body', (0, .3, 2.1))
    b.add(tube([(0, .75, 1.95), (0, .3, 2.0), (0, -.05, 2.5), (0, -.1, 3.1), (0, -.35, 3.55)], [(.5, .45), (.72, .6), (.55, .5), (.72, .58), (.3, .28)], 14, res=11).col(skin))
    for i, (y, z, r, t) in enumerate(((.42, 2.55, .74, 20), (.36, 2.95, .86, 10), (.22, 3.35, .82, -12))):   # overlapping back plates
        b.add(sph(r, r * .75, r * .62, 14, 10).cut(lambda p: p.y < -.05 * r or p.z < -.1 * r).thick(-.07).rot(x=t).at(0, y - .25, z - .1).col(shell))
        b.add(spike((0, y + .25, z + .25), (0, y + 1.0, z + .75), .16, 5, (0, 0, .12)).col(bone), *both(spike((.42, y + .1, z + .2), (.78, y + .65, z + .62), .12, 5, (.05, 0, .1)).col(bone)))
    b.add(*[sph(.26 - .045 * i, .07, .1, 8, 5).at(0, -.6 + .11 * i + (.05 if i == 3 else 0), 3.12 - .24 * i).glow() for i in range(4)])
    b.add(*both(*[tube([(.62, -.05, 3.2 - i * .26), (.52, -.5, 3.12 - i * .27), (.2 - i * .02, -.7 + i * .09, 3.0 - i * .25)], [.07, .06, .03], 6, res=5).col(bone) for i in range(3)]))
    b.add(*both(sph(.46, .48, .4, 12, 8).at(.74, -.02, 3.42).col(shell)))
    s = m.part('sac', (0, .75, 2.05))
    s.add(comb(1.12, 1.42, 1.08, 3, .077, -.08, '#7a1f58', lambda p: None if p.z > -.35 and math.sin(p.x * 5.1 + p.y * 3.7) + math.sin(p.z * 4 + p.y * 2.3) > -.75 else '#1c0818').rot(x=-14).at(0, 2.0, 2.05))
    s.add(tube([(0, .6, 2.0), (0, .95, 2.05)], [.5, .8], 14, 'oo').col(shell), *[spike((x, 3.2, 2.15 + z), (x * 2.2, 3.75, 2.3 + z * 1.6), .13, 5, (0, 0, .1)).col(bone) for x, z in ((0, .25), (-.35, -.05), (.35, -.05))])
    h = m.part('head', (0, -.35, 3.55))
    h.add(tube([(0, -.3, 3.55), (0, -.55, 3.82), (0, -.95, 3.72), (0, -1.3, 3.42)], [(.3, .28), (.46, .38), (.36, .28), (.15, .12)], 12, res=8).col(grad('#4a1550', '#b02a7c')))
    for i in range(7):   # crown
        a = math.radians(-66 + 22 * i); L = 1.3 - .055 * abs(i - 3) ** 1.6; d = Vector((math.sin(a), .42, math.cos(a)))
        h.add(spike(Vector((math.sin(a) * .3, -.42, 3.9 + math.cos(a) * .12)), Vector((0, -.42, 3.85)) + d * L, .15, 5, Vector((0, .14, .0)), 5, .6).col(bone))
    h.add(sph(.62, .1, .5, 14, 8).cut(lambda p: p.z < 0).rot(x=-24).at(0, -.3, 3.95).col(shell))
    h.add(*both(sph(.15, .09, .2, 8, 6).rot(z=48, x=-25).at(.31, -.88, 3.86).glow(GLOW2), sph(.075, .05, .085, 6, 5).at(.17, -1.1, 3.8).glow(GLOW2), sph(.06, .05, .07, 6, 5).at(.36, -.68, 4.02).glow(GLOW2)))
    h.add(*both(spike((.16, -1.1, 3.45), (.06, -1.85, 3.1), .13, 6, (.34, -.02, -.04), 7, .8).col(grad('#ffe3b0', '#8a3a5c', axis='y'))))
    grow(h, 1.34)
    a = m.part('arm_l', (.8, 0, 3.4))
    a.add(tube([(.75, 0, 3.4), (1.45, .15, 3.75), (1.95, -.1, 3.9)], [.26, .2, .22], 8, res=5).col(shell), sph(.27, u=10, v=7).at(1.98, -.12, 3.92).col(bone), spike((1.98, 0, 4.0), (2.3, .5, 4.45), .15, 5).col(bone))
    a.add(tube([(1.98, -.12, 3.92), (2.05, -.7, 3.3), (1.75, -1.15, 2.85)], [.2, .17, .13], 8, res=5).col(skin))
    blade = tube([(1.78, -1.05, 3.0), (1.72, -1.6, 2.75), (1.4, -2.15, 2.0), (1.0, -2.3, 1.1)], [(.07, .2), (.08, .36), (.06, .28), (0, 0)], 6, 'rf', up=(0, -1, 1), res=9)
    a.add(blade.smooth(30).col(grad('#ffe3b0', '#c05a7a', '#6a1650')), tube([(1.74, -1.42, 3.08), (1.62, -1.98, 2.62), (1.3, -2.42, 1.9), (1.04, -2.4, 1.25)], [.02, .045, .035, .01], 5, res=8).glow())
    a.add(*[spike(p, e, .07, 4, res=3).col(bone) for p, e in (((1.7, -1.35, 2.62), (1.65, -1.15, 2.2)), ((1.55, -1.7, 2.3), (1.45, -1.45, 1.9)))])
    m.mirror('arm_l', 'arm_r')
    l = m.part('leg_l', (.45, .3, 2.0))
    for y0, knee, foot, r in ((.1, (1.4, -.7, 2.55), (1.75, -1.15, 0), 1), (.5, (1.35, 1.0, 2.35), (1.75, 1.6, 0), .85)):
        l.add(tube([(.4, y0, 2.0), ((.4 + knee[0]) / 2, (y0 + knee[1]) / 2, 2.45), knee], [.3 * r, .32 * r, .2 * r], 8, res=5).col(shell), spike(knee, (knee[0] + .25, knee[1] * 1.25, knee[2] + .6), .16 * r, 5).col(bone))
        l.add(tube([knee, (foot[0] + .1, foot[1], 1.3), (foot[0], foot[1], .12)], [.2 * r, .2 * r, .1 * r], 8, res=6).col(grad('#1f0a2e', '#8a1a6a')))
        l.add(*[spike((foot[0], foot[1], .2), (foot[0] + dx, foot[1] + dy, 0), .12 * r, 5, (0, 0, .14)).col(bone) for dx, dy in ((.0, -.55), (.4, -.2), (-.3, -.2))], sph(.06, .06, .3, 6, 5).at(foot[0] + .27 * r, foot[1], 1.3).glow())
    m.mirror('leg_l', 'leg_r'); return m

def crust(c, r, n, sz, seed, skip=lambda d: False, pts=11, bev=.03, col=None, thick=.55):
    """Rock plates spread over an ellipsoid with gaps, so whatever glows below shows as cracks."""
    out, q = [], random.Random(seed); c = Vector(c)
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; a = i * 2.39996 + seed; w = math.sqrt(1 - z * z); d = Vector((w * math.cos(a), w * math.sin(a), z))
        if skip(d): continue
        p = Vector((d.x * r[0], d.y * r[1], d.z * r[2])); k = sz * q.uniform(.85, 1.15); nrm = Vector((d.x / r[0], d.y / r[1], d.z / r[2])).normalized()
        out.append(rock(k, k * q.uniform(.85, 1.1), k * thick, seed * 31 + i, pts, bev if k > .5 else 0).rot(z=q.uniform(0, 360)).aim(nrm).at(*(c + p)).col(col or ROCK))
    return out

ROCK = updown('#5a4a52', '#1a1218', .1, .9)

@model
def boss_magma():
    m = Model('boss_magma', 5.5, glow='#ff5a12', glow2='#ffc23a', strength=1.8, strength2=2.0)
    b = m.part('body', (0, .2, 2.2))
    b.add(sph(1.42, 1.0, 1.05, 14, 10, .85).at(0, .3, 3.25).glow(), sph(.82, .66, .7, 12, 8).at(0, .2, 2.15).glow())
    b.add(*crust((0, .3, 3.25), (1.38, .95, 1.02), 30, .56, 3, lambda d: d.y < -.45 and abs(d.x) < .62 and -.75 < d.z < .55), *crust((0, .2, 2.12), (.8, .64, .68), 15, .4, 5, lambda d: d.z > .75))
    for i, a in enumerate(range(0, 360, 45)):   # broken ring around the furnace
        t = math.radians(a + 12); b.add(rock(.3, .22, .24, 60 + i, 11).at(math.cos(t) * .74, -.72 + abs(math.cos(t)) * .12, 3.05 + math.sin(t) * .68).col(ROCK))
    def cone(x, y, z, r, h, tx, ty):
        k = lathe([(r * 1.25, -h * .2), (r, h * .35), (r * .62, h), (r * .42, h * .98), (r * .4, h * .7)], 9, caps='oo').rough(.1, 3, x).flat().col(grad('#1a1218', '#5a3a3a'))
        g = lathe([(r * .5, h * .86), (0, h * .96)], 9, caps='oo').facing((0, 0, 1)).glow(); return [s.rot(x=tx, y=ty).at(x, y, z) for s in (k, g)]
    b.add(cone(0, .75, 4.0, .52, .95, -16, 0), cone(.8, .75, 3.85, .4, .75, -20, 20), cone(-.85, .7, 3.8, .36, .66, -20, -22))
    b.add(*[spike((x, 1.15, z), (x * 1.3, 1.75, z + .35), .2, 5).flat().col(grad('#2a1c22', '#7a5a5a')) for x, z in ((0, 3.3), (.55, 3.05), (-.55, 3.05), (0, 2.7))])
    c = m.part('core', (0, -.55, 3.05))
    c.add(ico(.56, 2).at(0, -.55, 3.05).glow(GLOW2), *[rock(.2, .2, .07, 90 + i, 9).aim(d).at(*(Vector((0, -.55, 3.05)) + Vector(d).normalized() * .55)).col('#3a1810') for i, d in enumerate(((.5, -.8, .5), (-.6, -.8, .1), (.35, -.85, -.55), (-.3, -.7, .75), (0, -1, 0)))])
    h = m.part('head', (0, -.45, 4.0))
    h.add(sph(.36, .36, .3, 10, 7).at(0, -.62, 4.12).col('#8a2408'), rock(.46, .42, .28, 71, 15, .04).at(0, -.6, 4.36).col(ROCK), rock(.4, .3, .19, 72, 13, .03).at(0, -.8, 3.86).col(ROCK), *both(rock(.17, .3, .3, 73, 11, .03).at(.38, -.6, 4.14).col(ROCK)))
    h.add(box(.62, .2, .13, .03).rot(x=14).at(0, -1.0, 4.27).col('#2a1c22'), *both(sph(.11, .07, .065, 8, 5).rot(y=-16).at(.17, -.98, 4.12).glow(GLOW2)))
    h.add(*both(tube([(.3, -.55, 4.45), (.85, -.5, 4.62), (1.02, -.8, 5.0), (.92, -1.1, 5.3)], [.2, .17, .11, 0], 7, 'ff', res=8).flat().col(grad('#2a1c22', '#6b4a42', '#ff9a3c'))))
    a = m.part('arm_l', (1.35, .2, 3.7))
    a.add(tube([(1.35, .2, 3.6), (2.05, .1, 2.9), (2.15, -.25, 1.9), (2.1, -.5, 1.0)], [.4, .36, .34, .42], 8, res=6).glow())
    a.add(rock(.74, .72, .55, 21, 17, .05).rot(y=20).at(1.68, .2, 3.95).col(ROCK), rock(.36, .36, .3, 22, 12).at(1.85, -.3, 3.3).col(ROCK), rock(.34, .4, .3, 23, 12).at(2.35, .2, 3.15).col(ROCK), rock(.36, .3, .28, 28, 12).at(1.75, .4, 3.05).col(ROCK))
    a.add(*crust((2.13, -.18, 2.1), (.38, .38, .62), 9, .37, 24), rock(.68, .7, .62, 25, 18, .05).at(2.08, -.6, .66).col(ROCK), rock(.36, .34, .3, 26, 12).at(1.52, -.85, .55).col(ROCK))
    a.add(*[rock(.21, .26, .27, 80 + i, 12).at(1.75 + i * .33, -1.18, .42).col(ROCK) for i in range(3)], *[rock(.2, .17, .15, 95 + i, 10).at(2.1 + math.cos(t) * .47, -.5 + math.sin(t) * .47, 1.2).col(ROCK) for i, t in enumerate(x * math.pi / 3.5 for x in range(7))])
    a.add(*[spike((x, y, z), (x + .4, y + .15, z + .75), .22, 5).flat().col(grad('#2a1c22', '#7a5a5a', '#ff9a3c')) for x, y, z in ((1.75, .3, 4.3), (2.15, .25, 4.0))])
    m.mirror('arm_l', 'arm_r')
    l = m.part('leg_l', (.6, .2, 1.9))
    l.add(tube([(.58, .2, 1.9), (.78, .0, 1.1), (.8, .15, .4)], [.4, .36, .36], 9, res=5).glow(), *crust((.72, .08, 1.4), (.4, .4, .5), 8, .38, 41), rock(.62, .74, .4, 42, 17, .05).at(.84, .0, .36).col(ROCK), rock(.34, .24, .32, 43, 12).at(.82, -.38, 1.1).col(ROCK))
    l.add(*[rock(.2, .24, .19, 44 + i, 11).at(.52 + i * .3, -.72, .19).col(ROCK) for i in range(3)])
    m.mirror('leg_l', 'leg_r'); return m

@model
def boss_frost():
    m = Model('boss_frost', 5.0, glow='#5ad8ff', glow2='#b06aff', strength=1.7, strength2=1.8)
    skin, ice = updown('#2a3f9a', '#8fb4ee', -.25, .6), grad('#5a7ae0', '#bfe6ff', '#ffffff')
    b = m.part('body', (0, .3, 1.7))
    b.add(tube([(0, .75, 1.0), (0, .35, 1.55), (0, -.1, 2.25), (0, -.05, 3.05), (0, -.4, 3.65)], [(.66, .64), (.9, .82), (1.0, .82), (.58, .56), (.44, .42)], 14, res=11).col(skin))
    for i, (y, z, r) in enumerate(((-.62, 1.35, .5), (-.83, 1.72, .56), (-.86, 2.12, .54), (-.7, 2.5, .46), (-.58, 2.85, .36), (-.72, 3.2, .3))):   # belly plates
        b.add(sph(r, .16, .23, 10, 6).rot(x=-22 + i * 12).at(0, y + .1, z).col('#cfe9ff'))
    b.add(crystal((0, -.8, 1.95), (0, -1.22, 2.35), .2, 6, .5, 3).glow(GLOW2))
    for i, (y, z, L) in enumerate(((.95, 1.75, .8), (.68, 2.35, 1.05), (.42, 2.85, .95), (.22, 3.3, .75))): b.add(crystal((0, y - .12, z - .1), (0, y + L * .75, z + L * .75), .19, 5, .5, i).col(ice))
    b.add(*both(crystal((.55, .4, 2.3), (1.0, .85, 3.05), .16, 5, .5, 7).col(ice), crystal((.5, .5, 1.8), (1.0, 1.05, 2.3), .14, 5, .5, 8).col(ice)))
    b.add(*both(*[crystal((.45, -.1 + i * .22, 2.5 + i * .1), (1.25 - i * .12, -.35 + i * .45, 2.75 + i * .28), .27 - i * .03, 6, .5, 60 + i).col(ice) for i in range(3)]))
    b.add(*both(tube([(.6, -.4, 2.35), (1.0, -.9, 1.85), (.72, -1.45, 1.75)], [.24, .18, .14], 8, res=6).col(skin), *[spike((.72 + x, -1.45, 1.75), (.62 + x * 1.8, -1.95, 1.4), .09, 5, (0, -.06, .12)).col(ice) for x in (-.13, 0, .13)]))
    h = m.part('head', (0, -.4, 3.65))
    h.add(tube([(0, -.3, 3.65), (0, -.65, 3.95), (0, -1.15, 3.85), (0, -1.75, 3.62)], [(.36, .34), (.5, .38), (.36, .24), (.2, .13)], 12, res=9).col(skin), sph(.33, .52, .1, 12, 6).rot(x=14).at(0, -1.05, 4.17).col('#cfe9ff'))
    h.add(*both(sph(.13, .16, .08, 8, 6).rot(z=20, y=24).at(.37, -1.0, 4.02).glow(), crystal((.27, -.45, 4.1), (.85, .45, 4.75), .19, 6, .55, 11).col(ice), crystal((.4, -.45, 3.85), (1.15, .2, 4.1), .14, 5, .55, 12).col(ice), crystal((.12, -.55, 4.2), (.3, .15, 5.05), .14, 5, .55, 13).col(ice)))
    h.add(crystal((0, -1.5, 3.78), (0, -1.8, 4.25), .1, 5, .5, 2).col(ice), *both(*[spike((x, y, z), (x * .95, y - .06, z - .3), .055, 4, res=3).col('#ffffff') for x, y, z in ((.27, -1.3, 3.62), (.23, -1.5, 3.56), (.16, -1.7, 3.52))]))
    grow(h, 1.3, (0, -.4, 3.65))
    j = m.part('jaw', (0, -.66, 3.585))
    j.add(tube([(0, -.55, 3.55), (0, -1.05, 3.36), (0, -1.6, 3.22)], [(.32, .16), (.28, .1), (.14, .06)], 10, res=6).col(skin), sph(.17, .45, .04, 8, 5).rot(x=16).at(0, -1.05, 3.47).glow(), *both(*[spike((x, y, z), (x, y - .04, z + .26), .05, 4, res=3).col('#ffffff') for x, y, z in ((.2, -1.25, 3.38), (.14, -1.52, 3.3))]), crystal((0, -1.35, 3.25), (0, -1.6, 2.85), .1, 5, .5, 4).col(ice))
    grow(j, 1.3, (0, -.4, 3.65))
    w = m.part('wing_l', (.6, .35, 2.95))
    w.add(tube([(.5, .3, 2.85), (1.35, .45, 3.85), (2.2, .2, 4.0)], [.2, .15, .1], 8, res=7).col(skin))
    fan = (((1.35, .45, 3.85), (1.9, .85, 5.0), .16), ((1.75, .38, 3.98), (3.15, .55, 4.75), .2), ((2.15, .22, 4.0), (3.9, .35, 3.75), .23), ((1.8, .35, 3.9), (3.55, .75, 2.75), .23), ((1.45, .42, 3.7), (2.75, .95, 2.0), .22), ((1.1, .42, 3.5), (1.85, 1.05, 1.75), .2))
    for i, (p, e, r) in enumerate(fan):
        w.add(crystal(p, e, r, 5, .55, 20 + i).col(grad('#4a62d0', '#a6dcff', '#ffffff', axis='x')))
    for (p, e, _), (p2, e2, _) in zip(fan[1:], fan[2:]):   # glowing membrane between the blades
        p, e, p2, e2 = map(Vector, (p, e, p2, e2))
        bm = bmesh.new(); mid = (p.lerp(e, .5) + p2.lerp(e2, .5)) / 2; bm.faces.new([bm.verts.new(x) for x in (p, p.lerp(e, .68), mid.lerp((p.lerp(e, .68) + p2.lerp(e2, .68)) / 2, .4), p2.lerp(e2, .68), p2)])
        w.add(S(bm).thick(.03).flat().glow(GLOW2))
    grow(w, 1.18)
    m.mirror('wing_l', 'wing_r')
    s = m.part('seg_1', (0, .7, 1.05))
    s.add(tube([(0, .55, 1.15), (.1, 1.0, .75), (.35, 1.65, .5), (.5, 2.2, .42)], [(.62, .6), (.62, .6), (.5, .46), (.38, .36)], 12, res=8).col(skin), *[crystal((x, y, z), (x * 1.1, y + .45, z + L), .15, 5, .5, 30 + i).col(ice) for i, (x, y, z, L) in enumerate(((.08, 1.0, 1.2, .75), (.25, 1.5, .85, .65), (.42, 2.0, .7, .5)))])
    s.add(tube([(0, .1, .62), (0, .5, .42), (.25, 1.1, .3)], [.5, .6, .4], 12, res=5).col(skin))
    s2 = m.part('seg_2', (.5, 2.15, .42))
    s2.add(tube([(.48, 2.1, .42), (.4, 2.75, .36), (-.15, 3.2, .3), (-.8, 3.15, .3)], [(.38, .36), (.3, .3), (.22, .22), (.13, .13)], 10, res=9).col(skin))
    s2.add(*[crystal((-.7, 3.15, .3), e, r, 5, .55, 40 + i).col(ice) for i, (e, r) in enumerate((((-1.9, 2.95, .55), .22), ((-1.45, 3.75, .5), .17), ((-1.4, 2.4, .4), .17), ((-1.3, 3.1, 1.15), .17)))], crystal((.42, 2.7, .5), (.4, 3.0, 1.1), .13, 5, .5, 50).col(ice), sph(.18, u=8, v=6).at(-.78, 3.14, .34).glow())
    return m

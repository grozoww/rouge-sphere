from lib import *

def eye_pair(x, y, z, r, tilt=0): return both(sph(r, r * .6, r, 8, 6).rot(z=tilt).at(x, y, z).glow())

@model
def enemy_grub():
    m = Model('enemy_grub', .6, glow='#ff4fae', strength=1.7)
    skin, plate = grad('#5a1466', '#a82a86'), grad('#ff3f9f', '#ff7ac4', '#ffc2e6')
    def seg(p, y, r, legs=True, horn=1.0):
        p.add(sph(r, r * .8, r * .92, 12, 8).at(0, y, r * .95).col(skin))
        p.add(sph(r * 1.1, r * .72, r * 1.02, 12, 8).cut(lambda q: q.z < r * .22).thick(-r * .12).rot(x=12).at(0, y + r * .05, r * .98).col(plate))
        p.add(spike((0, y + r * .1, r * 1.85), (0, y + r * .75, r * (1.95 + .55 * horn)), r * .26, 5, (0, -r * .1, r * .15)).col(grad('#ff7ac4', '#ffe6f4')))
        p.add(*both(sph(r * .16, r * .16, r * .16, 6, 5).at(r * .98, y, r * .98).glow()))
        p.add(*both(sph(r * .4, r * .58, r * .17, 8, 5).rot(y=33).at(r * .55, y + r * .06, r * 1.83).glow()))
        if legs: p.add(*both(spike((r * .6, y, r * .5), (r * 1.25, y - r * .1, 0), r * .2, 5, (r * .25, 0, r * .25)).col('#3a0f4a')))
    b = m.part('body', (0, .1, .25)); seg(b, -.12, .29)
    b.add(sph(.215, .2, .2, 12, 8).at(0, -.37, .23).col(grad('#e0408f', '#ff9ad2', '#ffd0ea')), *both(sph(.085, .055, .085, 8, 6).rot(z=20).at(.125, -.5, .31).col('#ffffff'), sph(.04, .025, .045, 6, 4).rot(z=20).at(.135, -.545, .315).col('#1a0620')))
    j = m.part('jaw', (0, -.45, .16))
    j.add(*both(spike((.1, -.46, .15), (.035, -.76, .12), .075, 6, (.13, -.02, 0), 5, .8).col(grad('#ffd9a0', '#6b1f7d', axis='y'))))
    seg(m.part('seg_1', (0, .1, .22)), .24, .235)
    s2 = m.part('seg_2', (0, .4, .18)); seg(s2, .54, .175, True, .6)
    s2.add(*both(spike((.05, .64, .16), (.12, .95, .3), .06, 5, (.03, .02, -.04)).col(grad('#6b1f7d', '#ffd9a0', axis='y'))))
    return m

@model
def enemy_spitter():
    m = Model('enemy_spitter', 1.4, glow='#b6ff2e', strength=1.7)
    skin, dark = updown('#0f6b62', '#7fd9a8', -.25), '#0b3440'
    b = m.part('body', (0, .1, .75))
    b.add(tube([(0, .42, .80), (0, .2, .86), (0, -.08, .86), (0, -.3, .98)], [(.17, .16), (.29, .25), (.27, .24), (.15, .15)], 12, res=7).col(skin))
    b.add(*[spike((0, y, z), (0, y + .12, z + .2 * k), .06, 5).col('#ffb347') for y, z, k in ((-.22, 1.08, .8), (-.06, 1.08, 1))])
    b.add(*both(spike((.2, -.2, .82), (.24, -.47, .62), .06, 5, (.1, -.02, -.1)).col(dark)))
    s = m.part('sac', (0, .22, .98))
    sc, sr = Vector((0, .38, 1.1)), Vector((.29, .33, .28))
    s.add(sph(*sr, 12, 9).rough(.03, 5, 2).at(*sc).col(grad('#1c7a3a', '#a8e02a', '#e8ff6a')))
    for i in range(10):
        z = .95 - i / 9 * 1.25; a = i * 2.39996; q = math.sqrt(max(0, 1 - z * z)); k = (.085, .06, .07, .1)[i % 4]
        s.add(sph(k, k, k * .8, 7, 5).at(sc.x + q * math.cos(a) * sr.x * .95, sc.y + q * math.sin(a) * sr.y * .95, sc.z + z * sr.z * .95).glow())
    for t in (-48, 48):   # straps
        s.add(tube([sc + Vector((math.sin(math.radians(t)) * math.sin(e) * sr.x * 1.06, math.cos(e) * sr.y * 1.06, math.cos(math.radians(t)) * math.sin(e) * sr.z * 1.06)) for e in (math.radians(x) for x in range(-15, 196, 30))], [(.035, .02)] * 8, 5, up=(math.sin(math.radians(t)), 0, 1)).col(dark))
    h = m.part('head', (0, -.28, 1.0))
    h.add(tube([(0, -.24, .98), (0, -.42, 1.12), (0, -.62, 1.12), (0, -.84, 1.03), (0, -.93, .99)], [(.12, .12), (.2, .18), (.17, .14), (.09, .08), (.125, .11)], 10, 'ro', res=9).col(skin))
    h.add(lathe([(.125, 0), (.15, .02), (.13, .05), (.09, .03), (.07, -.05), (0, -.09)], 10, caps='oo').rot(x=112).at(0, -.93, .99).col('#ffb347'), sph(.085, .085, .03, 8, 5).rot(x=112).at(0, -.925, .988).glow())
    h.add(*eye_pair(.165, -.53, 1.19, .062, 40), *both(spike((.1, -.36, 1.24), (.2, -.12, 1.42), .055, 5, (.02, 0, .05)).col('#ffb347')))
    l = m.part('leg_l', (.2, .1, .8))
    l.add(tube([(.2, .1, .8), (.32, -.12, .52), (.31, .14, .27), (.32, .02, .06)], [.14, .1, .06, .05], 8, res=9).col(grad(dark, '#0f6b62', '#1c8f7c')))
    l.add(*[spike((.32, .03, .05), (.32 + x, y, 0.01), .06, 5, (0, 0, .05), 4).col(grad('#ffb347', dark)) for x, y in ((-.1, -.2), (.04, -.25), (.16, -.13), (.02, .2))])
    m.mirror('leg_l', 'leg_r'); return m

@model
def enemy_hopper():
    m = Model('enemy_hopper', 1.1, glow='#ffe23a', strength=1.8)
    skin, dark = updown('#e0481c', '#ffc27a', -.2), '#5a1210'
    b = m.part('body', (0, .1, .45))
    b.add(tube([(0, .52, .34), (0, .3, .46), (0, .0, .54), (0, -.27, .55), (0, -.5, .49)], [(.05, .05), (.2, .17), (.26, .22), (.27, .19), (.15, .1)], 12, res=9).col(skin))
    b.add(*both(sph(.115, .115, .125, 10, 7).at(.19, -.3, .72).col(skin), sph(.085, .06, .09, 8, 6).rot(z=28).at(.215, -.375, .745).glow()))
    b.add(*[spike((x, -.55 + abs(x) * .6, .47), (x * 1.05, -.6 + abs(x) * .6, .36), .03, 4, res=3).col('#fff0d0') for x in (-.13, -.045, .045, .13)], *both(tube([(.1, -.2, .765), (.15, .1, .72), (.1, .36, .58)], [.012, .03, .012], 4, res=5).glow()))
    for i, (y, z) in enumerate(((-.05, .75), (.13, .72), (.3, .62))): b.add(spike((0, y, z - .04), (0, y + .16, z + .13 - i * .03), .06, 5, flat=2).col(grad(dark, '#ffc27a')))
    l = m.part('leg_l', (.2, .24, .42))
    l.add(tube([(.18, .24, .42), (.36, .02, .74), (.46, -.1, .98)], [.13, .185, .1], 8, res=6).col(updown('#e0481c', '#8a1f14', 0)))
    l.add(tube([(.47, .0, .9), (.5, .22, .6), (.5, .48, .2)], [.07, .075, .05], 8, res=5).col(dark), spike((.47, -.12, .98), (.52, -.26, 1.2), .09, 5).col('#ffc27a'))
    l.add(tube([(.5, .48, .17), (.5, .2, .05), (.51, -.1, .035)], [(.055, .05), (.08, .045), (.13, .03)], 8, res=5).col('#e0481c'))
    l.add(*[spike((.51 + x * .5, -.08, .03), (.51 + x, -.32, .01), .045, 5, (0, 0, .03), 3).col('#ffc27a') for x in (-.11, .0, .11)])
    m.mirror('leg_l', 'leg_r')
    a = m.part('arm_l', (.2, -.24, .45))
    a.add(tube([(.19, -.24, .46), (.33, -.3, .3), (.28, -.42, .06)], [.07, .05, .04], 7, res=5).col(grad(dark, '#e0481c')), *[spike((.28, -.42, .04), (.28 + x, -.56, .01), .035, 4, res=3).col('#ffc27a') for x in (-.07, .07)])
    m.mirror('arm_l', 'arm_r'); return m

@model
def enemy_brute():
    m = Model('enemy_brute', 2.6, glow='#ff5a2a', strength=1.9)
    skin, stone = grad('#1c1a4f', '#3b3aa0', '#5a5fd0'), grad('#23213f', '#5d5b86', '#8d8bb5')
    b = m.part('body', (0, .05, 1.05))
    b.add(fuse([sph(.5, .4, .36, 14, 10).at(0, .05, 1.0).col(skin), sph(.85, .58, .55, 16, 12, .9).at(0, .08, 1.62).col(skin), sph(.55, .42, .4, 12, 8).at(0, .3, 1.95).col(skin)], .09, 280).col(skin))
    for i, (x, y, z, r, rx, ry) in enumerate(((0, .52, 2.12, .42, 30, 0), (.42, .4, 2.08, .36, 24, 30), (-.42, .4, 2.08, .36, 24, -30), (0, .66, 1.62, .4, 80, 0))):
        b.add(rock(r, r * .85, .17, 11 + i, 14).rot(x=-rx, y=ry).at(x, y, z).col(stone))
    b.add(*[spike((x, y, z), (x * 1.4, y + .3, z + .36), .13, 5, (0, -.03, .06)).col(grad('#5d5b86', '#ffd9a0')) for x, y, z in ((0, .55, 2.2), (.4, .45, 2.14), (-.4, .45, 2.14))])
    b.add(*both(tube([(.6, .5, 2.02), (.66, .1, 2.12), (.5, -.34, 1.98)], [.02, .05, .02], 4, res=5).glow(), tube([(.12, -.44, 1.42), (.3, -.45, 1.3), (.5, -.36, 1.34)], [.02, .05, .02], 4, res=4).glow()))
    h = m.part('head', (0, -.4, 1.85))
    h.add(sph(.27, .28, .25, 10, 7, .85).at(0, -.56, 1.86).col(skin), box(.46, .16, .12, .04).rot(x=20).at(0, -.76, 1.95).col(stone))
    h.add(*eye_pair(.115, -.805, 1.855, .06, 12), box(.4, .22, .16, .05, (.85, .9)).at(0, -.72, 1.68).col(stone))
    h.add(*both(spike((.15, -.8, 1.72), (.2, -.9, 1.98), .055, 5, (.04, -.04, 0)).col('#ffe9c4'), spike((.2, -.55, 2.0), (.5, -.72, 2.2), .1, 6, (.12, .06, .02), 5).col(grad('#5d5b86', '#ffd9a0'))))
    a = m.part('arm_l', (.72, .05, 1.88))
    a.add(tube([(.72, .05, 1.85), (1.05, 0, 1.45), (1.08, -.18, .95), (1.05, -.3, .55)], [.36, .26, .27, .32], 8, res=6).col(grad('#5a5fd0', '#3b3aa0', '#1c1a4f')))
    a.add(rock(.44, .46, .3, 3, 14).rot(y=24).at(.86, .04, 2.08).col(stone), rock(.33, .33, .32, 5, 13).at(1.08, -.24, .74).col(stone))
    a.add(spike((.95, .1, 2.28), (1.2, .22, 2.62), .13, 5).col(grad('#5d5b86', '#ffd9a0')))
    a.add(sph(.36, .37, .31, 8, 6, .7).at(1.04, -.36, .36).col(grad('#1c1a4f', '#3b3aa0')), *[box(.15, .14, .22, .03, (.8, .8)).at(.83 + i * .16, -.7, .31).col('#5d5b86') for i in range(3)])
    a.add(torus(.355, .05, 10, 4).at(1.06, -.27, .58).glow())
    m.mirror('arm_l', 'arm_r')
    l = m.part('leg_l', (.32, .08, .9))
    l.add(tube([(.32, .08, .92), (.42, -.02, .5), (.42, .06, .2)], [.28, .24, .22], 8, res=4).col(skin), box(.5, .62, .24, .07, (.85, .8)).at(.43, -.04, .12).col(stone), rock(.2, .13, .2, 8, 12).at(.43, -.25, .55).col(stone))
    m.mirror('leg_l', 'leg_r'); return m

@model
def enemy_dasher():
    m = Model('enemy_dasher', 1.2, glow='#ff2f7a', strength=1.9)
    skin = updown('#fff0e2', '#7a1238', -.1, .55)
    b = m.part('body', (0, .05, .68))
    b.add(tube([(0, .72, .74), (0, .45, .74), (0, .12, .7), (0, -.25, .72), (0, -.5, .78)], [(.05, .06), (.17, .17), (.16, .18), (.23, .25), (.13, .14)], 10, res=9).col(skin))
    b.add(tube([(0, .66, .75), (0, .95, .82), (0, 1.2, 1.02)], [.08, .055, 0], 6, 'rf', res=5).col(grad('#fff0e2', '#ff3f6a', axis='y')))
    for y, z, k in ((-.34, .9, 1.0), (-.08, .86, .95), (.18, .82, .75), (.42, .82, .55)): b.add(spike((0, y - .06, z), (0, y + .3 * k, z + .36 * k), .13 * k, 4, (0, .05, .02), 4, .3).col(grad('#e0184a', '#ff7a6a')))
    b.add(*both(tube([(.215, -.34, .78), (.2, -.05, .74), (.17, .3, .77), (.09, .62, .77)], [.02, .05, .048, .015], 5, res=6).glow()))
    h = m.part('head', (0, -.46, .82))
    h.add(tube([(0, -.42, .82), (0, -.6, .88), (0, -.78, .84), (0, -1.02, .74)], [(.12, .12), (.17, .14), (.13, .1), (.04, .03)], 10, res=7).col(skin))
    h.add(spike((0, -.66, .95), (0, -1.55, .86), .1, 4, (0, .02, .1), 5, 1.3).col(grad('#ffe9d8', '#ff5a5a', '#e0184a', axis='y')))
    h.add(*both(spike((.1, -.6, .92), (.42, -.05, 1.12), .085, 4, (.1, .02, .0), 5, .5).col(grad('#ffe0c8', '#a3123f', axis='y', lo=-.7, hi=0)), sph(.05, .085, .03, 8, 5).rot(z=24, y=20).at(.125, -.72, .905).glow()))
    def leg(n, x, y, knee, foot):
        l = m.part(n, (x, y, .68)); S_ = lambda p: (p[0], p[1], p[2])
        l.add(tube([(x, y, .7), S_(knee), S_(foot)], [.115, .06, .035], 7, 'rf', res=6).col(grad('#ff2f5a', '#d8c8cc', '#fff0e2')))
        l.add(spike((foot[0], foot[1] + .04, .05), (foot[0], foot[1] - .22, .005), .055, 5, (0, 0, .04), 3).col('#ffe0c8'), spike((knee[0], knee[1], knee[2]), (knee[0] + .05, knee[1] + .22, knee[2] + .14), .05, 4, res=3).col('#ff5a5a'))
    leg('leg_fl', .17, -.3, (.33, -.24, .42), (.36, -.44, .05)); leg('leg_bl', .14, .42, (.32, .28, .46), (.36, .56, .05))
    m.mirror('leg_fl', 'leg_fr'); m.mirror('leg_bl', 'leg_br')
    m.parts = {k: m.parts[k] for k in ('body', 'head', 'leg_fl', 'leg_fr', 'leg_bl', 'leg_br')}; return m

@model
def enemy_bomber():
    m = Model('enemy_bomber', 1.2, glow='#ff7a1a', strength=1.7)
    dark = grad('#2b1216', '#5e2620')
    b = m.part('body', (0, 0, .58)); c = (0, 0, .62)
    b.add(comb(.42, .42, .39, 2, .03, .035, None, lambda p: '#6e2a20' if p.z > 0 else '#431620').at(*c))   # plates over a burning core
    b.add(*both(sph(.1, .06, .115, 9, 6).rot(z=22, x=-8).at(.15, -.42, .7).col('#fff3d6'), sph(.036, .03, .05, 6, 5).at(.145, -.47, .7).col('#160709')))
    b.add(box(.3, .06, .07, .02).rot(x=-10).at(0, -.43, .52).col('#160709'), *[spike((x, -.45, .55), (x, -.47, .49), .025, 4, res=3).col('#fff3d6') for x in (-.09, -.03, .03, .09)])
    b.add(*both(spike((.3, .16, .85), (.46, .28, 1.02), .07, 5).col('#5e2620'), spike((.36, -.1, .84), (.54, -.12, .98), .06, 5).col('#5e2620')))
    f = m.part('fuse', (0, .04, .98))
    f.add(lathe([(.15, .97), (.17, 1.0), (.15, 1.07), (.09, 1.09)], 10).at(0, .03).col('#2b1216'), tube([(0, .03, 1.06), (.02, .05, 1.2), (.09, .1, 1.3)], [.035, .03, .028], 6, res=5).col('#c9a27a'))
    f.add(ico(.075, 1).at(.1, .11, 1.34).glow())
    l = m.part('leg_l', (.18, 0, .32))
    l.add(tube([(.17, 0, .34), (.24, -.03, .18), (.23, .02, .06)], [.1, .07, .065], 8, res=5).col('#5e2620'), box(.2, .33, .1, .03, (.8, .75)).at(.235, -.05, .05).col('#2b1216'))
    m.mirror('leg_l', 'leg_r'); return m

@model
def enemy_shielder():
    m = Model('enemy_shielder', 1.8, glow='#35d6ff', strength=1.6)
    arm, dark = grad('#123a6b', '#2f7fd0', '#79c0f5'), '#141f3d'
    b = m.part('body', (0, .1, .8))
    b.add(sph(.42, .4, .48, 12, 9, .85).at(0, .14, .98).col(dark))
    b.add(sph(.5, .52, .55, 14, 10).cut(lambda p: p.y < .02 or p.z < -.4).thick(-.05).rot(x=-6).at(0, .12, 1.0).col(arm))                  # beetle back
    b.add(tube([(0, .2, 1.55), (0, .5, 1.4), (0, .67, 1.05), (0, .6, .7)], [.02, .03, .03, .015], 5, res=7).glow())
    b.add(*both(sph(.23, .25, .2, 10, 7).at(.44, .05, 1.3).col(arm), spike((.5, .1, 1.42), (.72, .22, 1.72), .1, 5).col(grad('#2f7fd0', '#e6f6ff'))))
    b.add(*both(tube([(.46, 0, 1.2), (.52, -.22, .98), (.3, -.5, 1.0)], [.12, .1, .1], 8, res=6).col(dark)))
    h = m.part('head', (0, -.08, 1.4))
    h.add(sph(.2, .22, .2, 10, 8, .85).at(0, -.12, 1.52).col(arm), box(.3, .06, .055, .015).at(0, -.325, 1.53).glow())
    h.add(spike((0, -.2, 1.66), (0, -.48, 1.98), .1, 6, (0, -.1, .0), 5).col(grad('#2f7fd0', '#e6f6ff')), *both(spike((.12, -.1, 1.66), (.27, .1, 1.86), .06, 5).col('#79c0f5')))
    s = m.part('shield', (0, -.45, .98))
    bend = lambda p: (p.x, p.y + .42 * p.x * p.x + .06 * (p.z - .98) ** 2, p.z)
    out = [(-.36, 1.78), (0, 1.9), (.36, 1.78), (.62, 1.55), (.66, 1.0), (.52, .5), (0, .1), (-.52, .5), (-.66, 1.0), (-.62, 1.55)]
    def panel(k, t, y, zc=1.02):
        q = [(x * k, zc + (z - zc) * k) for x, z in out]; bm = slab(q, t).bm; bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        for i in range(-2, 3): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(i * .22 * k, 0, 0), plane_no=(1, 0, 0))
        return S(bm).at(0, y, 0).warp(bend).at(0, -.62, 0)
    s.add(panel(1, .09, 0).flat().col(grad('#1d4f8c', '#5fb0ee')), panel(.86, .06, -.045).flat().glow(), panel(.74, .06, -.075).flat().col(grad('#143a70', '#2f7fd0')))
    s.add(slab([(0, 1.42), (.2, 1.05), (0, .6), (-.2, 1.05)], .1, .02).at(0, -.73, 0).glow(), *both(spike((.6, -.5, 1.5), (.86, -.52, 1.72), .08, 5).col('#e6f6ff'), spike((.6, -.5, .75), (.82, -.5, .6), .07, 5).col('#e6f6ff')))
    l = m.part('leg_l', (.22, .12, .7))
    l.add(tube([(.22, .12, .72), (.31, .02, .42), (.3, .12, .16)], [.17, .13, .12], 8, res=5).col(dark), box(.3, .44, .2, .05, (.8, .75)).at(.31, .04, .1).col(arm), sph(.13, .09, .15, 8, 6).at(.32, -.1, .46).col(arm))
    m.mirror('leg_l', 'leg_r'); return m

@model
def enemy_burrower():
    m = Model('enemy_burrower', 1.8, glow='#ff4a2e', strength=1.8)
    skin, plate = grad('#5a1420', '#a8323a'), grad('#8a5210', '#f0b030')
    def ring(z, y, r, t=0): return lathe([(r * .82, -.13), (r, -.08), (r * 1.06, .02), (r * .98, .1), (r * .8, .13)], 12, 0).rot(x=t).at(0, y, z)
    s = m.part('seg_1', (0, .05, 0))
    s.add(lathe([(.62, -.02), (.6, .06), (.42, .12), (.38, .0)], 12).rough(.08, 5).flat().col(grad('#4a3a30', '#8a6f55')))
    s.add(lathe([(.36, -.05), (.37, .75)], 12).at(0, .05).col(skin), ring(.24, .05, .44).col(plate), ring(.52, .06, .43).col(plate))
    s.add(*[spike((math.cos(a) * .4, .05 + math.sin(a) * .4, .3), (math.cos(a) * .72, .05 + math.sin(a) * .72, .46), .08, 4, res=3).col('#ffe3a8') for a in (math.radians(x) for x in (0, 60, 120, 180, 240, 300))])
    b = m.part('body', (0, .06, .7))
    b.add(tube([(0, .07, .62), (0, .12, .95), (0, .02, 1.25), (0, -.2, 1.45)], [.35, .36, .38, .4], 12, 'ro', res=6).col(skin))
    b.add(ring(.8, .1, .43, 4).col(plate), ring(1.07, .1, .44, -12).col(plate), ring(1.31, -.02, .46, -32).col(plate))
    d = Vector((0, -.74, .67)).normalized(); c = Vector((0, -.2, 1.45))
    b.add(lathe([(.4, 0), (.43, .05), (.36, .09), (.3, .02), (.24, -.12)], 12, caps='oo').aim(d).at(*c).col('#c23a2a'), sph(.3, .3, .08, 12, 6).aim(d).at(*(c - d * .06)).glow())
    q = d.to_track_quat('Z', 'Y')
    for i in range(9):
        a = 2 * math.pi * i / 9; r = q @ Vector((math.cos(a), math.sin(a), 0)); b.add(spike(c + r * .36 + d * .04, c + r * .2 + d * .2, .05, 4, res=3).col('#fff0d0'))
    b.add(*[spike((0, y, z), (0, y + .32, z + .22), .1, 5, (0, 0, .05)).col('#ffe3a8') for y, z in ((.5, .85), (.5, 1.15), (.32, 1.45))])
    j = m.part('jaw_l', (.36, -.2, 1.5))
    j.add(tube([(.34, -.1, 1.42), (.78, -.34, 1.5), (.82, -.8, 1.62), (.36, -1.2, 1.72)], [(.19, .14), (.18, .13), (.13, .1), (0, 0)], 7, 'rf', res=8).col(grad('#ffe9b8', '#e0982a', '#6a3a10', axis='y')))
    j.add(*[spike(p, e, .055, 4, res=3).col('#fff0d0') for p, e in (((.75, -.55, 1.56), (.5, -.64, 1.6)), ((.72, -.84, 1.64), (.46, -.86, 1.66)))])
    m.mirror('jaw_l', 'jaw_r'); return m

@model
def enemy_broodmother():
    m = Model('enemy_broodmother', 2.2, glow='#ff5ad0', strength=1.6)
    skin, dark = updown('#4a1a78', '#b06ae0', -.4), '#1e0c38'
    b = m.part('body', (0, 0, 1.15))
    b.add(tube([(0, .42, 1.2), (0, .1, 1.2), (0, -.2, 1.36), (0, -.36, 1.62)], [(.24, .22), (.4, .33), (.36, .32), (.2, .2)], 9, res=6).col(skin))
    b.add(*both(tube([(.24, -.4, 1.4), (.4, -.7, 1.2), (.2, -.95, 1.32)], [.08, .06, 0], 5, 'ff', res=5).col(grad('#ffd0f0', dark, axis='y'))), *[sph(.1 - i * .012, .05, .07, 8, 5).at(0, -.36 + i * .06, 1.28 - i * .1).glow() for i in range(2)])
    s = m.part('sac', (0, .38, 1.25))
    r = random.Random(4)
    s.add(sph(.58, .66, .54, 12, 8).at(0, .92, 1.36).col(updown('#6b2aa0', '#2c1050', -.2)))
    for i in range(10):
        z = 1 - (i + .5) / 10 * 1.25; a = i * 2.39996; q = math.sqrt(max(0, 1 - z * z)); k = r.uniform(.17, .25)
        s.add(sph(k, k, k * 1.1, 7, 5).at(q * math.cos(a) * .5, .92 + q * math.sin(a) * .58, 1.36 + z * .46).glow())
    s.add(*both(tube([(.1, .35, 1.3), (.5, .55, 1.62), (.55, 1.05, 1.7), (.25, 1.5, 1.5)], [.07, .06, .05, .02], 5, res=6).col(dark)))
    h = m.part('head', (0, -.36, 1.65))
    h.add(sph(.25, .3, .22, 12, 8).rot(x=-12).at(0, -.52, 1.78).col(skin))
    h.add(*both(sph(.075, .05, .085, 8, 6).rot(z=30).at(.14, -.74, 1.84).glow(), sph(.045, .035, .045, 5, 4).at(.075, -.8, 1.74).glow(), sph(.04, .035, .04, 5, 4).at(.2, -.66, 1.74).glow()))
    h.add(*both(spike((.1, -.75, 1.66), (.03, -.98, 1.46), .06, 5, (.09, -.05, 0), 5).col('#ffd0f0')))
    h.add(*[spike((x * .5, -.42, 1.92), (x * 1.5, -.1, 2.28 - abs(x) * .5), .085, 5, (x * .2, 0, .06), 4).col(grad('#4a1a78', '#ffd0f0')) for x in (-.36, -.17, .17, .36)])
    l = m.part('leg_l', (.3, 0, 1.15))
    for y0, k, f, h_ in ((-.2, (.82, -.62, 1.75), (1.12, -.98, 0), 0), (.02, (1.0, -.08, 1.9), (1.45, -.12, 0), 0), (.2, (.84, .5, 1.8), (1.2, .85, 0), 0)):
        l.add(tube([(.28, y0, 1.2), ((.28 + k[0]) * .55, (y0 + k[1]) * .5, 1.62), k], [.13, .1, .085], 6, 'fr', res=4).col(grad(dark, '#6b2aa0')))
        l.add(tube([k, ((k[0] + f[0]) / 2 + .1, (k[1] + f[1]) / 2, k[2] * .55), (f[0], f[1], 0)], [.09, .065, 0], 5, 'ff', res=4).col(grad('#ffd0f0', dark, '#4a1a78')), spike(k, (k[0] + .1, k[1] * 1.12, k[2] + .24), .07, 5, res=3).col('#ffd0f0'))
    m.mirror('leg_l', 'leg_r'); return m

@model
def enemy_floater():
    m = Model('enemy_floater', None, glow='#4affe0', strength=1.7, ground=False)
    skin = grad('#d04ae0', '#5a2fc8', '#7a6aff')
    b = m.part('body', (0, 0, 1.35))
    n = 20; prof = [(0, 1.9), (.24, 1.87), (.43, 1.76), (.55, 1.58), (.6, 1.4), (.63, 1.27)]
    bell = lathe(prof[::-1], n, .5, 'oo').warp(lambda p: (p.x * (1 + .14 * math.cos(math.atan2(p.y, p.x) * 10) * ss(1.6, 1.27, p.z)), p.y * (1 + .14 * math.cos(math.atan2(p.y, p.x) * 10) * ss(1.6, 1.27, p.z)), p.z - .09 * math.cos(math.atan2(p.y, p.x) * 10) * ss(1.5, 1.27, p.z)))
    b.add(bell.thick(-.05).col(skin), sph(.5, .5, .16, 14, 6).at(0, 0, 1.33).col('#2a1466'))
    for i in range(1, 8):
        a = math.radians(-90 + 45 * i); c, s_ = math.cos(a), math.sin(a)
        b.add(tube([(c * r, s_ * r, z) for r, z in ((.13, 1.9), (.34, 1.835), (.5, 1.69), (.58, 1.52))], [.02, .035, .03, .015], 5, res=5).glow())
    b.add(*[sph(.05, u=5, v=4).at(math.cos(a) * .66, math.sin(a) * .66, 1.21).glow() for a in (2 * math.pi * i / 10 for i in range(10))])
    e = m.part('eye', (0, -.36, 1.52)); d = Vector((0, -1, .3)).normalized()
    e.add(sph(.27, u=12, v=9).at(0, -.42, 1.52).col('#f2eaff'), torus(.255, .055, 16, 6).aim(d).at(*(Vector((0, -.42, 1.52)) + d * .06)).col('#2a1466'))
    e.add(sph(.155, .155, .05, 12, 5).aim(d).at(*(Vector((0, -.42, 1.52)) + d * .245)).glow(), sph(.075, .05, .03, 8, 5).aim(d).at(*(Vector((0, -.42, 1.52)) + d * .285)).col('#12062e'))
    for i, a in enumerate((90, 210, 330)):
        a = math.radians(a); c, s_ = math.cos(a), math.sin(a); t = m.part(f'tentacle_{i + 1}', (c * .26, s_ * .26, 1.26))
        p = [(.26, 1.28), (.36, 1.08), (.24, .86), (.36, .66), (.3, .5)]
        t.add(tube([(c * r, s_ * r, z) for r, z in p], [.12, .11, .09, .07, .03], 7, 'rf', res=9).col(grad('#c39bff', '#7a2fd0', '#2a1466')), sph(.075, u=7, v=5).at(c * .3, s_ * .3, .56).glow())
    return m

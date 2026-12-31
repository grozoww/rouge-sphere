from lib import *

SUIT, SUIT2, TRIM, DARK, SKIN, SKIN2 = '#f4f1e6', '#c9c6cf', '#ff7a1f', '#2a2742', '#7bf07a', '#2fae72'

@model
def player():
    m = Model('player', 1.8, glow='#35f0ff', strength=1.7, ground=True)
    white = grad(SUIT2, SUIT, SUIT)

    b = m.part('body', (0, 0, 0.56))
    b.add(lathe([(.17, .15, .46), (.27, .22, .52), (.30, .245, .64), (.27, .225, .72), (.32, .26, .86), (.31, .25, 1.0), (.2, .18, 1.09)], 14, .5).col(white))
    b.add(lathe([(.285, .235, .66), (.315, .265, .675), (.315, .265, .735), (.285, .235, .75)], 14, .5).col(DARK))              # belt
    b.add(box(.13, .06, .1, .02).at(0, -.27, .705).col(TRIM), *both(box(.1, .09, .13, .025).rot(z=35).at(.22, -.2, .68).col(TRIM)))
    b.add(box(.27, .1, .17, .03, (.85, .8)).at(0, -.235, .9).col(DARK))                                                        # chest unit
    b.add(box(.17, .03, .045, .01).at(0, -.285, .935).glow(), *[box(.035, .03, .035, .008).at(x, -.29, .87).col(c) for x, c in ((-.07, '#ff4a4a'), (0, '#ffd23c'), (.07, '#5fe07a'))])
    b.add(torus(.215, .06, 16, 6).size(1.05, .98, 1).at(0, 0, 1.07).col(TRIM))

    h = m.part('head', (0, 0, 1.09))
    c = Vector((0, 0, 1.40))
    head = sph(.235, .22, .2, 14, 10).warp(lambda p: (p.x * (1 + .55 * max(0, p.z + .02)), p.y * (1 + .3 * max(0, p.z)), p.z * (1 if p.z > 0 else 1.15))).at(0, .0, 1.375)
    h.add(head.col(grad(SKIN2, SKIN, SKIN, '#b7ff9d')))
    h.add(tube([(0, 0, 1.08), (0, 0, 1.24)], [.1, .09], 8, 'ff').col(SKIN2))
    eye = sph(.1, .055, .12, 12, 7).rot(y=-14).rot(x=-12, z=26).at(.115, -.19, 1.405).col('#0b0a1c')
    shine = sph(.026, .012, .032, 8, 5).at(.115 + .018, -.247, 1.452).col('#ffffff'); shine2 = sph(.014, .01, .016, 6, 4).at(.155, -.232, 1.37).col('#ffffff')
    h.add(*both(eye), *[s.copy().at(x) for x in (0, -.23) for s in (shine, shine2.copy().at(-.075))])
    h.add(tube([(-.05, -.236, 1.272), (0, -.243, 1.255), (.05, -.236, 1.272)], [.006, .011, .006], 5).col('#164a38'))
    h.add(*both(tube([(.07, 0, 1.53), (.1, -.01, 1.62), (.14, -.03, 1.655)], [.018, .014, .014], 5).col(SKIN2), sph(.035, u=8, v=6).at(.145, -.035, 1.665).col('#ffe45c')))
    dome = sph(.375, .36, .36, 16, 11)
    h.add(dome.at(*c).glow(GLASS))
    # hard rear shell and rim: the front and the top stay clear
    shell = sph(.39, .375, .375, 16, 10).slice((0, .06, -.03), (0, -1, 1.25), False).thick(-.03).at(*c)
    h.add(shell.col(grad(SUIT2, SUIT)))
    h.add(lathe([(.22, 1.07), (.30, 1.10), (.315, 1.15), (.29, 1.18), (.24, 1.18)], 18).col(grad(TRIM, TRIM)))
    h.add(*both(lathe([(.0, 0), (.1, 0), (.115, .03), (.1, .075), (.05, .085), (0, .085)], 10).rot(y=90).at(.335, .04, 1.40).col(lambda p, n: C(TRIM) if (p.y - .04) ** 2 + (p.z - 1.4) ** 2 > .004 else C(DARK))))
    # cartoon highlight: two clean strokes that follow the glass
    def stroke(a0, a1, e0, e1, w, n=7):
        pts = []
        for i in range(n):
            t = i / (n - 1); az, el = math.radians(a0 + (a1 - a0) * t), math.radians(e0 + (e1 - e0) * t)
            pts.append(c + Vector((math.sin(az) * math.cos(el) * .378, -math.cos(az) * math.cos(el) * .363, math.sin(el) * .363)))
        return tube(pts, [(w * math.sin(math.pi * (i + .6) / (n + .2)), .004) for i in range(n)], 4, 'ff', up=(0, -.6, .8)).col('#ffffff')
    h.add(stroke(-40, -8, 34, 56, .034), stroke(-47, -44, 20, 27, .022, 4), stroke(-150, -115, 62, 44, .03, 5))

    a = m.part('arm_l', (.33, .01, .99))
    a.add(sph(.15, .15, .135, 10, 6).at(.35, .01, 1.0).col(white))
    a.add(sph(.162, .162, .14, 12, 8).cut(lambda p: p.z < .03).thick(.012).rot(y=14).at(.355, .01, 1.0).col(TRIM))
    a.add(tube([(.36, .01, .97), (.40, -.10, .86), (.30, -.27, .89), (.17, -.38, .97)], [.105, .1, .092, .085], 9, res=6).col(white))
    a.add(tube([(.235, -.325, .928), (.175, -.375, .965)], [.108, .1], 10, 'ff').bevel(.012).smooth().col(TRIM))
    a.add(sph(.1, .105, .095, 8, 6).at(.095, -.43, 1.0).col(DARK), tube([(.09, -.38, 1.07), (.035, -.43, 1.09)], .034, 6).col(DARK))
    m.mirror('arm_l', 'arm_r')

    l = m.part('leg_l', (.15, 0, .56))
    l.add(tube([(.145, 0, .58), (.165, -.02, .38), (.17, .01, .2)], [.145, .125, .12], 10, res=4).col(grad(SUIT, SUIT, SUIT2)))
    l.add(box(.15, .07, .14, .03).rot(x=-6).at(.17, -.13, .37).col(TRIM))
    boot = ext([(-.15, .04), (.2, .04), (.235, .09), (.2, .17), (.07, .22), (.06, .27), (-.14, .27), (-.17, .15)], .25, .035).at(.175, .0, 0).col(grad(DARK, '#3d3960'))
    l.add(boot, ext([(-.18, 0), (.225, 0), (.25, .03), (.24, .065), (-.18, .065)], .27, .012).at(.175).col('#15132a'), lathe([(.14, .235), (.155, .25), (.155, .295), (.13, .31)], 10).at(.172, .01).col(TRIM))
    m.mirror('leg_l', 'leg_r')

    k = m.part('pack', (0, .22, .85))
    k.add(box(.44, .22, .46, .05, (.9, .9)).at(0, .33, .86).col(grad('#8d8aa0', SUIT2)))
    k.add(box(.3, .06, .3, .025).at(0, .455, .87).col(DARK), box(.18, .04, .05, .01).at(0, .48, .95).glow(), box(.18, .04, .05, .01).at(0, .48, .87).glow(), box(.18, .04, .05, .01).at(0, .48, .79).glow())
    k.add(*both(lathe([(0, -.26), (.07, -.24), (.1, -.18), (.1, .02), (.1, .1), (.1, .16), (.07, .22), (.035, .235), (.035, .27), (0, .27)], 10).at(.235, .36, .87).col(lambda p, n: C(TRIM) if p.z > .97 or .8 > p.z > .69 else C(SUIT), face=True)))
    k.add(*both(lathe([(.05, 0), (.085, -.09), (.06, -.09), (.04, -.03)], 8, caps='oo').at(.235, .36, .63).col(DARK)))
    k.add(tube([(-.15, .37, 1.08), (-.16, .39, 1.45)], [.014, .01], 5).col(DARK), sph(.042, u=8, v=6).at(-.16, .39, 1.47).glow())
    return m

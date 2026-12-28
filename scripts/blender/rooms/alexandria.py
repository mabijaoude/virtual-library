"""An imaginary Hellenistic research hall, with a polychrome harbor loggia."""

from math import cos, pi, sin, tau
from random import Random

from atelier import FRONT, RIGHT, UP, Vector
from rooms.botany import leaf, radial, tint

BLUE = "#236098"
SEA = "#2a8984"
GOLD = "#ebb153"
OCHRE = "#b05236"
STONE = "#eed4a3"
IVORY = "#ffe9bb"
CEDAR = "#8a4e32"
INK = "#1b374d"


def furnish(w):
    paint = w.batch("Mineral pigments", rough=0.81)
    gold = w.batch("Gilded leaf", 0.32, 0.44)
    carving = w.batch("Carved lotus petals", 0.04, 0.65, detail=True)
    # A continuous cornice closes the daylight slit above the lintel.
    paint.box((0, 7.21, -10.43), (23.4, 0.52, 0.57), BLUE)
    for y, h, color in ((6.69, 0.043, OCHRE), (6.95, 0.073, GOLD), (7.34, 0.064, IVORY)):
        paint.box((0, y, -10.11), (23.13, h, 0.105), color)
    for i in range(-46, 47):
        paint.box((i * 0.247, 7.15, -10.12), (0.124, 0.182, 0.09), GOLD if i % 2 else STONE, (0, 0, pi / 4))

    for i in range(-3, 4):
        x, z = i * 3.4, -10.79 if abs(i) == 3 else -10.35
        base = Vector((x, 0, z))
        paint.lathe(
            base,
            [(0.34, 5.66), (0.32, 5.84), (0.34, 6), (0.398, 6.15), (0.507, 6.33), (0.564, 6.42), (0.56, 6.51)],
            BLUE,
            40,
        )
        for y, r, h, color in (
            (0.44, 0.359, 0.087, GOLD),
            (0.6, 0.3, 0.21, BLUE),
            (0.77, 0.3, 0.065, OCHRE),
            (0.85, 0.29, 0.055, GOLD),
            (5.48, 0.294, 0.18, BLUE),
            (5.59, 0.32, 0.056, OCHRE),
            (5.67, 0.348, 0.106, GOLD),
            (5.79, 0.34, 0.063, SEA),
            (6.42, 0.579, 0.048, OCHRE),
            (6.49, 0.582, 0.078, GOLD),
        ):
            gold.band((x, y, z), r, 0.04, h, color, 32)
        # Individual folded petals, alternating long and short stems.
        for j in range(16):
            a = j * tau / 16
            out, cross = Vector((cos(a), 0, sin(a))), Vector((-sin(a), 0, cos(a)))

            def petal(h, r, width, *, base=base, out=out, cross=cross):
                p = base + UP * h + out * r
                return (p - cross * width, p + out * 0.026, p + cross * width, p - out * 0.027)

            paint.loft(
                [
                    petal(5.82, 0.32, 0.022),
                    petal(6.11, 0.401, 0.061),
                    petal(6.29, 0.514, 0.082),
                    petal(6.39, 0.562, 0.008),
                ],
                GOLD if j % 2 else SEA,
            )
            carving.loft(
                [petal(5.91, 0.365, 0.009), petal(6.12, 0.428, 0.014), petal(6.29, 0.54, 0.009)], IVORY
            )
            stem = base + out * 0.274
            carving.beam(stem + UP * 0.89, stem + UP * 5.38, 0.029, 0.024, STONE, out)

    # Six nested borders follow the original cedar beam spacing. Each
    # coffering panel is set into the recess, well above shelf crowns.
    for ix in range(6):
        x = (ix - 2.5) * 3.1
        for iz in range(6):
            z = -6.65 + iz * 3.1 if iz < 5 else 8.65
            size = 2.86 if iz < 5 else 2.46
            paint.box((x, 7.397, z), (2.87, 0.08, size), "#a86343")
            for r, y, color in ((1.28, 7.325, STONE), (1.15, 7.302, BLUE), (1.055, 7.288, GOLD)):
                d = r if iz < 5 else r - 0.2
                paint.rail(
                    [(x - r, y, z - d), (x + r, y, z - d), (x + r, y, z + d), (x - r, y, z + d)],
                    0.09,
                    0.085,
                    color,
                    UP,
                    True,
                )
            gold.lathe((x, 7.32, z), [(0.11, -0.139), (0.2, -0.1), (0.27, -0.063), (0.27, 0.077)], GOLD, 12)
            for j in range(8):
                a = j * pi / 4
                # A folded petal nested under the gilded boss. Keep the
                # entire coffer in the first model, including its relief.
                out = Vector((cos(a), 0, sin(a)))
                across = Vector((-sin(a), 0, cos(a)))
                rings = []
                for r, width, depth in ((0.225, 0.044, 0.07), (0.48, 0.13, 0.12),
                                        (0.655, 0.091, 0.089), (0.806, 0.009, 0.042)):
                    p = Vector((x, 7.38, z)) + r * out
                    rings.append([p - width * across - UP * 0.038, p - depth * UP,
                                  p + width * across - UP * 0.038, p])
                paint.loft(rings, STONE if j % 2 else SEA)
    scriptorium(w)

    # Projecting sun disk and shadow reveal on the plain return opposite
    # the ninth cabinet. The door frame, painted panel and aisle stay clear.
    for x in (4.05, 8.51):
        paint.box((x, 3.5, 10.611), (0.22, 6.8, 0.36), STONE)
        for y in (0.62, 5.97, 6.23):
            gold.box((x, y, 10.55), (0.34, 0.13, 0.39), GOLD)
    for y in (0.43, 1.16, 5.69, 6.48):
        paint.box((6.28, y, 10.684), (4.32, 0.126, 0.26), BLUE)
    mosaic(w)
    harbor(w)


def scriptorium(w):
    """Wheel-thrown oil jars, hollow scrolls and the scribe's tools."""
    ware = w.batch("Painted amphorae", .026, .454, smooth=True)
    cane = w.batch("Reed carriers", rough=.788, smooth=True)
    paper = w.batch("Papyrus coils", rough=.86, smooth=True)
    ink = w.batch("Geometry studies", rough=.902)
    slip, clay = "#252231", "#c46842"
    for sign in (-1, 1):
        foot = Vector((4.71*sign, .90, -7.21))
        # Foot, concave waist, shoulder, open rim and a dark interior. Paint
        # follows the wheel so the frieze cannot separate at grazing angles.
        sections = [(.091, 0), (.119, .002), (.128, .009), (.127, .02), (.12, .027),
                    (.105, .032), (.101, .043), (.082, .05), (.067, .063), (.058, .084),
                    (.059, .103), (.07, .127), (.092, .157), (.132, .2), (.15, .226),
                    (.165, .254), (.177, .285), (.185, .322), (.188, .359), (.187, .383),
                    (.18, .407), (.166, .431), (.144, .45), (.121, .465), (.097, .477),
                    (.072, .494), (.061, .513), (.057, .534), (.057, .563), (.06, .576),
                    (.075, .583), (.083, .595), (.083, .606), (.077, .611), (.063, .612),
                    (.056, .609), (.05, .599), (.045, .57), (.044, .528), (.047, .515),
                    (.062, .485), (.087, .461), (.13, .438), (.158, .396), (.16, .35)]
        ware.lathe(foot, sections, clay, 64)
        for side in (-1, 1):
            path = []
            for k in range(23):
                t = k/22
                q = 1-t
                # Handles grow out of the shoulder then roll into the neck.
                u = .158*q**3 + 3*.318*t*q*q + 3*.205*q*t*t + .05*t**3
                v = .419*q**3 + 3*.482*t*q*q + 3*.609*q*t*t + .552*t**3
                path.append(foot + RIGHT*(side*u) + UP*v)
            ware.tube(path,.0175,slip,sides=12)
            ware.tube([p + FRONT*.015 for p in path],.0034,"#dea361",sides=6)
            ware.tube([p - FRONT*.015 for p in path],.0034,"#dea361",sides=6)

        # The rush carrier and wind-driven palm leaves need distinct finishes
        # so the optimized scene never animates a basket with the canopy.
        base = Vector((sign*5.9,.012,-5.8))
        cane.lathe(base,[(.276,0),(.307,.009),(.32,.053),(.386,.61),(.378,.711),
                         (.391,.753),(.389,.786),(.369,.797),(.338,.784),(.338,.73),
                         (.344,.603),(.281,.111)],"#b48046",44)
        for y,r in ((.054,.32),(.091,.325),(.647,.383),(.691,.381),(.742,.385),(.781,.384)):
            cane.band(base+UP*y,r,.025,.021,"#643a28" if y<.73 else "#d8a464",44)
        for i in range(26):
            a = i*tau/26
            cane.tube([base+UP*.068+radial(a)*.321,base+UP*.598+radial(a)*.385,
                       base+UP*.742+radial(a)*.383],.006,"#d5984b",radial(a+pi/2),5)
        rng = Random(73 + sign)
        for i in range(10):
            u = radial(i*tau/8+.44*sign)
            d = .175 if i < 8 else .044
            axis = (UP + u * (rng.uniform(.051,.139) if i<8 else .012)).normalized()
            if i>=8:
                u = FRONT * (-1 if i==8 else 1)
            length = rng.uniform(.879,1.211)
            roll(paper,base+UP*.123+u*d+axis*(length/2),axis,length,.055 if i<8 else .041,rng)
        for j in range(3):
            z = -7.308 + .127*(j%2) + .063*(j//2)
            center = Vector((sign*(2.858+.032*j),.959 + .101*(j==2),z))
            roll(paper,center,RIGHT,.584,.058,rng)

        # The diagram sits on top of the paper stack. Two different geometric
        # constructions echo the instrument at the centre of the library.
        angle = -sign*.04
        def page(x,z):
            return Vector((3.75*sign + x*cos(angle) + z*sin(angle),
                           .921, -7 + z*cos(angle) - x*sin(angle)))

        def line(x,z,u,v,color=slip,width=.0023):
            ink.beam(page(x,z),page(u,v),width,.0008,color,UP)

        def circle(x,z,r,color=slip):
            ink.rail([page(x+cos(i*tau/64)*r,z+sin(i*tau/64)*r) for i in range(64)],
                     .0023,.00085,color,UP,True)
        for j in (-1,1):
            line(-.349,.219*j,.349,.219*j,OCHRE)
            line(.349*j,-.219,.349*j,.219,OCHRE)
        if sign == 1:
            circle(.116,0,.174)
            circle(.116,0,.118,OCHRE)
            for k in range(6):
                a = k*pi/3
                line(.116,0,.116+.174*cos(a),.174*sin(a))
                line(.116+.174*cos(a),.174*sin(a),.116+.174*cos(a+pi/3),.174*sin(a+pi/3))
        else:
            for k in (-1,1):
                circle(-.1+.071*k,0,.142)
                line(-.1+.071*k,0,-.1,.123,OCHRE)
                line(-.1+.071*k,0,-.1,-.123,OCHRE)
            line(-.318,0,.119,0)
        for j in range(10):
            y = -.172+.037*j
            span = rng.uniform(.115,.179)
            for k in range(7):
                t = (.304-k*span/7)*-sign
                line(t,y,t+sign*span/10,y+rng.uniform(-.004,.004),OCHRE if j==0 else INK,.004)
        # Split reed pen and tiny black and ochre ink cups.
        pen = Vector((sign*4.28,.91,-6.944))
        axis = Vector((.237*sign,0,-.971)).normalized()
        cane.lathe(pen,[(.001,-.19),(.009,-.147),(.009,.164),(.007,.168)],"#c4934e",12,axis)
        for dz,col in ((0,slip),(.117,OCHRE)):
            p = Vector((sign*4.548,.90,-6.829+dz))
            ware.lathe(p,[(.045,0),(.058,.012),(.055,.054),(.043,.055),(.041,.021)],slip,24)
            ink.lathe(p,[(.041,.028),(.041,.033)],col,22)


def roll(paper, p, axis, length, r, rng):
    """The visible ends are concentric wrappings with a shaded recess."""
    d = length/2
    steps = 16 if axis.y > .5 else 24
    color = rng.choice(("#f4d293","#ffdfad","#e7c285","#dec595"))
    paper.lathe(p,[(r,-d),(r,d),(r*.88,d),(r*.88,-d)],color,steps,axis,True)
    paper.lathe(p,[(r*.87,.003-d),(r*.87,d-.003),(r*.37,d-.003),
                   (r*.37,.003-d)],"#d7ad6c",steps,axis,True)
    for h in (-d,d):
        paper.band(p+axis*(h*.998),r*.636,r*.126,.0025,IVORY,steps,axis)
    paper.band(p,r*1.01,.003,.039,OCHRE if rng.random()<.57 else INK,steps,axis)
    for t in (-.013,.013):
        paper.band(p+axis*t,r*1.044,.0018,.003,GOLD,steps,axis)


def mosaic(w):
    tile = w.batch("Pinakes stone inlay", 0.02, 0.82)
    fine = w.batch("Tessellated borders", 0.03, 0.7, detail=True)
    rand = Random(247)

    # A 24-point compass medallion with a braided guilloche, built from
    # individual inlays. All surfaces are flush below the contact-shading plane.
    def polar(r, a, h=0.016):
        return (r * cos(a), h, r * sin(a))

    tile.band((0, 0.006, 0), 2.3, 2.16, 0.012, "#e5c288", 120)
    for r, width, color in (
        (1.27, 0.073, INK),
        (1.365, 0.102, OCHRE),
        (1.47, 0.036, INK),
        (2.69, 0.062, BLUE),
        (2.78, 0.052, OCHRE),
        (3.205, 0.063, INK),
        (3.31, 0.125, OCHRE),
        (3.42, 0.057, INK),
    ):
        tile.band((0, 0.017, 0), r, width, 0.008, color, 120)
    for j in range(24):
        a = j * tau / 24
        middle = polar(2.05, a)
        for sign, color in ((1, BLUE if j % 2 else OCHRE), (-1, INK if j % 2 else "#763626")):
            tile.prism(
                [polar(1.51, a), polar(2.06, a + sign * 0.122), polar(2.63, a), middle], (0, 0.005, 0), color
            )
        tile.prism(
            [polar(2.19, a + 0.13), polar(2.605, a + 0.077), polar(2.605, a + 0.182)], (0, 0.005, 0), IVORY
        )
    for j in range(216):
        a = j * tau / 216
        for sign, color in ((1, INK), (-1, SEA)):
            r = 3 + sign * 0.127 * sin(12 * a)
            tile.box(polar(r, a, 0.023 + 0.004 * sign), (0.075, 0.006, 0.096), color, (0, -a, 0))
        for r in (1.444, 2.741, 3.556):
            fine.box(
                polar(r, a, 0.017), (0.048, 0.006, 0.026 * r), rand.choice([STONE, IVORY, GOLD]), (0, -a, 0)
            )
    for side in (-1, 1):
        for sign in (-1, 1):
            for x, width, color in ((1.22, 0.042, INK), (1.32, 0.069, OCHRE), (1.78, 0.04, BLUE)):
                tile.box((side * x, 0.011, sign * 6.59), (width, 0.014, 6.25), color)
            for j in range(10):
                z = sign * (3.63 + j * 0.617)
                path = [
                    (side * x, 0.016, z + sign * d)
                    for x, d in (
                        (1.44, -0.21),
                        (1.44, 0.2),
                        (1.69, 0.2),
                        (1.69, -0.067),
                        (1.57, -0.067),
                        (1.57, 0.06),
                    )
                ]
                tile.rail(path, 0.046, 0.009, BLUE, UP)


def harbor(w):
    """A working quay on each side, with an uninterrupted central channel."""
    stone = w.batch("Quay ashlar", rough=0.85, bevel=0.014)
    wood = w.batch("Salt worn landing", rough=0.76)
    cargo = w.batch("Amphorae in transit", rough=0.73, smooth=True)
    cord = w.batch("Lashings and water jars", rough=0.86, detail=True)
    sand = Random(175)
    pale = ["#dec499", "#cfb58d", "#dcc196", "#e2c59a", "#c4a77f"]
    timber = ["#855638", "#91603f", "#734426", "#774929", "#a37550"]
    # Blocks below the high-water mark darken and the footing steps out.
    for sign, edge, end in [(-1, 8.4, -20.8), (1, 8.95, -22.8)]:
        length, width = -10.8 - end, 16
        mid = sign * (edge + width / 2)
        stone.box((mid, -0.74, end + length / 2), (width, 1.6, length), "#8d7457")
        for course, dye in enumerate(["#625c48", "#897552", "#ae8d65", "#c6a67d"]):
            offset = 0.04 * (4 - course)
            y = -1.335 + 0.39 * course
            count = (7 if sign < 0 else 8) + course % 2
            for k in range(count):
                stone.box(
                    (sign * (edge - offset), y, end + (k + 0.5) * length / count),
                    (0.52, 0.386, length / count - 0.013), dye if course < 3 else sand.choice(pale)
                )
            stone.box((mid, y, end - offset), (width, 0.386, 0.43), dye)
        for j in range(round(length)):
            z = end + 0.5 + j
            stone.box((sign * (edge + 0.04), 0.148, z), (1.05, 0.228, 0.993), sand.choice(pale))
            for i in range(8):
                stone.box((sign * (edge + 1.54 + i * 1.94), 0.14, z), (1.933, 0.224, 0.993), sand.choice(pale))
        for j in range(3):
            x, z = sign * edge, end + 0.68 + j * 3.71
            stone.lathe((x, 0.26, z), [(0.24, 0), (0.23, 0.1), (0.14, 0.16), (0.14, 0.43),
                                          (0.21, 0.46), (0.21, 0.54), (0.16, 0.59)], "#a7845b", 12)
            for k in range(3):
                cord.band((x, 0.44 + 0.042 * k, z), 0.151, 0.026, 0.039, "#8d5b2a", 12)

        # Shipping jars with long necks, ear handles and a timber transport cradle.
        for x, z, n in [(edge + 1.1, end + 1.65, 4), (edge + 3.76, end + 6.45, 3)]:
            for flank in (-1, 1):
                wood.box((sign * x + 0.23 * flank, 0.362, z), (0.067, 0.214, 0.524 * n), "#71452b")
            for k in range(n):
                p = Vector((sign * x, 0.282, z + (k - (n - 1) / 2) * 0.52))
                color = sand.choice(["#be6038", "#aa4c2f", "#e19a59", "#cb7040"])
                cargo.lathe(p, [(0.053, 0), (0.155, 0.175), (0.235, 0.485), (0.214, 0.598),
                                (0.076, 0.676), (0.077, 0.852), (0.105, 0.867), (0.104, 0.91),
                                (0.063, 0.913), (0.055,0.79)], color, 22)
                cargo.band(p + UP * 0.509, 0.238, 0.014, 0.07, "#603226", 22)
                cord.lathe(p, [(0.071, 0.906), (0.065, 0.954)], "#614439", 8)
                for d in (-1, 1):
                    cargo.tube([p + Vector((0.176*d, 0.597, 0)), p + Vector((0.224*d, 0.772, 0)),
                                p + Vector((0.155*d, 0.853, 0)), p + Vector((0.065*d, 0.826, 0))], 0.024, color, sides=5)

    # Stepped access from the west quay to a low timber jetty.
    for k in range(5):
        stone.box((-7.74 + k * 0.326, -0.69 - 0.061 * k, -20.0),
                  (0.333, 1.62 - 0.122 * k, 2.1), pale[k])
    for j in range(18):
        wood.box((-6.235 + j * 0.221, -0.524, -20.0),
                 (0.212, 0.142, 2.07 + sand.uniform(-0.06, 0.06)), sand.choice(timber))
    for z in (-20.83, -19.17):
        wood.box((-4.414, -0.691, z), (4.16, 0.21, 0.181), "#663e28")
        for x in (-6.05, -4.42, -2.68):
            wood.lathe((x, 0, z), [(0.155, -1.61), (0.148, -0.87), (0.126, 0.23), (0.1, 0.255)], "#613923", 11)
            wood.band((x, -0.194, z), 0.14, 0.03, 0.147, "#c19050", 11)
            for j in range(4):
                cord.band((x, -0.24 + 0.039 * j, z), 0.155, 0.017, 0.023, "#926637", 13)
    for i in range(6):
        r = 0.145 + i * 0.039
        cord.tube([(-3.71 + r*cos(j*tau/20), -0.423, -19.88 + r*sin(j*tau/20)) for j in range(20)],
                  0.018, "#d4ad6b", UP, 6, True)
    date_palms(w)


def date_palms(w):
    """The midribs carry folded, tapered leaflets, in alternating spirals."""
    trunk = w.batch("Fibrous palm bark", rough=0.94, smooth=True)
    crown = w.batch("Quayside fronds", rough=0.83, smooth=True)
    rand = Random(9)
    for x, z, h, lean in [(-10.3, -15.9, 5.55, 0.83), (-12.6, -18.3, 4.06, -0.43),
                          (11.1, -18.3, 5.1, -0.66), (13.6, -19.6, 6.23, 0.18)]:
        base = Vector((x, 0.252, z))
        trunk.lathe(base, [(0.97, 0), (0.86, 0.23), (0.88, 0.33), (0.78, 0.352)], "#cfa87b", 18)
        trunk.lathe(base, [(0.72, 0.351), (0.718, 0.362)], "#715338", 18)
        def stem(t):
            return base + Vector((lean * t * (2 - t), h * t, 0.23 * t * t))
        # Interlocked leaf scars spiral up a leaning shaft. The darker
        # rings sit beneath them, never as a stack of flat horizontal bands.
        rng = Random(805 + int(x * 7))
        def girth(t):
            return .203 - .066*sin(t*pi) + .1*max(0,1-6*t)**3
        rings, colors = [], []
        for i in range(29):
            t = i/28
            rings.append([stem(t) + radial(tau*j/14)*girth(t) for j in range(14)])
            colors.extend([tint("#66462d",rng.uniform(.7,1.16)) for _ in range(14)])
        trunk.loft(rings,colors)
        for i in range(1,27):
            t = i/27
            p = stem(t)
            for j in range(8):
                d = radial(tau*(j+.5*i)/8)
                cross = d.cross(UP)
                q = p + d*(girth(t)+.004)
                edge = cross*(.418*girth(t))
                rise = UP*(h/27)
                mid = q + d*rng.uniform(.031,.053) + rise*.19
                c = rng.choice(("#9e734b","#976742","#855838","#9f724b","#a57c4e"))
                trunk.add([q-rise*.79-d*.016, q+edge-d*.011, q+rise*.69-d*.018, q-edge-d*.011,mid],
                          [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],
                          [tint(c,v) for v in (.48,.8,1.16,.72,1.08)])
        # Young basal shoots and three fruit clusters beneath the crown.
        for i in range(52):
            out = radial(i*2.4)
            p = base + out*rng.uniform(.308,.66) + UP*.35
            leaf(crown,p,out*.15+UP*rng.uniform(.113,.377),out.cross(UP),.043,
                 rng.choice(("#778d4e","#62773a","#658645","#53713a")),-.38)
        for m in range(3):
            d = radial(tau*m/3+x)
            bend = stem(1)+d*.35+UP*.11
            tip = stem(1)+d*.492-UP*.566
            trunk.tube([stem(1),bend,tip],.024,"#995e23",d.cross(UP),6)
            for k in range(30):
                a = k/30
                p = tip+UP*(.531*a)+radial(2.4*k)*(.049+.094*sin(pi*a))
                trunk.lathe(p,[(.018,-.077),(.063,-.013),(.034,.066)],
                            rng.choice(("#bf6620","#a05523","#db8b28","#87461c")),5)
        for j in range(23):
            a, t = 2.4 * j + x, j / 23
            d = Vector((cos(a), 0, sin(a)))
            across = d.cross(UP)
            length = (2.6 - t**3 * 1.47) * rand.uniform(0.82, 1.13)
            rise = (0.71 + t * 1.86) * length**0.4
            def spine(u):
                return stem(1) + d * (length * u) + UP * (rise * u - (2.22 - t * 0.75) * u**2)
            crown.tube([spine(i / 7) for i in range(8)], 0.024, "#95823f", across, sides=4)
            colors = (["#938144", "#807034", "#71632d"] if j < 3 else
                      ["#648139", "#4a672d", "#526d2d", "#818c36", "#758d3c"])
            for sign in (-1, 1):
                for k in range(19):
                    u = 0.065 + k * 0.046 + 0.007 * sign
                    size = (0.092 + 0.411 * sin(pi * u)) * rand.uniform(0.86, 1.15)
                    tip = spine(u + 0.11) + (across * sign - UP * rand.uniform(0.54, 1.06)) * size
                    root = spine(u)
                    tip = tip + d*rand.uniform(-.07,.11)
                    leaf(crown,root,tip-root,d,.042,rand.choice(colors),-.19)

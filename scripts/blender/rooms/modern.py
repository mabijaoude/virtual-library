"""Daylight museum with continuous oak fins and splayed circular lights."""

from math import cos, pi, sin, sqrt, tau
from random import Random

from atelier import FRONT, RIGHT, UP, Vector, linear
from rooms.botany import leaf, radial, tint

POTS = ((-6.2, -5.7), (6.2, 5.7))
OAK = ("#ba8150", "#d6a36c", "#e1b57e", "#e6bf90", "#d09964", "#e8c595")
ASH = "#edd6ae"
CORK = "#976238"
WHITE = "#fff8e6"
LIME = "#d5d2c6"
METAL = "#384d54"
BRONZE = "#b39666"
BRASS = "#d4b272"
BLUE = "#1969a6"
CLOUD = "#86b4bd"
INDIGO = "#21506b"
FOREST = ("#25604c", "#377345", "#205643", "#488645", "#7e9d45")


def furnish(w):
    fins = w.batch("Acoustic fins", 0.012, 0.71)
    ash = w.batch("White ash", 0.03, 0.63, bevel=0.009)
    plaster = w.batch("Mineral lining", 0.013, 0.84)
    led = w.batch("Daylight diffuser", 0.015, 0.47, glow=("#fff1c7", 1.19))
    brass = w.batch("Satin bronze", 0.41, 0.34)
    enamel = w.batch("Wayfinding enamel", 0.14, 0.32)
    fine = w.batch("Museum metalwork", 0.38, 0.32, detail=True)
    detail = w.batch("Study objects", 0.04, 0.61, detail=True)
    flora = w.batch("Split leaves", 0.006, 0.68, smooth=True)
    pot = w.batch("Salt glazed stoneware", .018, .476, smooth=True)
    ceiling(fins, ash, brass, plaster, led, fine)
    desk(ash, brass, plaster, led, enamel, fine, detail)
    gallery(fins, ash, brass, plaster, led, enamel, fine, detail)
    for x, z in POTS:
        plant(x, z, flora, pot, brass, detail)
    landscape(w, plaster, brass)
    wind_garden(w)


def ceiling(fins, ash, brass, plaster, led, fine):
    # A perimeter ring seats both ends of all ten glazing bars. The central
    # glass spine is open to the sky. Timber side zones shade the stacks.
    for side in (-1, 1):
        for y, w, h, c in (
            (7.646, 0.44, 0.744, LIME),
            (8.114, 0.489, 0.23, METAL),
            (7.309, 0.469, 0.101, WHITE),
        ):
            plaster.box((12.264 * side, y, 0), (w, h, 19.338), c)
            plaster.box((0, y, 9.324 * side), (24.778, h, w), c)
        brass.box((side * 2.886, 7.909, 0), (0.17, 0.502, 18.45), METAL)
        led.box((side * 2.886, 7.648, 0), (0.106, 0.033, 18.3), WHITE)
        for z in (-8, -4, 0, 4, 8):
            plaster.box((7.516 * side, 7.943, z), (9.344, 0.245, 0.224), METAL)
        # Each continuous strip is split around real openings. Neighbouring
        # strips vary in depth to form a shallow wave, including at the ends.
        for j in range(35):
            x = 3.071 + j * 0.261
            start = -9.161
            intervals = []
            h = abs(x - 7.875)
            if h < 1.485:
                q = sqrt(1.485**2 - h * h)
                for z in (-6, -2, 2, 6):
                    intervals.append((start, z - q))
                    start = z + q
            intervals.append((start, 9.161))
            for a, b in intervals:
                n = max(2, round((b - a) * 1.31))
                rings = []
                for k in range(n + 1):
                    z = a + (b - a) * k / n
                    y = 7.075 + 0.327 * sin(z * 0.676 + x * 0.301) + 0.252 * cos(x * 0.936 - z * 0.172)
                    rings.append(
                        [
                            ((x + dx) * side, dy, z)
                            for dx, dy in (
                                (-0.074, 7.991),
                                (-0.074, y + 0.028),
                                (-0.046, y),
                                (0.046, y),
                                (0.074, y + 0.028),
                                (0.074, 7.991),
                            )
                        ]
                    )
                fins.loft(rings, OAK[(j * 11 + j // 3) % 6])
        for z in (-6, -2, 2, 6):
            c = Vector((side * 7.875, 0, z))
            # White splayed reveals return daylight into the room. Both
            # ends are uncapped and the roof grid remains clear of the throat.
            plaster.lathe(
                c,
                [
                    (1.377, 6.416),
                    (1.53, 6.416),
                    (1.53, 7.964),
                    (0.847, 8.077),
                    (0.787, 8.077),
                    (0.924, 7.476),
                    (1.243, 6.636),
                ],
                WHITE,
                48,
                closed=True,
            )
            brass.band(c + UP * 6.427, 1.493, 0.093, 0.086, BRONZE, 48)
            led.band(c + UP * 6.398, 1.404, 0.056, 0.038, WHITE, 48)
            fine.band(c + UP * 7.963, 0.823, 0.092, 0.033, LIME, 48)
        # Task lighting hung from the timber service zone.
        for z in (-4.138, 2.818):
            x = side * (3.071 + 6 * 0.261)
            for d in (-1.076, 1.076):
                brass.lathe((x, 0, z + d), [(0.016, 5.389), (0.016, 7.848)], METAL, 8)
                brass.lathe((x, 0, z + d), [(0.057, 5.39), (0.057, 5.487)], BRONZE, 12)
            brass.box((x, 5.343, z), (0.149, 0.138, 2.722), METAL)
            ash.box((x, 5.322, z), (0.207, 0.079, 2.743), ASH)
            led.box((x, 5.26, z), (0.177, 0.06, 2.659), WHITE)
    # Cross rails with clipped joints above the central glass.
    for z in range(-8, 9, 4):
        for x in (-2.886, 0, 2.886):
            brass.box((x, 8.027, z), (0.317, 0.085, 0.319), BRONZE)
            for sign in (-1, 1):
                fine.lathe((x + 0.099 * sign, 7.978, z), [(0.026, -0.015), (0.026, 0.014)], METAL, 6)


def desk(ash, brass, plaster, led, enamel, fine, detail):
    # White-ash tambour wrapped around the circular, textured oak core.
    rng = Random(1927)
    for j in range(120):
        a = tau * j / 120
        ash.box((sin(a) * 2.559, 0.596, cos(a) * 2.559), (0.11, 0.899, 0.074), rng.choice(OAK[1:5]), (0, a, 0))
    for y, r, b, h, material, c in (
        (0.073, 2.526, 0.103, 0.135, brass, METAL),
        (0.155, 2.572, 0.059, 0.035, brass, BRONZE),
        (1.064, 2.568, 0.088, 0.063, brass, BRASS),
        (1.105, 2.564, 0.086, 0.024, led, WHITE),
        (1.139, 2.591, 0.071, 0.062, plaster, LIME),
        (1.162, 2.222, 0.824, 0.033, plaster, WHITE),
        (1.183, 2.481, 0.022, 0.009, brass, BRONZE),
        (1.194, 1.822, 0.209, 0.069, enamel, INDIGO),
        (1.244, 1.768, 0.142, 0.032, brass, BRASS),
    ):
        material.band((0, y, 0), r, b, h, c, 96)
    # Directional stud inlays align with the museum's four principal axes.
    for n in range(4):
        a = n * pi / 2
        d = Vector((sin(a), 0, cos(a)))
        t = Vector((cos(a), 0, -sin(a)))
        for j in (-1, 1):
            brass.beam(d * 2.267 + UP * 1.184 + t * 0.148 * j, d * 2.383 + UP * 1.184, 0.026, 0.011, BRONZE, UP)
        for j in range(1, 14):
            a2 = a + pi * j / 28
            fine.box(
                (sin(a2) * 2.451, 1.185, cos(a2) * 2.451),
                (0.025, 0.011, 0.09 if j % 2 else 0.049),
                BRONZE,
                (0, a2, 0),
            )
    # A set of four brass pawls supports the compass plinth.
    for j in range(4):
        a = pi / 4 + j * pi / 2
        brass.box((sin(a) * 1.759, 1.299, cos(a) * 1.759), (0.18, 0.231, 0.196), BRONZE, (0, a, 0))
    for i, (x, z, a) in enumerate(((-1.94, 0.924, -0.46), (1.741, -1.136, 0.43))):
        for j in range(3):
            y = 1.18 + j * 0.043
            color = [BLUE, ASH, INDIGO][(i + j) % 3]
            for offset, h, w, d, c, m in (
                (0.004, 0.008, 0.309, 0.227, color, enamel),
                (0.022, 0.033, 0.295, 0.216, WHITE, plaster),
                (0.039, 0.008, 0.309, 0.227, color, enamel),
            ):
                m.box((x, y + offset, z), (w, h, d), c, (0, a + j * 0.08, 0))
            detail.box((x, y + 0.044, z), (0.171, 0.002, 0.041), BRASS, (0, a + j * 0.08, 0))
    # Joints in large travertine panels and an inset floor register.
    for r, width, c in ((2.812, 0.022, BRONZE), (2.956, 0.024, BLUE), (3.092, 0.047, INDIGO)):
        enamel.band((0, 0.017, 0), r, width, 0.012, c, 112)
    for j in range(48):
        a = tau * j / 48
        brass.box(
            (sin(a) * 3.003, 0.022, cos(a) * 3.003),
            (0.033, 0.012, 0.143 if j % 4 else 0.224),
            BRONZE,
            (0, a, 0),
        )
    for n in range(-4, 5):
        plaster.box((0, 0.005, n * 2.2), (24.962, 0.009, 0.017), "#9f937f")
        plaster.box((n * 2.6, 0.005, 0), (0.017, 0.008, 19.351), "#9f937f")


def gallery(fins, ash, brass, plaster, led, enamel, fine, detail):
    # The arrival wall is split between a shelf, the entrance and a quiet
    # reading seat under a relief of the sun crossing the campus.
    plaster.box((0, 7.645, 9.647), (5.263, 0.954, 0.438), LIME)
    for side in (-1, 1):
        for edge in range(4):
            x = side * (3.072 + edge * 0.173)
            ash.box((x, 3.29, 9.326), (0.115, 6.58, 0.415), OAK[edge])
        brass.box((side * 2.981, 2.687, 9.208), (0.077, 5.378, 0.239), BRONZE)
        led.box((side * 2.966, 2.688, 9.079), (0.032, 5.292, 0.053), WHITE)
        enamel.box((side * 2.481, 2.436, 9.356), (0.105, 4.879, 0.113), BLUE)
        for z in (-4.58, 0, 4.51):
            # Cobalt strips in the narrow reveals between adjacent cases.
            enamel.box((side * 12.456, 3.085, z), (0.101, 6.157, 0.102), INDIGO)
        for z in (-8.673, -4.439, 0, 4.439, 8.673):
            plaster.box((side * 12.417, 7.324, z), (0.247, 0.981, 0.267), WHITE)
    for y, h, d, c in (
        (5.524, 0.158, 0.485, OAK[2]),
        (5.814, 0.357, 0.362, ASH),
        (6.183, 0.341, 0.459, OAK[3]),
    ):
        ash.box((0, y, 9.293), (6.013, h, d), c)
    led.box((0, 5.429, 9.188), (5.693, 0.039, 0.131), WHITE)
    for j in range(33):
        fins.box((j * 0.171 - 2.736, 6.848, 9.315), (0.096, 0.987, 0.388), OAK[j % 5])
    # Solid oak banquette with a continuous recessed skirt.
    x = 6.604
    plaster.box((x, 3.205, 9.392), (5.542, 6.373, 0.263), WHITE)
    for side in (-1, 1):
        ash.box((x + side * 2.372, 2.898, 9.09), (0.176, 5.737, 0.521), OAK[3])
        led.box((x + side * 2.25, 3.384, 8.869), (0.034, 4.645, 0.052), WHITE)
    brass.box((x, 0.251, 8.841), (4.283, 0.502, 0.948), METAL)
    ash.box((x, 0.507, 8.776), (4.829, 0.176, 1.186), OAK[3])
    for i in range(3):
        j = i - 1
        enamel.box((x + 1.311 * j, 0.691, 8.662), (1.289, 0.211, 0.908), INDIGO)
        enamel.box((x + 1.311 * j, 1.125, 9.041), (1.289, 0.799, 0.173), CLOUD, (-0.125, 0, 0))
        fine.box((x + 1.311 * j, 0.681, 8.197), (1.26, 0.012, 0.011), BRASS)
    ash.box((x, 5.731, 9.053), (4.818, 0.169, 0.565), OAK[1])
    led.box((x, 5.631, 8.949), (4.481, 0.04, 0.227), WHITE)
    # A bespoke, shallow topographic relief made from brass, oak and enamel.
    brass.box((x, 3.482, 9.18), (3.914, 2.839, 0.172), METAL)
    plaster.box((x, 3.482, 9.052), (3.831, 2.747, 0.094), LIME)
    brass.lathe((x + 0.832, 4.013, 8.978), [(0.515, -0.044), (0.515, 0.041)], BRASS, 48, FRONT)
    for j in range(9):
        y = 2.268 + 0.124 * j
        points = [
            (x + t * 0.092, y + 0.164 * cos(j * 0.079 + t * 0.263) + 0.0046 * t * j, 8.875 - j * 0.009)
            for t in range(-19, 20)
        ]
        enamel.rail(points, 0.097, 0.288, [INDIGO, BLUE, CLOUD][j // 3], FRONT)
    for n in range(4):
        fine.band((x + 0.832, 4.013, 8.924), 0.573 + n * 0.079, 0.017, 0.04, BRONZE, 48, FRONT)
    # Perforated end returns and removable trays sit on the marble benches.
    for side in (-1, 1):
        for sign in (-1, 1):
            p = Vector((5.2 * side + 1.507 * sign, 0.463, 2.8))
            ash.box(p, (0.295, 0.061, 0.849), ASH)
            brass.box(p - UP * 0.119, (0.156, 0.187, 0.796), BRONZE)
        p = Vector((5.2 * side + 1.507 * side, 0.509, 2.817))
        for j in range(3):
            detail.box(p + UP * j * 0.028, (0.208, 0.026, 0.286), [CORK, WHITE, BLUE][j], (0, -0.103 * j, 0))


def stalk(x, z, i):
    a = i * tau / 7 + x
    center = Vector((x, 0.73, z))
    out = Vector((cos(a), 0, sin(a)))
    return [
        center + out * 0.091,
        center + UP * 0.311 + out * 0.134,
        center + UP * (0.661 + 0.313 * cos(a * 2.1)) + out * (0.27 + 0.127 * sin(a * 1.9)),
    ]


def paddle(batch, base, out, run, rise, width, arc, phase, pigment, rows=22):
    """Bend the blade along its midrib and curl the two sides independently."""
    across = out.cross(UP).normalized()
    vertices, faces, colors = [], [], []

    def rib(t):
        return (base + out * (run * t) + UP * (t * rise + arc * sin(t * pi))
                + across * (.074 * run * sin(phase + 4*t) * t))

    # A characteristic pale line follows the rachis. Keep the notches out at
    # the perimeter so the blade remains a single continuous sheet.
    for j in range(rows+1):
        t = j / rows
        root = rib(t)
        along = (rib(t+.01) - rib(t-.01)).normalized()
        normal = across.cross(along)
        if normal.y < 0:
            normal = -normal
        twist = .41 * sin(t * 3.2 + phase)
        fan = across * cos(twist) + normal * sin(twist)
        span = width * (.023 + sin(t*pi)**.62 * (.87 + .22*t))
        for k, fraction in enumerate((-.99, -.54, -.046, 0, .046, .54, .99)):
            u = abs(fraction)
            offset = span * u
            # Wind tears start at the sides of older leaves, at unequal heights.
            tear = rows > 15 and u > .96 and (
                (fraction < 0 and j in (5 + int(phase), 15)) or (fraction > 0 and j == 11 + int(phase))
            )
            if tear:
                offset *= .37
            wave = .09 * sin(phase + 29*t + fraction) + .028 * sin(phase + j*3.2)
            drop = span * ((.28 - wave) * u**1.38 + .032 * sin(j*2.4) * u)
            v = root + fan * (offset if fraction>0 else -offset) + along * (.31 * offset * sin(pi*t))
            v -= normal * drop
            vertices.append(v)
            illumination = (.76, .98, .63, 1., .65, 1.07, .89)[k]
            illumination *= (.71 + .34 * t) * (1 + .117 * sin(phase + 18*t))
            colors.append(tint("#b9ce72" if k==3 else pigment, illumination))
            if k and j:
                n = len(vertices)-1
                faces.append((n-8,n-7,n,n-1))
    batch.add(vertices, faces, colors)


def bird_of_paradise(batch, base, out, h):
    """Boat-shaped spathe cradling the upright orange sepals and blue tongue."""
    across = out.cross(UP)
    tip = base + out * .36 + UP * h
    batch.tube([base, base + UP * h*.52 + out * .076, tip], .011, "#718941", across, 6)
    # Width and height of the bract vary along the horizontal spine.
    sections = []
    for x, y, w, height in [(-.068,.047,.006,.003), (-.015,.031,.022,.052),
                              (.098,.042,.035,.067), (.203,.072,.022,.035), (.349,.096,.001,.003)]:
        p = tip + out*x + UP*y
        sections.append([p - across*w, p - UP*height, p + across*w, p + UP*.002])
    batch.loft(sections, [tint(c,l) for c in ("#862d24","#943328","#795133","#7f9739","#b54023")
                          for l in (.79, .83, 1.18, 1.31)])
    for j, (start, run, rise) in enumerate(((.02,-.078,.194),(.063,-.026,.281),(.091,.033,.224),
                                             (.13,.108,.192),(.128,.027,.111),(.118,.113,.086))):
        p = tip + UP * .03 + out * start + across * (.01 * (-1)**j)
        q = p + out*run + UP * rise
        m = p.lerp(q,.55) - out*.027
        wing = across * .012 + out*.026
        batch.add([p, m-wing, m+across*.016, m+wing, q],
                  [(0,1,2), (0,2,3), (1,4,2), (2,4,3)],
                  [linear(c) for c in (("#cc3820","#f66112","#ff9f18","#f78122","#ffd547")
                                       if j<4 else ("#252360","#483ac4","#4738fa","#4839a4","#8992ff"))])


def plant(x, z, flora, pot, brass, detail):
    c = Vector((x, 0, z))
    pot.lathe(c, [(.485,.005), (.493,.017), (.496,.112), (.492,.117), (.492,.166),
                  (.498,.174), (.511,.28), (.533,.61), (.54,.745), (.537,.782),
                  (.528,.797), (.497,.802), (.478,.798), (.462,.785), (.462,.73)], WHITE, 52)
    brass.band(c + UP * .147, .498, .018, .036, BRONZE, 48)
    brass.band(c + UP * .122, .498, .018, .006, METAL, 48)
    flora.lathe(c, [(.47,.721), (.465,.751), (.25,.775)], "#413426", 38)
    rng = Random(int(x * 100) + 7)
    for i in range(7):
        _, mid, top = stalk(x, z, i)
        a = i * tau / 7 + x
        out = radial(a)
        rise = rng.uniform(.421,.783)
        run = rng.uniform(.36,.53)
        paddle(flora, top, out, run, rise, rng.uniform(.14,.222), .2, i*.71, FOREST[1 + i % 4])
        paddle(flora, mid, radial(a-.27), .599, rng.uniform(.064,.46), .139, .206, i*.88, FOREST[i%4], 15)
        paddle(flora, mid.lerp(top, .38), radial(a+.33), .427, .439, .087, .106, i*.52, "#4e7c39", 12)
    # The two orange flowers emerge at different heights in the fan of leaves.
    bird_of_paradise(flora, c+UP*.75, radial(x-.64), 1.29)
    bird_of_paradise(flora, c+UP*.75, radial(x+2.01), .98)
    for j in range(132):
        a = j*2.4
        r = rng.uniform(.091,.442)
        size = rng.uniform(.008, .039)
        p = c + radial(a)*r + UP*(.774 - max(0.,r-.24)*.112)
        batch = detail if j>=78 else flora
        batch.lathe(p, [(size,-.006), (size*.87,size*.38), (size*.44,size*.67)],
                    rng.choice(("#847869","#b7b39e","#726450","#53422f","#a9947a")), 6)


def landscape(w, plaster, brass):
    # The terrace's four existing beds top out at 0.915 m. Use the same
    # scaffold of main branches in both tiers and retain gaps to see the sky.
    wood = w.batch("Campus branching", 0.013, 0.89, smooth=True)
    leaves = w.batch("Courtyard crowns", 0.008, 0.83, smooth=True)
    detail = w.batch("Outer shoots", 0.008, 0.82, detail=True, smooth=True)
    edge = w.batch("Lily borders", 0.021, 0.69, smooth=True)
    colors = ("#30502e", "#436934", "#5a7536", "#638336", "#7b9740", "#a5b946", "#c5bc5a")

    def branch(a, b, radius, end):
        # The branch collar flares around its parent. Axial end rings
        # prevent the bevels at a fork catching the sun like a cut dowel.
        axis = (b-a).normalized()
        u = axis.orthogonal().normalized()
        v = axis.cross(u)
        rings, paint = [], []
        for distance, width in ((-.27*radius,radius*1.11),(.59*radius,radius),
                                ((b-a).length + end*.38,end)):
            section = []
            for i in range(9):
                angle = tau*i/9
                p = u*cos(angle) + v*sin(angle)
                section.append(a + axis*distance + p*width*(1 + .092*sin(5*angle)))
                paint.append(tint("#796247", .85 + .23*cos(angle*4) + .14*sin(3*angle)))
            rings.append(section)
        wood.loft(rings, paint)

    def spray(batch, origin, rng, n, size, compact=0):
        # Slender lanceolate foliage and short leaflets catch the light at
        # different angles. Keep open pockets at the branch junctions.
        phase = rng.uniform(0,tau)
        for j in range(n):
            a = phase + j*2.39996 + rng.uniform(-.35,.35)
            rise = rng.uniform(-.85,.77)
            direction = (radial(a) + UP*rise).normalized()
            cross = radial(a + pi/2)
            length = size * rng.uniform(.46, 1.06)
            color = colors[int(max(0, min(6, 2.9 + rise * 1.85 + rng.uniform(-1.77, 2.02))))]
            target = batch if j < compact else detail
            leaf(target, origin, direction*length, cross, length*rng.uniform(.144,.253),
                 color, rng.uniform(-.31,.104))
            if j%3 != 1:
                side = -1 if j%2 else 1
                offset = direction*length*.27
                small = (direction + cross*side*.83 - UP*.16).normalized()
                leaf(target, origin + offset, small*length*.56, small.cross(UP).normalized(),
                     length*.135, color, -.23)
    for i, (x, z, h) in enumerate(
        [(-8.8, -15.2, 4.85), (8.8, -15.2, 4.63), (-8.8, -22.1, 4.18), (8.8, -22.1, 5.51)]
    ):
        rng = Random(1934 + i)
        origin = Vector((x, 0.883, z))
        wood.box(origin, (4.267, .17, 2.882), "#453a29")
        # A rebated coping contains the soil over the concrete plinth.
        for s in (-1, 1):
            plaster.box((x, .955, z+s*1.486), (4.528,.095,.152), LIME)
            plaster.box((x+s*2.18,.955,z), (.168,.095,2.826), LIME)
            brass.box((x,.918,z+s*1.55), (4.51,.026,.025), METAL)
            brass.box((x+s*2.25,.918,z), (.024,.026,3.11), METAL)
        trunk = [
            origin,
            origin + UP * h * 0.241 + RIGHT * 0.083,
            origin + UP * h * 0.436 - FRONT * 0.173,
            origin + UP * h * 0.609 + RIGHT * 0.185,
            origin + UP * h * 0.952,
        ]
        # Sweep one trunk through the branch origins. A common perimeter
        # at each joint keeps the crown connected, even on the lower tier.
        rings, pigment = [], []
        for j in range(4):
            for f in (0., .22, .48, .76, 1.) if j == 3 else (0., .22, .48, .76):
                radius = .167 - (j+f)*.035 + .102*max(0.,1.-(j+f)*2)**2
                center = trunk[j].lerp(trunk[j+1], f)
                ring = []
                for n in range(18):
                    a = tau*n/18 + .11*(j+f)
                    ring.append(center + radial(a)*radius*(1+.08*cos(7*a)))
                    pigment.append(tint("#775d42", .91+.19*sin(a*6.13)+.13*cos(2*a)))
                rings.append(ring)
        wood.loft(rings, pigment)
        for j in range(13):
            t = j / 12
            a = j * 2.39996 + i
            out = Vector((cos(a), 0, sin(a)))
            across = Vector((-sin(a), 0, cos(a)))
            k = min(3, 1 + int(t * 2.65))
            p = trunk[k].lerp(trunk[k + 1], rng.random() * 0.665)
            q = origin + out * rng.uniform(0.48, 0.982) * (1.33 - t) + UP * h * (0.49 + 0.37 * t)
            tip = q + out * rng.uniform(0.512, 0.859) + UP * rng.uniform(0.357, 0.692)
            branch(p, q, 0.078, 0.057)
            branch(q, tip, 0.057, 0.024)
            spray(leaves, tip, rng, 12, .377, 8)
            for m in range(6):
                start = q.lerp(tip, m / 7)
                end = (
                    start
                    + across * rng.uniform(-0.678, 0.69)
                    + out * rng.uniform(0.143, 0.448)
                    + UP * rng.uniform(0.191, 0.725)
                )
                branch(start, end, 0.029, 0.012)
                spray(leaves, end, rng, 16, .469, 13)
                spray(leaves, start.lerp(end, .486), rng, 7, .327, 5)
                spray(detail, end + across * .043, rng, 9, .31)
                spray(detail, start.lerp(end, .722), rng, 7, .23)
        # Uneven clumps of strappy leaves, with blue agapanthus above the
        # front of the planter. The soil surface is 0.968 m above the floor.
        for j in range(72):
            a = j * 2.4 + rng.uniform(-.15,.15)
            r = rng.uniform(.48,1.02)
            if j<34:
                r = rng.uniform(.84,1.05)
            p = origin + Vector((1.92 * cos(a) * r, .079, 1.19 * sin(a) * r))
            for k in range(9):
                angle = a + k*2.4
                direction = radial(angle)
                cross = direction.cross(UP)
                reach = rng.uniform(.114,.394)
                rise = rng.uniform(.147,.497) * (1.42 - reach)
                width = rng.uniform(.015, .036)
                step = UP * rise + direction * reach
                mid = p + .22*step + UP * .145
                curl = p + .625*step + UP * .161
                end = p + step
                blade = rng.choice(("#637342","#3b673a","#729340","#53783d","#87a859","#507543"))
                edge.add([p + width*cross*.45, p - width*cross*.45, mid+width*cross, mid-width*cross,
                          curl+.68*width*cross, curl-.68*width*cross, end],
                         [(0,2,3,1),(2,4,5,3),(4,6,5)], [tint(blade, l) for l in (.29,.35,.78,.82,1.33,1.07,.95)])
            if j < 18 and j%3!=1:
                head = p + UP * rng.uniform(.51,.82) + radial(a) * .14
                edge.beam(p,head,.01,.012,"#79935c")
                for k in range(14):
                    sprig = radial(2.4*k)
                    v = (sprig + UP * (k/5 - .16)).normalized() * rng.uniform(.063,.124)
                    color = rng.choice(("#7d83cb", "#a0a4e4", "#d6e5f4", "#6066bd"))
                    leaf(edge, head, v, sprig.cross(UP), .029, color, -.061)
                    leaf(detail, head + .21 * v, .89 * v, sprig.cross(UP).cross(v).normalized(),
                         .026, "#acb8f7", -.16)
    # Pool end caps and precast path joints. The animated water and the
    # edging use the same dimensions in ModernExterior.tsx.
    for z in (-11.896, -25.509):
        plaster.box((0, 0.084, z), (5.241, 0.3, 0.229), LIME)
    for side in (-1, 1):
        for j in range(10):
            z = -11.404 - j * 1.787
            plaster.box((4.444 * side, -0.059, z), (3.527, 0.079, 1.754), LIME if j % 2 else "#c3bcb0")
            brass.box((2.894 * side, 0.003, z), (0.04, 0.04, 1.751), BRONZE)


def wind_garden(w):
    """Laminated, folded leaves turn on a stainless sleeve at the west pool walk."""
    support = w.batch("Sculpture court", .06, .73, bevel=.019)
    metal = w.batch("Rotor bearings", .61, .29)
    vanes = w.batch("Cobalt folios", .45, .29, smooth=True)
    fittings = w.batch("Gallery fittings", .32, .42, detail=True)
    center = Vector((-4.73, 0, -15.2))
    support.box(center + UP * .071, (1.63,.198,1.63), "#737571")
    support.box(center + UP * .246, (1.57,.171,1.57), LIME)
    metal.lathe(center, [(.46,.325),(.412,.385),(.251,.424),(.139,.49),(.139,2.984),
                         (.148,3.031),(.114,3.092)], METAL, 32)
    for i in range(8):
        a = i * tau / 8
        metal.lathe(center + Vector((.349*cos(a),.354,.349*sin(a))), [(.028,0),(.028,.053)], BRONZE, 6)
    for y in (.481, 2.945):
        metal.band(center + UP * y, .168,.078,.056, BRASS, 32)
    for y in (.554,2.87):
        vanes.band(center + UP * y,.178,.043,.086,"#20527e",32)
    # Two tapered, twisted leaves on opposite sides of the axis. The dark
    # return, silver leading edge and light inner facet stay part of the rotor.
    for sign in (-1,1):
        def foil(i,u,v,sign=sign):
            t = i / 48
            bow = sin(pi * t)
            a = -1.07 + t * 2.28
            radial = Vector((cos(a),0,sin(a))) * sign
            cross = Vector((-sin(a),0,cos(a))) * sign
            width = .106 + .426 * bow ** .64
            arc = .156 + 1.032 * bow ** .913
            return (center + UP*(.564 + 2.303*t + .115*u*bow) + radial*(arc + .251*width*(1-u*u) + v)
                    + cross*width*u)
        for left, right, color in [(-1,-.91, "#d0e2df"), (-.91,-.33, "#14508d"),
                                    (-.33,.26, BLUE), (.26,.94, "#298ebd"), (.94,1,"#71c1d6")]:
            rings = [[foil(i,u,v) for u,v in ((left,-.042),(left,.042),(right,.042),(right,-.042))]
                     for i in range(49)]
            vanes.loft(rings,color)
    metal.lathe(center, [(.113,3.047),(.087,3.103),(.039,3.132)], BRASS, 24)
    # Carry the entire glazed pavilion, including the part beyond the east
    # edge of the main paving. Four columns meet the existing canopy soffit.
    support.box((12.62,-.37,-29.5), (16.72,.597,8.12), "#aaa89d")
    support.box((12.62,.03,-29.5), (16.59,.226,7.91), "#c4bcaa")
    for x in (5.81,19.21):
        for z in (-26.72,-32.28):
            metal.box((x,1.519,z), (.169,2.804,.169), METAL)
    # Low teak seats on the raised planter plinths. Bronze brackets connect
    # every slat to the stone below and shadow gaps break up the solid edge.
    for s in (-1,1):
        for k in range(5):
            support.box((s * (6.557 + .139*k), .862,-18.711), (.124,.088,2.365), OAK[2 + (k % 3)])
        for z in (-19.623,-17.796):
            metal.box((s*6.82,.646,z),(.55,.39,.139),METAL)
            fittings.box((s*6.82,.819,z),(.749,.049,.21),BRONZE)
    for z in (-11.85,-25.55):
        for k in range(-9,10):
            fittings.box((k*.251,.236,z),(.204,.009,.053),"#717873")

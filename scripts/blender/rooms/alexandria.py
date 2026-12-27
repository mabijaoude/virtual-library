"""An imaginary Hellenistic research hall, with a polychrome harbor loggia."""

from math import cos, pi, sin, tau
from random import Random

from atelier import UP, Vector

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
                carving.box(
                    (x + 0.49 * cos(a), 7.314, z + 0.49 * sin(a)),
                    (0.48, 0.1, 0.135),
                    STONE if j % 2 else SEA,
                    (0, -a, 0),
                )
    # Warm shaded terracotta oil vessels sit at the ends of the writing tables.
    for sign in (-1, 1):
        x = sign * 4.71
        paint.lathe(
            (x, 0.9, -7.21),
            [
                (0.12, 0),
                (0.15, 0.036),
                (0.086, 0.1),
                (0.084, 0.19),
                (0.18, 0.31),
                (0.19, 0.41),
                (0.11, 0.46),
                (0.06, 0.55),
                (0.075, 0.59),
            ],
            OCHRE,
            24,
        )
        gold.band((x, 1.255, -7.21), 0.187, 0.021, 0.036, INK, 24)
        gold.band((x, 1.49, -7.21), 0.076, 0.021, 0.032, GOLD, 24)
        for dx in (-1, 1):
            paint.tube(
                [
                    (x + dx * 0.12, 1.18, -7.21),
                    (x + dx * 0.258, 1.3, -7.21),
                    (x + dx * 0.242, 1.409, -7.21),
                    (x + dx * 0.058, 1.43, -7.21),
                ],
                0.021,
                OCHRE,
            )
        for j in range(3):
            p = (sign * (2.84 + 0.062 * j), 0.962 + 0.095 * (j == 2), -7.28 + (j % 2) * 0.13)
            paint.lathe(p, [(0.059, -0.294), (0.059, 0.294)], STONE, 12, (1, 0, 0))
            gold.band(p, 0.059, 0.009, 0.038, OCHRE, 12, (1, 0, 0))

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
    cargo = w.batch("Amphorae in transit", rough=0.73)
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
                                (0.076, 0.676), (0.077, 0.852), (0.105, 0.867), (0.104, 0.91)], color, 12)
                cargo.band(p + UP * 0.509, 0.238, 0.014, 0.07, "#603226", 12)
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
    trunk = w.batch("Fibrous palm bark", rough=0.94)
    crown = w.batch("Quayside fronds", rough=0.83)
    rand = Random(9)
    for x, z, h, lean in [(-10.3, -15.9, 5.55, 0.83), (-12.6, -18.3, 4.06, -0.43),
                          (11.1, -18.3, 5.1, -0.66), (13.6, -19.6, 6.23, 0.18)]:
        base = Vector((x, 0.252, z))
        trunk.lathe(base, [(0.97, 0), (0.86, 0.23), (0.88, 0.33), (0.78, 0.352)], "#cfa87b", 18)
        trunk.lathe(base, [(0.72, 0.351), (0.718, 0.362)], "#715338", 18)
        def stem(t):
            return base + Vector((lean * t * (2 - t), h * t, 0.23 * t * t))
        for i in range(23):
            t = i / 23
            axis = stem(t + 1/23) - stem(t)
            r = 0.22 - 0.071 * sin(t * pi)
            trunk.lathe(stem(t), [(r, -0.02), (r + 0.03, axis.length * 0.78), (r, axis.length)],
                        rand.choice(["#906442", "#684731", "#7c5938", "#9c7150"]), 9, axis)
        for j in range(17):
            a, t = 2.4 * j + x, j / 17
            d = Vector((cos(a), 0, sin(a)))
            across = d.cross(UP)
            length = (2.6 - t**3 * 1.47) * rand.uniform(0.82, 1.13)
            rise = (0.77 + t * 1.65) * length**0.4
            def spine(u):
                return stem(1) + d * (length * u) + UP * (rise * u - (2.22 - t * 0.75) * u**2)
            crown.tube([spine(i / 7) for i in range(8)], 0.024, "#95823f", across, sides=4)
            colors = (["#938144", "#807034", "#71632d"] if j < 3 else
                      ["#648139", "#4a672d", "#526d2d", "#818c36", "#758d3c"])
            for sign in (-1, 1):
                for k in range(14):
                    u = 0.06 + k * 0.063 + 0.009 * sign
                    size = (0.148 + 0.335 * sin(pi * u)) * rand.uniform(0.86, 1.15)
                    tip = spine(u + 0.11) + (across * sign - UP * rand.uniform(0.54, 1.06)) * size
                    ridge = (spine(u) + tip) / 2 + UP * 0.07
                    # A closed wedge reads correctly from the water and from the loggia.
                    crown.add([spine(u), spine(u + 0.073), tip, ridge, ridge - UP * 0.018],
                              [(0, 1, 3), (1, 2, 3), (2, 0, 3), (1, 0, 4), (2, 1, 4), (0, 2, 4)],
                              rand.choice(colors))

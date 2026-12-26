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

"""A Georgian chimneypiece, glazed transoms and a metalwork gallery."""

from math import cos, pi, sin, tau
from random import Random

from atelier import FRONT, RIGHT, UP, Vector

OAK = "#633827"
WALNUT = "#43251f"
REED = "#99613e"
GOLD = "#ca9551"
LIGHT = "#efc77a"
SOAP = "#dbc8a2"
BONE = "#f2e3c7"
VEIN = "#b8a789"
GREEN = "#224a41"
IRON = "#332727"


def frame(b, x, y, z, width, height, border, depth, color):
    dx, dy = width / 2, height / 2
    b.rail(
        [(x - dx, y - dy, z), (x - dx, y + dy, z), (x + dx, y + dy, z), (x + dx, y - dy, z)],
        border,
        depth,
        color,
        FRONT,
        True,
    )


def furnish(w):
    stone = w.batch("Carved chimneypiece", 0.015, 0.47, bevel=0.011)
    brass = w.batch("Patinated bronze fittings", 0.38, 0.36)
    detail = w.batch("Chased relief", 0.31, 0.42, detail=True)
    joinery = w.batch("Raised panel joinery", 0.015, 0.61)
    brick = w.batch("Smoke fired brick", rough=0.91)
    rng = Random(1791)
    # Firebrick in running bond, seen behind the animated grate. All faces
    # clear the existing ash bed and the moving tips of the flames.
    for row in range(11):
        for j in range(7):
            left = -1.21 + j * 0.404 - 0.202 * (row % 2)
            a, b = max(-1.2, left), min(1.2, left + 0.396)
            if b <= a:
                continue
            brick.box(
                ((b + a) / 2, 0.39 + row * 0.17, -9.696),
                (b - a, 0.159, 0.042),
                rng.choice(("#552a24", "#3e231d", "#4a2926", "#6d3324")),
            )
    stone.box((0, 0.075, -9.52), (4.81, 0.15, 1.82), VEIN)
    stone.box((0, 0.174, -9.53), (4.74, 0.062, 1.75), SOAP)
    stone.box((0, 0.22, -9.41), (2.52, 0.07, 1.11), "#4a3930")
    # Independent jambs with stepped slips, fluting, capital and plinth.
    for side in (-1, 1):
        x = side * 1.72
        stone.box((x, 1.32, -9.56), (0.96, 2.26, 0.61), VEIN)
        stone.box((x, 1.32, -9.29), (0.63, 2.22, 0.32), SOAP)
        stone.box((side * 1.29, 1.31, -9.29), (0.109, 2.2, 0.18), BONE)
        stone.box((side * 2.1, 1.28, -9.34), (0.125, 2.3, 0.27), BONE)
        for y, width, h, depth, color in (
            (0.33, 0.91, 0.26, 0.57, SOAP),
            (0.49, 0.84, 0.07, 0.6, BONE),
            (0.585, 0.72, 0.115, 0.51, VEIN),
            (2.11, 0.74, 0.12, 0.56, VEIN),
            (2.205, 0.84, 0.08, 0.62, BONE),
            (2.31, 0.97, 0.12, 0.6, SOAP),
        ):
            stone.box((x, y, -9.35), (width, h, depth), color)
        for j in range(-2, 3):
            stone.lathe(
                (x + j * 0.105, 0, -9.134),
                [(0.019, 0.64), (0.039, 0.73), (0.039, 1.99), (0.019, 2.065)],
                BONE,
                10,
            )
        # Rococo paterae carried through into the frieze.
        brass.band((x, 2.69, -9.048), 0.174, 0.026, 0.04, GOLD, 32, FRONT)
        for j in range(10):
            a = j * tau / 10
            detail.box(
                (x + cos(a) * 0.094, 2.69 + sin(a) * 0.094, -9.016), (0.124, 0.041, 0.044), LIGHT, (0, 0, a)
            )
        brass.lathe((x, 2.69, -9.025), [(0.059, -0.05), (0.046, 0.04)], GOLD, 20, FRONT)
    for y, width, h, depth, color in (
        (2.306, 2.56, 0.246, 0.59, VEIN),
        (2.44, 4.56, 0.13, 0.69, BONE),
        (2.706, 4.47, 0.435, 0.73, SOAP),
        (2.928, 4.64, 0.08, 0.86, VEIN),
        (3.03, 4.8, 0.129, 0.96, SOAP),
        (3.118, 4.87, 0.055, 0.99, BONE),
        (3.21, 5.02, 0.129, 1.106, SOAP),
    ):
        stone.box((0, y, -9.42), (width, h, depth), color)
    frame(brass, 0, 2.69, -9.04, 2.77, 0.315, 0.025, 0.026, GOLD)
    for j in range(-9, 10):
        brass.box((j * 0.14, 2.69, -9.029), (0.091, 0.091, 0.034), GOLD, (0, 0, pi / 4))
    for j in range(-19, 20):
        stone.box((j * 0.12, 2.965, -8.958), (0.081, 0.146, 0.137), BONE)
    # The grate supports the runtime logs. Brass fender and turned andirons
    # stand forward of the fire plane to keep the hearth legible in profile.
    for y in (0.39, 0.55, 0.702):
        brass.box((0, y, -9.29), (2.09, 0.059, 0.064), IRON)
    for i in range(-5, 6):
        brass.beam((i * 0.184, 0.33, -9.275), (i * 0.194, 0.805, -9.26), 0.042, 0.057, IRON)
        brass.box((i * 0.186, 0.67, -9.476), (0.055, 0.069, 0.406), IRON)
    brass.box((0, 0.27, -8.82), (2.51, 0.113, 0.109), GOLD)
    for side in (-1, 1):
        x = side * 0.98
        brass.lathe(
            (x, 0, -9.175),
            [
                (0.11, 0.2),
                (0.135, 0.271),
                (0.096, 0.35),
                (0.072, 0.4),
                (0.053, 0.85),
                (0.096, 0.93),
                (0.043, 0.985),
                (0.11, 1.05),
                (0.124, 1.132),
                (0.08, 1.21),
                (0.017, 1.27),
            ],
            GOLD,
            20,
        )
        brass.box((side * 1.2, 0.27, -9.031), (0.11, 0.113, 0.43), GOLD)
    # Paneled overmantel recessed behind the original oil painting.
    frame(joinery, 0, 4.628, -10.29, 4.29, 2.368, 0.21, 0.511, OAK)
    frame(brass, 0, 4.628, -10.153, 4.031, 2.11, 0.045, 0.142, GOLD)
    for side in (-1, 1):
        x = side * 2.775
        joinery.box((x, 3.66, -10.408), (0.53, 7.28, 0.333), OAK)
        for dx in (-0.21, -0.125, 0.125, 0.21):
            joinery.box((x + dx, 3.56, -10.208), (0.052, 6.51, 0.111), REED)
        for y in (0.24, 5.87, 6.08, 7.078):
            joinery.box((x, y, -10.155), (0.761, 0.17, 0.22), WALNUT)
            brass.box((x, y + 0.061, -10.043), (0.785, 0.028, 0.056), GOLD)
    # Rain-blue transoms above the shelf crowns; the view through each pane
    # is the room's own backplate, rendered separately at run time.
    for x in (-5.6, 5.6):
        frame(joinery, x, 6.671, -10.323, 4.3, 1.144, 0.145, 0.3, OAK)
        frame(brass, x, 6.671, -10.208, 4.128, 1.012, 0.036, 0.092, GOLD)
        for j in range(-4, 5):
            joinery.box((x + j * 0.46, 6.67, -10.321), (0.043, 1.038, 0.119), WALNUT)
        joinery.box((x, 6.82, -10.304), (4.18, 0.063, 0.154), WALNUT)
        for j in range(-4, 5):
            detail.box((x + j * 0.46, 6.44, -10.272), (0.161, 0.161, 0.047), GOLD, (0, 0, pi / 4))
    frame(joinery, 0, 6.654, -10.373, 4.49, 0.94, 0.095, 0.27, REED)
    frame(brass, 0, 6.654, -10.227, 4.306, 0.773, 0.046, 0.058, GOLD)
    for j in range(-3, 4):
        brass.box((j * 0.525, 6.655, -10.38), (0.34, 0.34, 0.32), GOLD, (0, 0, pi / 4))
    gallery(joinery, brass, detail)
    textiles(w)


def gallery(wood, brass, detail):
    # A real apron under each rail keeps the gallery legible from below.
    for side in (-1, 1):
        x = side * 8.07
        for y, depth, color in ((6.081, 0.048, REED), (6.205, 0.062, GOLD), (7.107, 0.078, WALNUT)):
            wood.box((x - side * 0.062, y, 0), (0.217, depth, 20.42), color)
        for k in range(-10, 11):
            brass.lathe(
                (x, 0, k),
                [
                    (0.081, 6.205),
                    (0.072, 6.29),
                    (0.041, 6.38),
                    (0.055, 6.479),
                    (0.033, 6.543),
                    (0.033, 6.83),
                    (0.059, 6.895),
                    (0.062, 7.02),
                ],
                GOLD,
                10,
            )
            if k == 10:
                continue
            points = [
                (x, 6.598 + cos(a * tau / 24) * 0.33, k + 0.5 + sin(a * tau / 24) * 0.362) for a in range(24)
            ]
            brass.rail(points, 0.029, 0.032, GOLD, RIGHT, True)
            for t in (-1, 1):
                detail.beam(
                    (x, 6.24, k + (t + 1) * 0.5), (x, 6.956, k + 0.5 - t * 0.5), 0.026, 0.034, REED, RIGHT
                )
    # Wainscoting, tall recessed panels and a broken pediment behind visitors.
    for side in (-1, 1):
        for x in (3.36, 5.42, 7.48, 9.08):
            width = 1.91 if x < 9 else 0.91
            for y, h in ((0.866, 1.251), (3.721, 3.74), (6.401, 0.97)):
                wood.box((x * side, y, 10.347), (width, h, 0.132), OAK)
                frame(wood, x * side, y, 10.271, width - 0.081, h - 0.079, 0.125, 0.107, WALNUT)
                frame(wood, x * side, y, 10.203, width - 0.204, h - 0.202, 0.046, 0.058, REED)
                frame(detail, x * side, y, 10.214, width - 0.379, h - 0.387, 0.027, 0.041, GOLD)
        for y in (0.114, 1.674, 5.822, 7.11):
            wood.box((side * 5.916, y, 10.256), (7.31, 0.149, 0.278), WALNUT)
            brass.box((side * 5.916, y + 0.067, 10.108), (7.31, 0.031, 0.045), GOLD)
        wood.beam((side * 2.533, 4.9, 10.126), (side * 0.54, 5.767, 10.126), 0.162, 0.37, REED)
        brass.beam((side * 2.533, 4.87, 9.933), (side * 0.54, 5.737, 9.933), 0.039, 0.044, GOLD)
    wood.box((0, 4.782, 10.224), (5.11, 0.219, 0.401), OAK)
    frame(wood, 0, 6.4, 10.261, 4.423, 0.944, 0.094, 0.166, REED)
    brass.band((0, 5.479, 10.16), 0.399, 0.073, 0.118, GOLD, 40, FRONT)
    wood.lathe((0, 5.479, 10.234), [(0.38, -0.213), (0.38, 0.022)], GREEN, 40, FRONT)
    for i in range(12):
        a = i * tau / 12
        brass.box((cos(a) * 0.224, 5.479 + sin(a) * 0.224, 9.995), (0.236, 0.046, 0.079), LIGHT, (0, 0, a))
    # Plaster rounds, inset brass fillets and suspended chandelier.
    for x in (-7.2, -3.6, 0, 3.6, 7.2):
        wood.box((x, 7.166, 0), (0.131, 0.052, 21.064), REED)
    for z in (-8, -4, 0, 4, 8):
        wood.box((0, 7.111, z), (19.022, 0.048, 0.153), REED)
    for x in (-5.4, -1.8, 1.8, 5.4):
        for z in (-6, -2, 2, 6):
            for r, h, color in ((1.262, 7.419, VEIN), (1.179, 7.399, BONE)):
                wood.band((x, h, z), r, 0.081, 0.09, color, 40)
            detail.band((x, 7.388, z), 1.112, 0.027, 0.067, GOLD, 40)
    brass.lathe(
        (0, 0, 0),
        [
            (0.048, 5.535),
            (0.161, 5.674),
            (0.213, 5.81),
            (0.194, 5.94),
            (0.098, 6.031),
            (0.06, 6.57),
            (0.126, 6.68),
            (0.052, 6.78),
            (0.054, 6.943),
            (0.325, 7.08),
            (0.412, 7.133),
        ],
        GOLD,
        32,
    )
    for i in range(8):
        a = i * tau / 8
        v = Vector((cos(a), 0, sin(a)))
        brass.tube(
            [
                v * r + UP * y
                for r, y in ((0.1, 5.811), (0.39, 5.69), (0.716, 5.661), (0.931, 5.728), (1.05, 5.944))
            ],
            0.043,
            GOLD,
            v.cross(UP),
        )
        if not i % 2:
            brass.beam(v * 0.084 + UP * 6.672, v * 1.012 + UP * 5.954, 0.024, 0.024, GOLD)
        brass.lathe(v * 1.05, [(0.047, 5.436), (0.102, 5.576), (0.052, 5.738), (0.047, 5.906)], LIGHT, 12)


def textiles(w):
    wool = w.batch("Knotted wool", 0, 0.95)
    pile = w.batch("Rug flowers", 0, 0.94, detail=True)
    for sign in (-1, 1):
        for i in range(-10, 11):
            x, z = i * 0.377, 1.3 + sign * 2.13
            wool.box((x, 0.032, z), (0.161, 0.004, 0.161), "#a36b48", (0, pi / 4, 0))
            pile.box((x, 0.035, z), (0.103, 0.005, 0.103), GREEN, (0, pi / 4, 0))
        for j in range(-5, 6):
            wool.box((sign * 3.986, 0.032, 1.3 + j * 0.384), (0.161, 0.004, 0.161), "#a36b48", (0, pi / 4, 0))
        for i in range(121):
            pile.box((sign * 4.64, 0.014, -1.39 + i * 0.0448), (0.134, 0.018, 0.024), VEIN)
    for x in (-1.0, 1.0):
        for z in (0.77, 1.63):
            wool.lathe(
                (x, 0, z),
                [(0.106, 0.04), (0.147, 0.111), (0.102, 0.194), (0.109, 0.46), (0.159, 0.586), (0.102, 0.704)],
                REED,
                16,
            )
    # The reading lamp and loose paper stay on top of the leather blotter.
    wool.box((0, 0.962, 1.2), (1.94, 0.004, 0.832), GREEN)
    wool.rail(
        [(-0.913, 0.966, 0.838), (0.913, 0.966, 0.838), (0.913, 0.966, 1.562), (-0.913, 0.966, 1.562)],
        0.013,
        0.003,
        GOLD,
        UP,
        True,
    )

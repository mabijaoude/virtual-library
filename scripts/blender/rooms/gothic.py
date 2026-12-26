"""Quadripartite rib vaults and a carved stone surround for the painted rose."""

from itertools import pairwise
from math import cos, pi, sin, sqrt, tau

from atelier import FRONT, RIGHT, UP, Vector

ASH = "#788599"
LIGHT = "#9baac0"
DARK = "#38435a"
STONE = "#64738a"
BRASS = "#c69b59"
GILT = "#edd092"
IRON = "#293142"
RUBY = "#902e41"
BLUE = "#234c86"

Z = (-13.5, -8.28, -4.14, 0, 4.14, 8.28, 13.5)
HALF_WIDTH = 4.0
# Concentrate samples at the steep springing of the arch. All four webs
# share the same normalized ordinates, so the seam tracks its diagonal rib.
SAMPLES = [sin(pi * i / 24) for i in range(-12, 13)]


def height(u, v):
    t = min(abs(u), abs(v))
    pointed = sqrt(max(0, (1 - t) * (1 + 0.61 * t)))
    return 6.83 + 3.39 * pointed + 0.42 * (1 - max(abs(u), abs(v)))


def lancet(batch, x, y, z, dx, spring, rise, width, color, side=False):
    def point(u, h):
        return (x, h, z + u) if side else (x + u, h, z)

    pts = (
        [point(-dx, y)]
        + [point(dx * t, spring + rise * sqrt(max(0, (1 - abs(t)) * (1 + 0.33 * abs(t))))) for t in SAMPLES]
        + [point(dx, y)]
    )
    batch.rail(pts, width, width * 1.21, color, RIGHT if side else FRONT)


def furnish(w):
    web = w.batch("Web masonry", 0.02, 0.86)
    ribs = w.batch("Vault mouldings", 0.02, 0.77)
    brass = w.batch("Gilded bosses", 0.31, 0.43)
    deep = w.batch("Vault fillets", 0.08, 0.67, detail=True)
    glass = w.batch("Cobalt lancets", 0, 0.52, glow=("#315383", 0.095))

    for start, end in pairwise(Z):
        z, half = (start + end) / 2, (end - start) / 2
        # A closed shell over the full nave. The diagonal folds meet the four
        # capitals at the corners. Paired ribs extend over the cross-bay joints.
        rings = []
        for v in SAMPLES:
            section = [(HALF_WIDTH * u, height(u, v), z + half * v) for u in SAMPLES]
            rings.append(section + [(HALF_WIDTH, 10.9, z + half * v), (-HALF_WIDTH, 10.9, z + half * v)])
        web.loft(rings, STONE)
        for sx in (-1, 1):
            x = sx * HALF_WIDTH
            for sz in (-1, 1):
                diag = [(x * t, height(t, t) - 0.061, z + sz * half * t) for t in SAMPLES[12:]]
                normal = Vector((sz * half, 0, -x)).normalized()
                ribs.rail(diag, 0.19, 0.218, ASH, normal)
                ribs.tube([(a, b - 0.108, c) for a, b, c in diag], 0.055, LIGHT, normal, 8)
                for sign in (-1, 1):
                    deep.tube(
                        [Vector(p) + normal * (sign * 0.092) - 0.071 * UP for p in diag], 0.031, GILT, normal, 6
                    )
            line = [(x, height(1, t) - 0.015, z + half * t) for t in SAMPLES]
            ribs.rail(line, 0.26, 0.338, ASH, RIGHT)
            ribs.tube([(x - 0.17 * sx, y - 0.086, c) for _, y, c in line], 0.062, LIGHT, RIGHT)
            # Aisle roofs terminate at the opening arch. Spandrels continue
            # to the crown and cut off any line of sight above the aisle.
            web.prism(
                [(x, y + 0.02, c) for _, y, c in line] + [(x, 10.895, z + half), (x, 10.895, z - half)],
                (0.24 * sx, 0, 0),
                STONE,
            )
            web.box((sx * 6.02, 8.282, z), (4.18, 0.243, 2 * half + 0.001), DARK)
            web.box((sx * 4.18, 9.423, z), (0.16, 2.64, 2 * half + 0.001), DARK)
            ribs.box((sx * 5.961, 8.124, z), (4.11, 0.141, 0.145), ASH)
            for i in (-1, 0, 1):
                zz = z + i * 1.164
                glass.box((sx * 7.921, 7.058, zz), (0.094, 1.61, 0.948), BLUE if i else RUBY)
                lancet(ribs, 7.826 * sx, 6.179, zz, 0.526, 7.387, 0.613, 0.111, ASH, True)
                ribs.box((sx * 7.83, 6.205, zz), (0.16, 0.118, 1.096), LIGHT)
                for dz in (-0.201, 0.201):
                    deep.box((sx * 7.839, 6.985, zz + dz), (0.087, 1.423, 0.049), IRON)
        # A gilt key, four lobes and an inset red stone.
        brass.lathe(
            (0, 0, z),
            [(0.093, 10.089), (0.238, 10.131), (0.294, 10.244), (0.285, 10.42), (0.208, 10.596)],
            BRASS,
            24,
        )
        brass.lathe((0, 0, z), [(0.081, 10.055), (0.121, 10.088), (0.116, 10.138)], RUBY, 16)
        for j in range(4):
            a = j * tau / 4
            ribs.band((0.331 * cos(a), 10.305, z + 0.331 * sin(a)), 0.174, 0.067, 0.17, LIGHT, 20)

    for z in Z:
        points = [(u * HALF_WIDTH, height(u, 1) - 0.05, z) for u in SAMPLES]
        ribs.rail(points, 0.267, 0.322, LIGHT)
        for sz in (-1, 1):
            ribs.tube([(x, y - 0.086, z + 0.151 * sz) for x, y, _ in points], 0.073, ASH)
            deep.tube([(x, y - 0.028, z + 0.207 * sz) for x, y, _ in points], 0.031, GILT, sides=6)
        if abs(z) > 12:
            web.box((0, 9.51, z * 0.983), (16.328, 2.966, 0.372), STONE)
        for sign in (-1, 1):
            x = sign * HALF_WIDTH
            if abs(z) > 12:
                # Responds are set into the two end walls.
                ribs.box((x, 7.01, z * 0.98), (0.56, 1.64, 0.542), ASH)
                continue
            ribs.lathe(
                (x, 0, z),
                [
                    (0.583, 0.008),
                    (0.583, 0.128),
                    (0.521, 0.181),
                    (0.505, 0.283),
                    (0.452, 0.339),
                    (0.438, 0.522),
                ],
                ASH,
                8,
                phase=pi / 8,
            )
            ribs.lathe(
                (x, 0, z),
                [(0.421, 6.206), (0.449, 6.372), (0.53, 6.437), (0.595, 6.681), (0.638, 6.725), (0.65, 6.849)],
                LIGHT,
                12,
            )
            for j in range(8):
                a = j * tau / 8
                p = Vector((x + 0.394 * cos(a), 0, z + 0.394 * sin(a)))
                ribs.lathe(
                    p,
                    [(0.102, 0.262), (0.128, 0.404), (0.08, 0.497), (0.08, 6.123), (0.122, 6.23), (0.1, 6.41)],
                    LIGHT if j % 2 else ASH,
                    10,
                )
                deep.lathe(p, [(0.09, 6.31), (0.155, 6.436), (0.187, 6.526), (0.118, 6.61)], GILT, 10)
            for y, r in ((0.372, 0.52), (6.293, 0.538), (6.696, 0.638)):
                brass.band((x, y, z), r, 0.079, 0.043, BRASS, 24)
    rose(web, ribs, brass, deep)
    nave(ribs, brass, deep)


def rose(web, ribs, brass, deep):
    # The runtime artwork is a 1.91 m radius disk in the XY plane.
    # Keep the entire painted pattern free of opaque bars or lintels.
    center = Vector((0, 5.95, -12.896))
    for r, width, z, color in (
        (2.05, 0.238, 0, ASH),
        (2.205, 0.142, 0.055, DARK),
        (2.302, 0.144, 0.089, LIGHT),
    ):
        ribs.band(center + FRONT * z, r, width, 0.364, color, 72, FRONT)
    brass.band(center + FRONT * 0.231, 2.132, 0.038, 0.076, GILT, 72, FRONT)
    for i in range(36):
        a = i * tau / 36
        v = Vector((cos(a), sin(a), 0))
        ribs.box(center + v * 2.294 + FRONT * 0.224, (0.28, 0.39, 0.191), LIGHT if i % 3 else ASH, (0, 0, a))
        if not i % 3:
            brass.lathe(
                center + v * 2.311 + FRONT * 0.33,
                [(0.107, -0.078), (0.11, 0.01), (0.043, 0.132)],
                BRASS,
                8,
                FRONT,
            )
        deep.band(center + v * 2.031 + FRONT * 0.186, 0.073, 0.036, 0.045, GILT, 12, FRONT)
    # A blind arcade under the rose keeps the end of the nave open.
    for i in range(-2, 3):
        x = i * 0.927
        web.box((x, 1.41, -13.015), (0.86, 2.35, 0.144), DARK)
        lancet(ribs, x, 0.239, -12.815, 0.433, 2.21, 0.912, 0.107, ASH)
        for side in (-1, 1):
            lancet(deep, x + side * 0.181, 0.423, -12.846, 0.161, 1.931, 0.402, 0.041, LIGHT)
        brass.band((x, 2.474, -12.825), 0.122, 0.033, 0.076, BRASS, 20, FRONT)
        ribs.box((x, 0.146, -12.81), (0.927, 0.289, 0.36), ASH)
    for s in (-1, 1):
        # Nave-facing stone profiles around both painted night views.
        x = s * 3.85
        lancet(ribs, x, 3.12, 12.797, 1.136, 6.38, 1.665, 0.167, LIGHT)
        for j in (-1, 1):
            lancet(ribs, x + j * 0.515, 3.184, 12.788, 0.478, 6.061, 0.926, 0.075, ASH)
        ribs.box((x, 3.152, 12.788), (2.43, 0.216, 0.22), LIGHT)
        ribs.band((x, 7.129, 12.784), 0.285, 0.071, 0.092, ASH, 28, FRONT)
        for i in range(3):
            a = i * tau / 3 + pi / 2
            brass.band(
                (x + 0.112 * cos(a), 7.129 + 0.112 * sin(a), 12.75), 0.119, 0.023, 0.06, BRASS, 16, FRONT
            )
        ribs.box((s * 6.413, 4.07, 13.044), (2.669, 8.089, 0.333), STONE)
        for i in (-1, 1):
            xx = s * 6.413 + i * 0.622
            web.box((xx, 3.761, 12.832), (1.052, 5.856, 0.089), DARK)
            lancet(ribs, xx, 0.731, 12.73, 0.576, 6.092, 1.34, 0.126, ASH)
            ribs.box((xx, 0.53, 12.772), (1.3, 0.5, 0.287), ASH)
    for width, y, depth, color in (
        (2.183, 5.183, 0.202, LIGHT),
        (2.35, 5.19, 0.081, ASH),
        (2.463, 5.19, 0.061, BRASS),
    ):
        lancet(ribs, 0, 0, 12.734, width, y, 2.836, depth, color)
    # Recessed fan over the iron grille. The actual night windows stay clear.
    ribs.box((0, 5.25, 12.719), (4.46, 0.195, 0.244), LIGHT)
    for x in (-1.116, 0, 1.116):
        h = 2.121 if not x else 1.187
        ribs.box((x, 5.249 + h / 2, 12.771), (0.088, h, 0.136), ASH)
    brass.band((0, 6.586, 12.657), 0.838, 0.053, 0.107, BRASS, 40, FRONT)
    for j in range(6):
        a = j * tau / 6
        ribs.band((0.519 * cos(a), 6.586 + 0.519 * sin(a), 12.705), 0.318, 0.055, 0.112, ASH, 20, FRONT)


def nave(ribs, brass, deep):
    # Dark iron suspension from the actual centre rib to the candle wheel.
    brass.lathe(
        (0, 0, 0),
        [
            (0.027, 5.815),
            (0.126, 6.074),
            (0.152, 6.249),
            (0.051, 6.435),
            (0.051, 9.822),
            (0.261, 9.989),
            (0.335, 10.12),
        ],
        IRON,
        16,
    )
    for y in (6.13, 6.387, 7.532, 8.765, 9.884):
        brass.band((0, y, 0), 0.142 if y < 6.4 else 0.084, 0.046, 0.071, BRASS, 16)
    for i in range(8):
        a = i * tau / 8
        v = Vector((cos(a), 0, sin(a)))
        brass.beam(UP * 6.27, v * 1.25 + UP * 6.238, 0.047, 0.05, IRON)
        if not i % 2:
            brass.beam(v * 1.216 + UP * 6.235, UP * 7.533, 0.026, 0.026, BRASS)
        brass.lathe(v * 1.25, [(0.023, 5.944), (0.094, 6.084), (0.042, 6.178), (0.066, 6.249)], BRASS, 10)
    for side in (-1, 1):
        for z in (-7.2, 0, 7.2):
            x = side * 3.14
            brass.lathe(
                (x, 0, z),
                [
                    (0.162, 0.073),
                    (0.147, 0.137),
                    (0.099, 0.199),
                    (0.061, 0.298),
                    (0.05, 0.959),
                    (0.084, 1.126),
                    (0.051, 1.182),
                    (0.12, 1.382),
                ],
                BRASS,
                12,
            )
            deep.band((x, 1.36, z), 0.13, 0.027, 0.072, GILT, 20)
        for x in (1.351, 1.476):
            brass.box((side * x, 0.027, 0.8), (0.031, 0.004, 22.972), BRASS)
        for k in range(-17, 21):
            z = 0.6 * k
            brass.box((side * 1.258, 0.028, z), (0.097, 0.005, 0.097), GILT, (0, pi / 4, 0))
            deep.box((side * 1.258, 0.031, z), (0.057, 0.004, 0.057), RUBY, (0, pi / 4, 0))
        for z in Z[1:-1]:
            ribs.box((side * HALF_WIDTH, 0.008, z), (1.377, 0.016, 1.377), DARK, (0, pi / 4, 0))
            brass.band((side * HALF_WIDTH, 0.021, z), 0.651, 0.043, 0.02, BRASS, 8)

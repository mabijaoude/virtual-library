"""Octagonal salon. The brasswork takes its geometry from the eight walls."""

from math import cos, pi, sin, tau

from atelier import FRONT, RIGHT, UP, Vector

OCHRE = "#ae7135"
CHAMPAGNE = "#f8d693"
GILT = "#e8b760"
CREAM = "#ffdfae"
IVORY = "#ead9b4"
ENAMEL = "#176655"
JADE = "#27856e"
INK = "#29312c"
EBONY = "#33241b"
COPPER = "#a9572f"
PITCH = pi / 4


def radial(a):
    return Vector((sin(a), 0, cos(a)))


def furnish(w):
    rails = w.batch("Champagne fillets", 0.38, 0.31, bevel=0.006)
    wood = w.batch("Reeded lacquer", 0.115, 0.36, bevel=0.01)
    milk = w.batch("Veined alabaster", 0.02, 0.32, glow=("#ffd598", 0.86))
    accent = w.batch("Amber glass", 0.08, 0.32, glow=("#ffae55", 0.32))
    enamel = w.batch("Malachite", 0.08, 0.32)
    fine = w.batch("Engraved chases", 0.48, 0.28, detail=True)
    inlay = w.batch("Marble and mother of pearl", 0.11, 0.47)
    crown(rails, wood, milk, accent, enamel, fine)
    piers(wood, rails, milk, accent, fine)
    dial(rails, wood, milk, enamel, fine)
    furnishings(rails, wood, milk, enamel, accent, fine)
    compass(inlay)


def crown(rails, wood, milk, accent, enamel, fine):
    # Octagon sizes are circumscribed radii, matching the stepped backing.
    for radius, y in ((7.4, 7.105), (5.8, 6.855), (4.2, 6.605)):
        for r, offset, width, h, c, finish in [
            (radius - 0.065, -0.025, 0.166, 0.079, GILT, rails),
            (radius + 0.018, 0.096, 0.062, 0.131, CREAM, milk),
            (radius - 0.264, -0.028, 0.047, 0.073, CHAMPAGNE, rails),
            (radius - 0.354, -0.024, 0.066, 0.058, ENAMEL, enamel),
        ]:
            corners = [radial((i + 0.5) * PITCH) * r + UP * (y + offset) for i in range(8)]
            finish.rail(corners, width, h, c, UP, closed=True)
    for i in range(8):
        a = i * PITCH
        out, side = radial(a), radial(a + pi / 2)
        # A separate sunburst in each panel. Dark fillets divide the
        # alabaster and amber panes so the radial pattern reads against light.
        for base, limit, y, span, count in (
            (1.24, 3.43, 6.558, 1.355, 7),
            (3.934, 5.00, 6.815, 1.941, 7),
            (5.415, 6.494, 7.067, 2.554, 5),
        ):

            def p(d, x, h=0, *, out=out, side=side, y=y):
                return out * d + side * x + UP * (y + h)

            for j in range(count):
                u = j - (count - 1) / 2
                x, step = u * 2 * span / count, span / count
                l = limit - 0.177 * abs(u) / count
                start = base + 0.048 * abs(u)
                material, color = (
                    (milk, CREAM) if u == 0 else (accent, CHAMPAGNE) if j % 2 else (enamel, ENAMEL)
                )
                contour = [
                    p(start, x * 0.24),
                    p(l - 0.143, x - step * 0.79),
                    p(l, x),
                    p(l - 0.143, x + step * 0.79),
                ]
                material.prism(contour, UP * 0.061, color)
                rails.rail(
                    [
                        p(l - 0.12, x - step * 0.84, -0.01),
                        p(l + 0.034, x, -0.01),
                        p(l - 0.12, x + step * 0.84, -0.01),
                    ],
                    0.03,
                    0.043,
                    GILT,
                    UP,
                )
                if abs(u) > 0:
                    fine.beam(
                        p(start + 0.1, x * 0.27, -0.012), p(l - 0.19, x, -0.012), 0.026, 0.026, CHAMPAGNE, UP
                    )
        # Moldings radiate to the eight junctions between the walls.
        v = radial(a + PITCH / 2)
        for d, end, y in (
            (1.26, 4.05, 6.55),
            (4.198, 5.695, 6.797),
            (5.804, 7.261, 7.048),
            (7.41, 9.53, 7.317),
        ):
            rails.beam(v * d + UP * y, v * end + UP * y, 0.123, 0.136, GILT, UP)
        for x in (-2.02, -1.9, 1.9, 2.02):
            wood.beam(
                out * 6.938 + side * x + UP * 7.32, out * 9.172 + side * x + UP * 7.32, 0.091, 0.15, EBONY, UP
            )
            rails.beam(
                out * 6.938 + side * x + UP * 7.224, out * 9.172 + side * x + UP * 7.224, 0.04, 0.047, GILT, UP
            )
    for r, y, h in (
        (1.695, 6.541, 0.145),
        (1.473, 6.358, 0.224),
        (1.116, 6.142, 0.219),
        (0.757, 5.929, 0.217),
        (0.347, 5.746, 0.164),
    ):
        milk.lathe((0, y, 0), [(r * 0.87, -h / 2), (r, -h * 0.16), (r, h / 2)], CREAM, 16)
        rails.band((0, y + h * 0.367, 0), r, 0.066, 0.046, GILT, 16)
        rails.band((0, y - h * 0.48, 0), r * 0.87, 0.053, 0.056, OCHRE, 16)
        for i in range(16):
            v = radial(i * tau / 16)
            rails.beam(v * r + UP * (y + h / 2), v * r + UP * (y - h * 0.164), 0.038, 0.036, GILT, v)
            rails.beam(v * r + UP * (y - h * 0.164), v * (r * 0.87) + UP * (y - h / 2), 0.038, 0.036, GILT, v)
    rails.lathe((0, 5.668, 0), [(0.075, -0.204), (0.207, -0.083), (0.21, 0.059)], GILT, 16)


def piers(wood, rails, milk, accent, fine):
    for i in range(8):
        a = (i + 0.5) * PITCH
        out, side = radial(a), radial(a + pi / 2)

        def p(d, y, x=0, *, out=out, side=side):
            return out * d + UP * y + side * x

        wood.box(p(9.963, 3.281), (0.634, 6.56, 0.337), INK, (0, a, 0))
        for j in range(-2, 3):
            x = j * 0.095
            rails.box(p(9.763, 3.304, x), (0.046, 6.076, 0.091), GILT, (0, a, 0))
            fine.box(p(9.711, 3.304, x), (0.017, 5.573, 0.01), CHAMPAGNE, (0, a, 0))
        for y, d in ((0.15, 9.817), (6.23, 9.791), (6.47, 9.662)):
            rails.box(p(d, y), (0.651, 0.095, 0.195), GILT, (0, a, 0))
        # Fan-shaped capitals above the shelf crowns.
        for j in range(-3, 4):
            v = p(9.135 + abs(j) * 0.1, 7.323, j * 0.271)
            mat = milk if j == 0 else accent if j % 2 else rails
            mat.beam(p(9.62, 6.479, j * 0.049), v, 0.138, 0.094, CREAM if j % 2 or j == 0 else GILT, out)
        # Narrow fluted lintel over each pair of shelf ends.
        a = i * PITCH
        out, side = radial(a), radial(a + pi / 2)
        for y, d, c in ((6.392, 9.15, CHAMPAGNE), (6.79, 9.11, GILT), (7.156, 9.112, OCHRE)):
            rails.box(p(d, y), (7.596, 0.052, 0.235), c, (0, a, 0))
        for j in range(-15, 16):
            fine.box(p(9.188, 6.978, j * 0.229), (0.083, 0.308, 0.105), GILT, (0, a, 0))
    # Inlaid fan over the leaves, clear of the door reveal and handles.
    for i in range(-6, 7):
        x = i * 0.292
        m = accent if i % 2 else rails
        m.prism(
            [
                (x * 0.326, 4.937, 9.14),
                (x - 0.128, 5.941 - 0.082 * abs(i), 9.14),
                (x, 6.194 - 0.103 * abs(i), 9.14),
                (x + 0.128, 5.941 - 0.082 * abs(i), 9.14),
            ],
            (0, 0, 0.132),
            CHAMPAGNE if i % 2 else GILT,
        )


def dial(rails, wood, milk, enamel, fine):
    # Fixed setting around the runtime directory. The shaft and rotors turn
    # inside the collar. The upper and lower bearings have a 0.7 m bore.
    wood.lathe((0, 0, 0), [(0.829, 0.515), (0.844, 0.613), (0.779, 0.752), (0.689, 0.789)], INK, 16)
    for r, y, w, h, finish, c in [
        (0.982, 0.129, 0.091, 0.037, rails, GILT),
        (0.832, 0.569, 0.098, 0.032, rails, CHAMPAGNE),
        (0.777, 0.697, 0.119, 0.048, milk, CREAM),
        (0.736, 0.776, 0.077, 0.043, rails, GILT),
        (0.736, 0.909, 0.074, 0.054, rails, GILT),
        (0.733, 3.731, 0.077, 0.093, rails, GILT),
        (0.739, 3.822, 0.065, 0.052, milk, CREAM),
        (0.725, 3.92, 0.113, 0.083, rails, OCHRE),
        (0.59, 4.08, 0.092, 0.049, rails, GILT),
        (0.463, 4.24, 0.066, 0.055, rails, GILT),
    ]:
        finish.band((0, y, 0), r, w, h, c, 32)
    for i in range(8):
        a = (i + 0.5) * PITCH
        v, side = radial(a), radial(a + pi / 2)
        for j in range(-1, 2):
            for base, s in ((0.648, 1), (3.947, -1)):
                length = 0.913 - 0.254 * abs(j)
                q = v * 0.749 + side * j * 0.086 + UP * base
                rails.box(q + UP * s * length * 0.5, (0.074, length, 0.103), GILT, (0, a, 0))
                milk.box(
                    q + UP * s * length * 0.58 + v * 0.056, (0.032, length * 0.744, 0.024), CREAM, (0, a, 0)
                )
            q = v * 0.817 + side * j * 0.118 + UP * 0.312
            rails.box(q, (0.058, 0.28 - abs(j) * 0.067, 0.231), OCHRE, (0, a, 0))
        enamel.box(v * 0.714 + UP * 2.312, (0.068, 2.875, 0.038), ENAMEL, (0, a, 0))
        for j in range(-4, 5):
            f = radial(a + j * PITCH / 9)
            fine.box(f * 0.833 + UP * 0.608, (0.026, 0.095, 0.028), CHAMPAGNE, (0, a + j * PITCH / 9, 0))


def furnishings(rails, wood, milk, enamel, accent, fine):
    # Mushroom lamps fit the 48 cm tabletops. Keep an open reading surface
    # on their inward side and silhouette the shades against the walnut.
    for sign in (-1, 1):
        table = Vector((sign * 3.85, 0, -1.65))
        rails.band(table + UP * 0.768, 0.476, 0.027, 0.039, GILT, 32)
        c = table + RIGHT * (0.12 * sign) + UP * 0.83 - FRONT * 0.09
        wood.lathe(c, [(0.174, 0), (0.174, 0.024), (0.143, 0.055), (0.064, 0.069)], INK, 24)
        rails.lathe(
            c,
            [(0.124, 0.044), (0.075, 0.079), (0.035, 0.118), (0.031, 0.33), (0.119, 0.367), (0.108, 0.391)],
            GILT,
            24,
        )
        milk.lathe(
            c,
            [(0.274, 0.375), (0.28, 0.399), (0.251, 0.457), (0.207, 0.5), (0.132, 0.541), (0.035, 0.559)],
            CREAM,
            32,
        )
        for r, y in ((0.28, 0.38), (0.237, 0.477), (0.041, 0.558)):
            rails.band(c + UP * y, r, 0.022, 0.02, GILT, 32)
        for j in range(8):
            out = radial(j * PITCH)
            fine.rail(
                [
                    c + out * r + UP * y
                    for r, y in ((0.278, 0.391), (0.25, 0.46), (0.209, 0.5), (0.132, 0.542), (0.027, 0.562))
                ],
                0.012,
                0.012,
                GILT,
                out.cross(UP),
            )
        rails.lathe(c, [(0.033, 0.543), (0.027, 0.587), (0.012, 0.607)], GILT, 16)
        # Porcelain coffee service.
        cup = table + Vector((-0.202 * sign, 0.833, 0.143))
        enamel.lathe(cup, [(0.086, 0), (0.132, 0.021), (0.127, 0.03), (0.081, 0.019)], IVORY, 24)
        enamel.lathe(
            cup, [(0.058, 0.017), (0.068, 0.033), (0.078, 0.125), (0.066, 0.125), (0.059, 0.059)], IVORY, 24
        )
        wood.lathe(cup, [(0.064, 0.089), (0.065, 0.112)], EBONY, 24)
        rails.band(cup + UP * 0.121, 0.076, 0.007, 0.007, GILT, 24)
        enamel.tube(
            [
                cup + Vector((sign * (0.067 + sin(j * pi / 10) * 0.051), 0.079 + cos(j * pi / 10) * 0.034, 0))
                for j in range(11)
            ],
            0.009,
            IVORY,
        )


def compass(inlay):
    # A matching eight-point wind rose. All tesserae stay below the plinth.
    for radial_step, r, width, c in (
        (64, 1.097, 0.113, INK),
        (64, 1.215, 0.069, GILT),
        (64, 2.293, 0.039, INK),
        (64, 2.413, 0.044, INK),
        (64, 2.612, 0.19, ENAMEL),
        (64, 2.764, 0.065, GILT),
        (64, 2.859, 0.057, INK),
        (64, 6.42, 0.041, INK),
        (64, 6.506, 0.081, GILT),
        (64, 6.608, 0.064, INK),
    ):
        inlay.band((0, 0.009, 0), r, width, 0.016, c, radial_step)
    for i in range(16):
        a = PITCH * i / 2
        out, side = radial(a), radial(a + pi / 2)

        def p(d, x=0, *, out=out, side=side):
            return out * d + side * x + UP * 0.019

        end = 1.91 if i % 2 else 2.359
        for s in (-1, 1):
            inlay.prism([p(1.266), p(1.538, s * 0.165), p(end)], -UP * 0.022, GILT if s > 0 else INK)
        if i % 2:
            continue
        inlay.prism([p(2.866), p(3.429, 0.158), p(4.178), p(3.429, -0.158)], -UP * 0.022, INK)
        for s in (-1, 1):
            inlay.rail(
                [p(3.23, s * 0.193), p(3.703, s * 0.193), p(4.238, s * 0.044), p(6.388, s * 0.044)],
                0.043,
                0.013,
                OCHRE,
                UP,
            )
        inlay.box(p(3.445) + UP * 0.006, (0.119, 0.013, 0.119), CHAMPAGNE, (0, a + pi / 4, 0))
        for j in range(5):
            v = radial(a + j * PITCH / 5)
            inlay.box(v * 2.611 + UP * 0.017, (0.079, 0.014, 0.079), IVORY, (0, a + j * PITCH / 5 + pi / 4, 0))

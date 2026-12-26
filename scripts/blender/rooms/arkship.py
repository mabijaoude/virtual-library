"""A pressure gallery with a starboard lantern walk and a brass transit circle."""

from math import cos, sin, tau

from atelier import RIGHT, UP, Vector

BONE = "#bdcbd0"
BLUE = "#5b7589"
SEAL = "#142532"
BRASS = "#dc9252"
ICE = "#8aefff"
HONEY = "#ffce82"


def furnish(w):
    shell = w.batch("Promenade ribs", 0.31, 0.48)
    trim = w.batch("Promenade porcelain", 0.18, 0.37, bevel=0.012)
    amber = w.batch("Pilot lamps", glow=(HONEY, 1.5))
    ice = w.batch("Light guides", glow=(ICE, 1.15))
    hardware = w.batch("Shutter hardware", 0.47, 0.38, detail=True)

    # One curved section serves the pressure shell, gasket and internal ribs.
    def arc(z, offset):
        return [(x, 7.78 - 0.0091 * x * x + offset, z) for x in range(-11, 12)]

    shell.rail(arc(0, 0), 0.22, 27.7, "#3e5469")
    for z in (-13.65, 13.65):
        edge = arc(z, 0)
        shell.prism(edge + [(11, 6.54, z), (-11, 6.54, z)], (0, 0, 0.16), BLUE)
    for z in (-11.7, -8.85, -6, -3.15, -0.3, 2.55, 5.4, 8.25, 11.1):
        shell.rail(arc(z, -0.19), 0.23, 0.32, SEAL)
        shell.rail(arc(z, -0.31), 0.085, 0.41, BLUE)
        shell.rail(arc(z, -0.36), 0.03, 0.07, BONE)
    for x in (-7.45, -2.3, 2.3, 8.65):
        y = 6.7 if abs(x) > 3 else 7.2
        shell.box((x, y + 0.11, 0), (0.52, 0.32, 27.4), SEAL)
        for dx in (-0.23, 0.23):
            trim.box((x + dx, y - 0.04, 0), (0.045, 0.06, 27.4), BLUE)
        if abs(x) < 3:
            for i in range(8):
                amber.box((x, y - 0.06, (i - 3.5) * 3.2), (0.095, 0.04, 2.96), HONEY)
    # Recessed longitudinal service trunk and lamp bodies.
    for z in (-7.2, 7.2):
        for x, light in ((-7.2, amber), (7.8, ice)):
            trim.lathe(
                (x, 5.48, z),
                [
                    (0.38, 0.04),
                    (0.44, 0.13),
                    (0.36, 0.23),
                    (0.14, 0.33),
                    (0.14, 1.12),
                    (0.3, 1.17),
                    (0.3, 1.72),
                ],
                BLUE,
            )
            light.lathe((x, 5.48, z), [(0.25, 0), (0.34, 0.05), (0.34, 0.1)], BONE)
    for x in (-0.74, 0.74):
        shell.box((x, 7.17, 0), (0.16, 0.6, 27.4), BLUE)
        shell.box((x, 6.89, 0), (0.08, 0.05, 27.4), BRASS)
    for i in range(-12, 13):
        shell.box((0, 7.22, i * 1.08), (1.4, 0.2, 1.02), "#4c6170")
        for j in range(-3, 4):
            hardware.box((0, 7.11, i * 1.08 + j * 0.108), (0.94, 0.024, 0.042), SEAL)

    # Deep octagonal lights. Four stowed shutters leave a full centre pane
    # on the planet bearing, including in portrait orientation.
    for z in (-8.85, -3.15, 2.55, 8.25):

        def frame(x, inset, *, z=z):
            a = 2.84 - inset
            b = 2.35 - inset
            return [
                (x, 3.18 + h, z + s)
                for s, h in (
                    (-a, -b + 0.55),
                    (-a + 0.55, -b),
                    (a - 0.55, -b),
                    (a, -b + 0.55),
                    (a, b - 0.55),
                    (a - 0.55, b),
                    (-a + 0.55, b),
                    (-a, b - 0.55),
                )
            ]

        shell.rail(frame(10.7, 0.1), 0.22, 0.54, SEAL, RIGHT, True)
        trim.rail(frame(10.45, 0.14), 0.18, 0.35, BONE, RIGHT, True)
        shell.rail(frame(10.31, 0.05), 0.046, 0.09, BRASS, RIGHT, True)
        shell.rail(frame(10.53, 0.26), 0.08, 0.09, BLUE, RIGHT, True)
        ice.box((10.26, 5.34, z), (0.04, 0.054, 3.85), ICE)
        trim.box((10.4, 0.43, z), (0.33, 0.78, 5.54), BLUE)
        shell.box((10.217, 0.45, z), (0.04, 0.48, 5.15), SEAL)
        ice.box((10.18, 0.18, z), (0.03, 0.05, 4.9), ICE)
        for i in range(-8, 9):
            shell.box((10.18, 0.48, z + i * 0.28), (0.075, 0.31, 0.2), BLUE, (0.19, 0, 0))
        for offset in (-1.85, 1.85):
            trim.box((10.28, 0.97, z + offset), (0.32, 0.22, 0.36), BRASS)
            hardware.lathe((10.08, 0.97, z + offset), [(0.07, 0), (0.07, 0.08)], SEAL, 8, RIGHT)
        for i in range(4):
            shell.box((11.39 + i * 0.41, 5.42, z), (0.38, 0.12, 5.44), BLUE)
        for offset in (-2.58, 2.58):
            hardware.beam((10.88, 4.38, z + offset), (12.6, 5.46, z + offset), 0.14, 0.15, BONE)
    for z in (-11.7, -6, -0.3, 5.4, 11.1):
        trim.rail([(8.42, 6.94, z), (9.44, 6.74, z), (10.36, 5.42, z), (10.36, 0.3, z)], 0.34, 0.38, BLUE)
        shell.beam((9.38, 6.58, z), (10.18, 5.42, z), 0.065, 0.44, BRASS)
        for y in (0.48, 1.52, 4.88, 5.36):
            hardware.lathe((10.155, y, z), [(0.067, 0), (0.067, 0.05)], BONE, 8, RIGHT)
    for z in (-12.45, -6.15, -0.05, 6.05, 12.35):
        trim.rail([(-10.44, 0.08, z), (-10.44, 5.66, z), (-9.57, 6.67, z), (-8.3, 6.95, z)], 0.32, 0.43, BLUE)
        amber.box((-10.26, 3.24, z), (0.04, 2.92, 0.058), HONEY)

    # Keyed plates and flush floor lights run out to the transfer lock.
    for x in (-5.2, 5.2):
        for dx in (-0.145, 0.145):
            shell.box((x + dx, 0.006, 0), (0.04, 0.009, 26.9), SEAL)
        for i in range(-6, 7):
            z = i * 2.06
            shell.box((x, 0.009, z), (0.5, 0.015, 0.18), SEAL)
            amber.box((x, 0.022, z), (0.38, 0.015, 0.055), HONEY)
    for i in range(-6, 7):
        shell.box((0, 0.004, i * 2.06), (20.94, 0.006, 0.021), "#364857")
    for x in (-9.25, -7.24, -3.16, 0, 3.16, 7.24, 9.25):
        shell.box((x, 0.003, 0), (0.018, 0.005, 27.4), "#384853")
    for sign in (-1, 1):
        for x in (-8.9, -6.26, 6.26, 8.9):
            if sign == 1 and abs(x) == 6.26:
                continue
            trim.box((x, 3.46, sign * 13.42), (2.31, 5.95, 0.22), BLUE)
            shell.box((x, 3.54, sign * 13.29), (2.04, 5.24, 0.09), SEAL)
            for i in range(7):
                shell.box((x, 1.35 + i * 0.72, sign * 13.21), (1.89, 0.66, 0.1), "#465d6f")
            ice.box((x - 0.77, 3.4, sign * 13.14), (0.04, 2.22, 0.04), ICE)
    for x in (-5.03, 5.03):
        trim.box((x, 3.64, -13.09), (0.49, 3.96, 0.38), BLUE)
        for i in range(13):
            (ice if x > 0 else amber).box((x, 2.14 + 0.25 * i, -12.89), (0.29, 0.075, 0.03), BONE)

    # The aft lock has a gasket, status slots and a bevelled pressure crown.
    for x in (1.29, 7.21):
        trim.box((x, 2.37, 13.2), (0.32, 4.71, 0.42), BLUE)
        for i in range(9):
            ice.box((x, 1.68 + i * 0.18, 12.97), (0.17, 0.062, 0.05), ICE)
    trim.rail(
        [(1.29, 4.54, 13.2), (2.05, 5.45, 13.2), (6.45, 5.45, 13.2), (7.21, 4.54, 13.2)], 0.34, 0.42, BLUE
    )
    amber.box((4.25, 5.45, 12.97), (3.75, 0.07, 0.04), HONEY)
    # The moving orbital display hangs within a fixed meridian, with a real
    # opening through the centre. The reading-platform collar carries ticks.
    origin = (7.75, 0, 0)
    trim.lathe(
        origin,
        [
            (0.68, 0.33),
            (0.68, 0.4),
            (0.52, 0.49),
            (0.3, 0.54),
            (0.24, 1.11),
            (0.5, 1.26),
            (0.54, 1.32),
            (0.49, 1.45),
        ],
        BLUE,
        40,
    )
    for y, r in ((0.4, 0.69), (1.34, 0.55)):
        amber.band((7.75, y, 0), r, 0.035, 0.041, HONEY)
    axis = Vector((-0.83, 0, 0.56)).normalized()
    center = Vector((7.75, 2.66, 0))
    trim.band(center, 1.17, 0.13, 0.13, BRASS, 80, axis)
    ice.band(center, 1.09, 0.022, 0.052, ICE, 80, axis)
    for j in range(72):
        a = tau * j / 72
        direction = UP * cos(a) + axis.cross(UP) * sin(a)
        shell.beam(
            center + axis * 0.071 + direction * 1.11,
            center + axis * 0.071 + direction * (1.23 if j % 6 == 0 else 1.17),
            0.019,
            0.013,
            SEAL,
            axis,
        )
    for y in (1.53, 3.83):
        trim.lathe((7.75, y, 0), [(0.12, -0.14), (0.16, -0.1), (0.16, 0.1), (0.11, 0.16)], BRASS)

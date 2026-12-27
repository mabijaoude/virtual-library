"""Polar observatory. The survey dish and its support stand outside the seal."""

from math import cos, pi, sin, tau

from atelier import FRONT, RIGHT, UP, Vector

PORCELAIN = "#e2e5df"
TITANIUM = "#92a4ae"
GRAPHITE = "#32414b"
SEAL = "#101d24"
OCHRE = "#ec8e32"
LIGHT = "#f8f4dc"


def furnish(w):
    hull = w.batch("Habitat enamel", 0.11, 0.54, bevel=0.015)
    deck = w.batch("Survey deck plates", 0.28, 0.61)
    lamps = w.batch("Observatory task lights", glow=(LIGHT, 1.68))
    grips = w.batch("Safety handholds", 0.26, 0.43)
    bolts = w.batch("Hex socket fittings", 0.48, 0.41, detail=True)

    # The central Earthwatch pane spans the table and the rover sightline.
    for center, span in ((-6.68, 3.1), (0, 10.26), (6.68, 3.1)):

        def rim(inset, z, *, span=span, center=center):
            a, b = span / 2 - inset, 2.425 - inset
            chamfer = min(0.79, a * 0.41)
            return [
                (center + x, 3.12 + y, z)
                for x, y in (
                    (-a + chamfer, -b),
                    (a - chamfer, -b),
                    (a, -b + chamfer),
                    (a, b - chamfer),
                    (a - chamfer, b),
                    (-a + chamfer, b),
                    (-a, b - chamfer),
                    (-a, -b + chamfer),
                )
            ]

        deck.rail(rim(0.09, -10.4), 0.24, 0.48, SEAL, FRONT, True)
        hull.rail(rim(0.11, -10.2), 0.18, 0.28, PORCELAIN, FRONT, True)
        deck.rail(rim(0.22, -10.26), 0.072, 0.13, TITANIUM, FRONT, True)
        deck.rail(rim(0.28, -10.38), 0.05, 0.08, SEAL, FRONT, True)
        for x, y, z in rim(0.11, -10.05):
            bolts.lathe((x, y, z), [(0.048, -0.025), (0.048, 0.017)], GRAPHITE, 6, FRONT)
    for x in (-8.24, -5.13, 5.13, 8.24):
        hull.box((x, 3.1, -10.29), (0.24, 5.0, 0.53), TITANIUM)
        for y in (1.38, 4.81):
            deck.box((x, y, -10), (0.3, 0.46, 0.08), OCHRE)
        grips.tube(
            [
                (x, 1.3, -10.1),
                (x, 1.36, -9.91),
                (x, 1.43, -9.84),
                (x, 2.36, -9.84),
                (x, 2.43, -9.91),
                (x, 2.49, -10.1),
            ],
            0.048,
            OCHRE,
            RIGHT,
        )
    for x in (-6.2, -3.1, 0, 3.1, 6.2):
        hull.box((x, 0.45, -10.18), (3.04, 0.68, 0.23), PORCELAIN)
        deck.box((x, 0.43, -10.04), (2.54, 0.36, 0.06), SEAL)
        for y in (0.31, 0.39, 0.47, 0.55):
            deck.box((x, y, -10), (2.5, 0.04, 0.07), TITANIUM)
        hull.box((x, 5.96, -10.07), (3.02, 0.56, 0.42), PORCELAIN)
        lamps.box((x, 5.78, -9.83), (2.52, 0.046, 0.05), LIGHT)

    # A modular blanket of acoustic cassettes wraps around the annular lab light.
    for z in (-7.12, -2.31, 2.5, 7.21):
        for x in (-8.6, -5.65, -2.82, 0, 2.82, 5.65, 8.6):
            if abs(x) < 1 and abs(z) < 3:
                continue
            hull.box((x, 6.42, z), (2.7, 0.28, 4.37), "#a6b6bd")
            deck.box((x, 6.24, z), (2.52, 0.11, 4.17), GRAPHITE)
            hull.box((x, 6.17, z), (2.4, 0.1, 4.05), PORCELAIN)
            if abs(x) == 5.65:
                for dx in (-0.78, 0.78):
                    deck.box((x + dx, 6.1, z), (0.37, 0.09, 3.59), GRAPHITE)
                    lamps.box((x + dx, 6.04, z), (0.23, 0.06, 3.38), LIGHT)
            else:
                for i in range(-3, 4):
                    deck.box((x, 6.105, z + i * 0.14), (1.55, 0.034, 0.053), "#65737c")
    for z in (-9.55, -4.7, 0.1, 4.9, 9.55):
        deck.box((0, 6.25, z), (20.64, 0.12, 0.26), GRAPHITE)
        for sign in (-1, 1):
            hull.rail(
                [(sign * 10.4, 5.58, z), (sign * 9.5, 6.1, z), (sign * 8.3, 6.25, z)], 0.25, 0.22, TITANIUM
            )
    for r, y, width, height, color in (
        (1.87, 5.72, 0.46, 0.32, GRAPHITE),
        (1.88, 5.88, 0.5, 0.09, PORCELAIN),
        (1.87, 5.61, 0.5, 0.055, OCHRE),
    ):
        deck.band((0, y, 0.2), r, width, height, color, 64)
    lamps.band((0, 5.54, 0.2), 1.86, 0.26, 0.06, LIGHT, 64)
    for i in range(8):
        a = i * tau / 8
        deck.box((1.84 * cos(a), 6.12, 0.2 + 1.84 * sin(a)), (0.12, 0.67, 0.14), TITANIUM)

    # Flush lockers flank the transfer lock. Nothing projects into the reserve
    # case to the west or into the turning space beside the east case.
    for x in (-1.44, 0.48, 7.49):
        hull.box((x, 3.14, 10.025), (1.87, 5.62, 0.17), GRAPHITE)
        for y in (1.24, 3.1, 4.96):
            hull.box((x, y, 9.915), (1.77, 1.8, 0.16), PORCELAIN)
            deck.box((x, y + 0.5, 9.824), (1.55, 0.067, 0.035), OCHRE)
            deck.box((x - 0.54, y, 9.808), (0.29, 0.53, 0.075), GRAPHITE)
            grips.box((x - 0.54, y, 9.764), (0.1, 0.36, 0.06), TITANIUM)
            for i in range(5):
                deck.box((x + 0.32, y - 0.53 + 0.07 * i, 9.81), (0.65, 0.035, 0.06), GRAPHITE)
            for dx in (-0.76, 0.76):
                for dy in (-0.77, 0.77):
                    bolts.lathe((x + dx, y + dy, 9.84), [(0.033, -0.04), (0.033, 0.01)], TITANIUM, 6, FRONT)
    for x in (1.65, 6.33):
        grips.tube(
            [
                (x, 0.92, 10.08),
                (x, 1, 9.75),
                (x, 1.13, 9.64),
                (x, 3.24, 9.64),
                (x, 3.37, 9.75),
                (x, 3.45, 10.08),
            ],
            0.058,
            OCHRE,
            RIGHT,
        )
    for i in range(-5, 6):
        deck.box((0, 0.004, 1.88 * i), (21, 0.006, 0.024), SEAL)
        deck.box((1.88 * i, 0.003, 0), (0.024, 0.005, 20.3), SEAL)
        for j in range(-4, 5):
            bolts.box((i * 1.88 + 0.09, 0.009, j * 1.88 + 0.09), (0.066, 0.009, 0.066), TITANIUM)
    for x in (-3.36, 3.36):
        deck.box((x, 0.012, 0.24), (0.13, 0.012, 18.62), GRAPHITE)
        deck.box((x, 0.021, 0.24), (0.048, 0.011, 18.62), OCHRE)
        for i in range(-4, 5):
            lamps.box((x, 0.026, 1.88 * i), (0.17, 0.012, 0.064), LIGHT)
    for r in (2.96, 3.06):
        deck.band((0, 0.011, 0.2), r, 0.038, 0.008, TITANIUM, 96)
    for x in (-5.2, 5.2):
        hull.box((x, 0.11, -7.8), (2.27, 0.22, 0.97), GRAPHITE)
        hull.box((x, 0.46, -7.38), (2.1, 0.44, 0.14), TITANIUM)
        for dx in (-1.045, 1.045):
            hull.box((x + dx, 0.75, -7.8), (0.14, 1.24, 0.96), PORCELAIN, (-0.12, 0, 0))
            deck.box((x + dx, 1.08, -7.35), (0.15, 0.36, 0.075), OCHRE)
        for i in range(-6, 7):
            deck.box((x + 0.129 * i, 0.44, -7.3), (0.072, 0.28, 0.032), GRAPHITE)
    survey_dish(w)
    power_station(w)


def survey_dish(w):
    dish = w.batch("Polar tracking station", 0.18, 0.62)
    ribs = w.batch("Antenna feed lines", 0.24, 0.5, detail=True)
    base = Vector((15.1, 0, -47))
    for i in range(4):
        v = Vector((cos(i * pi / 2), 0, sin(i * pi / 2)))
        p = base + v * 1.95
        dish.beam(p - UP * 4, base + UP * 3, 0.21, 0.21, TITANIUM)
        dish.lathe(p, [(0.47, -5), (0.47, 0.11), (0.28, 0.34)], GRAPHITE, 12)
    dish.lathe(base, [(0.75, -4), (0.75, 1.92), (0.9, 2.02), (0.9, 2.35), (0.49, 2.41), (0.49, 4.8)], PORCELAIN)
    dish.lathe(base, [(0.78, 1.45), (0.78, 1.79)], OCHRE)
    dish.lathe(base, [(0.88, 2.84), (0.88, 3.08)], GRAPHITE)
    # Keep the drive skirt above the static bearing. The feed support,
    # reflector and rear ribs all rotate about the optical axis pedestal.
    dish = w.batch("Tracking reflector", 0.19, 0.58)
    center = base + UP * 4.8
    axis = Vector((-0.55, 0.68, 0.48)).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    profile = [(0.27 + i * 0.31, i * i * 0.0085) for i in range(12)]
    dish.lathe(center, profile + [(r, h - 0.08) for r, h in reversed(profile)], PORCELAIN, 48, axis, True)
    dish.band(center + axis * profile[-1][1], profile[-1][0], 0.13, 0.17, TITANIUM, 48, axis)
    for j in range(16):
        radial = u * cos(tau * j / 16) + v * sin(tau * j / 16)
        ribs.tube(
            [center + axis * (h - 0.1) + radial * r for r, h in profile], 0.043, GRAPHITE, axis.cross(radial)
        )
        if j % 4 == 0:
            dish.beam(center + radial * 2.1 + axis * 0.3, center + axis * 3.12, 0.071, 0.071, GRAPHITE)
    dish.lathe(center, [(0.23, 2.75), (0.31, 3.11), (0.18, 3.48)], OCHRE, 16, axis)



def power_station(w):
    """A low polar photovoltaic wing, cable trunks and the azimuth bearing."""
    frame = w.batch("Array battens", .36, .52)
    wafer = w.batch("Monocrystalline cells", .22, .38)
    foil = w.batch("Insulated distribution", .32, .55)
    fine = w.batch("Array harness", .27, .59, detail=True)
    base = Vector((15.1, 0, -47))
    frame.lathe(base, [(.51,3.084),(.71,3.345),(.693,3.77),(.595,3.896)], GRAPHITE, 32)
    frame.band(base+UP*3.617,.715,.092,.21,OCHRE,32)
    frame.band(base+UP*3.83,.704,.128,.089,TITANIUM,32)
    for i in range(18):
        a = i*tau/18
        fine.lathe(base + Vector((.691*cos(a),3.866,.691*sin(a))), [(.041,0),(.041,.06)], SEAL, 6)
    for side in (-1,1):
        p = base + RIGHT * side * 2.62
        foil.box(p, (1.14, 1.68, 1.037), "#b99056")
        for y in (-.727,0,.727):
            frame.box(p+UP*y, (1.19,.086,1.091), TITANIUM)
        for n in (-1,1):
            frame.lathe(p+RIGHT*n*.404, [(.243,-4.41),(.124,-.713)], GRAPHITE,12)
        for i in range(9):
            fine.box(p + UP*(.085+i*.069) + FRONT*.533, (.919,.029,.034),SEAL)

    # Broad rear stiffeners face the habitat. Individual panels face the
    # existing low sun. Truss feet reach through both terrain detail levels.
    mast = Vector((-22.8, 0, -46.6))
    normal = Vector((-82,12,-42)).normalized()
    along = normal.cross(UP).normalized()
    high = along.cross(normal).normalized()
    hub = mast + UP*2.059
    frame.lathe(mast, [(.477,-4.91),(.354,.661),(.202,1.95),(.182,2.29)], PORCELAIN, 16)
    frame.lathe(hub,[ (.431,-.459),(.437,.412)], OCHRE,16,normal)
    for i in range(3):
        a = i*tau/3
        foot = mast + Vector((cos(a)*1.63,0,sin(a)*1.63))
        frame.lathe(foot, [(.352,-4.42),(.298,-.39),(.128,.035)], GRAPHITE,12)
        frame.beam(foot, mast+UP*1.08,.176,.172,TITANIUM)
    frame.beam(hub-along*6.07,hub+along*6.07,.286,.25, TITANIUM,normal)
    for side in (-1,1):
        for wing in range(3):
            c = hub + along * side * (.574 + (wing+.5)*1.92) + normal * .276
            def corner(a,b,d=0, c=c): return c + along*a + high*b + normal*d
            for u in (-.924,0,.924):
                frame.beam(corner(u,-1.585), corner(u,1.585),.073,.104,PORCELAIN,normal)
            for v in (-1.571,1.571):
                frame.beam(corner(-.923,v),corner(.923,v),.068,.096,PORCELAIN,normal)
            for row in range(8):
                for col in range(4):
                    x,y = (col-1.5)*.455,(row-3.5)*.383
                    rect = [corner(x+dx*.219,y+dy*.183) for dx,dy in ((-1,-1),(1,-1),(1,1),(-1,1))]
                    wafer.prism(rect,normal*.039, ("#10213d","#192f50","#203551")[(row+col+wing)%3])
            for i in (-1,1):
                frame.beam(corner(-.813,0,-.132),corner(.797,1.443*i,-.066),.042,.057,TITANIUM,normal)
                fine.beam(corner(-.87,i*1.49,-.072),corner(.817,0,-.086),.027,.034,GRAPHITE,normal)
            foil.beam(corner(-.94,-.32,-.1),corner(.94,-.32,-.1),.069,.059,"#b0864d",normal)
            foil.box(corner(0,-.266,-.173),(.267,.432,.193),GRAPHITE)
            for u in (-.93,.93):
                frame.beam(corner(u,0,-.319),corner(u,0,.071),.133,.144,GRAPHITE,high)
    for side in (-1,1):
        foil.tube([hub + along*side*.8 - normal*.051, hub + along*side*.58 - UP*.55,
                   mast + UP*.648 + along*side*.327, mast + along*side*.414, mast + along*side*.414 - UP*2.6],
                  .062, "#d2a562", normal, 8)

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
    survey_consoles(w)
    survey_dish(w)
    power_station(w)


def survey_consoles(w):
    """Field computers within the two original sealed instrument footprints."""
    shell = w.batch("Survey console armour", .28, .4, bevel=.006)
    trim = w.batch("Survey adjusters", .493, .356, smooth=True)
    lamp = w.batch("Instrument readouts", .08, .3, glow=("#8edeea",1.24))
    for x in (-5.2,5.2):
        # Register the screen frame on the actual twelve-hundredths-radian
        # rake used by the two live topographic displays.
        center = Vector((x,1.05,-7.393))
        normal = FRONT*cos(.12)+UP*sin(.12)
        vertical = UP*cos(.12)-FRONT*sin(.12)
        for side in (-1,1):
            shell.box(center+RIGHT*(side*.924),(.043,.478,.053),TITANIUM,(-.12,0,0))
            shell.box(center+vertical*(side*.222),(1.81,.035,.052),GRAPHITE,(-.12,0,0))
            for i in (-1,1):
                p = center+vertical*(i*.214)+RIGHT*(side*.921)
                trim.lathe(p,[(.012,.017),(.012,.029),(.009,.033)],SEAL,10,normal)
        # Guarded keys, cable recesses, thermal ribs and two knurled wheels.
        shell.box((x,.722,-7.289),(1.922,.083,.237),GRAPHITE)
        shell.box((x,.699,-7.192),(1.947,.061,.048),TITANIUM)
        for i in range(-6,7):
            px = x+i*.102
            shell.box((px,.77,-7.26),(.091,.015,.095),SEAL)
            shell.box((px,.786,-7.26),(.073,.023,.063),
                      OCHRE if not i else TITANIUM if i%4==0 else GRAPHITE)
            if i%3==0:
                lamp.box((px,.799,-7.251),(.033,.004,.008),LIGHT)
        for d in (-1,1):
            p = Vector((x+d*.824,.763,-7.262))
            trim.lathe(p,[(.072,0),(.072,.012),(.057,.019),(.056,.063),
                          (.053,.073),(.039,.076)],TITANIUM,24)
            trim.band(p+UP*.017,.063,.009,.011,OCHRE,26)
            for j in range(16):
                v = FRONT*cos(tau*j/16)+RIGHT*sin(tau*j/16)
                trim.lathe(p+v*.055,[(.0035,.022),(.0035,.058)],GRAPHITE,5)
            shell.box(p+UP*.076+RIGHT*(d*.03),(.039,.003,.009),SEAL)
            side = RIGHT*d
            # The cheek plate projects only 7 cm beyond the original case.
            outer = Vector((x+d*1.118,.723,-7.8))
            shell.box(outer,(.031,.862,.718),GRAPHITE,(-.12,0,0))
            shell.box(outer+side*.019,(.027,.787,.649),TITANIUM,(-.12,0,0))
            for i in range(8):
                shell.box(outer+side*.035+UP*(.071*i-.31),
                          (.025,.029,.47),SEAL,(-.12,0,0))
            for i in (-1,1):
                p = outer+side*.038+FRONT*(i*.262)
                for h in (-.31,.31):
                    trim.lathe(p+UP*h,[(.018,-.015),(.019,.009),(.013,.016)],GRAPHITE,8,side)
            trim.tube([outer+side*r+UP*.248+FRONT*v for r,v in
                      ((.025,-.21),(.061,-.21),(.072,-.187),(.072,.186),(.061,.212),(.026,.212))],
                      .021,OCHRE,UP,10)
            shell.box((x+d*.687,.432,-8.232),(.533,.327,.073),GRAPHITE)
            for i in range(4):
                shell.box((x+d*.688,.341+i*.063,-8.274),(.334,.018,.032),TITANIUM)
        for j in range(4):
            lamp.box((x-.64+.061*j,1.307,-7.432),(.042,.022,.025),LIGHT)
        trim.lathe((x,1.311,-7.459),[(.032,-.945),(.032,.945)],GRAPHITE,12,RIGHT)
        shell.box((x,1.303,-7.895),(1.944,.047,.628),TITANIUM,(-.12,0,0))
        for j in range(20):
            shell.box((x+(j-9.5)*.079,1.33,-7.91),(.036,.009,.373),SEAL,(-.12,0,0))

    # Recessed fittings and seam on the research bench. Leave the entire
    # central volume for the rotating globe and its inclined orbit.
    for side in (-1,1):
        for d in (-1,1):
            shell.box((side*1.227,.769,.2+d*.672),(.406,.058,.028),GRAPHITE)
            for j in (-1,1):
                trim.lathe((side*1.227+.158*j,.769,.2+d*.685),
                           [(.015,-.006),(.015,.012)],TITANIUM,8,FRONT*d)
            shell.box((side*1.441,.858,.2+d*.431),(.039,.012,.254),OCHRE)
        for d in (-1,1):
            x = side*1.211
            shell.box((x,.059,.2+d*.309),(.346,.119,.256),GRAPHITE)
            trim.band((x,.063,.2+d*.309),.143,.027,.024,TITANIUM,24)


def survey_dish(w):
    dish = w.batch("Polar tracking station", 0.18, 0.62, smooth=True)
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
    for h,r in ((.276,.749),(1.34,.775),(1.892,.83),(2.311,.915),(3.076,.877),(3.391,.5)):
        dish.band(base+UP*h,r,.072,.067,TITANIUM,32)
    for j in range(12):
        arm = Vector((cos(tau*j/12),0,sin(tau*j/12)))
        dish.beam(base+UP*1.914+arm*.86,base+UP*3.18+arm*.482,.09,.072,GRAPHITE)
        dish.lathe(base+arm*.764,[(.056,.346),(.056,1.324)],TITANIUM,10)
    for sign in (-1,1):
        for i in range(7):
            dish.beam(base+Vector((sign*1.41,.17+i*.27,.31)),
                      base+Vector((sign*1.41,.17+i*.27,-.31)),.043,.039,OCHRE)
        for z in (-.313,.313):
            dish.tube([base+Vector((sign*u,h,z)) for u,h in
                       ((1.42,-.78),(1.42,1.93),(1.32,2.033),(.833,2.034))],
                      .045,TITANIUM,FRONT,8)
    # Keep the drive skirt above the static bearing. The feed support,
    # reflector and rear ribs all rotate about the optical axis pedestal.
    dish = w.batch("Tracking reflector", 0.19, 0.58, smooth=True)
    center = base + UP * 4.8
    axis = Vector((-0.55, 0.68, 0.48)).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    profile = [(0.27 + i * 0.31, i * i * 0.0085) for i in range(12)]
    dish.lathe(center, profile + [(r, h - 0.08) for r, h in reversed(profile)], PORCELAIN, 48, axis, True)
    dish.lathe(center,[(.381,-.099),(.383,.036),(.329,.097),(.211,.122)],GRAPHITE,40,axis)
    dish.band(center+axis*.063,.357,.037,.044,TITANIUM,40,axis)
    dish.band(center + axis * profile[-1][1], profile[-1][0], 0.13, 0.17, TITANIUM, 48, axis)
    for r,h in profile[2:11:3]:
        dish.band(center+axis*(h+.008),r,.026,.019,"#acb5b8",64,axis)
    for j in range(16):
        radial = u * cos(tau * j / 16) + v * sin(tau * j / 16)
        ribs.tube(
            [center + axis * (h - 0.1) + radial * r for r, h in profile], 0.043, GRAPHITE, axis.cross(radial)
        )
        dish.tube([center+axis*(h+.007)+radial*r for r,h in profile],
                  .013,"#aeb7bb",axis.cross(radial),5)
        if j % 4 == 0:
            dish.beam(center + radial * 2.1 + axis * 0.3, center + axis * 3.12, 0.071, 0.071, GRAPHITE)
    for h,r in ((2.804,.259),(3.125,.309),(3.413,.216)):
        dish.band(center+axis*h,r,.051,.037,GRAPHITE,24,axis)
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

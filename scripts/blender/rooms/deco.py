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
    station_clock(w)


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


def station_clock(w):
    """Four opaline dials on a fixed cage around the revolving register."""
    case = w.batch("Clock gallery brass", .593, .328)
    face = w.batch("Opal dials", .019, .421, glow=("#ffe4bc",.26))
    printwork = w.batch("Railway chapter rings", .112, .517)
    detail = w.batch("Clock rivets", .431, .299, detail=True)
    dark, garnet = "#192623", "#af241a"
    # Compact geometric hour numerals. The cardinal indices stay upright
    # on each face, and all graduations lie on the face side of the opal.
    figures = {
        "1":[(-.009,.022),(.002,.033),(.002,-.032)],
        "2":[(-.016,.017),(-.016,.026),(-.009,.033),(.009,.033),(.016,.026),(.016,.01),
             (-.016,-.022),(-.016,-.032),(.017,-.032)],
        "3":[(-.016,.033),(.016,.033),(.016,.021),(-.001,.001),(.01,.001),(.017,-.008),
             (.017,-.024),(.009,-.032),(-.01,-.032),(-.017,-.024)],
        "6":[(.016,.033),(-.016,.006),(-.016,-.023),(-.009,-.032),(.009,-.032),(.017,-.023),
             (.017,-.006),(.009,.002),(-.016,.002)],
        "9":[(-.015,-.032),(.016,-.006),(.016,.024),(.008,.033),(-.009,.033),(-.017,.024),
             (-.017,.006),(-.009,-.002),(.016,-.002)]
    }
    for s in (-1,1):
        case.band((0,2.294+s*.524,0),.739,.053,.048,GILT,48)
    for i in range(4):
        a = i*pi/2
        out, right = radial(a),radial(a+pi/2)
        pivot = UP*2.294
        def at(x,y,d):
            return pivot+x*right+y*UP+d*out

        # Spandrels land on the fixed flutes both above and below the
        # moving brass scale. The back plates leave a 30 mm running gap.
        for s in (-1,1):
            case.box(at(0,s*.522,.76),(.094,.237,.118),OCHRE,(0,a,0))
            for j in range(-2,3):
                length = .297 - abs(j)*.063
                case.box(at(.086*j,s*(.422+length*.5),.831),
                         (.059,length,.062),CHAMPAGNE if not j else GILT,(0,a,0))
        case.lathe(pivot,[(.46,.803),(.486,.837),(.485,.872),(.462,.921),(.45,.929)],INK,48,out)
        for r,depth,width,col in ((.485,.83,.017,GILT),(.478,.887,.026,OCHRE),
                                  (.456,.928,.024,CHAMPAGNE),(.421,.943,.018,GILT)):
            case.band(at(0,0,depth),r,width,.024,col,56,out)
        face.lathe(pivot,[(.431,.925),(.423,.942),(.408,.945)],"#f3dfb0",64,out)
        for r,wd in ((.396,.005),(.349,.003),(.23,.003)):
            printwork.band(at(0,0,.947),r,wd,.003,INK if r>.24 else OCHRE,64,out)

        for j in range(60):
            theta = j*tau/60
            u = UP*cos(theta) + right*sin(theta)
            length = .052 if not j%5 else .021
            q = at(0,0,.949)+u*.397
            printwork.beam(q-u*length,q,.014 if not j%5 else .005,.006,dark,out)
            if not j%5:
                detail.lathe(at(0,0,.923)+u*.442,[(.01,-.004),(.012,.008),(.008,.015)],GILT,8,out)
                if j%15:
                    printwork.beam(q-u*.127,q-u*.079,.016,.006,dark,out)
                    printwork.beam(q-u*.125+out*.003,q-u*.081+out*.003,.006,.006,GILT,out)
        for label,x,y in (("12",0,.288),("3",.287,0),("6",0,-.288),("9",-.287,0)):
            for j,n in enumerate(label):
                dx = x+(j-.5*(len(label)-1))*.051
                printwork.rail([at(dx+u,y+v,.95) for u,v in figures[n]],.009,.007,dark,out)
        case.lathe(pivot,[(.031,.944),(.02,.989),(.023,.996),(.014,1.006)],GILT,22,out)
        printwork.lathe(pivot,[(.012,1.004),(.009,1.009)],garnet,12,out)

        # All moving parts are separate meshes. Their pivots are defined
        # in room coordinates to survive optimizing and quantizing the GLB.
        for label,length,depth,width,metal in (("hour",.207,.963,.028,.142),
                                              ("minute",.317,.977,.019,.141)):
            hand = w.batch(f"Salon {label} {i}",metal,.316)
            hand.prism([at(x,y,depth) for x,y in ((-width*.44,-.046),(width*.44,-.046),
                         (width*.48,.046),(width,length*.79),(0,length),(-width,length*.79),
                         (-width*.48,.046))],out*.009,dark)
            hand.beam(at(0,.065,depth+.01),at(0,length*.791,depth+.01),width*.48,.003,CHAMPAGNE,out)
        hand = w.batch(f"Salon second {i}",.21,.37)
        hand.beam(at(0,-.099,.996),at(0,.364,.996),.008,.006,garnet,out)
        hand.band(at(0,-.087,.996),.022,.008,.008,garnet,16,out)

    # A small teaspoon rests across the rim of each saucer. The lamps
    # have a pull switch and tiny turned bead at its end.
    silver = w.batch("Cafe silver",.716,.283)
    for s in (-1,1):
        table = Vector((s*3.85,0,-1.65))
        spoon = table+Vector((-.202*s,.863,.241))
        silver.beam(spoon-RIGHT*.106,spoon+RIGHT*.052,.012,.006,"#dad8c7",UP)
        silver.beam(spoon-RIGHT*.114,spoon-RIGHT*.061,.017,.006,"#dad8c7",UP)
        ring = []
        for h,r in ((-.004,.57),(.0,1.),(.003,1.),(.001,.49)):
            ring.append([spoon+RIGHT*(.077+r*.033*cos(j*tau/14))+FRONT*(r*.019*sin(j*tau/14))+UP*h for j in range(14)])
        silver.loft(ring,"#ede6cd")
        c = table + RIGHT*(.19*s)+FRONT*.066
        case.lathe(c,[(.003,1.026),(.003,1.213)],GILT,7)
        case.lathe(c,[(.009,.999),(.016,1.013),(.008,1.028)],CHAMPAGNE,10)
        for j in range(13):
            detail.lathe(c+UP*(1.039+.013*j),[(.004,-.004),(.005,.001),(.002,.006)],CHAMPAGNE,6)

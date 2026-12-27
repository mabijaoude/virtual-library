"""A Georgian chimneypiece, glazed transoms and a metalwork gallery."""

import math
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
    # The grate supports the split elm logs. Brass fender and turned andirons
    # stand forward of the firebox to keep the hearth legible in profile.
    for y in (0.39, 0.55, 0.702):
        brass.box((0, y, -9.29), (2.09, 0.059, 0.064), IRON)
    for i in range(-5, 6):
        brass.beam((i * 0.184, 0.33, -9.275), (i * 0.194, 0.805, -9.26), 0.042, 0.057, IRON)
        brass.box((i * 0.186, 0.67, -9.476), (0.055, 0.069, 0.406), IRON)
    brass.box((0, 0.27, -8.82), (2.51, 0.113, 0.109), GOLD)
    for side in (-1, 1):
        x = side * 0.98
        standard = w.batch("Brass fire dogs", .664, .314, smooth=True)
        standard.lathe((x,0,-9.175),[
            (.109,.197),(.136,.219),(.142,.241),(.141,.267),(.129,.293),
            (.104,.316),(.091,.343),(.091,.367),(.106,.374),(.105,.391),
            (.09,.404),(.067,.423),(.056,.511),(.045,.788),(.062,.836),
            (.089,.852),(.089,.88),(.073,.899),(.049,.911),(.049,.942),
            (.067,.959),(.066,.981),(.045,.994),(.046,1.013)],GOLD,40)
        # Globe and finial turned separately. Leave a dark cove behind
        # each bead and catch the fire in two narrow polished fillets.
        p = Vector((x,1.122,-9.175))
        standard.lathe(p,[(.129*cos(v),.132*sin(v)) for v in
                         [(i/20-.5)*2.782 for i in range(21)]],GOLD,40)
        standard.lathe(p,[(.037,.122),(.056,.13),(.054,.143),(.027,.149),
                          (.022,.168),(.037,.187),(.032,.206),(.007,.235)],LIGHT,32)
        for h,r in ((.253,.146),(.394,.101),(.85,.088),(.881,.092),(.962,.069),
                    (1.102,.132),(1.138,.132),(1.256,.054)):
            standard.band((x,h,-9.175),r,.007,.009,LIGHT,40)
        for i in range(12):
            v = Vector((cos(tau*i/12),0,sin(tau*i/12)))
            standard.tube([Vector((x,h,-9.175))+v*r for h,r in
                           ((.434,.063),(.489,.058),(.693,.048),(.786,.045),(.826,.056))],
                          .005,LIGHT,v.cross(UP),6)
        # Turn the grate's three crossbars into the andiron shank.
        for y in (.393,.547,.707):
            standard.lathe((x,y,-9.29),[(.034,-.012),(.049,.008),(.027,.026),(.026,.105)],IRON,16,FRONT)
        for h in (.223,.313):
            standard.tube([(0,h,-8.763),(1.25*side,h,-8.763)],.011,LIGHT,UP,8)
        for i in range(10):
            v = Vector((side*(.062+i*.123),.27,-8.764))
            standard.lathe(v,[(.024,-.004),(.022,.012),(.013,.021)],LIGHT,14,FRONT)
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
    club_chairs(w)
    fireside(w)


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
    leg = w.batch("Turned walnut", .025, .481, smooth=True)
    for x in (-1.,1.):
        for z in (.77,1.63):
            # The existing round oak tenon has a radius of .1 m. Keep it
            # enclosed right up to the apron and roll into the brass ferrules.
            leg.lathe((x,0,z),[
                (.108,.03),(.12,.037),(.124,.054),(.124,.077),(.137,.084),(.144,.097),
                (.144,.111),(.139,.133),(.128,.149),(.117,.158),(.116,.176),(.125,.188),
                (.122,.201),(.116,.213),(.114,.23),(.107,.335),(.109,.386),(.114,.421),
                (.122,.451),(.139,.471),(.144,.486),(.141,.497),(.13,.512),(.142,.534),
                (.154,.551),(.161,.576),(.159,.598),(.145,.621),(.121,.646),
                (.114,.657),(.115,.697),(.126,.722),(.124,.778)],OAK,40)
            for h,r in ((.093,.144),(.169,.117),(.461,.129),(.492,.142),(.605,.155),(.647,.122)):
                leg.band((x,h,z),r,.005,.008,REED,40)
            for i in range(16):
                n = Vector((cos(tau*i/16),0,sin(tau*i/16)))
                curve = [Vector((x,y,z))+n*r for y,r in ((.239,.112),(.273,.112),
                         (.332,.108),(.385,.11),(.414,.112))]
                leg.tube(curve,.0049,REED,n.cross(UP),6)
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


def club_chairs(w):
    """A pair of buttoned library armchairs on turned mahogany frames."""
    hide = w.batch("Bottle green hide", .035, .58, smooth=True)
    frame = w.batch("Mahogany chair frames", .05, .51)
    trim = w.batch("Welt and studs", .33, .42)
    pins = w.batch("Nailhead trim", .42, .34, detail=True)
    dark, green, piping = "#10312b", "#265747", "#173d35"
    for side in (-1, 1):
        a = pi + side*.2
        base = Vector((1.8*side, 0, 2.45))
        right = Vector((cos(a),0,-sin(a)))
        front = Vector((sin(a),0,cos(a)))
        def at(x,y,z):
            return base + x*right + y*UP + z*front

        # Turned feet and the four rails carry the weight of the seat.
        for sign in (-1,1):
            for z in (-.362,.344):
                c = at(sign*.503,0,z)
                frame.lathe(c,[(.051,.037),(.064,.089),(.05,.132),(.081,.229),(.065,.266),
                               (.066,.329),(.083,.35),(.078,.471)],OAK,16)
                trim.lathe(c,[(.06,.022),(.063,.056)],GOLD,12)
                trim.band(c+UP*.299,.068,.009,.028,GOLD,12)
            frame.box(at(sign*.517,.39,0),(.115,.144,.87),WALNUT,(0,a,0))
            frame.box(at(0,.39,sign*.387),(1.117,.157,.091),OAK,(0,a,0))
            frame.box(at(0,.428,sign*.432),(1.106,.022,.02),REED,(0,a,0))
            # Rolled grips and the shoulder of each arm join the back rail.
            c = at(sign*.592,0,.285)
            frame.lathe(c,[(.064,.415),(.067,.513),(.045,.557),(.041,.74),
                           (.058,.766),(.061,.821),(.048,.872)],OAK,16)
            trim.band(c+UP*.738,.047,.012,.026,GOLD,12)
            frame.beam(at(sign*.534,.37,.268),c+UP*.565,.09,.117,OAK,front)
            elbow = w.batch("Scroll arms", .036, .473, smooth=True)
            # The upholstered roll tucks into a wooden scroll. The brass
            # stud is set into the end grain, just beyond the bolster.
            elbow.tube([at(sign*.592,y,z) for y,z in ((.744,-.356),(.813,-.328),
                        (.862,-.246),(.872,.19),(.859,.332),(.843,.377),(.817,.404),
                        (.785,.406),(.754,.393),(.741,.37),(.739,.352))],.042,OAK,right,20)
            elbow.lathe(at(sign*.592,.796,.377),
                        [(.066,-.044),(.078,-.023),(.079,.019),(.07,.039),(.053,.049),
                         (.037,.05),(.02,.055)],OAK,28,sign*right)
            trim.lathe(at(sign*.592,.796,.377),
                       [(.027,.049),(.027,.057),(.022,.062),(.009,.066)],GOLD,20,sign*right)
            hide.lathe(at(sign*.592,.906,.034),[(.052,-.327),(.075,-.311),(.087,-.271),
                       (.089,-.211),(.093,.13),(.089,.25),(.085,.285),(.075,.309),
                       (.055,.323),(.031,.329)],green,32,front)
            for z in (-.229,.309):
                trim.band(at(sign*.592,.906,z),.088,.007,.011,piping,32,front)
            def stitch(z):
                r = .093 - abs(z - .164)*(.012 if z < .164 else .033)
                return at(sign*(.592 + .966*r),.906 + .259*r,z)
            for j in range(17):
                z = j*.027-.17
                trim.tube([stitch(z),stitch(z+.016)],.0022,"#b39a61",UP,5)
            elbow.tube([at(sign*x,y,z) for x,y,z in ((.519,.355,-.353),(.512,.65,-.357),
                        (.512,.959,-.369),(.49,1.32,-.389),(.441,1.456,-.401))],.047,OAK,right,18)

        # The cushion is fuller through the middle and rolls into a piped edge.
        def contour(u,y):
            ring=[]
            for k in range(40):
                t = tau*k/40
                x = .57*u*math.copysign(abs(cos(t))**.39,cos(t))
                z = .441*u*math.copysign(abs(sin(t))**.43,sin(t))
                ring.append(at(x,y,z+.018))
            return ring
        hide.loft([contour(u,y) for u,y in ((.85,.445),(.981,.468),(1.,.53),
                  (.996,.581),(.953,.625),(.814,.652),(.62,.665),(.25,.66))],green)
        for h in (.505,.596):
            trim.tube(contour(1.,h),.009,piping,UP,6,True)

        # Staggered dimples are modeled into the leather. The stud grid is
        # shared with the fasteners so no button sits above its depression.
        buttons = [(.206*i, .85 + row*.213) for row in range(3)
                   for i in ([-1.5,-.5,.5,1.5] if row%2 else [-2,-1,0,1,2])]
        def face(x,y):
            d = min(((x-u)/.092)**2 + ((y-v)/.089)**2 for u,v in buttons)
            return -.283 - .093*(y-1.) + .241*x*x - .061*math.exp(-2.41*d) - .029*math.exp(-.56*d)
        profiles=[]
        for i in range(33):
            t=i/32
            y=.563+.929*t
            u=.548 + .045*sin(t*pi) - .051*(max(0.,t-.875)*8)**2
            def top(x): return y+.07*t**4*(1.-(x/u)**2)
            row=[]
            for j in range(41):
                x = u*(j/20-1)
                row.append(at(x,top(x),face(x,top(x)) - .024*abs(x/u)**12))
            row.extend([at(u+.02,y,-.389-(y-1)*.085),at(u,y,-.463-(y-1)*.085)])
            row.extend([at(u*j/10,top(u*j/10),-.525-.093*(y-1)+.017*(j/10)**2) for j in range(9,-11,-1)])
            row.append(at(-u-.02,y,-.389-(y-1)*.085))
            profiles.append(row)
        hide.loft(profiles,green)
        for x,y in buttons:
            trim.lathe(at(x,y,face(x,y)),[(.02,-.014),(.026,.016),(.023,.029),(.019,.035),(.009,.04)],dark,20,front)
            trim.band(at(x,y,face(x,y)+.026),.023,.003,.0035,"#80663e",18,front)
        for edge in (0,40,42,62):
            trim.tube([row[edge] for row in profiles],.012,piping,right,6)
        for edge in (0,40):
            for i in range(3,33,2):
                pins.band(profiles[i][edge]+front*.01,.012,.003,.006,LIGHT,12,front)
        elbow.tube([p+UP*.012 for p in profiles[-1][:41]],.026,OAK,front,16)
        for edge in (0,40):
            for j in range(5,33,2):
                trim.lathe(profiles[j][edge]+UP*.002,
                           [(.008,-.009),(.009,.013),(.005,.017)],GOLD,8,front)
        trim.tube([p+UP*.007 for p in profiles[-1][42:63]],.017,piping,front,8)


def fireside(w):
    writing = w.batch("Writers cabinet", .054, .51)
    bronze = w.batch("Desk instruments", .59, .27)
    glass = w.batch("Ink bottle", .15, .16, smooth=True)
    fine = w.batch("Pen nib", .32, .47, detail=True)
    # The opaline shade and light live in the room renderer. This brass
    # stand cradles its pivot, with a short beaded pull on the reader's left.
    mount = w.batch("Reading lamp standard", .628, .273, smooth=True)
    base = Vector((0,.964,1.2))
    mount.lathe(base,[(.182,0),(.202,.003),(.208,.009),(.207,.017),(.197,.023),
                (.19,.034),(.179,.041),(.163,.044),(.155,.05),(.151,.055),(.12,.067),
                (.093,.074),(.077,.087),(.07,.096),(.053,.099),(.043,.113),
                (.048,.128),(.051,.138),(.046,.148),(.029,.157),(.023,.265),(.029,.28),
                (.045,.298),(.046,.31),(.033,.329),(.027,.352),(.014,.362)],GOLD,48)
    for h,r in ((.021,.202),(.047,.16),(.084,.083),(.118,.046),(.158,.031),(.262,.025),(.319,.041)):
        mount.band(base+UP*h,r,.005,.005,LIGHT,48)
    for side in (-1,1):
        mount.tube([base+side*RIGHT*u+UP*v for u,v in
                    ((0,.313),(.164,.30),(.241,.303),(.267,.313),(.292,.336),
                     (.305,.362),(.309,.403),(.307,.439),(.303,.48))],.013,GOLD,FRONT,12)
        mount.lathe(base+UP*.482,[(.014,.248),(.017,.28),(.029,.293),(.03,.309),
                    (.024,.322),(.014,.327)],LIGHT,24,RIGHT*side)
    bead = base - RIGHT*.18 + FRONT*.061
    mount.lathe(bead,[(.001,.231),(.002,.443)],GOLD,8)
    for k in range(17):
        mount.lathe(bead,[(.002,.242+.012*k),(.0049,.245+.012*k),(.002,.248+.012*k)],LIGHT,7)
    mount.lathe(bead,[(.007,.211),(.014,.225),(.012,.234),(.006,.24)],GOLD,16)

    # Tenoned end rails join the two turned legs and support the brass
    # cross-stretcher. Ferrules protect the legs where they meet the rug.
    for x in (-1,1):
        writing.box((x,.299,1.2), (.104,.124,.857), OAK)
        bronze.box((x,.299,1.2), (.153,.141,.143), GOLD)
        for z in (.77,1.63):
            for h,r in ((.064,.124),(.217,.117),(.433,.119),(.552,.153)):
                bronze.band((x,h,z),r,.015,.029,GOLD,36)
    for s in (-1,1):
        writing.box((0,.783,1.2+s*.433),(2.049,.113,.042),REED)
        for x in (-.51,.51):
            bronze.lathe((x,.773,1.2+s*.454),[(.036,0),(.024,.018),(.017,.037),(.028,.049)], GOLD,12,FRONT*s)

    # Rest the pen in its walnut tray and the round spectacles on the
    # existing sheet. Real folded temples support the rims a few mm above it.
    writing.box((-.615,.984,1.2),(.479,.039,.343), WALNUT)
    for z in (1.035,1.368):
        bronze.box((-.615,1.008,z),(.483,.018,.012),GOLD)
    for x in (-.84,-.39):
        bronze.box((x,1.008,1.2),(.014,.018,.322),GOLD)
    center = Vector((-.709,1.0,1.132))
    bronze.lathe(center,[(.088,0),(.097,.021),(.093,.038)],GOLD,12)
    glass.lathe(center,[(.076,.024),(.082,.037),(.083,.108),(.078,.118),(.069,.126),(.048,.135),(.042,.163)],"#142f3b",32)
    bronze.lathe(center,[(.054,.151),(.058,.168),(.053,.18),(.045,.194),(.024,.197)],LIGHT,36)
    for k in range(24):
        n = Vector((cos(tau*k/24),0,sin(tau*k/24)))
        bronze.tube([center+n*.055+UP*.161,center+n*.056+UP*.176],.0022,GOLD,n.cross(UP),5)
    for sign in (-1,1):
        bronze.box((-.616+sign*.116,1.02,1.305),(.022,.031,.084),GOLD)
    pen=Vector((-.657,1.051,1.305))
    writing.lathe(pen,[(.008,-.167),(.019,-.152),(.015,.105),(.011,.158)],"#1b2523",12,RIGHT)
    bronze.lathe(pen,[(.012,.141),(.014,.158),(.012,.182),(.002,.224)],LIGHT,12,RIGHT)
    for i in (-.141,-.12,.097,.13):
        fine.band(pen + RIGHT*i,.018,.004,.008,LIGHT,12,RIGHT)
    for sign in (-1,1):
        c = Vector((.561+sign*.077,1.001,1.213))
        bronze.band(c,.063,.006,.011,GOLD,24)
        bronze.tube([c+RIGHT*.064*sign, c+RIGHT*.072*sign-FRONT*.022-UP*.013,
                    c-RIGHT*.078*sign-FRONT*.081-UP*.017,c-RIGHT*.101*sign-FRONT*.07-UP*.017],
                    .004,GOLD,UP,6)
    bronze.tube([(.545,1.0,1.2),(.561,1.009,1.19),(.577,1,1.2)],.005,GOLD,UP,8)

    # Rough split billets nested on the wrought iron supports. The hot bed
    # shines through the gaps and the grate bars stay in front of the fire.
    bark = w.batch("Charred elm", .038, .972)
    hot = w.batch("Ember bed", .018, .73, glow=("#fe4812", 1.48))
    rng = Random(1871)
    for pos,length,r,slope in [((0,.798,-9.565),1.812,.093,.008),
                               ((-.038,.792,-9.394),1.729,.091,-.006),
                               ((.061,.934,-9.479),1.38,.082,.026)]:
        c = Vector(pos)
        ripples=[rng.uniform(.92,1.048) for _ in range(14)]
        rings=[]
        for j in range(20):
            x = length*(j/19-.5)
            ring=[]
            for i in range(14):
                t=tau*i/14
                f=r*ripples[i]*rng.uniform(.971,1.054)
                ring.append(c+Vector((x, slope*x+f*cos(t),f*sin(t))))
            rings.append(ring)
        bark.loft(rings,"#392520")
        for j in (0,-1):
            end = c + (1 if j else -1)*length*.5*Vector((1,slope,0))
            bark.lathe(end,[(r*.82,-.006),(r*.78,.006)],"#7c5740",14,RIGHT)
        for i in (0,1,2,3):
            path = [rings[j][i].lerp(rings[j][i+1], .24 + .127*sin(1.68*j+i*2.11) + .081*cos(2.88*j+1.1*i))
                    for j in range(rng.randint(0,4),rng.randint(14,19))]
            hot.tube(path,rng.uniform(.0017,.004),GOLD,UP,5)
    bark.box((0,.376,-9.469),(1.825,.211,.309),"#261d1b")
    for row in range(3):
        for k in range(14):
            x,y,z = (k-6.5)*.127, .51+rng.uniform(-.041,.056), -9.586+row*.112
            angle = rng.uniform(-.45,.45)
            lump = hot if rng.random()<.76 else bark
            lump.box((x,y,z),(.144,rng.uniform(.103,.197),.131),rng.choice([REED,IRON,GOLD]),(.1,angle,angle*.5))

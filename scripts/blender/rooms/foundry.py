"""A book repository inside a converted machine shop.

All service runs, lamps and the raised hoist clear the approach lanes.
The register's bearings take the rotating train from FoundryIndex.tsx.
"""

from math import cos, pi, sin, tau
from random import Random

from atelier import FRONT, RIGHT, UP, Vector

STEEL = "#526675"
BRIGHT = "#a4bbc0"
IRON = "#293644"
ENAMEL = "#29485b"
GREEN = "#406067"
TEAL = "#43f6e9"
BROWN = "#723b23"
CU = "#d6864e"
BRONZE = "#bd763c"
GOLD = "#ffb758"
BUFF = "#ffdd99"
CRANE = "#d87528"
PURPLE = "#ff58a8"


VALVE_LINES = (-7.866, -1.658)


def valve_clearances(add_collider):
    for side in (-1,1):
        for i,z in enumerate(VALVE_LINES):
            low,high = sorted((side*11.425,side*12.10))
            add_collider(f"VALVE_{side}_{i}",(low,high,z-.26,z+.26))


def furnish(w):
    metal = w.batch("Mill iron", 0.27, 0.48)
    rim = w.batch("Machined edges", 0.42, 0.33)
    warm = w.batch("Oil enamel", 0.21, 0.54, bevel=0.012)
    signal = w.batch("Instrument glass", 0.06, 0.33, glow=("#27d8e0", 0.55))
    alarm = w.batch("Ruby lights", 0.02, 0.4, glow=("#f8277e", 0.92))
    furnace = w.batch("Factory windows", 0.014, 0.37, glow=("#ffa449", 0.93))
    sky = w.batch("Prismatic roof glass", 0.02, 0.45, glow=("#7ac6e9", 0.32))
    fine = w.batch("Rivets and cable", 0.39, 0.36, detail=True)
    floor = w.batch("Deck joints", 0.14, 0.67)
    yard = w.batch("Ironworks", 0.22, 0.76)
    shed(metal, rim, sky, furnace, fine)
    brass = w.batch("Valve bronze", .554, .337, smooth=True)
    ceramic = w.batch("Pressure dial enamel", .045, .46, glow=("#eec479",.184))
    yard_windows(metal, rim, warm, brass, ceramic, fine)
    factory(yard, furnace, alarm, fine)
    hoist(metal, rim, warm, alarm, fine)
    register(metal, rim, warm, signal, alarm, furnace, fine)
    floor_plates(floor)
    rolling_mill(w)
    pressure_house(w)


def shed(metal, rim, sky, furnace, fine):
    # The original I-beam webs now have flanges, bolted gussets and a roof.
    metal.box((0, 8.34, 0), (24.66, 0.18, 21.12), IRON)
    for z in (-8, -4, 0, 4, 8):
        metal.box((0, 7.556, z), (24.23, 0.084, 0.573), STEEL)
        for x in (-10, -5, 0, 5, 10):
            metal.box((x, 7.491, z), (0.781, 0.099, 0.781), IRON)
            for a in (-1, 1):
                for b in (-1, 1):
                    fine.lathe(
                        (x + a * 0.29, 7.432, z + b * 0.29), [(0.055, -0.033), (0.055, 0.035)], BRIGHT, 6
                    )
    for x in (-10, -5, 0, 5, 10):
        metal.box((x, 7.535, 0), (0.535, 0.075, 20.629), STEEL)
        for z in range(-9, 10, 2):
            rim.box((x, 7.492, z), (0.344, 0.024, 0.164), BRONZE)
    for x in (-7.5, -2.5, 2.5, 7.5):
        for j, z in enumerate((-8, -4, 0, 4, 8)):
            if abs(x) == 7.5 and j % 2:
                continue
            sky.box((x, 8.166, z), (1.971, 0.198, 3.63), "#7fabba")
            for k in (-1, 1):
                metal.box((x + k * 1.023, 8.081, z), (0.156, 0.34, 3.743), IRON)
            for k in range(-2, 3):
                metal.box((x, 8.038, z + k * 0.628), (1.934, 0.101, 0.073), ENAMEL)
            metal.box((x, 8.044, z), (0.074, 0.103, 3.672), STEEL)
    # Beam over the entrance, including the gap above the runtime shutter.
    metal.box((0, 7.956, 10.278), (24.316, 0.782, 0.402), ENAMEL)
    for side in (-1, 1):
        metal.box((side * 11.982, 3.907, 10.31), (0.397, 7.824, 0.5), STEEL)
        for z in (-7.62, 0.912, 5.018, 9.865):
            metal.box((side * 11.945, 3.708, z), (0.334, 7.421, 0.276), STEEL)
            rim.box((side * 11.781, 3.708, z), (0.082, 7.421, 0.446), BRONZE)
            metal.beam((side * 11.875, 6.048, z), (side * 10.15, 7.632, z), 0.214, 0.228, IRON)
            metal.box((side * 10.973, 6.361, z), (2.241, 0.223, 0.443), STEEL)
    for x in (-8, -4, 0, 4, 8):
        # Suspended and guarded high-bay lamps. The glowing core is in the
        # base assembly, and both tiers use the same shade and chain drop.
        c = Vector((x, 0, 2.5))
        metal.box(c + UP * 7.751, (0.216, 1.032, 0.235), IRON)
        rim.lathe(c, [(0.024, 6.789), (0.024, 7.512)], BRIGHT, 8)
        metal.lathe(
            c, [(0.39, 6.491), (0.389, 6.537), (0.161, 6.703), (0.13, 6.822), (0.076, 6.851)], STEEL, 20
        )
        rim.band(c + UP * 6.507, 0.381, 0.041, 0.042, CU, 24)
        furnace.lathe(c, [(0.094, 6.045), (0.184, 6.166), (0.184, 6.514)], BUFF, 16)
        for y in (6.088, 6.236, 6.47):
            metal.band(c + UP * y, 0.211, 0.022, 0.023, IRON, 16)
        for j in range(8):
            a = j * tau / 8
            out = Vector((sin(a), 0, cos(a)))
            metal.rail(
                [c + UP * 6.039 + out * 0.071, c + UP * 6.097 + out * 0.208, c + UP * 6.502 + out * 0.208],
                0.018,
                0.019,
                IRON,
                out.cross(UP),
            )


def yard_windows(metal, rim, warm, brass, ceramic, fine):
    for x in range(-10, 11):
        metal.box((x, 7.11, -10.233), (0.112 if x % 4 else 0.236, 1.987, 0.29), STEEL)
    for y in (6.132, 7.416, 8.041):
        metal.box((0, y, -10.249), (20.81, 0.098, 0.253), STEEL)
    for side in (-1, 1):
        out = RIGHT * side
        for a, b in [(-1.69, 0.65), (5.31, 9.44)] if side < 0 else [(-1.69, 0.65)]:
            mid = (a + b) / 2
            for y in (0.97, 5.89):
                rim.box((side * 12.086, y, mid), (0.268, 0.133, b - a + 0.24), CU)
                metal.box((side * 12.176, y - 0.088, mid), (0.489, 0.117, b - a + 0.365), STEEL)
            for y in (2.254, 4.656):
                metal.box((side * 12.243, y, mid), (0.143, 0.081, b - a), STEEL)
            count = 4 if b - a > 3 else 3
            for j in range(count + 1):
                z = a + j * (b - a) / count
                metal.box((side * 12.235, 3.431, z), (0.198, 5.016, 0.083), STEEL)
                if j == 0 or j == count:
                    rim.box((side * 12.024, 3.406, z), (0.25, 5.092, 0.136), BRONZE)
        # Bracketed mains, packing glands and six-spoke wheel valves.
        for k, z in enumerate(VALVE_LINES):
            c = Vector((side * 11.823, 0, z))
            warm.lathe(c, [(0.112, 0.081), (0.112, 6.792)], CU, 16)
            for y in (0.112, 0.24, 2.113, 4.599, 5.76, 6.117, 6.711):
                metal.lathe(c + UP * y, [(0.172, -0.055), (0.172, 0.061)], STEEL, 16)
                rim.band(c + UP * (y + 0.041), 0.17, 0.014, 0.028, GOLD, 16)
                metal.box(c + UP * y + out * 0.204, (0.321, 0.122, 0.157), IRON)
            warm.tube(
                [
                    c + UP * 6.732,
                    c + UP * 6.932 - FRONT * 0.018,
                    c + UP * 7.05 - FRONT * 0.112,
                    c + UP * 7.095 - FRONT * 0.264,
                    c + UP * 7.095 - FRONT * (z + 7.866 if k else z + 10.276),
                ],
                0.11,
                CU,
                out,
                14,
            )
            y = 1.541 if k else 2.742
            stem = c + UP * y
            hub = stem - out * .32
            face = -out
            # Cast body, opposed flange faces and the burnished spindle.
            brass.lathe(stem,[(.124,-.111),(.147,-.082),(.17,-.037),(.171,.034),
                        (.155,.089),(.14,.109),(.132,.138),(.103,.17),(.081,.188),
                        (.058,.191),(.051,.251),(.028,.267),(.027,.319)],BRONZE,36,face)
            for h,r,w in ((.09,.165,.025),(.131,.153,.029),(.222,.062,.043),(.27,.039,.018)):
                brass.band(stem+face*h,r,w,.021,BRIGHT if h<.18 else GOLD,36,face)
            for j in range(8):
                a = tau*j/8
                p = stem+face*.12+(UP*cos(a)+FRONT*sin(a))*.15
                rim.lathe(p,[(.017,-.048),(.017,.039),(.013,.046)],STEEL,6,face)
            # Rolled wheel, six swept spokes and a covered rim. Enamel
            # glints at the outside edge without making the entire wheel glow.
            shade = "#157e83" if k else "#922e32"
            brass.lathe(hub,[(.23+.022*cos(j*tau/12),.023*sin(j*tau/12)) for j in range(12)],
                        shade,48,face,True)
            brass.band(hub+face*.021,.23,.009,.004,BUFF,48,face)
            for j in range(6):
                a = j*tau/6
                v = UP*cos(a)+FRONT*sin(a)
                u = FRONT*cos(a)-UP*sin(a)
                brass.tube([hub+v*.037,hub+v*.084+u*.016-face*.008,
                            hub+v*.142+u*.023-face*.022,hub+v*.212+u*.012,
                            hub+v*.232],.016,shade,face,10)
                brass.lathe(hub+v*.23,[(.011,.02),(.014,.025),(.008,.031)],GOLD,12,face)
            brass.lathe(hub,[(.049,-.054),(.061,-.034),(.062,.006),(.052,.021)],STEEL,28,face)
            brass.band(hub+face*.018,.057,.01,.008,BRIGHT,28,face)
            rim.lathe(hub,[(.042,.021),(.042,.049),(.034,.054)],GOLD,6,face)
            brass.lathe(hub,[(.022,.053),(.021,.059),(.013,.061)],IRON,18,face)
            # A calibrated dial sits above the valve on the same pipe.
            gauge = c+UP*(y+.439)+face*.195
            brass.lathe(gauge,[(.095,-.126),(.112,-.088),(.119,-.065),(.119,.019),
                         (.114,.031),(.106,.033),(.099,.024),(.1,.009)],STEEL,40,face)
            brass.band(gauge+face*.028,.108,.009,.009,GOLD,40,face)
            ceramic.lathe(gauge,[(.102,.012),(.102,.018)],"#f2deb4",40,face)
            for i in range(31):
                a = (i/30-.5)*pi*1.48*side
                v = UP*cos(a)+FRONT*sin(a)
                rim.beam(gauge+face*.02+v*(.063 if i%5==0 else .079),
                         gauge+face*.02+v*.091,.004,.002,IRON if i<25 else "#b02314",face)
            v = UP*cos(.7-k)+FRONT*sin(.7-k)
            rim.beam(gauge+face*.023+v*.073,gauge+face*.023-v*.021,.006,.003,"#a32419",face)
            brass.lathe(gauge,[(.011,.019),(.01,.03)],IRON,16,face)
            brass.band(c+UP*(y-.249),.115,.024,.043,GOLD,28)
            brass.band(c+UP*(y+.192),.115,.024,.043,GOLD,28)
    for x in (-10.48, 10.48):
        metal.box((x, 4.13, -10.185), (0.312, 8.289, 0.327), STEEL)
        for y in (0.246, 2.5, 4.61, 6.13, 7.66):
            fine.box((x, y, -9.987), (0.394, 0.133, 0.116), BRIGHT)


def factory(yard, furnace, alarm, fine):
    # The skyline stays distant. A near gantry and a row of stacks create
    # real motion parallax through the full-height cut-outs in the shed.
    rng = Random(1904)
    for side in (-1, 1):
        for i in range(8):
            x = side * rng.uniform(21.35, 35.8)
            z = i * 4.71 - 15.65 + rng.uniform(-1, 1)
            h = rng.uniform(3.48, 18.81)
            r = rng.uniform(0.823, 1.322)
            # Riveted firebrick stack. Follow the actual taper at every
            # level, keeping the ladder, hoops and landing tied into it.
            def radius(height, radius=r, top=h):
                return radius*(1+.68*(top-1.06-height)/(top+5.94))
            yard.lathe((x,0,z),[(r*1.68,-7),(r,h-1.06),(r*1.12,h-1.0),
                       (r*1.11,h-.11),(r*1.11,h),(r*.923,h),(r*.91,h-1.51)],"#51403b",28)
            for y in (h-.942,h-.16,h-1.21,h*.6,h*.32):
                width = r*1.13 if y>h-1.06 else radius(y)
                yard.band((x,y,z),width+.026,.093,.115,STEEL,28)
            # Service access on the side seen through each of the windows.
            if i%2 or h>9:
                rim = h-1.86
                reach = radius(rim)+.756
                # Leave a hatch at the top of the ladder. Continue the
                # outside guard past it, with a handhold on each stile.
                deck = []
                for k in range(39):
                    a = .283+(tau-.566)*k/38
                    deck.append(Vector((x-side*(reach-.4)*cos(a),rim,z+(reach-.4)*sin(a))))
                yard.rail(deck,.87,.145,STEEL,UP)
                yard.beam((x-side*(reach-.058),rim,z-.591),
                          (x-side*(reach-.058),rim,z+.591),.154,.145,STEEL,UP)
                for high in (.49,.963):
                    yard.band((x,rim+high,z),reach,.052,.052,"#b7843c",28)
                for j in range(16):
                    v = Vector((cos(j*tau/16),0,sin(j*tau/16)))
                    p = Vector((x,rim,z))+v*reach
                    yard.beam(p,p+UP*.964,.072,.07,STEEL)
                    if j%2==0 and abs(v.z)>.1:
                        yard.beam(p,p-v*.819-UP*.79,.092,.085,STEEL)
                def rung(y):
                    return Vector((x-side*(radius(y)+.285),y,z))
                for flank in (-.286,.286):
                    yard.beam(rung(-6.8)+FRONT*flank,rung(rim+.76)+FRONT*flank,.047,.05,STEEL)
                for j in range(int((rim+6.8)/.36)):
                    p = rung(rim-.18-.36*j)
                    yard.beam(p-FRONT*.29,p+FRONT*.29,.034,.042,"#927657")
                    if j%6==0:
                        for flank in (-.28,.28):
                            a = p+FRONT*flank
                            yard.beam(a,a+RIGHT*side*.37,.051,.054,STEEL)
                for j in range(6):
                    a = tau*j/6
                    v = Vector((cos(a),0,sin(a)))
                    fine.box(Vector((x,rim-.11,z))+v*(reach-.29),(.093,.186,.081),BRONZE)
            beacon = Vector((x-side*r*1.026,h,z))
            yard.lathe(beacon,[(.151,-.035),(.151,.025),(.102,.055)],STEEL,16)
            alarm.lathe(beacon,[(.097,.048),(.097,.142),(.061,.189),(.023,.205)],PURPLE,12)
        for d in (16.17, 19.53):
            y = 0.22 if d < 19 else 4.64
            yard.box((side * d, y - 0.163, 0), (1.508, 0.321, 45.07), IRON)
            for j in range(-6, 7):
                z = j * 3.53
                yard.box((side * d, y - 4.32, z), (0.255, 8.553, 0.351), ENAMEL)
                yard.box((side * (d - 0.59), y + 0.438, z), (0.064, 0.95, 0.085), STEEL)
                yard.beam((side * d, y - 2.315, z), (side * d, y - 0.163, z + 2.18), 0.155, 0.184, STEEL, RIGHT)
                if j % 2:
                    furnace.box((side * (d - 0.788), y - 0.232, z), (0.112, 0.123, 0.299), GOLD)
            for height in (0.476, 0.89):
                yard.box((side * (d - 0.59), y + height, 0), (0.069, 0.065, 44.59), STEEL)
        for i in range(6):
            x = side * rng.uniform(24, 41)
            z = -18 + i * 7.37
            h = rng.uniform(-1.3, 4.11)
            yard.box((x, h - 4.0, z), (4.56, 8.03, 6.5), IRON)
            for j in range(5):
                for k in range(3):
                    if rng.random() < 0.43:
                        furnace.box(
                            (x - side * 2.29, h - 0.64 - 1.295 * k, z + 1.136 * j - 2.28),
                            (0.041, 0.438, 0.797),
                            GOLD,
                        )


def hoist(metal, rim, warm, alarm, fine):
    # Paired runway girders carry the end trucks. A cross-travelling crab
    # straddles both beams and takes the load through four wire ropes.
    z = -3.093
    x = -1.638
    for sign in (-1, 1):
        metal.box((sign * 9.862, 6.292, 0), (0.203, 0.476, 20.505), STEEL)
        for y in (6.047, 6.534):
            metal.box((sign * 9.862, y, 0), (0.409, 0.093, 20.541), BRIGHT)
        for k in range(-2, 3):
            elbow = Vector((sign * 9.862, 6.414, 4 * k))
            metal.box(elbow + UP * 0.594, (0.257, 1.268, 0.292), STEEL)
            for side in (-1, 1):
                metal.beam(
                    elbow + FRONT * side * 0.175,
                    elbow + UP * 1.227 + FRONT * side * 1.586,
                    0.12,
                    0.14,
                    IRON,
                    RIGHT,
                )
        c = Vector((sign * 9.862, 6.825, z))
        warm.box(c, (0.46, 0.36, 2.543), CRANE)
        for d in (-0.838, 0.838):
            p = c + FRONT * d
            metal.lathe(p, [(0.269, -0.31), (0.269, 0.317)], IRON, 20, RIGHT)
            rim.lathe(p, [(0.17, -0.344), (0.17, 0.344)], BRIGHT, 16, RIGHT)
            alarm.box(p - RIGHT * sign * 0.369, (0.05, 0.134, 0.134), PURPLE)
        a = z + sign * 0.649
        warm.box((0, 6.744, a), (19.51, 0.704, 0.182), CRANE)
        for y in (6.335, 7.141):
            metal.box((0, y, a), (19.524, 0.113, 0.347), IRON)
            rim.box((0, y, a + sign * 0.173), (19.484, 0.051, 0.037), GOLD)
        for k in range(-11, 12):
            b = Vector((k * 0.829, 6.745, a + sign * 0.121))
            warm.box(b, (0.083, 0.695, 0.079), BRONZE)
            for dy in (-0.241, 0.241):
                fine.lathe(b + UP * dy, [(0.043, 0.025), (0.043, 0.071)], BRIGHT, 6, FRONT * sign)
        for j in range(2):
            for k in range(7):
                b = Vector(((j * 2 - 1) * 8.767 - k * (j * 2 - 1) * 0.367, 6.741, a + sign * 0.095))
                metal.prism(
                    [
                        b + Vector((dx, dy, 0))
                        for dx, dy in [(-0.263, -0.32), (-0.11, -0.32), (0.25, 0.32), (0.094, 0.32)]
                    ],
                    FRONT * sign * 0.019,
                    IRON,
                )
        metal.box((x, 7.235, a), (2.173, 0.161, 0.379), ENAMEL)
        metal.box((x, 6.351, a), (2.175, 0.37, 0.41), STEEL)
        for dx in (-0.64, 0.64):
            metal.box((x + dx, 6.873, a), (0.137, 0.893, 0.54), STEEL)
            rim.lathe((x + dx, 7.242, a), [(0.167, -0.239), (0.167, 0.239)], CU, 12, FRONT)
    # Hoist drum and cable windings, up at the roof. Hanging hook stays
    # over 4.3 m above the public aisle.
    metal.lathe((x, 6.195, z), [(0.249, -0.738), (0.249, 0.738)], IRON, 24, RIGHT)
    for j in range(-8, 9):
        rim.band((x + j * 0.071, 6.195, z), 0.256, 0.047, 0.033, BRIGHT, 24, RIGHT)
    for side in (-1, 1):
        for end in (-1, 1):
            a = Vector((x + side * 0.471, 6.155, z + end * 0.221))
            b = Vector((x + side * 0.212, 5.134, z + end * 0.116))
            metal.tube([a, b], 0.024, BRIGHT, FRONT)
        p = Vector((x + side * 0.583, 6.152, z))
        warm.lathe(p, [(0.35, -0.047), (0.35, 0.053)], CRANE, 24, RIGHT)
    p = Vector((x, 5.149, z))
    warm.box(p, (0.712, 0.469, 0.354), CRANE)
    metal.lathe(p, [(0.169, -0.214), (0.169, 0.214)], STEEL, 16, FRONT)
    rim.lathe(p, [(0.083, -0.23), (0.083, 0.23)], BRIGHT, 8, FRONT)
    metal.lathe(p, [(0.112, -0.375), (0.112, -0.155)], IRON, 16)
    hook = [p + Vector((0, -0.319, 0)), p + Vector((-0.143, -0.417, 0))]
    hook += [
        p + Vector((0.213 * cos(a), -0.597 + 0.209 * sin(a), 0))
        for a in (pi * 0.821 + j * pi * 1.273 / 18 for j in range(19))
    ]
    rim.tube(hook, 0.066, BRIGHT, FRONT, 12)


def register(metal, rim, warm, signal, alarm, furnace, fine):
    # A fixed bedplate below a 60-tooth main wheel flanked by two geared
    # 16-tooth pinions. The train is fitted between cheek plates front and back.
    c = Vector((0, 2.76, 3.35))
    for y, w, h, d, m, color in (
        (0.093, 4.34, 0.184, 1.427, metal, IRON),
        (0.199, 4.223, 0.085, 1.399, rim, BRONZE),
        (0.546, 4.11, 0.641, 1.278, warm, ENAMEL),
        (0.912, 4.188, 0.119, 1.375, rim, CU),
        (1.017, 4.091, 0.095, 1.319, metal, STEEL),
    ):
        m.box((0, y, 3.35), (w, h, d), color)
    for s in (-1, 1):
        normal = FRONT * s
        for x in (-1.788, -1.436, 1.436, 1.788):
            p = Vector((x, 0.549, 3.35)) + normal * 0.652
            rim.box(p, (0.258, 0.511, 0.056), CU)
            for j in range(5):
                metal.box(p + normal * 0.029 + UP * (j - 2) * 0.079, (0.214, 0.043, 0.034), IRON)
        p = Vector((0, 0.553, 3.35)) + normal * 0.643
        rim.box(p, (2.427, 0.55, 0.044), BRONZE)
        for j in range(-2, 3):
            q = p + RIGHT * (j * 0.34) + normal * 0.066
            rim.band(q, 0.109, 0.031, 0.065, GOLD, 20, normal)
            if s < 0:
                furnace.lathe(q, [(0.088, -0.017), (0.088, 0.027)], GOLD, 20, normal)
        # Access grills and locks on each end of the cast bed.
        rim.box((s * 2.068, 0.542, 3.35), (0.054, 0.578, 1.077), CU)
        metal.box((s * 2.103, 0.542, 3.35), (0.029, 0.501, 0.998), IRON)
        for i in range(7):
            rim.box((s * 2.132, 0.342 + i * 0.065, 3.35), (0.044, 0.021, 0.917), STEEL, (0, 0, s * 0.28))
        for j in (-1, 1):
            pivot = c + RIGHT * j * 1.697333 + normal * 0.283
            foot = Vector((j * 1.697333, 1.062, 3.35)) + normal * 0.283
            metal.beam(foot, pivot, 0.264, 0.17, GREEN)
            rim.beam(foot + normal * 0.09, pivot + normal * 0.09, 0.086, 0.036, CU)
            metal.beam(foot - RIGHT * j * 0.448, pivot - UP * 0.357, 0.122, 0.145, STEEL)
            warm.box(foot, (0.481, 0.237, 0.416), BRONZE)
            for r, h, finish, color in (
                (0.219, 0.119, rim, CU),
                (0.157, 0.145, metal, IRON),
                (0.086, 0.171, rim, GOLD),
                (0.04, 0.202, alarm, PURPLE),
            ):
                finish.lathe(pivot, [(r, -h), (r, h)], color, 20, normal)
            # One warm gauge per post, tick marks and needle.
            dial = foot + normal * 0.126 + UP * 0.448
            rim.lathe(dial, [(0.216, -0.101), (0.214, 0.06)], CU, 24, normal)
            furnace.lathe(dial, [(0.173, 0.045), (0.173, 0.069)], BUFF, 24, normal)
            for i in range(13):
                a = (i - 6) * 0.38
                q = dial + normal * 0.073 + (RIGHT * sin(a) + UP * cos(a)) * 0.144
                metal.box(q, (0.012, 0.034 if i % 3 else 0.05, 0.014), IRON, (0, 0, -a))
            needle = dial + normal * 0.078
            metal.beam(needle, needle + UP * 0.114 + RIGHT * 0.068 * j, 0.017, 0.013, IRON)
            rim.lathe(needle, [(0.031, -0.018), (0.03, 0.016)], BROWN, 10, FRONT)
        # Deep rear bearing, splayed arms supporting the main axle behind
        # the moving parts. Keep the front transparent through the spokes.
        if s < 0:
            for j in (-1, 1):
                v = c + normal * 0.379
                foot = Vector((j * 1.237, 1, 3.35)) + normal * 0.379
                metal.beam(foot, v, 0.255, 0.132, STEEL)
                rim.beam(foot + normal * 0.065, v + normal * 0.065, 0.097, 0.023, CU)
            metal.lathe(c, [(0.164, -0.518), (0.164, 0.233)], IRON, 20, FRONT)
            rim.band(c + normal * 0.456, 0.164, 0.08, 0.134, GOLD, 20, FRONT)
        # Fixed outer tachometer scale, clear of the wheel's tooth tips.
        points = [
            c + UP * (1.538 * sin(i * pi / 48)) + RIGHT * (1.538 * cos(i * pi / 48)) + normal * 0.328
            for i in range(49)
        ]
        rim.rail(points, 0.082, 0.109, CU, FRONT)
        for j in range(49):
            a = j * pi / 48
            out = UP * sin(a) + RIGHT * cos(a)
            p = c + out * 1.542 + normal * 0.391
            (signal if j % 6 == 0 else rim).beam(
                p - out * 0.04,
                p + out * (0.123 if j % 6 == 0 else 0.04),
                0.027,
                0.023,
                TEAL if not j % 6 else GOLD,
            )
        for j in (-1, 1):
            p = Vector((1.827 * j, 0.189, 3.35 + s * 0.624))
            fine.lathe(p, [(0.057, -0.034), (0.057, 0.079)], BRIGHT, 6)


def floor_plates(floor):
    # Steel expansion joints and a pair of maintenance grates, flush with
    # the concrete and below the two illuminated cable channels.
    for x in (-9.61, -5.15, 5.15, 9.61):
        floor.box((x, 0.006, 0), (0.047, 0.01, 20.43), IRON)
    for z in (-7.386, -4.05, -0.73, 2.59, 5.91, 9.23):
        floor.box((0, 0.005, z), (24.083, 0.01, 0.041), IRON)
    for side in (-1, 1):
        for z in (-3.72, 4.78):
            p = Vector((side * 6.134, 0.012, z))
            floor.box(p, (0.615, 0.021, 3.48), IRON)
            for j in range(34):
                floor.box(p + UP * 0.013 + FRONT * (j - 16.5) * 0.099, (0.544, 0.014, 0.031), STEEL)
        for j in range(14):
            p = Vector((side * 2.513, 0.014, j * 0.209 + 1.981))
            floor.box(p, (0.223, 0.012, 0.073), BRONZE, (0, -side * pi / 4, 0))
        for j in range(9):
            p = Vector((side * (j + 1) * 0.249, 0.014, 2.139))
            floor.box(p, (0.069, 0.012, 0.217), BRONZE, (0, -side * pi / 4, 0))


def rolling_mill(w):
    """Two narrow-gauge billet cars on the lower service bridges.

    Each insulated carrier and its hot load have the same rest station.
    The upper walk is a separate gallery carrying the work lights.
    """
    track = w.batch("Transfer track", .42, .53)
    lamps = w.batch("Gallery lamps", .09, .33, glow=("#92eddc", 1.76))
    for side, line in [(-1, "West"), (1, "East")]:
        car = w.batch(line + " billet carrier", .32, .46)
        load = w.batch(line + " rolling heat", .09, .38, glow=("#ff650d", 3.52))
        x = side * 16.25
        for d in (-.339, .339):
            track.box((x + d, .261, 0), (.091, .087, 44.86), BRIGHT)
        for sign in (-1, 1):
            track.box((x, .41, sign * 21.5), (1.065, .398, .188), CRANE)
            for d in (-.312, .312):
                track.lathe((x + d, .495, sign * 21.29), [(.147, -.159), (.147, .141)], IRON, 12, FRONT)

        for j in (-5, -3, -1, 1, 3, 5):
            z = j * 3.53
            p = Vector((side * 20.151, 4.643, z))
            track.lathe(p, [(.093, 0), (.093, .296), (.045, .337), (.045, 2.23)], STEEL, 12)
            shade = p + UP * 2.23 - RIGHT * side * .722
            track.beam(p + UP * 2.23, shade, .082, .069, STEEL)
            track.beam(p + UP * 1.861, shade + RIGHT * side * .257, .058, .06, BRIGHT)
            track.lathe(shade, [(.32, -.238), (.302, -.19), (.091, -.062), (.083, .026)], CU, 16)
            lamps.lathe(shade, [(.108, -.325), (.209, -.28), (.204, -.225)], BUFF, 16)

        # Frame, paired bogies, axle caps, crush buffers and drive enclosures.
        car.box((x, .812, 0), (1.091, .266, 4.114), ENAMEL)
        car.box((x, .962, 0), (1.131, .106, 4.109), BRONZE)
        for sign in (-1, 1):
            for z in (sign * 1.651, sign * 1.042):
                car.lathe((x, .531, z), [(.061, -.534), (.061, .534)], BRIGHT, 10, RIGHT)
                for d in (-.339, .339):
                    car.lathe((x+d, .531, z), [(.189, -.102), (.227, -.064), (.227, .067),
                                                (.189, .103)], STEEL, 20, RIGHT)
                    car.lathe((x+d*1.393, .531, z), [(.108, -.049), (.108, .053)], CRANE, 12, RIGHT)
            car.box((x, 1.251, sign * 1.823), (1.061, .651, .431), CRANE)
            car.box((x, .735, sign * 2.118), (1.101, .213, .229), STEEL)
            for i in range(-2, 3):
                car.box((x+.188*i, .74, sign * 2.239), (.085, .172, .019), GOLD, (0,0,.51))
            car.lathe((x, 1.563, sign * 1.823), [(.092, 0), (.063, .214)], STEEL, 12)
            load.lathe((x, 1.766, sign * 1.823), [(.083, 0), (.079, .141), (.04, .171)], GOLD, 12)

        # White-hot lengths with oxidised ends behind the open heat shield.
        for i in range(4):
            y = 1.122 + .214 * i
            for d in (-.218, .218):
                load.box((x+d, y, 0), (.403, .172, 3.166), GOLD if i == 3 else CRANE)
        for sign in (-1, 1):
            edge = x + sign * .497
            for z in (-1.569, -.79, 0, .79, 1.569):
                car.box((edge, 1.465, z), (.089, 1.034, .081), IRON)
            for y in (1.021, 1.441, 1.922):
                car.box((edge, y, 0), (.129, .091, 3.316), BROWN)
            for i in range(4):
                z = -1.56 + i * .781
                car.beam((edge, 1.89, z), (edge, 1.06, z + .779), .062, .069, BRONZE, RIGHT)
        for z in (-1.56, 0, 1.56):
            car.box((x, 1.958, z), (1.061, .067, .095), STEEL)



def pressure_house(w):
    """Condensate vents just beyond the upper catwalk, clear of both roads."""
    jacket = w.batch("Copper separators", .37, .49, smooth=True)
    thimble = w.batch("Valve portholes", .13, .28, glow=("#ff7b32", 1.52))
    for x, z in ((-21.52, 5.86), (-21.52, -1.08), (21.52, .74)):
        center = Vector((x, 0, z))
        jacket.lathe(center, [(1.03, -6.18), (1.03, .788), (.951, 1.08), (.782, 1.31),
                              (.549, 1.502), (.28, 1.582), (.218, 1.666), (.218, 2.57), (.167,2.57), (.167,2.23)], BRONZE, 36)
        for y in (-3.75, -1.52, -.271, .61, .73):
            jacket.band(center + UP*y, 1.04, .095, .113, STEEL, 24)
        for y in (1.713, 2.241, 2.527):
            jacket.band(center + UP*y, .261, .133, .075, STEEL, 16)
        thimble.band(center + UP*2.351, .219, .012, .026, GOLD, 16)
        for k in range(10):
            a = tau * k / 10
            n = Vector((cos(a),0,sin(a)))
            c = center + UP*.184 + n*1.032
            jacket.lathe(c, [(.176,-.057), (.168,.113)], IRON, 12, n)
            thimble.lathe(c, [(.132,.103), (.122,.13)], GOLD, 24, n)
            jacket.band(c+n*.103,.152,.023,.037,BRONZE,20,n)
            for j in range(5):
                a = j*tau/5
                edge = c+n*.117+(UP*cos(a)+n.cross(UP)*sin(a))*.153
                jacket.lathe(edge,[(.014,-.009),(.015,.017)],BRIGHT,6,n)
        # Curved supply pipes and a vertical sight glass. The valve
        # mouth above stays centred on the animated condensate plume.
        inward = RIGHT if x<0 else -RIGHT
        for side in (-1,1):
            d = FRONT*side
            pipe = [center + d*r + UP*y for r,y in ((.78,.96),(1.18,.96),
                    (1.31,.938),(1.416,.89),(1.487,.789),(1.514,.646),(1.514,-4.7))]
            jacket.tube(pipe,.108,CU,inward,14)
            for y in (-3.4,-1.3,.12,.56):
                jacket.band(center+d*1.514+UP*y,.131,.069,.078,STEEL,18)
            jacket.band(center+d*1.11+UP*.96,.149,.082,.079,BRIGHT,16,d)
        for j in range(8):
            v = Vector((cos(tau*j/8),0,sin(tau*j/8)))
            jacket.tube([center+v*r+UP*h for r,h in
                         ((1.024,.739),(.948,1.08),(.782,1.31),(.549,1.502),(.274,1.581))],
                        .021,GOLD,v.cross(UP),7)
        for h in (-.991,-.343):
            jacket.lathe(center+UP*h,[(.083,.984),(.083,1.182)],STEEL,12,inward)
        thimble.lathe(center+inward*1.149,[(.031,-.99),(.031,-.347)],GOLD,12)
        for h,r in ((1.675,.224),(2.516,.284),(2.56,.238)):
            jacket.band(center+UP*h,r,.042,.029,BRIGHT,28)

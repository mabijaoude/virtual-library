"""A pressure gallery with a starboard lantern walk and a brass transit circle."""

from math import cos, sin, tau

from atelier import FRONT, RIGHT, UP, Vector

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
    service_tender(w)
    docking_sill(w)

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



def service_tender(w):
    """An uncrewed inspection tender station-keeping off the starboard side.

    It flies parallel to the gallery. The bright port-side service hatch
    and the offset sensor head face the readers below the solar outriggers.
    """
    c = Vector((38, 9, 0))
    hull = w.batch("Tender blanket", .23, .46)
    trim = w.batch("Tender foil", .46, .38)
    dark = w.batch("Tender graphite", .29, .65)
    glow = w.batch("Tender approach lamps", .08, .36, glow=("#8adffc", 2.9))
    aft = w.batch("Tender tail markers", .13, .38, glow=("#ff5728", 2.26))
    fine = w.batch("Tender latches", .38, .47, detail=True)
    foil = "#c08a4b"
    ceramic = "#dfded1"
    carbon = "#273444"
    navy = "#0c2036"
    # Pressure vessel, ribbed thermal blanket, docking tunnel and petal ring.
    hull.lathe(c, [(.526,-2.337),(.963,-1.917),(1.056,-1.637),(1.056,.558),
                   (.94,.772),(.762,.83)], ceramic, 24, FRONT)
    trim.lathe(c, [(.464,-2.66),(.49,-2.632),(.546,-2.556),(.546,-2.27)], foil,24,FRONT)
    dark.lathe(c, [(.395,-2.709),(.391,-2.647)], carbon,24,FRONT)
    trim.band(c-FRONT*2.692,.461,.099,.086,BONE,24,FRONT)
    for i in range(6):
        a = i*tau/6
        n = RIGHT*cos(a) + UP*sin(a)
        hull.beam(c+n*.458-FRONT*2.692,c+n*.53-FRONT*2.837,.16,.059,BONE,FRONT)
    for k,z in enumerate((-1.611,-1.516,-.71,.043,.487)):
        trim.band(c + FRONT*z, 1.065,.043,.083 if k else .13, foil if k<2 else BLUE,32,FRONT)
    for i in range(12):
        a = i*tau/12
        n = RIGHT*cos(a) + UP*sin(a)
        trim.beam(c+n*1.057-FRONT*1.49,c+n*1.057+FRONT*.52,.024,.027,BLUE,n)
        if i%3 == 0:
            p = c+n*1.162-FRONT*1.267
            dark.box(p,(.266,.41,.526),carbon,(0,0,a))
            for side in (-1,1):
                q = p+FRONT*side*.124
                trim.lathe(q, [(.104,.103),(.066,.158),(.103,.272)], foil,10,n)
                dark.lathe(q, [(.081,.261),(.081,.28)], SEAL,10,n)
            glow.box(p-FRONT*.28,(.15,.226,.06),ICE,(0,0,a))
    for side in (-1,1):
        normal = RIGHT*side
        h = c + normal * 1.031 - FRONT*.322
        dark.lathe(h, [(.446,-.18),(.448,.093),(.386,.12)],carbon,24,normal)
        trim.band(h+normal*.119,.334,.081,.037,BRASS,24,normal)
        hull.lathe(h, [(.277,.129),(.27,.144)],BONE,20,normal)
        fine.box(h+normal*.174,(.061,.042,.28),SEAL)
        for i in range(12):
            a = i*tau/12
            fine.lathe(h+(UP*cos(a)+FRONT*sin(a))*.414,[(.026,.082),(.026,.118)],BONE,6,normal)
    # Equipment module, recessed radiators and a quartet of unlit bells.
    dark.lathe(c, [(.76,.65),(.78,.926),(.951,1.),(.951,2.3),(.809,2.443)], carbon,16,FRONT)
    for z in (.856,.975,2.187,2.325):
        trim.band(c+FRONT*z, .955 if z>.9 else .815,.089,.101,foil,24,FRONT)
    for i in range(8):
        a = (i+.5)*tau/8
        n = RIGHT*cos(a)+UP*sin(a)
        p = c+n*.941+FRONT*1.628
        hull.box(p,(.109,.589,.847),BLUE if i%2 else ceramic,(0,0,a))
        for j in range(-2,3):
            fine.box(p+n*.063+FRONT*j*.14,(.025,.482,.048),SEAL,(0,0,a))
    for dx in (-1,1):
        for dy in (-1,1):
            q=c+RIGHT*dx*.377+UP*dy*.377+FRONT*2.378
            trim.lathe(q,[(.205,0),(.154,.175),(.278,.552),(.221,.552),(.12,.17),(.147,0)],BLUE,16,FRONT,True)
            dark.lathe(q,[(.184,.139),(.191,.218)],navy,16,FRONT)
            aft.box(q+RIGHT*dx*.291,(.085,.118,.134),HONEY)
    # Two fold-out wings. Cell breaks, silver frames and a slender bus bar
    # across each bank keep the dark side readable against the star field.
    for side in (-1,1):
        s = c + FRONT*1.56
        trim.lathe(s,[(.12,.84),(.12,1.412)],foil,12,UP*side)
        hull.lathe(s,[(.224,1.083),(.217,1.326)],BONE,12,UP*side)
        for bank in range(2):
            p = s + UP*side*(2.04+bank*1.262)
            dark.box(p,(.122,1.214,1.656),BLUE)
            for col in range(4):
                for row in range(3):
                    for face in (-1,1):
                        cell=p+UP*(row-1)*.397+FRONT*(col-1.5)*.401+RIGHT*face*.069
                        dark.box(cell,(.035,.374,.372),[navy,"#17406a","#213951"][(bank+row+col)%3])
            for i in (-1,1):
                trim.box(p+UP*i*.607,(.181,.059,1.72),BONE)
                trim.box(p+FRONT*i*.827,(.16,1.24,.049),BONE)
            trim.box(p,(.18,1.24,.038),foil)
        (glow if side>0 else aft).box(s+UP*3.968*side,(.216,.082,.27),BONE)
    # Forward star tracker on a two-axis stirrup, pointed back at the hull.
    p = c-UP*.854-RIGHT*.848-FRONT*1.876
    trim.beam(c-UP*.57-RIGHT*.54-FRONT*1.691,p,.176,.157,BRASS)
    hull.lathe(p, [(.227,-.112),(.235,.138),(.17,.231)], BONE,16,-RIGHT)
    glow.lathe(p, [(.126,.232),(.102,.26)],ICE,16,-RIGHT)



def docking_sill(w):
    """Recessed optical guides on the pressure shell's outer flange."""
    case = w.batch("Optical guides", .38, .47)
    glow = w.batch("Rendezvous strobes", .16, .38, glow=("#82e6f4", 1.74))
    fine = w.batch("Guide fasteners", .52, .4, detail=True)
    for k in range(-2,3):
        z = k*4.58
        p = Vector((12.293,1.211,z))
        # A row of ceramic shields runs along the existing 2.5 m flange.
        for j in (-1,0,1):
            q = p + FRONT * j*1.501
            case.box(q-RIGHT*.274,(1.961,.039,1.481), "#455867" if j else "#354755")
            case.box(q-RIGHT*1.18+UP*.029, (.102,.031,1.466),BRASS)
            case.box(q-RIGHT*.889+UP*.031, (.376,.042,1.413), SEAL)
            for sign in (-1,1):
                fine.lathe(q + RIGHT*.52 + FRONT*.611*sign, [(.057,.018),(.057,.042)],BONE,6)
            for i in range(-3,4):
                fine.box(q-RIGHT*.887+UP*.062+FRONT*.171*i,(.354,.037,.043),BLUE,(0,.177,0))
        for sign in (-1,1):
            q = p+FRONT*sign*1.714
            case.box(q+UP*.063,(.726,.119,.691),SEAL)
            case.box(q+UP*.124,(.554,.129,.593),BLUE)
            case.box(q+UP*.193,(.397,.023,.48),BRASS)
            glow.box(q+UP*.172-RIGHT*.249,(.161,.084,.374),ICE)
            for edge in (-1,1):
                case.box(q+FRONT*.256*edge+UP*.194,(.691,.077,.067),BONE)
            for j in (-1,0,1):
                case.box(q+UP*.212+FRONT*.121*j,(.257,.034,.046),SEAL)
        case.box(p+UP*.06,(.625,.085,1.227),BLUE)
        for j in range(-4,5):
            case.box(p + FRONT*.123*j + UP*.112,(.466,.062,.044),SEAL)

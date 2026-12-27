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
    stand = w.batch("Chased candle stands", .638, .368, smooth=True)
    nave(ribs, brass, deep, stand)
    scriptorium(w)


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


def nave(ribs, brass, deep, stand):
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
            foot = Vector((x,0,z))
            stand.lathe(foot,[
                (.165,.068),(.171,.082),(.167,.091),(.158,.097),(.145,.102),(.143,.117),
                (.133,.139),(.113,.156),(.092,.164),(.086,.181),(.087,.197),(.098,.212),
                (.092,.23),(.07,.268),(.063,.293),(.065,.317),(.054,.342),(.049,.923),
                (.056,.969),(.073,.991),(.071,1.01),(.052,1.035),(.055,1.064),
                (.078,1.08),(.087,1.104),(.089,1.128),(.081,1.149),(.058,1.166),
                (.054,1.18),(.069,1.197),(.066,1.222),(.055,1.237),(.061,1.279),
                (.078,1.324),(.106,1.354),(.134,1.376),(.139,1.399)],BRASS,32)
            for h,r in ((.092,.169),(.183,.089),(.219,.097),(.328,.062),
                        (.991,.071),(1.116,.09),(1.201,.068),(1.346,.102),(1.391,.141)):
                stand.band(foot+UP*h,r,.008,.009,GILT,32)
            for k in range(10):
                a = k*tau/10
                n = RIGHT*cos(a)+FRONT*sin(a)
                stand.tube([foot+UP*h+n*r for h,r in ((1.208,.065),(1.247,.058),
                            (1.287,.066),(1.327,.084),(1.362,.118),(1.375,.13))],
                            .005,GILT,n.cross(UP),6)
                stand.lathe(foot+UP*1.116+n*.086,
                            [(.01,-.004),(.012,.003),(.009,.01),(.005,.014)],RUBY,8,n)
            deep.band((x,1.398,z),.141,.008,.004,GILT,32)
        for x in (1.351, 1.476):
            brass.box((side * x, 0.027, 0.8), (0.031, 0.004, 22.972), BRASS)
        for k in range(-17, 21):
            z = 0.6 * k
            brass.box((side * 1.258, 0.028, z), (0.097, 0.005, 0.097), GILT, (0, pi / 4, 0))
            deep.box((side * 1.258, 0.031, z), (0.057, 0.004, 0.057), RUBY, (0, pi / 4, 0))
        for z in Z[1:-1]:
            ribs.box((side * HALF_WIDTH, 0.008, z), (1.377, 0.016, 1.377), DARK, (0, pi / 4, 0))
            brass.band((side * HALF_WIDTH, 0.021, z), 0.651, 0.043, 0.02, BRASS, 8)


def scriptorium(w):
    """A chained celestial atlas at the end of the runner, between the two cases."""
    oak = w.batch("Lectern joinery", .019, .54)
    brass = w.batch("Manuscript fittings", .59, .36)
    page = w.batch("Ruled vellum", .012, .81)
    illumination = w.batch("Celestial charts", .125, .59)
    fine = w.batch("Marginalia", .21, .58, detail=True)
    bronze = "#ae7540"
    wood, edge, red = "#663627", "#894e2e", "#692733"
    parchment, ivory = "#c99f63", "#f3db9e"
    blue, ink = "#193657", "#392523"
    z = -11.69
    # Hardwood clustered shafts with a moulded octagonal plinth.
    for i in (-1, 1):
        x = i*.405
        oak.lathe((x,0,z),[(.212,.0),(.209,.089),(.188,.104),(.121,.188),(.117,.266),
                             (.087,.309),(.084,.826),(.143,.89),(.172,.948),(.174,.992)],wood,8)
        for y,r,h in ((.094,.209,.021),(.284,.118,.05),(.825,.106,.052),(.945,.182,.041)):
            brass.band((x,y,z),r,.027,h,BRASS,16)
        for j in range(6):
            a = j*tau/6
            oak.lathe((x+.095*cos(a),0,z+.095*sin(a)),[(.038,.15),(.025,.249),(.025,.84),(.054,.911)],edge,8)
        for k in (-1,1):
            oak.beam((x,.732,z),(x,1.132-k*.117,z+k*.318),.102,.132,wood,RIGHT)
            oak.box((x,.065,z+k*.253),(.268,.13,.231),wood)
            brass.box((x,.101,z+k*.313),(.282,.054,.145),BRASS)
        oak.box((x,.058,z),(.293,.116,.558),edge)
    oak.box((0,.251,z),(.828,.112,.096),wood)
    oak.box((0,.945,z),(1.061,.092,.216),wood)
    lancet(oak,0,.251,z,.36,.582,.318,.066,edge)
    for x in (-.181,.181):
        lancet(oak,x,.251,z,.155,.482,.201,.038,wood)
    for j in range(4):
        a = tau*j/4
        brass.band((.073*cos(a),.699+.073*sin(a),z),.059,.016,.059,BRASS,14,FRONT)
    brass.lathe((0,.716,z),[(.056,-.062),(.045,.059),(.019,.072)],GILT,14,FRONT)

    # All bindings, page shoulders and miniature paintings share the slope.
    angle = .421
    normal = UP*cos(angle)+FRONT*sin(angle)
    down = FRONT*cos(angle)-UP*sin(angle)
    base = Vector((0,1.127,z))
    def top(x,h,d):
        return base + RIGHT*x + normal*h + down*d
    def panel(batch,x,h,d,width,thickness,depth,finish):
        batch.box(top(x,h,d),(width,thickness,depth),finish,(angle,0,0))
    panel(oak,0,0,0,1.412,.104,.942,wood)
    panel(oak,0,.042,0,1.441,.042,.97,edge)
    panel(oak,0,.071,.433,1.438,.097,.061,wood)
    panel(brass,0,.107,.439,1.454,.026,.064,BRASS)
    for s in (-1,1):
        panel(brass,s*.685,.05,0,.018,.035,.964,bronze)
        panel(oak,s*.261,.082,.022,.529,.038,.751,red)
        for d in (-.297,.34):
            panel(brass,s*.488,.101,d,.078,.011,.096,BRASS)
            brass.lathe(top(s*.502,.101,d),[(.018,0),(.016,.018),(.009,.022)],GILT,12,normal)

    def leaf(x,d,offset=0):
        a = abs(x)/.487
        return top(x,.143 + offset + .094*a*(1-a) - .032*(1-a)**11,d)
    def stroke(batch,coords,color,width=.005,h=.0028):
        pts = []
        for (x0,y0),(x1,y1) in pairwise(coords):
            count = 1+int(abs(x1-x0)/.027)
            for n in range(count):
                pts.append(leaf(x0+(x1-x0)*n/count,y0+(y1-y0)*n/count,h))
        pts.append(leaf(*coords[-1],h))
        batch.rail(pts,width,.0023,color,normal)
    def circle(x,d,r,color,thick=.006):
        path = [leaf(x+r*cos(tau*k/40),d+r*sin(tau*k/40),.007) for k in range(40)]
        illumination.rail(path,thick,.0026,color,normal,True)
    for s in (-1,1):
        for h,color,t in ((-.008,parchment,.034),(0,ivory,.008)):
            sections=[]
            for j in range(29):
                x=s*(.001 + j*.486/28)
                sections.append([leaf(x,d,h+v) for d,v in ((-.319,0),(.366,0),(.366,-t),(-.319,-t))])
            page.loft(sections,color)
        for d in (-.32,.367):
            for j in range(4):
                stroke(fine,[(s*.065,d),(s*.486,d)],"#a4794c",.0016,-.012-j*.007)
        # Vermilion and gold rules, ivy scrolls and astronomy diagrams.
        for b,col in ((.0,RUBY),(.011,BRASS)):
            l, r = s*(.059+b),s*(.442-b)
            u,v=-.271+b,.311-b
            stroke(illumination,[(l,u),(l,v),(r,v),(r,u),(l,u)],col,.004)
        for k in range(9):
            d = -.217+k*.059
            a = .462*s
            stroke(fine,[(a,d-.027),(a-.013*s,d),(a,d+.032)],BRASS,.003)
            fine.lathe(leaf(a,d,.003),[(.008,-.004),(.009,.002),(.003,.007)],RUBY if k%2 else BLUE,7,normal)
        cx=s*.25
        for r,col in ((.157,ink),(.144,BRASS),(.118,blue),(.084,BRASS),(.048,RUBY)):
            circle(cx,-.034,r,col,.004)
        for j in range(24):
            a=j*tau/24
            length=.107 if not j%3 else .135
            stroke(illumination,[(cx+r*cos(a),-.034+r*sin(a)) for r in (length,.153)],ink,.003,.007)
            if j%2:continue
            r = (.072 if j%4 else .131) if s==1 else .091
            a += .031*sin(j*1.5)
            x,d = cx+r*cos(a),-.034+r*sin(a)
            illumination.lathe(leaf(x,d,.009),[(.008,-.004),(.009,.002),(.002,.004)],RUBY if j%4 else BLUE,8,normal)
        for j in range(8 if s==1 else 12):
            a=j*tau/(8 if s==1 else 12)
            path=[(cx+r*cos(a+da),-.034+r*sin(a+da)) for r,da in
                  ((.014,-.346),(.129 if s==1 else .076,0),(.014,.346))]
            stroke(illumination,path,RUBY if s==1 else BLUE,.006,.009)
        illumination.lathe(leaf(cx,-.034,.013),[(.024,-.009),(.022,0),(.007,.005)],BRASS,16,normal)
        # Leave the heading and calendar clear for the ink layer.
        for d in (-.198,.134):
            for side in (-1,1):
                stroke(illumination,[(cx+.088*side,d),(cx+.155*side,d)],BRASS,.0027)
                stroke(illumination,[(cx+.149*side,d-.008),(cx+.159*side,d),
                                     (cx+.149*side,d+.008)],RUBY,.0041)
    # A ribbon marks the gutter and folds over the ledge.
    page.rail([top(0,h,d) for h,d in ((.118,-.266),(.12,.346),(.124,.392),(.134,.461),(.096,.49),
                (-.064,.52),(-.154,.56))],.027,.005,RUBY,normal)

    # The front board is secured to a brass rod at the side of the book rest.
    for d in (-.311,.31):
        brass.lathe(top(-.648,.06,d),[(.024,0),(.023,.054),(.036,.065),(.013,.097)],BRASS,12,normal)
    brass.lathe(top(-.648,.127,0),[(.015,-.352),(.015,.352)],BRASS,12,down)
    brass.box(top(-.51,.097,-.14),(.077,.029,.054),BRASS,(angle,0,0))
    for j in range(14):
        t=j/13
        a = pi*t
        p=top(-.535-.113*t+.031*sin(a),.108+.019*t-.024*sin(a),-.14+.31*t)
        axis = RIGHT if j%2 else normal
        brass.band(p,.016,.006,.009,bronze,12,axis)
    # A curved retaining chain rests on the slope rather than entering the pages.
    brass.band(top(-.648,.127,.17),.03,.009,.01,BRASS,16,down)

    standards = w.batch("Wax and torch fittings", .548, .287, smooth=True)
    wax = w.batch("Pooled beeswax", .001, .638, smooth=True)
    for x in (-3.14,3.14):
        for z in (-7.2,0,7.2):
            foot = Vector((x,0,z))
            standards.lathe(foot,[(.19,.0),(.199,.012),(.199,.028),(.19,.039)],bronze,32)
            # Scalloped drip pan around the old iron cup. The irregular
            # upper surface and runnels belong to the wax alone.
            standards.lathe(foot,[(.123,1.388),(.134,1.393),(.14,1.401),
                            (.148,1.42),(.16,1.436),(.163,1.449),(.159,1.458),
                            (.152,1.459),(.143,1.447),(.123,1.442),(.069,1.442),
                            (.061,1.46),(.065,1.465),(.062,1.475),(.056,1.48),
                            (.058,1.489),(.056,1.495),(.05,1.496)],BRASS,44)
            for h,r in ((1.418,.15),(1.453,.162),(1.467,.066),(1.49,.058)):
                standards.band(foot+UP*h,r,.005,.004,GILT,40)
            rings = []
            for r,h,b in ((.046,1.478,0),(.048,1.562,0),(.048,1.609,.17),
                          (.05,1.628,.81),(.047,1.635,1),(.041,1.636,.96),
                          (.033,1.629,.38),(.029,1.623,.07),(.011,1.622,0)):
                ring = []
                for j in range(40):
                    a = j*tau/40
                    tilt = .006*sin(a*4+x)+.004*sin(7*a+z)+.002*sin(2*a)
                    ring.append(foot+Vector((r*cos(a),h+b*tilt,r*sin(a))))
                rings.append(ring)
            wax.loft(rings,"#ffe6b8")
            standards.tube([foot+UP*1.621,foot+UP*1.647,foot+UP*1.657+FRONT*.007],.0044,"#322320",RIGHT,8)
            for j in range(8):
                a = j*2.4+x-z
                n = RIGHT*cos(a)+FRONT*sin(a)
                width = .005+.002*sin(j*2)
                height = 1.547+.046*sin(7.12*a+z)
                wax.lathe(foot+.047*n,[(width*.34,height-.005),(width,height),
                    (width*1.26,height+.006),(width*.78,height+.016),
                    (width*.9,1.611),(width*1.16,1.62),(width*.42,1.625)],"#efd39b",10)
            for j in range(4):
                standards.lathe(foot+.171*Vector((cos(j*pi/2),0,sin(j*pi/2))),
                                [(.012,.072),(.013,.088),(.006,.099)],GILT,10)

    # The pair of wrought gates share a centre stop. Their small latches
    # and strap plates attach to the vertical bars above the timber base.
    iron = w.batch("Forged grille",.39,.39)
    for side in (-1,1):
        for i in range(6):
            x=side*(i+.5)*1.85/6.
            for y in (1.275,4.51):
                iron.band((x,y,13.063),.148,.028,.048,BRASS,16,FRONT)
                for j in (-1,1):
                    fine.box((x+j*.135,y,13.023),(.039,.044,.041),GILT)
            for row in (0,1):
                y=3.896+row*.308
                iron.box((x,y,13.079),(.436,.031,.038),bronze,(0,0,pi/4))
                iron.box((x,y,13.079),(.436,.031,.038),bronze,(0,0,-pi/4))
        for y in (1.415,4.357):
            iron.box((side*.936,y,13.06),(1.807,.045,.064),BRASS)
        for x in (.163,.308):
            iron.box((side*x,1.415,13.045),(.072,.639,.086),BRASS)
        for y in (.223,.86):
            iron.box((side*.939,y,12.998),(1.736,.044,.055),BRASS)
            for i in range(8):
                fine.lathe((side*(.18+i*.215),y,12.961),[(.018,-.018),(.025,.006),(.019,.02)],GILT,10,FRONT)

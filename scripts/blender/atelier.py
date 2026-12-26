"""Profile sweeps and joinery in the library's metre, Y-up coordinate system.

Batch small fittings by finish and fidelity. A point colour layer preserves
paint variation without allocating a material or draw call for each part.
"""

from collections import defaultdict
from functools import lru_cache
from math import cos, pi, sin, tau

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

UP = Vector((0, 1, 0))
FRONT = Vector((0, 0, 1))
RIGHT = Vector((1, 0, 0))


@lru_cache(None)
def linear(hex_color):
    return tuple(((int(hex_color[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (1, 3, 5)) + (1.0,)


class Batch:
    def __init__(self):
        self.vertices, self.faces, self.colors = [], [], []
        self.open_surfaces = False

    def add(self, points, faces, color):
        base = len(self.vertices)
        self.vertices.extend(points)
        self.colors.extend([linear(color)] * len(points) if isinstance(color, str) else color)
        self.faces.extend(tuple(base + i for i in face) for face in faces)

    def loft(self, rings, color, close_path=False, caps=True):
        n, m = len(rings[0]), len(rings)
        faces = []
        for row in range(m if close_path else m - 1):
            a, b = row * n, ((row + 1) % m) * n
            for j in range(n):
                k = (j + 1) % n
                faces.append((a + j, a + k, b + k, b + j))
        if caps and not close_path:
            faces.extend([tuple(reversed(range(n))), tuple(range((m - 1) * n, m * n))])
        self.add([p for ring in rings for p in ring], faces, color)

    def box(self, center, size, color, rotation=(0, 0, 0)):
        m = rotation if isinstance(rotation, Matrix) else Euler(rotation).to_matrix()
        x, y, z = (v * 0.5 for v in size)
        self.loft(
            [
                [Vector(center) + m @ Vector((i, j, k)) for i, j in ((-x, -y), (x, -y), (x, y), (-x, y))]
                for k in (-z, z)
            ],
            color,
        )

    def beam(self, a, b, width, depth, color, normal=FRONT):
        """Rectangular member with its depth along the given plane normal."""
        a, b = Vector(a), Vector(b)
        axis = (b - a).normalized()
        u = axis.cross(normal)
        if u.length < 1e-5:
            u = axis.cross(UP)
        u.normalize()
        v = u.cross(axis)
        self.box((a + b) / 2, (width, (b - a).length, depth), color, Matrix((u, axis, v)).transposed())

    def prism(self, outline, offset, color):
        """Extrude a planar outline along a vector."""
        self.loft([outline, [Vector(p) + Vector(offset) for p in outline]], color)

    def sweep(self, points, profile, color, normal=FRONT, closed=False):
        """Sweep an (in-plane, out-of-plane) profile along a planar path."""
        points = list(map(Vector, points))
        rings = []
        for i, point in enumerate(points):
            prev = points[i - 1] if closed or i else point
            nxt = points[(i + 1) % len(points)] if closed or i < len(points) - 1 else point
            before, after = (point - prev).normalized(), (nxt - point).normalized()
            tangent = (before + after).normalized()
            miter = max(0.45, tangent.dot(before if before.length else after))
            side = tangent.cross(normal).normalized() / miter
            rings.append([point + side * x + normal * y for x, y in profile])
        self.loft(rings, color, close_path=closed)

    def rail(self, points, width, depth, color, normal=FRONT, closed=False):
        w, d = width / 2, depth / 2
        self.sweep(points, [(-w, -d), (w, -d), (w, d), (-w, d)], color, normal, closed)

    def tube(self, points, radius, color, normal=FRONT, sides=8, closed=False):
        self.sweep(
            points,
            [(radius * cos(tau * j / sides), radius * sin(tau * j / sides)) for j in range(sides)],
            color,
            normal,
            closed,
        )

    def lathe(self, center, profile, color, steps=32, axis=UP, closed=False, phase=0):
        """Revolve (radius, axial height) pairs. Closed profiles form hollow rings."""
        axis = Vector(axis).normalized()
        u = axis.orthogonal().normalized()
        v = axis.cross(u)
        angles = [phase + tau * i / steps for i in range(steps)]
        self.loft(
            [[Vector(center) + axis * h + (u * cos(a) + v * sin(a)) * r for a in angles] for r, h in profile],
            color,
            close_path=closed,
        )

    def band(self, center, radius, width, depth, color, steps=48, axis=UP):
        r, s = radius - width / 2, radius + width / 2
        d = depth / 2
        self.lathe(center, [(r, -d), (s, -d), (s, d), (r, d)], color, steps, axis, True)


class Workshop:
    def __init__(self, collections):
        self.collections = collections
        self.batches = defaultdict(Batch)

    def batch(self, name, metal=0.04, rough=0.65, glow=None, detail=False, bevel=0, smooth=False):
        """glow is an optional pair of sRGB colour and emission strength."""
        key = (name, metal, rough, glow, "DETAIL" if detail else "BASE", bevel, smooth)
        return self.batches[key]

    def finish(self):
        for (name, metal, rough, glow, tier, bevel, smooth), batch in self.batches.items():
            if not batch.faces:
                continue
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata(batch.vertices, [], batch.faces)
            if mesh.validate():
                raise ValueError(f"Invalid geometry in {name}")
            layer = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
            layer.data.foreach_set("color", [v for rgba in batch.colors for v in rgba])
            mesh.color_attributes.active_color = layer
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
            bm.to_mesh(mesh)
            bm.free()
            if smooth:
                mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
            mesh.update()
            obj = bpy.data.objects.new(name, mesh)
            self.collections[tier].objects.link(obj)
            obj["fidelityTier"] = "lite" if tier == "BASE" else "cinematic"
            if bevel:
                edge = obj.modifiers.new("Edge glint", "BEVEL")
                edge.width, edge.segments, edge.limit_method = bevel, 1, "ANGLE"
                edge.angle_limit = pi / 4
                edge.harden_normals = True
            mat = bpy.data.materials.new(name)
            mat.use_nodes = True
            bsdf = mat.node_tree.nodes.get("Principled BSDF")
            paint = mat.node_tree.nodes.new("ShaderNodeVertexColor")
            paint.layer_name = "Color"
            mat.node_tree.links.new(paint.outputs["Color"], bsdf.inputs["Base Color"])
            bsdf.inputs["Metallic"].default_value = metal
            bsdf.inputs["Roughness"].default_value = rough
            if glow:
                bsdf.inputs["Emission Color"].default_value = linear(glow[0])
                bsdf.inputs["Emission Strength"].default_value = glow[1]
            mesh.materials.append(mat)
        bpy.context.view_layer.update()

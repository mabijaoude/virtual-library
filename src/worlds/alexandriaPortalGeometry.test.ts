import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import architecture from "./alexandriaArchitecture.json";
import { readModel } from "./test/decodedModel";

async function readPortalModel(tier: string) {
  const { model, named, accessorValues, matricesFor } = await readModel("alexandria", tier);
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const surfaces: Mesh[] = [];
  const meshFor = (name: string) => {
    const reference = named(name).node;
    if (reference.mesh === undefined) throw new Error(`${name} has no geometry`);
    const finish = model.meshes[reference.mesh].primitives[0].material;
    // A cabinet post may be joined to the roof or retained as a GPU instance.
    // Trace every triangle in this finish in its final world-space position.
    return model.nodes.flatMap((node, index) => {
      if (node.mesh === undefined) return [];
      const primitives = model.meshes[node.mesh].primitives.filter(p => p.material === finish);
      if (!primitives.length) return [];
      const matrices = matricesFor(index);
      return primitives.flatMap(primitive => matrices.map(matrix => ({ primitive, matrix })));
    }).map(({ primitive, matrix }) => {
      expect(primitive.mode ?? 4, `${name} triangle primitive`).toBe(4);
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(accessorValues(primitive.attributes.POSITION), 3));
      if (primitive.indices !== undefined) geometry.setIndex(accessorValues(primitive.indices));
      geometry.applyMatrix4(matrix);
      const mesh = new Mesh(geometry, material);
      mesh.updateMatrixWorld(true);
      surfaces.push(mesh);
      return mesh;
    });
  };
  return {
    named, plaster: meshFor("East plaster wall"), cedar: meshFor("Cedar coffered roof"),
    dispose: () => { surfaces.forEach((mesh) => mesh.geometry.dispose()); material.dispose(); }
  };
}

describe.each(["lite", "cinematic"])("Alexandria shipped %s entrance geometry", (tier) => {
  let model: Awaited<ReturnType<typeof readPortalModel>>;
  beforeAll(async () => { model = await readPortalModel(tier); });
  afterAll(() => model?.dispose());
  const towardsWall = (x: number, y: number, surfaces: Mesh[]) => new Raycaster(
    new Vector3(x, y, architecture.wallZ - 1.9), new Vector3(0, 0, 1), 0, 2.2
  ).intersectObjects(surfaces, false);

  it("leaves the complete centered door-leaf area clear of the authored wall returns", () => {
    for (const x of [-2.1, -1.05, 0, 1.05, 2.1]) for (const y of [0.5, 1.5, 2.5, 3.5, 4.5]) {
      expect(towardsWall(architecture.centerX + x, y, model.plaster), `door ray x=${x}, y=${y}`).toHaveLength(0);
    }
  });

  it("closes the header up to and beyond the actual coffered-roof underside", () => {
    for (const x of [-2.1, 0, 2.1]) {
      // Sample behind the ends of the lower cedar beams and just inside the
      // plaster wall, so this measures the continuous roof slab itself.
      const roof = new Raycaster(new Vector3(x, 6.9, 10.73), new Vector3(0, 1, 0), 0, 0.9)
        .intersectObjects(model.cedar, false)[0];
      expect(roof, `roof over doorway x=${x}`).toBeDefined();
      expect(roof.point.y).toBeCloseTo(7.43, 2);
      for (const y of [5.1, 5.8, 6.5, 7.2, roof.point.y + 0.05]) {
        const hit = towardsWall(architecture.centerX + x, y, model.plaster)[0];
        expect(hit, `solid header x=${x}, y=${y}`).toBeDefined();
        expect(hit.point.z).toBeCloseTo(architecture.wallZ - architecture.wallDepth / 2, 2);
      }
    }
  });

  it("aligns the rear cabinet's actual carved stiles with its shelf and clearance anchors", () => {
    for (const [name, y] of [["SHELF_BAY_08", 0], ["CLEARANCE_BAY_08", 1.4]] as const) {
      const { object } = model.named(name);
      const position = object.getWorldPosition(new Vector3());
      expect(position.x).toBeCloseTo(architecture.rearShelfCenterX, 3);
      expect(position.y).toBeCloseTo(y, 3);
      expect(position.z).toBeCloseTo(10.35, 3);
      // App +Z is encoded as local +Y in the exported Blender object basis.
      const front = new Vector3(0, 1, 0).transformDirection(object.matrixWorld);
      expect(front.z).toBeCloseTo(-1, 3);
    }
    const halfStileSpacing = 4.15 / 2 + 0.31;
    for (const side of [-1, 1]) {
      const x = architecture.rearShelfCenterX + side * halfStileSpacing;
      const hit = towardsWall(x, 3.02, model.cedar)[0];
      expect(hit, `rear cabinet stile at x=${x}`).toBeDefined();
      expect(hit.point.z).toBeCloseTo(9.93, 2);
    }
    // The old right-hand stile intruded beside the centered entrance.
    expect(towardsWall(-4.3 + halfStileSpacing, 3.02, model.cedar)).toHaveLength(0);
  });
});

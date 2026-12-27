import { describe, expect, it } from "vitest";
import { BackSide, Box3, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { harborSky } from "./AlexandriaExterior";
import { readModel } from "./test/decodedModel";
import { getWorld } from "./registry";

describe.each(["lite", "cinematic"])("%s room fittings", tier => {
  it("keeps both lavender plants rooted inside the clay rims", async () => {
    const { surfaces } = await readModel("renaissance", tier);
    const vessels = surfaces(n => n === "Impruneta clay").flat();
    const stems = surfaces(n => n === "Terrace lavender").flat();
    for (const side of [-1,1]) {
      const clay = new Box3().setFromPoints(vessels.filter(p => p.x*side > 0));
      const center = clay.getCenter(new Vector3());
      expect(clay.min.y).toBeCloseTo(1.133,2);
      const plant = stems.filter(p => p.x*side > 0);
      const cluster = new Box3().setFromPoints(plant);
      expect(cluster.max.y).toBeGreaterThan(clay.max.y+.51);
      const roots = plant.filter(p => p.y <= clay.max.y);
      expect(roots.length).toBeGreaterThan(100);
      const extent = Math.max(...roots.map(p => Math.hypot(p.x-center.x, p.z-center.z)));
      expect(extent).toBeLessThan(.25);
    }
  });

  it("packs the wind-driven palm canopy separately from the stationary reed baskets", async () => {
    const { model, surfaces } = await readModel("alexandria",tier);
    // Draw groups may keep their node names when material deduplication
    // erases a finish. The breeze is selected by the final material name.
    for (const finish of ["Reed carriers", "Quayside fronds"]) {
      const nodes = model.nodes.filter(n => n.name === finish && n.mesh !== undefined);
      expect(nodes.length).toBeGreaterThan(0);
      for (const node of nodes) {
        for (const p of model.meshes[node.mesh!].primitives) expect(model.materials[p.material].name).toBe(finish);
      }
    }
    const palm = new Box3().setFromPoints(surfaces(n => n === "Quayside fronds").flat());
    const reeds = new Box3().setFromPoints(surfaces(n => n === "Reed carriers").flat());
    expect(palm.max.z).toBeLessThan(-11);
    expect(reeds.min.z).toBeGreaterThan(-8);
  });

  it("covers each valve handwheel with its own walk obstacle", async () => {
    const { surfaces } = await readModel("foundry", tier);
    const points = surfaces(n => n === "Valve bronze").flat();
    const obstacles = getWorld("foundry").obstacles;
    const used = new Set();
    for (const side of [-1, 1]) for (const z of [-7.866,-1.658]) {
      const wheel = points.filter(p => p.x*side > 0 && Math.abs(p.z-z)<.5 && Math.abs(p.x)<11.56);
      const box = new Box3().setFromPoints(wheel);
      expect(box.max.z - box.min.z).toBeGreaterThan(.49);
      const obstacle = obstacles.find(b => b.minX<=box.min.x && b.maxX>=box.max.x
        && b.minZ<=box.min.z && b.maxZ>=box.max.z);
      expect(obstacle).toBeDefined();
      used.add(obstacle);
    }
    expect(used.size).toBe(4);
  });

  it("keeps a clear sightline through the fixed brass transit circle", async () => {
    const { surfaces } = await readModel("arkship",tier);
    const ring = surfaces(n => n === "Machined azimuth").flat()
      .filter(p => p.y>1.32);
    const center = new Vector3(7.75,2.66,0);
    expect(ring.length).toBeGreaterThan(0);
    expect(Math.min(...ring.map(p => p.distanceTo(center)))).toBeGreaterThan(.98);
    expect(new Box3().setFromPoints(ring).max.y).toBeGreaterThan(3.85);
  });
});

it("closes the sky above the harbor, even at the ends of the colonnade", () => {
  const dome = new Mesh(harborSky(), new MeshBasicMaterial({ side: BackSide }));
  dome.position.y = 10.5;
  dome.updateMatrixWorld();
  try {
    for (const x of [-5.3,0,5.3]) for (const pitch of [0,.58,.78,1.22,Math.PI/2]) {
      for (const yaw of [-1.27,0,1.27]) {
        const facing = new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
        const ray = new Raycaster(new Vector3(x,1.82,-8.7), facing, .03, 130);
        expect(ray.intersectObject(dome).length).toBeGreaterThan(0);
      }
    }
  } finally {
    dome.geometry.dispose();
    dome.material.dispose();
  }
});

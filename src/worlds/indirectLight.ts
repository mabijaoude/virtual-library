import { Color, LightProbe, SphericalHarmonics3, Vector3 } from "three";
import type { ResolvedQuality, WorldDefinition, WorldId } from "./types";

type Bounce = [direction: [number, number, number], color: string, energy: number];

// Broad sources in room space. First, light from the principal opening or
// practical. Second, diffuse return from the surrounding stone, wood or hull.
const bounces: Record<WorldId, [Bounce, Bounce]> = {
  heritage: [[[-.45, .83, -.38], "#ffe6bd", .19], [[.3, -.33, -.87], "#ffb975", .29]],
  gothic: [[[.36, .6, -.76], "#9bbcff", .29], [[-.4, -.28, .78], "#f5a972", .21]],
  modern: [[[-.23, .61, -.77], "#def6ff", .17], [[.52, -.68, .56], "#ffe1b8", .17]],
  renaissance: [[[.22, .54, -.81], "#fff8e1", .25], [[-.57, -.66, .48], "#efbe92", .23]],
  deco: [[[.65, .61, .31], "#d6fff4", .2], [[-.61, -.18, -.76], "#ffc78a", .25]],
  foundry: [[[-.89, .42, .11], "#acdbeb", .21], [[.61, -.32, -.62], "#ffa35c", .26]],
  lunar: [[[.21, .24, -.94], "#ffefda", .18], [[-.42, -.72, .53], "#bddeed", .18]],
  arkship: [[[.93, .34, -.1], "#96cbff", .27], [[-.56, -.32, .77], "#ffce9d", .21]],
  alexandria: [[[-.33, .43, -.84], "#e6f7ff", .42], [[.29, -.77, .64], "#ffe0ad", .68]]
};

// Combine the old ambient and hemisphere terms with the two bounces in
// one diffuse probe. No cube render, image transfer or animated shadow map.
// Three evaluates these coefficients in world space using the surface normal.
export function roomProbe(world: WorldDefinition, quality: ResolvedQuality) {
  const { scene, lighting } = world;
  const sky = new Vector3().setFromColor(new Color(scene.ambient));
  const ground = new Vector3().setFromColor(new Color(scene.shelfDark));
  const probe = new LightProbe();
  const c = probe.sh.coefficients;
  const ambient = scene.ambientIntensity * lighting.ambient * (quality === "lite" ? 1.02 : .9);
  c[0].copy(sky).multiplyScalar(ambient + lighting.hemisphere / 2)
    .addScaledVector(ground, lighting.hemisphere / 2).divideScalar(.886227);
  c[1].copy(sky).sub(ground).multiplyScalar(lighting.hemisphere / (2 * 1.023328));
  // The cinematic environment already contributes indirect illumination.
  const scale = quality === "cinematic" && lighting.environment > 0 ? .48 : 1;
  const basis: number[] = [];
  for (const [direction, color, energy] of bounces[world.id]) {
    SphericalHarmonics3.getBasisAt(new Vector3(...direction).normalize(), basis);
    const radiance = new Vector3().setFromColor(new Color(color)).multiplyScalar(energy * scale);
    c.forEach((coefficient, i) => coefficient.addScaledVector(radiance, basis[i]));
  }
  return probe;
}

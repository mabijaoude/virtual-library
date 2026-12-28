import type { MeshStandardMaterial } from "three";
import { finishMaterial } from "./surfaceFinish";

// Measurements are metres in the room frame, so identical joints stay
// beneath the rugs, mosaics and column bases at both levels of detail.
// Broken flagstones are sparse. A fissure starts on a joint, forks once
// and narrows to nothing before reaching the next course.
export function finishPaving(material: MeshStandardMaterial, stone: "limestone" | "marble") {
  const warm = stone === "limestone";
  finishMaterial(material, stone + "-flagstones", `
    vec2 slab = ${warm ? "vec2(1.64,.94)" : "vec2(1.22,1.22)"};
    vec2 run = pt.xz / slab + vec2(.5,.5);
    ${warm ? "run.x += .5 * mod(floor(run.y),2.);" : ""}
    vec2 cell = floor(run);
    vec2 tile = fract(run) * slab;
    vec2 footprint = max(fwidth(pt.xz),vec2(.0004));
    float width = max(footprint.x,footprint.y);
    float nearDetail = 1. - smoothstep(.012,.055,width);
    float seed = grainHash(cell + 9.);
    vec2 edge = min(tile,slab-tile);
    float pitch = edge.x < edge.y ? footprint.x : footprint.y;
    float d = min(edge.x,edge.y);
    float lip = 0., fissure = 0.;
    if (nearDetail > 0. && d < .042) {
      // The exposed edges lose tiny flakes along the softer bands.
      float chip = max(0.,rawGrain(pt.xz*39.)-.142);
      d -= nearDetail * chip * chip * .042;
      lip = 1. - smoothstep(.001,.012,abs(d-.004));
    }
    float grout = ${warm ? ".0035" : ".0022"};
    float seam = (1.-smoothstep(grout-pitch*.5,grout+pitch*.5,d)) * min(1.,2.*grout/pitch);
    if (nearDetail > 0. && seed < .073) {
      float flip = grainHash(cell+31.);
      float along = flip < .5 ? tile.y : slab.y-tile.y;
      float lengthM = .32 + .51*grainHash(cell+15.);
      float root = slab.x*(.26+.44*grainHash(cell+8.));
      float slope = .81*(grainHash(cell+2.)-.5);
      vec2 v = vec2(along,seed*87.);
      float wander = .071*rawGrain(v*9.) + .022*rawGrain(v*31.) + .007*rawGrain(v*105.);
      float path = tile.x - root - along*slope - wander;
      float tip = 1. - smoothstep(.16,1.,along/lengthM);
      float fork = along - lengthM*.34;
      float branch = path + sign(flip-.5)*max(fork,0.)*.69 + .012*rawGrain(v*47.);
      float fade = smoothstep(.0,.03,fork)*(1. - smoothstep(.03,.235,fork));
      float aa = max(.0005,.55*footprint.x + .31*footprint.y);
      float line = (1. - smoothstep(.0,.002+aa,abs(path))) * tip;
      float twig = (1. - smoothstep(.0,.001+aa,abs(branch))) * fade;
      fissure = max(line,.62*twig)*min(1.,.0028/aa)*nearDetail;
    }
    float patina = (seed-.5)*.068 + .074*grain(pt.xz*35.);
    diffuseColor.rgb *= 1. + patina + nearDetail*lip*.077 - max(.51*seam,.81*fissure);
    surfaceRelief = .00056*patina - .0021*seam - .0017*fissure;
  `);
}

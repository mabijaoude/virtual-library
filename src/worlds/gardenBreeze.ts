import type * as THREE from "three";
import type { RoomTime, SurfaceMotion } from "./roomTime";

import { finishMaterial, surface } from "./surfaceFinish";

// Wheel grooves follow the vertical axis of the vessel. The speckling is
// deliberately fine enough to disappear at a distance, unlike a black outline.
const earthenware = `
  float glaze = smoothstep(.04,.13,diffuseColor.g - diffuseColor.r);
  float fleck = grain(plane*236.);
  float oxide = grain(plane*14.) + .49*grain(plane*46.);
  float ridge = sin(pt.y * 557. + oxide*2.) * (1.-smoothstep(.002, .009, fwidth(pt.y)));
  float grit = .27 * fleck + .19*oxide + .033*ridge;
  diffuseColor.rgb *= (1. + grit - .39*smoothstep(.33,.51,fleck)) * (1.-.14*glaze);
  diffuseColor.rgb += .012 * smoothstep(.32,.45, -fleck);
`;

export const urnFinish = surface(earthenware + `
  float h = pt.y + .18;
  float rut = smoothstep(.042,.065,abs(h - .516));
  float flutes = abs(sin(15. * atan(pt.z+15.,pt.x-sign(pt.x)*4.1)));
  float ribs = .14 * flutes * smoothstep(.27,.39,h) * (1.-smoothstep(.615,.699,h));
  float foot = smoothstep(.001,.105,h);
  diffuseColor.rgb *= (.47 + .53*foot) * (.95 + ribs + .09*rut);
  if (abs(h - .615) < .009 || abs(h - .579) < .006)
    diffuseColor.rgb *= vec3(1.5,1.73,2.01);
`);

export const carvedStone = surface(`
  float veins = grain(plane * vec2(6., 17.)) + .31*grain(plane*86.);
  float border = min(abs(pt.y-.88),abs(pt.y-.075));
  diffuseColor.rgb *= (.73+.31*smoothstep(0.,.114,border)) * (1.+.18*veins);
`);

export const hedgerow = surface(`
  float cluster = grain(plane * 8.) + .7*grain(plane * 19.);
  float leaves = grain(plane * 38.);
  diffuseColor.rgb *= (.6 + smoothstep(.03,.612,pt.y) * .77) * (1. + .79*cluster + .71*leaves);
`);

export const bark = surface(`
  vec2 streak = vec2(pt.x + .63*pt.z + .007*sin(pt.y*13.),pt.y);
  float grainline = grain(streak * vec2(159.,8.)) + .6*grain(streak * vec2(54.,2.1));
  diffuseColor.rgb *= (.67 + .44*smoothstep(-.09,.22,pt.y)) * (1.+grainline*.81);
`);

const sill = `
  vec2 distanceFromPot = vec2(abs(pt.x)-4.453,pt.z+10.89);
  float contact = 1.-smoothstep(.195,.345,length(distanceFromPot));
  vec2 projected = distanceFromPot - vec2(.164,-.094);
  float shadow = 1.-smoothstep(.31,.54,length(projected*vec2(.82,1.2)));
  float vein = grain(plane * vec2(13.,35.));
  float stone = grain(plane*3.7) + .41*grain(plane*24.) + .29*grain(plane*129.);
  float mark = .52*contact + .44*shadow;
  float shade = clamp((pt.y - 1.072) * 28.,0.,1.);
  diffuseColor.rgb *= mix(vec3(.86,.83,.8),vec3(1.26,1.19,1.09),shade)
    * (1.-mark * .87) * (1. + .22*stone + .11*vein);
`;

const arbor = `
  vec2 timber = pt.y > 2.36 ? vec2(pt.x*.9 + pt.z, pt.y * 19.) :
    vec2(pt.x+pt.z*.64+.006*sin(pt.y*7.),pt.y * .068);
  float groove = grain(timber * 37.) + .6 * grain(timber * 107.);
  float sun = grain(plane * 4.) + .32 * grain(plane * 9.);
  float leaves = smoothstep(1.89,2.51,pt.y)*.54 + .34 * smoothstep(.22,.39,sun);
  float base = .5 + .5 * smoothstep(-.19,.082,pt.y);
  diffuseColor.rgb *= (1.+groove*.45)*base*(1.-leaves*.61);
`;

const petals = `
  float foliage = smoothstep(-.024,.025,diffuseColor.g - max(diffuseColor.r,diffuseColor.b));
  float fleck = grain(plane * 112.) + .41 * grain(plane * 287.);
  float sun = smoothstep(-.59,.54,grain(plane*6.) + .47*grain(plane*12.));
  float slope = pt.z > -12. ? smoothstep(1.623,1.987,pt.y) : smoothstep(.46,1.27,pt.y);
  vec3 highlight = mix(vec3(.62,.69,.81),vec3(1.26,1.24,1.07),sun);
  diffuseColor.rgb *= (1.+.26 * fleck) * (.74+.59*slope) * mix(vec3(1.18),highlight,foliage);
`;

const weather = `
  uniform float gardenTime;
  // A front crosses the terrace, reaching the sill after the trees.
  float gust(vec3 p) {
    float u = gardenTime * 1.31 - p.x * .46 - p.z * .29;
    return .64 * sin(u) + .32 * sin(1.82 * u + p.z * .91) + .11 * sin(3.3 * u + p.x);
  }
`;

export function cypressWind(time: RoomTime): THREE.MeshBasicMaterial["onBeforeCompile"] {
  return shader => {
    shader.uniforms.gardenTime = time;
    shader.vertexShader = "varying vec3 sprigPosition;\n" + weather + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      sprigPosition = position;
      vec3 root = instanceMatrix[3].xyz;
      float h = position.y;
      float sway = gust(root + vec3(0.,0.,1.8 * h));
      float sprig = sin(gardenTime * 3.1 + 14. * h - root.x + 2. * position.z);
      transformed.x += .225 * h * h * sway + .031 * sprig * h;
      transformed.z += .079 * sway * h + .025 * sprig * h;
      vec3 radial = mat3(instanceMatrix) * vec3(position.x,0.,position.z);
      float sky = dot(normalize(radial+vec3(0.,.06,0.)), normalize(vec3(-.85,.5,.37)));
      float haze = smoothstep(18.,40.,-root.z);
      vColor.rgb *= (1. + .073 * sprig) * (.96 + .4 * sky) * vec3(1.04,1.,.986);
      vColor.rgb += vec3(.22,.16,.25) * haze;
    `);
    // The interior mesh shares the needle atlas. Two staggered samples
    // fill the shaded gaps below the outer sprays with smaller branchlets.
    shader.fragmentShader = "varying vec3 sprigPosition;\n" + shader.fragmentShader.replace("#include <map_fragment>", `
      if (vMapUv.x > 1.5) {
        vec2 local = vec2(sprigPosition.x + .67*sprigPosition.z, sprigPosition.y);
        vec2 flow = local * vec2(4.87, 9.45) + .21 * sin(19. * local.yx);
        vec3 inner = texture2D(map, .14 + .72*fract(flow)).rgb;
        vec3 under = texture2D(map, .08 + .84*fract(flow*vec2(-1.47,1.81)+.38)).rgb;
        diffuseColor.rgb *= vec3(.029,.054,.019) + .59*inner + .48*under;
      } else {
        #include <map_fragment>
      }
    `);
  };
}

// Work in metres after GLB node reconstruction. Use the same bend for the
// flower heads and stems in both tiers. Weight reaches zero at each pot.
const flowering = `
  float vine = step(17., -p.z);
  float sill = step(p.z, -10.) * step(-12., p.z);
  float root = mix(mix(.605, 1.655, sill), .51, vine);
  if (p.z < -16. && p.z > -18.6) root = -.045;
  float t = max(0., p.y - root);
  float w = gust(p);
  float flicker = sin(4.7 * gardenTime - p.x * 3.4 + p.z * 4.57 + p.y);
  float bend = mix(t*t*.092, .028 * t, vine);
  vec3 offset = vec3(bend * (w + .23 * flicker), -.013 * w*w*t, .024 * t * flicker);
`;

const flutter = `
  float side = sign(p.x);
  bool nearSill = p.z > -13.;
  vec3 origin = nearSill ? vec3(side * 4.24, 2.16, -11.63) : vec3(side * 3.89, 1.68, -14.54);
  vec3 local = p - origin;
  float t = gardenTime + 3.8 * side + (nearSill ? 0. : 11.);
  float visit = smoothstep(-.76,.71,sin(t * .63));
  float beat = .29 + (.37 + .47 * visit) * sin(t * (nearSill ? 49. : 46.));
  // Close the wings together about the body, then bank the whole insect.
  vec3 folded = vec3(local.x * cos(beat), local.y, local.z + abs(local.x) * sin(beat));
  float bank = .49 * sin(4.5 * t) - .52;
  folded.xy = mat2(cos(bank),sin(bank),-sin(bank),cos(bank)) * folded.xy;
  float yaw = .93 * sin(t * 2.1);
  folded.xz = mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw)) * folded.xz;
  float span = nearSill ? .551 : 1.4;
  vec3 offset = folded - local + vec3(
    span * visit * sin(1.59 * t) - side * .271 * visit,
    .18 * visit + .098 * sin(t * 4.6) + .046 * sin(9.7 * t),
    (nearSill ? .21 : .43) * cos(t * 1.88)
  );
`;

export const gardenSurfaces: SurfaceMotion = (material, time) => {
  const name = material.name;
  if (name === "Stucco and stucco relief" || name === "Carrara Marble") {
    finishMaterial(material, "loggia-sill", `
      float along = 1. - step(.495,abs(pt.z + 10.842));
      if (along > .5 && pt.y > .927 && pt.y < 1.16) {
        ${sill}
      }
    `);
    return;
  }
  if (name === "Impruneta clay" || name === "Sandstone tree wells") {
    finishMaterial(material, "clay", earthenware);
    return;
  }
  if (name === "Chestnut pergolas") {
    finishMaterial(material, "chestnut", arbor);
    return;
  }
  const butterfly = material.name === "Garden whites";
  if (!butterfly && !["Terrace lavender", "Lavender florets", "Grapevine canopy", "Damask roses", "Late summer fruit", "Garden sage"].includes(material.name)) return;
  material.customProgramCacheKey = () => butterfly ? "garden-whites" : "garden-breeze";
  material.onBeforeCompile = shader => {
    shader.uniforms.gardenTime = time;
    shader.vertexShader = weather + shader.vertexShader.replace("#include <project_vertex>", `
      vec3 p = (modelMatrix * vec4(transformed,1.)).xyz;
      ${butterfly ? flutter : flowering}
      transformed += inverse(mat3(modelMatrix)) * offset;
      #include <project_vertex>
    `);
  };
  if (!butterfly) finishMaterial(material, "petals", petals);
};

// The terrace lies past the interior shadow camera. Project the arbors,
// tall cypresses and urns onto the paving without a second shadow map.
export function gardenShade(time: RoomTime): THREE.MeshStandardMaterial["onBeforeCompile"] {
  return shader => {
    shader.uniforms.gardenTime = time;
    shader.vertexShader = "varying vec2 paving;\n" + shader.vertexShader.replace("#include <project_vertex>", `
      paving = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xz;
      #include <project_vertex>
    `);
    shader.fragmentShader = weather + "varying vec2 paving;\n" + shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      vec2 p = paving;
      vec2 slab = vec2(p.x, p.y + 11.38) / 2.;
      vec2 tile = floor(slab);
      float variation = fract(sin(dot(tile, vec2(13.9, 79.1))) * 134.93);
      vec2 edge = abs(fract(slab) - .5);
      float grout = smoothstep(.476, .498, max(edge.x,edge.y));
      diffuseColor.rgb *= (.933 + .147 * variation) * (1.-.26 * grout);
      float gusts = gust(vec3(p.x, 0., p.y));
      vec2 pergola = p - vec2(1.24,-.53);
      vec2 border = abs(vec2(abs(pergola.x), pergola.y) - vec2(6.5,-20.08)) - vec2(3.53,1.34);
      float slats = smoothstep(.25,.47,abs(fract(pergola.x / .435) - .5));
      float leaf = sin(p.x * 11. + p.y * 4.2 + .42 * gusts) + sin(p.y * 13. + sin(p.x * 7.2));
      float arbor = (.59 + .37 * slats + .12 * leaf) * (1. - smoothstep(-.22,.14,max(border.x,border.y) - .075 * leaf));
      vec2 rose = vec2(abs(p.x),p.y) - vec2(4.1,-15.);
      float shade = max(arbor, 1. - smoothstep(.19,.53,length(rose)));
      float balustrade = 1. - smoothstep(.22,.74, abs(p.y + 21.8));
      shade = max(shade, .79*balustrade);
      shade = max(shade, (.69 + .1 * leaf) * (1. - smoothstep(.25,.66,length(vec2(abs(p.x - .54),p.y) - vec2(4.1,-15.2)))));
      for (int i=0;i<2;i++) {
        vec2 tree = p - (i == 0 ? vec2(-5.8,-16.6) : vec2(6.1,-17.8));
        vec2 shadow = vec2(2.47 + gusts * .13,-.98);
        float h = clamp(dot(tree,shadow) / dot(shadow,shadow), 0., 1.);
        float radius = .21 + .59 * sin(3.14 * pow(h,.76)) + .048 * leaf;
        shade = max(shade, 1.-smoothstep(.41,.76,length(tree)));
        shade = max(shade, 1. - smoothstep(radius - .14, radius + .12,length(tree - h * shadow)));
      }
      diffuseColor.rgb *= mix(vec3(1.57,1.5,1.33),vec3(.29,.36,.49),clamp(shade,0.,1.));
    `);
  };
}

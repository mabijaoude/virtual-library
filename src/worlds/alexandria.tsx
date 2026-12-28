import { AssetWorld } from "./AssetWorld";
import { AlexandriaHarborExterior } from "./AlexandriaExterior";
import { palmBreeze, quayLight } from "./breeze";
import { finishMaterial } from "./surfaceFinish";
import type { SurfaceMotion } from "./roomTime";
import { roomImage } from "./loading";
import { getWorld } from "./registry";
import type { WorldEnvironmentProps } from "./types";

// Bands of iron-rich slip with a reserved lotus frieze. Use local height
// and angle so the ornament wraps continuously over the curved shoulder.
const slipware = `
  vec2 axis = vec2(abs(pt.x)-4.71,pt.z+7.21);
  float h = pt.y-.90;
  float r = length(axis);
  float kh = h + .0008*grain(plane*38.);
  float a = atan(axis.y,axis.x);
  float grooves = sin(h * 611. + .5*sin(a*3.)) * (1.-smoothstep(.002,.012,fwidth(h)));
  float clay = grain(plane*22.) + .54*grain(plane*188.);
  if (abs(axis.y)<.199 && r < .194 && diffuseColor.r>diffuseColor.b) {
    float phase = a*18.;
    float middle = (kh-.342)*23.;
    float border = abs(middle);
    vec3 red = diffuseColor.rgb;
    vec3 slip = vec3(.017,.018,.023);
    vec3 buff = vec3(.927,.492,.185);
    float ink = max(1.-smoothstep(.044,.047,kh), smoothstep(.569,.573,kh));
    ink = max(ink, 1.-smoothstep(.007,.009,abs(kh-.534)));
    ink = max(ink, 1.-smoothstep(.006,.008,abs(kh-.197)));
    ink = max(ink, smoothstep(.231,.237,kh+.022*cos(phase*2.))*(1.-smoothstep(.26,.266,kh)));
    vec3 paint = mix(red,slip,ink);
    if (border<1.46) {
      vec2 petal = vec2(sin(.5*phase),middle);
      float arc = .77*pow(abs(cos(.5*phase)),2.);
      float rim = 1.-smoothstep(.045,.114,abs(middle+.38-arc));
      float bud = 1.-smoothstep(.21,.278,length(petal*vec2(1.44,.58)+vec2(0.,.16)));
      float line = 1.-smoothstep(.076,.13,abs(border-1.21));
      paint = mix(slip,buff,max(line,max(rim,bud)));
    }
    float stripe = min(abs(kh-.574),min(abs(kh-.446),abs(kh-.048)));
    paint = mix(paint,buff,1.-smoothstep(.002,.004,stripe));
    float shade = .14+.88*smoothstep(.02,.101,r)*smoothstep(.0,.031,h);
    if (r<.052 && h<.60) shade *= .26;
    diffuseColor.rgb = shade*paint;
  }
  diffuseColor.rgb *= (1. + .25*clay+.047*grooves);
`;

const rushes = `
  vec2 center = vec2(abs(pt.x)-5.9,pt.z+5.8);
  float slope = atan(center.y,center.x);
  float ridge = sin(224.*pt.y + .65*sin(26.*slope));
  float braid = sin(39.*slope)*sin(112.*pt.y);
  float detail = 1.-smoothstep(.005,.019,fwidth(pt.y));
  float wear = grain(plane*vec2(176.,21.));
  float depth = smoothstep(.258,.39,length(center));
  diffuseColor.rgb *= (.27+.82*depth)*(.51+.5*smoothstep(0.,.13,pt.y))
                    * (1.+detail*(.21*ridge+.24*braid)+.43*wear);
`;

// Small stone tesserae follow the compass in concentric courses. A whole
// number of pieces closes each ring across atan's discontinuity. The
// straight key borders use the same cut size in the floor plane.
const tesserae = `
  float r = length(pt.xz);
  vec2 grid = pt.xz/.039;
  if (r < 3.57 && r > .01) {
    float row = r/.039;
    float count = floor(6.2831853*(floor(row)+.5));
    grid = vec2(row, atan(pt.z,pt.x)*count/6.2831853 + .5*mod(floor(row),2.));
  }
  float fleck = grain(pt.xz*124.);
  float chip = grainHash(floor(grid));
  vec2 cell = abs(fract(grid)-.5);
  float edge = .5-max(cell.x,cell.y) + fleck*.063;
  float footprint = length(fwidth(pt.xz))/.039;
  float detail = 1. - smoothstep(.22,1.04,footprint);
  float grout = (1.-smoothstep(.006,.048+.4*footprint,edge)) * min(1.,.088/max(.001,footprint)) * detail;
  float wear = (chip-.5) * detail;
  diffuseColor.rgb *= .98 + .33*wear + .19*fleck;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.133,.088,.047), grout*.69);
  surfaceRelief = .0015*wear - .0017*grout;
`;

const surfaces: SurfaceMotion = (material, clock) => {
  if (material.name === "Pinakes stone inlay" || material.name === "Tessellated borders") {
    finishMaterial(material, "stone-inlay", tesserae);
  }
  if (material.name === "Painted amphorae") finishMaterial(material, "lotus", slipware);
  if (material.name === "Reed carriers") finishMaterial(material, "rushes", rushes);
  if (material.name === "Papyrus coils") finishMaterial(material, "papyrus", `
    float shade = abs(pt.x)>5.3 ? smoothstep(.682,1.17,pt.y) : smoothstep(.89,1.036,pt.y);
    float fiber = grain(vec2(pt.z+.3*pt.x,pt.y)*vec2(227.,12.));
    diffuseColor.rgb *= (.42+.63*shade)*(1.+.19*fiber+.083*grain(plane*89.));
  `);
  if (material.name === "Quayside fronds") {
    palmBreeze(material, clock);
    finishMaterial(material, "pinnae", `
      float t = .56*grain(plane*3.8) + .43*(1.-smoothstep(2.,7.,pt.y));
      diffuseColor.rgb *= 1.18-t;
    `);
  }
  if (material.name === "Salt worn landing" || material.name === "Amphorae in transit"
    || material.name === "Fibrous palm bark") finishMaterial(material,"dock",`
      float fleck = grain(plane*14.)+.57*grain(plane*74.);
      float tone = 1. - .31*(1.-smoothstep(-.94,-.16,pt.y));
      diffuseColor.rgb *= tone * (.94 + .56*fleck);
    `);
  if (material.name === "Quay ashlar") quayLight(material, clock);
};

export default function AlexandriaWorld(props: WorldEnvironmentProps) {
  const world = getWorld("alexandria");
  return (
    <AssetWorld
      {...props}
      world={world}
      surfaces={surfaces}
      exterior={(
        <AlexandriaHarborExterior
          quality={props.quality}
          backplateUrl={roomImage(world.assets.backplate!, props.quality)}
        />
      )}
    />
  );
}

import { useContext, useMemo } from "react";
import * as THREE from "three";
import { agedMetal, leather, limestone, walnut } from "./atelierFinishes";
import { finishMaterial } from "./surfaceFinish";
import { atmosphere } from "./atmosphere";
import { RoomClock, type SurfaceMotion } from "./roomTime";
import type { ResolvedQuality } from "./types";

// A small volume seated on the three elm billets. Integrate only as far as
// the back of the grate so a side view keeps its depth between the andirons.
const flames = `
  varying vec3 entry;
  uniform float seconds;
  ${atmosphere}

  float burn(vec3 p) {
    float h = p.y + .685;
    // Draw thin sheets of rising gas. Warp the octave axes so the tips
    // curl off the billets instead of tracing the noise grid.
    vec2 drift = vec2(p.x*10.8 + p.z*.9, h*3.72 - seconds*3.8);
    float curl = turbulence(drift*.69 + vec2(7.,-seconds*.64)) - .5;
    drift.x += curl * (1.72 + 4.1*h) + .47*turbulence(drift*2.59);
    mat2 wind = mat2(1.92,-.61,.61,1.92);
    float gas = .55*turbulence(drift) + .29*turbulence(wind*drift+39.5)
              + .16*turbulence(wind*wind*drift + vec2(7.35,-seconds));
    float center = .11*curl + .044*sin(5.*p.x-.8*seconds);
    float edge = 1. - smoothstep(.021,.139,abs(p.z-center));
    float height = 1. - .66*pow(abs(p.x)*1.13,2.);
    float front = ((gas-.5)*2.04 + .427*height) * height - .645*h;
    float mantle = smoothstep(-.069,.113,front) * (1. - .48*smoothstep(.128,.46,front));
    float light = mantle * smoothstep(.013,.171,h) * (.77 + .31*gas);
    return light * edge * (1.-smoothstep(.74,.9,abs(p.x))) * (1.-smoothstep(.81,1.29,h));
  }

  void main() {
    vec3 eye = cameraPosition - vec3(0.,1.48,-9.47);
    vec3 dir = normalize(entry - eye);
    vec3 halfBox = vec3(.91,.69,.174);
    vec3 exitDist = (halfBox - sign(dir)*entry) / max(abs(dir),vec3(.00001));
    float stepLen = min(min(exitDist.x,exitDist.y),exitDist.z) / float(STEPS);
    // Fixed screen-space jitter avoids repeated contours where the
    // sampling planes cross a curling flame at an oblique angle.
    float noise = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
    vec3 p = entry + dir * ((.11+.78*noise)*stepLen);
    vec3 glow = vec3(0.);
    float coverage = 0.;
    for (int i=0; i<STEPS; ++i) {
      float heat = burn(p);
      float core = smoothstep(.37,.99,heat) * (1.-smoothstep(-.49,.56,p.y));
      vec3 tint = mix(vec3(1.34,.071,.008),vec3(2.02,.68,.076),heat*heat);
      tint += vec3(.64,.71,.346)*core*core;
      float opacity = (1. - coverage) * min(.94,stepLen*8.72*heat);
      glow += opacity*tint;
      coverage += opacity;
      p += stepLen * dir;
    }
    // Flecks fade out well below the lintel.
    for (int i=0; i<7; ++i) {
      float k = float(i) * 12.345;
      float a = fract(seconds*(.49 + .12*sin(k)) + k);
      float z = .083*cos(k);
      float d = (z-entry.z)/min(dir.z,-.0001);
      vec2 spark = entry.xy + dir.xy*d - vec2(.63*sin(k)+.056*sin(k+7.*a), -.49+.98*a);
      if (d > 0. && d < stepLen*float(STEPS)) {
        float flash = (1.-smoothstep(.001,.011,length(spark*vec2(1.,.52)))) * sin(3.14159*a);
        glow += vec3(5.,1.7,.11) * flash;
        coverage = max(coverage,flash);
      }
    }
    if (coverage < .002) discard;
    gl_FragColor = vec4(glow/coverage,coverage);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function Hearth({ quality }: { quality: ResolvedQuality }) {
  const seconds = useContext(RoomClock);
  const uniforms = useMemo(() => ({ seconds }), [seconds]);
  return (
    <mesh position={[0, 1.48, -9.47]} raycast={() => null} renderOrder={2}>
      <boxGeometry args={[1.82, 1.38, .348]} />
      <shaderMaterial
        transparent depthWrite={false} uniforms={uniforms} toneMapped={false}
        defines={{ STEPS: quality === "lite" ? 9 : quality === "cinematic" ? 16 : 12 }}
        vertexShader={`varying vec3 entry;
          void main() {
            entry = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
          }`}
        fragmentShader={flames}
      />
    </mesh>
  );
}

const firelight: Record<string, string> = {
  "Oxblood Wool": `
    // An oxblood field with mirrored palmettes, a stepped guard stripe
    // and a woven trellis. Register the ivory border to the brass inlay.
    vec2 field = abs(q.xz - vec2(0.,1.3));
    vec2 rug = vec2(4.6,2.75) - field;
    float edge = min(rug.x,rug.y);
    float wear = turbulence(q.xz*5.2);
    float knot = turbulence(q.xz*171.);
    vec2 unit = field*vec2(2.72,3.18);
    vec2 cell = fract(unit)-.5;
    float angle = atan(cell.y,cell.x);
    float bud = length(cell) + .048*cos(8.*angle) - .02*sin(4.*angle);
    float seam = abs(abs(cell.x) + abs(cell.y) - .5);
    float band = abs(edge-.312);
    float braid = 1.-smoothstep(.007,.02,abs(band-.08));
    vec3 thread = mix(vec3(.197,.073,.032),vec3(.31,.14,.067),wear);
    vec3 garnet = diffuseColor.rgb;
    if (edge<.214 || abs(edge-.856)<.061) {
      float repeatAlong = (rug.x<rug.y ? field.y : field.x)*32.;
      float rose = .042*sin(repeatAlong);
      float stem = abs((edge<.214 ? edge-.112 : edge-.856) + rose);
      garnet = mix(garnet*.49,thread,.76*(1.-smoothstep(.008,.019,stem)));
      garnet += vec3(.092,.048,.023)*(1.-smoothstep(.006,.018,abs(edge-.184)));
    } else if (edge<.815) {
      garnet = mix(garnet*.77,thread,.72*braid + .43*(1.-smoothstep(.009,.019,abs(edge-.733))));
    } else {
      float petal = .27*(1.-smoothstep(.011,.04,abs(bud-.179)))+
                    .48*(1.-smoothstep(.034,.082,length(cell)));
      garnet = mix(garnet,thread,petal+.105*(1.-smoothstep(.014,.044,seam)));
    }
    float row = (1.-smoothstep(.005,.013,fwidth(q.z)))*cos(q.z*510.);
    diffuseColor.rgb = garnet * (.68+.29*wear+.31*knot+.059*row);
    vec2 chair = vec2(abs(q.x)-1.8,q.z-2.45);
    vec2 desk = vec2(q.x*.67,q.z-1.2);
    vec2 leg = abs(vec2(abs(q.x)-1.,abs(q.z-1.2)-.43));
    float occlusion = .51*exp(-1.68*dot(desk,desk)) + .33*exp(-22.*dot(leg,leg))
                    + .61*exp(-1.87*dot(chair,chair));
    diffuseColor.rgb *= (.798+.24*turbulence(q.xz*84.))*(1.-occlusion);`,
  "Ember bed": `
    float coal = turbulence(q.xy*11. + q.z*4. + vec2(.18,.12)*seconds);
    totalEmissiveRadiance *= .064 + smoothstep(.19,.92,coal) * (1.26 + .22*sin(6.*seconds+8.*q.x));
    diffuseColor.rgb *= .2;`,
  "Smoke fired brick": `
    float hearth = max(0.,1. - length((q.xy-vec2(.0,.92))*vec2(.81,.85)));
    diffuseColor.rgb *= (.39 + .48 * turbulence(q.xy*22.)) * (1.-.49*smoothstep(1.,2.,q.y));
    totalEmissiveRadiance += vec3(.57,.078,.012)*hearth*hearth*(.64+.24*sin(6.*seconds+8.*q.x));`,
  "Charred elm": `
    // Split the char across the grain. Only the exposed seams glow.
    vec2 bark = vec2(q.x*13.,q.y*55.+q.z*39.);
    float knot = turbulence(bark*.45);
    bark.y += 1.29*knot + .31*turbulence(bark*1.7);
    float grain = turbulence(bark*vec2(1.,2.1));
    float crack = abs(grain-.43) + .063*turbulence(bark*6.);
    float heat = (1.-smoothstep(.03,.09,crack))*smoothstep(.21,.81,knot);
    float ash = turbulence(bark*vec2(2.8,4.));
    diffuseColor.rgb *= .15 + grain*ash;
    diffuseColor.rgb += vec3(.092,.071,.059) * smoothstep(.53,.94,ash)*knot;
    totalEmissiveRadiance += vec3(.89,.083,.006)*heat*(.69+.24*sin(4.*seconds+9.*q.x));`,
  "Bottle green hide": `
    vec2 offset = vec2(abs(q.x)-1.8,q.z-2.45);
    float joint = .33*(1.-smoothstep(.0,.151,abs(offset.y-.317)))*(1.-smoothstep(.68,.91,q.y));
    float welt = smoothstep(.136,.423,abs(offset.x))*(1.-smoothstep(.701,.91,q.y));
    diffuseColor.rgb *= (1.07-joint-.23*welt)*vec3(.93,.823,.92);
    roughnessFactor = .36+.23*turbulence(vec2(q.x+.45*q.y,q.z+.87*q.y)*34.);`,
  "Carved chimneypiece": `
    vec2 stone = vec2(q.x+.6*q.z,q.y-.56*q.x);
    float band = turbulence(3.7*stone) + .27*turbulence(14.*stone);
    diffuseColor.rgb *= .94 + .082*band - .103*(1.-smoothstep(.002,.029,abs(band-.61)));`
};

export const heritageSurfaces: SurfaceMotion = (material, time) => {
  const program = firelight[material.name];
  if (!program) {
    if (["Turned walnut","Scroll arms","Mahogany chair frames","Writers cabinet","Raised panel joinery"].includes(material.name)) {
      finishMaterial(material,"walnut",walnut);
    }
    if (["Reading lamp standard","Brass fire dogs","Desk instruments","Patinated bronze fittings"].includes(material.name)) {
      finishMaterial(material,"aged-brass",agedMetal);
    }
    if (material.name === "Knotted wool") finishMaterial(material,"blotter",`
      vec2 top = vec2(pt.x,pt.z-1.2);
      float lamp = 1.-smoothstep(.184,.303,length(top));
      float tray = length(max(vec2(0.),abs(top+vec2(.615,0.))-vec2(.233,.151)));
      float pages = length(max(vec2(0.),abs(top-vec2(.55,-.02))-vec2(.38,.25)));
      float contact = .61*lamp+.47*(1.-smoothstep(.002,.077,min(tray,pages)));
      diffuseColor.rgb *= (1.-contact)*(1.+.32*grain(pt.xz*153.));
    `);
    return;
  }
  material.customProgramCacheKey = () => "hearth-" + material.name;
  material.onBeforeCompile = shader => {
    const varying = "varying vec3 hearthPoint;\n";
    shader.uniforms.seconds = time;
    shader.vertexShader = varying + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      hearthPoint = (modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader = varying + "uniform float seconds;\n" + atmosphere +
      shader.fragmentShader.replace("#include <emissivemap_fragment>", `
        #include <emissivemap_fragment>
        vec3 q = hearthPoint;
        ${program}`);
  };
  if (material.name === "Bottle green hide") finishMaterial(material,"leather",leather);
  if (material.name === "Carved chimneypiece") finishMaterial(material,"fossil",limestone);
};

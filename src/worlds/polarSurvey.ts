import { finishMaterial, surface } from "./surfaceFinish";
import * as THREE from "three";
import { atmosphere } from "./atmosphere";
import { LUNAR_ROVER } from "./lunarTerrain";
import { pivotMovement, type RoomTime, type SurfaceMotion } from "./roomTime";

const pivot = new THREE.Vector3(15.1, 4.8, -47);
const up = new THREE.Vector3(0, 1, 0);
const feedAxis = new THREE.Vector3(-.55,.68,.48).normalize();

export function stationYaw(t: number) {
  return .47 * Math.sin(.168 * t) + .11 * Math.sin(.36 * t);
}

export function stationAxis(t: number, target: THREE.Vector3) {
  return target.copy(feedAxis).applyAxisAngle(up, stationYaw(t));
}

// Keep the existing per-instance triangle budget and the real terrain
// support test. Clip one face into a bedding plane and break up the rest
// with repeatable fractures. The contact and sun masks use these vertices.
export function breccia() {
  const stone = new THREE.DodecahedronGeometry(1,0);
  const vertices = stone.attributes.position;
  const point = new THREE.Vector3();
  for (let i=0;i<vertices.count;i++) {
    point.fromBufferAttribute(vertices,i);
    const {x,y,z} = point;
    const nick = .903 + .084*Math.sin(x*13.+z*9.)*Math.cos(y*17.+z*7.);
    point.set(x*nick,Math.min(y*nick,.482-.121*x+.062*z),z*nick*.88);
    vertices.setXYZ(i, point.x, point.y, point.z);
  }
  stone.computeVertexNormals();
  const face = new THREE.Vector3();
  const normals = stone.attributes.normal;
  for (let i=0;i<vertices.count;i++) {
    point.fromBufferAttribute(vertices,i).normalize();
    face.fromBufferAttribute(normals,i).lerp(point,.28).normalize();
    normals.setXYZ(i,face.x,face.y,face.z);
  }
  return stone;
}

export const ejecta = surface(`
  float crack = grain(plane*24.)+.63*grain(plane*77.);
  float dust = rawGrain(plane*126.);
  diffuseColor.rgb *= .93+.58*crack+.26*grain(plane*3.4)
                    -.27*(1.-smoothstep(.003,.056,abs(crack-.22)));
  surfaceRelief = .0034*dust;
`);

const hullFinish = `
  float contact = .92+.1*smoothstep(.1,.4,pt.y);
  float grit = rawGrain(plane*187.);
  float worn = grain(plane*6.3)+.4*grain(plane*22.);
  diffuseColor.rgb *= contact*(.96+.087*grit+.088*worn);
  surfaceRelief = .00024*grit;
`;

// The whole fabric of the deck is static. Contact at the feet and under
// the electronics keeps the light-coloured interior from losing depth.
const deckFinish = `
  vec2 deck = vec2(abs(pt.x),pt.z);
  float console = length(max(vec2(0.),abs(deck-vec2(5.2,-7.8))-vec2(1.093,.442)));
  float seat = length(deck-vec2(1.8,1.75));
  float table = length(max(vec2(0.),abs(deck-vec2(0.,.2))-vec2(1.12,.398)));
  vec2 leg = abs(deck-vec2(1.8,1.75))-vec2(.501,.36);
  float shadow = .49*(1.-smoothstep(.0,.58,console))+.34*(1.-smoothstep(.0,.853,table))
               + .45*(1.-smoothstep(.27,.99,seat))+.39*(1.-smoothstep(.04,.178,length(leg)));
  vec2 grid = abs(fract(pt.xz/.036)-.5);
  float grip = (1.-smoothstep(.006,.034,fwidth(pt.x)))*smoothstep(.22,.35,length(grid));
  float scuff = grain(pt.xz*61.);
  diffuseColor.rgb *= (1.-shadow) * (.968+.14*scuff+.055*grip);
  surfaceRelief = .00047*rawGrain(pt.xz*182.);
`;

export const polarSurfaces: SurfaceMotion = (material, _time, object) => {
  if (["Survey console armour","Survey adjusters","Survey deck plates","Habitat enamel",
    "White Hull Composite","Polar tracking station"].includes(material.name)) {
    finishMaterial(material,"ceramic-enamel",hullFinish);
  }
  if (material.name === "Sealed Deck") finishMaterial(material,"studded-deck",deckFinish);
  if (material.name === "Monocrystalline cells") finishMaterial(material,"solar-cell",`
    float contact = sin(pt.y*98.);
    diffuseColor.rgb *= .97+.18*contact+.29*grain(plane*19.);
  `);
  if (!["Tracking reflector", "Antenna feed lines"].includes(material.name)) return;
  const turn = pivotMovement(object, up, pivot);
  return t => turn(stationYaw(t));
};

// On the existing graded wheel tracks. Three seconds of acceleration,
// constant measuring speed, three seconds braking and a stationary reading.
export function surveyDistance(seconds: number) {
  const phase = (seconds + 10) % 112;
  const t = THREE.MathUtils.clamp(Math.min(phase, 112 - phase) - 3, 0, 50);
  const travel = t < 3 ? t*t/6 : t > 47 ? 47-(50-t)**2/6 : t-1.5;
  return 1.1 + travel * .222;
}

export function surveyPosition(along: number, target: THREE.Vector2) {
  return target.set(LUNAR_ROVER.x + Math.sin(LUNAR_ROVER.yaw) * along,
                    LUNAR_ROVER.z + Math.cos(LUNAR_ROVER.yaw) * along);
}

// The solar wings are wider than the wheel tracks. Reserve the entire sweep,
// including a margin for boulder radius and the near and far braking zones.
export function clearSurveyLane(x: number, z: number, radius: number) {
  const dx = x - LUNAR_ROVER.x, dz = z - LUNAR_ROVER.z;
  const c = Math.cos(LUNAR_ROVER.yaw), s = Math.sin(LUNAR_ROVER.yaw);
  const along = dx*s + dz*c, across = dx*c - dz*s;
  const margin = 3 + radius * 1.7;
  if (along < -3.5 || along > 16 || Math.abs(across) >= margin) return x;
  return x + ((across < 0 ? -1 : 1) * (margin + Math.abs(across)*.59) - across) / c;
}

type Compile = THREE.MeshStandardMaterial["onBeforeCompile"];

export function rollingGrousers(angle: RoomTime): Compile {
  return shader => {
    shader.uniforms.roll = angle;
    shader.vertexShader = "uniform float roll;\n" + shader.vertexShader
      .replace("#include <beginnormal_vertex>", `
        #include <beginnormal_vertex>
        mat2 spin = mat2(cos(roll),sin(roll),-sin(roll),cos(roll));
        objectNormal.yz = spin * objectNormal.yz;
      `)
      .replace("#include <begin_vertex>", `
        #include <begin_vertex>
        vec2 axle = vec2(.38,sign(position.z)*.68);
        transformed.yz = axle + spin * (position.yz - axle);
      `);
  };
}

// In vacuum only the illuminated ground is visible. Project the running
// lights and the low-sun shadow onto the actual displaced surface, without
// introducing a shadow map or a separate plane over the craters.
export function regolithLight(location: { value: THREE.Vector2 }, shade: THREE.Texture,
  axis: { value: THREE.Vector3 }, tracks = false): Compile {
  return shader => {
    shader.uniforms.rover = location;
    shader.uniforms.rockShade = { value: shade };
    shader.uniforms.stationAxis = axis;
    const varying = "varying vec2 soil; varying float elevation; varying float groundSun;\n";
    shader.vertexShader = varying + (tracks ? "" : "attribute float sunlight;\n") + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      soil = transformed.xz;
      elevation = transformed.y;
      groundSun = ${tracks ? "1." : "sunlight"};
    `);
    shader.fragmentShader = atmosphere + varying + `
      uniform vec2 rover;
      uniform sampler2D rockShade;
      uniform vec3 stationAxis;

      // Project in the plane normal to the real sun. The joint lines between
      // the two solar wings stay visible even on the compact terrain mesh.
      float stationShade(vec3 ground) {
        if (ground.z < -51. || ground.x < -27. || ground.x > 93.) return 0.;
        vec3 sun = normalize(vec3(-82.,12.,-42.));
        vec3 side = normalize(vec3(42.,0.,-82.));
        vec3 high = cross(side,sun);
        vec3 panel = ground - vec3(-22.8,2.059,-46.6);
        vec2 q = vec2(abs(dot(panel,side)),dot(panel,high));
        float wing = max(max(.57-q.x,q.x-6.36),abs(q.y)-1.60);
        float post = max(q.x-.39,q.y);
        // Back-project only toward the sun. A shadow cannot extend behind
        // the foot of either mast when the ground slopes away.
        float gap = dot(panel.xz,sun.xz) <= 0. ? min(wing,post) : 1.;

        vec3 d = ground - vec3(15.1,4.8,-47.);
        vec2 ray = vec2(abs(dot(d,side)),dot(d,high));
        if (dot(d.xz,sun.xz) <= 0.) gap = min(gap,max(ray.x-.78,ray.y));
        // Intersect the ray to the sun with the receiver bowl, approximated
        // by axial height = .076 * radius^2, limited at its 3.68 m rim.
        // The feed and this normal share the same paused station yaw.
        if (max(ray.x,abs(ray.y)) < 5.) {
          float z = dot(d,stationAxis), slope = dot(sun,stationAxis);
          vec3 p = d - z*stationAxis, v = sun - slope*stationAxis;
          float a = .076*dot(v,v);
          float b = .152*dot(v,p) - slope;
          float c = .076*dot(p,p) - z;
          float discr = b*b-4.*a*c;
          if (discr>=0.) {
            vec2 t = (-b+vec2(-1.,1.)*sqrt(discr))/(2.*max(.0001,a));
            vec2 rim = max(-t,z+slope*t-1.034);
            gap = min(gap,min(rim.x,rim.y));
          }
        }
        return 1.-smoothstep(-.043,.043,gap);
      }
      // Interpolate comparisons, not encoded heights. The far side of a
      // boulder should fade across one texel even beside an empty texel.
      float shadeAt(vec2 at, float y) {
        if (any(lessThanEqual(at, vec2(.002))) || any(greaterThanEqual(at, vec2(.998)))) return 0.;
        vec2 uv = at * vec2(textureSize(rockShade,0)) - .5;
        ivec2 p = ivec2(floor(uv));
        vec4 depth = vec4(texelFetch(rockShade,p,0).r,
                          texelFetch(rockShade,p+ivec2(1,0),0).r,
                          texelFetch(rockShade,p+ivec2(0,1),0).r,
                          texelFetch(rockShade,p+ivec2(1,1),0).r);
        vec4 masks = smoothstep(.0,1.67,depth*255. - (y+8.)*16.);
        vec2 f = fract(uv);
        return mix(mix(masks.x,masks.y,f.x),mix(masks.z,masks.w,f.x),f.y);
      }
      vec2 vehicleFrame(vec2 delta) {
        return vec2(dot(delta,vec2(.949235,.314567)),dot(delta,vec2(-.314567,.949235)));
      }
      // Project each component onto a common plane along the sunlight.
      float boxShade(vec2 p, vec3 center, vec3 extent) {
        vec2 slope = vec2(7.5885,1.1737);
        vec2 enter = (p - center.xz - extent.xz) / slope;
        vec2 leave = (p - center.xz + extent.xz) / slope;
        float low = max(max(enter.x,enter.y), center.y-extent.y);
        float high = min(min(leave.x,leave.y), center.y+extent.y);
        return smoothstep(-.027,.018,high-low);
      }
    ` + shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      vec2 p = soil - rover;
      ${tracks ? `
        float station = dot(soil, vec2(-.314567,.949235));
        float chevron = abs(fract(dot(soil,vec2(.949235,.314567))*2.6)-.5);
        float tread = smoothstep(.24,.397,abs(fract(station/.163+.27*chevron)-.5));
        diffuseColor.rgb *= .52 + .77 * tread;
      ` : ""}
      vec2 offset = (elevation + 1.02) * vec2(82./12.,42./12.);
      vec2 uvShadow = (soil + offset + vec2(36.,82.)) / vec2(96.,72.);
      float shadow = max(shadeAt(uvShadow,elevation),stationShade(vec3(soil.x,elevation,soil.y)));
      float contactShade = 0.;
      if (dot(p,p) < 676.) {
        // Near-field occlusion in the four contact patches is local to the
        // wheels. A low sun can project the body shadow several metres away.
        vec2 local = vehicleFrame(p) / 1.08;
        vec2 contact = (abs(local) - vec2(1.08,.68)) / vec2(.33,.48);
        float undercarriage = (1.-smoothstep(.64,1.57,abs(local.x))) *
                              (1.-smoothstep(.5,1.34,abs(local.y)));
        contactShade = max(.98*(1.-smoothstep(.28,1.62,dot(contact,contact))),.82*undercarriage);
        vec2 q = vehicleFrame(p + offset) / 1.08;
        shadow = max(shadow,boxShade(q,vec3(0.,.82,0.),vec3(.91,.36,.95)));
        shadow = max(shadow,boxShade(q,vec3(0.,1.26,-.12),vec3(2.21,.06,.67)));
        shadow = max(shadow,boxShade(q,vec3(0.,1.48,-.51),vec3(.07,.63,.09)));
        shadow = max(shadow,boxShade(q,vec3(0.,2.1,-.51),vec3(.55,.6,.14)));
        for (int i=0;i<2;i++) {
          float z = i == 0 ? -.68 : .68;
          shadow = max(shadow,boxShade(q,vec3(-1.08,.42,z),vec3(.14,.414,.326)));
          shadow = max(shadow,boxShade(q,vec3(1.08,.42,z),vec3(.14,.414,.326)));
        }
      }
      // Low grazing illumination catches impact debris and bands of ejecta
      // in the foreground, thinning towards the distant rim.
      float nearField = 1.-smoothstep(22.,76.,-soil.y);
      float gravel = turbulence(soil*14.)+.51*turbulence(soil*37.);
      float streak = turbulence(soil*vec2(.74,1.44)+.11*gravel);
      float detail = (1.-smoothstep(.029,.26,fwidth(soil.x)));
      float speck = smoothstep(1.06,1.25,gravel)-.88*(1.-smoothstep(.31,.52,gravel));
      diffuseColor.rgb *= .91+.18*streak+nearField*(.27*(streak-.5)+.41*speck*detail);
    `).replace("#include <emissivemap_fragment>", `
      #include <emissivemap_fragment>
      vec2 drive = vehicleFrame(p);
      float range = smoothstep(.94,1.4,drive.y) * (1.-smoothstep(3.9,7.4,drive.y));
      float width = .28+.156*max(0.,drive.y);
      float footprint = 1.-smoothstep(.04,width,abs(abs(drive.x)-.72));
      totalEmissiveRadiance += vec3(.062,.084,.11)*range*footprint;
    `).replace("#include <opaque_fragment>", `
      // The low sun creates a strong grazing reflection. Attenuate it with
      // the diffuse light, preserving the headlamps beyond the front axle.
      outgoingLight = (outgoingLight-totalEmissiveRadiance)
        * min(1.-.78*shadow, .21+.79*groundSun) * (1.-contactShade) + totalEmissiveRadiance;
      #include <opaque_fragment>
    `);
  };
}

export function planetWeather(time: RoomTime): Compile {
  return shader => {
    shader.uniforms.roomTime = time;
    const planet = "varying vec3 localGlobe; varying vec3 worldGlobe;\n";
    shader.vertexShader = planet + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      localGlobe = normal;
      worldGlobe = mat3(modelMatrix) * normal;
    `);
    shader.fragmentShader = planet + "uniform float roomTime;\n" + atmosphere + shader.fragmentShader.replace(
      "#include <emissivemap_fragment>", `
        #include <emissivemap_fragment>
        // Spherical domain, continuous at the map wrap and both poles.
        vec3 d = normalize(localGlobe);
        float t = .007 * roomTime;
        vec2 clouds = d.xy * vec2(4.2,7.1) + d.z * vec2(-2.91,1.85);
        clouds.x += sin(d.y*9. + t*.64) + t;
        float cover = smoothstep(.505,.876,billows(clouds));
        float light = smoothstep(-.39,.29, dot(normalize(worldGlobe),normalize(vec3(-.89,.13,.45))));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.6,.71,.86),cover*.55);
        totalEmissiveRadiance = (totalEmissiveRadiance + vec3(.41,.5,.63)*cover + vec3(.011,.037,.107)) * (.028+light*.972);
      `);
  };
}

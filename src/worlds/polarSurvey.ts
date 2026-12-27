import * as THREE from "three";
import { atmosphere } from "./atmosphere";
import { LUNAR_ROVER } from "./lunarTerrain";
import { pivotMovement, type RoomTime, type SurfaceMotion } from "./roomTime";

const pivot = new THREE.Vector3(15.1, 4.8, -47);
const up = new THREE.Vector3(0, 1, 0);

export const polarSurfaces: SurfaceMotion = (material, _time, object) => {
  if (!["Tracking reflector", "Antenna feed lines"].includes(material.name)) return;
  const turn = pivotMovement(object, up, pivot);
  return t => turn(.47 * Math.sin(.168 * t) + .11 * Math.sin(.36 * t));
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
export function regolithLight(location: { value: THREE.Vector2 }, shade: THREE.Texture, tracks = false): Compile {
  return shader => {
    shader.uniforms.rover = location;
    shader.uniforms.rockShade = { value: shade };
    const varying = "varying vec2 soil; varying float elevation;\n";
    shader.vertexShader = varying + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      soil = transformed.xz;
      elevation = transformed.y;
    `);
    shader.fragmentShader = varying + `
      uniform vec2 rover;
      uniform sampler2D rockShade;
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
        float tread = smoothstep(.26,.4,abs(fract(station/.163)-.5));
        diffuseColor.rgb *= .52 + .77 * tread;
      ` : ""}
      vec2 offset = (elevation + 1.02) * vec2(82./12.,42./12.);
      vec2 uvShadow = (soil + offset + vec2(36.,82.)) / vec2(96.,72.);
      float shadow = shadeAt(uvShadow,elevation);
      if (dot(p,p) < 676.) {
        // Near-field occlusion in the four contact patches is local to the
        // wheels. A low sun can project the body shadow several metres away.
        vec2 local = vehicleFrame(p) / 1.08;
        vec2 contact = (abs(local) - vec2(1.08,.68)) / vec2(.26,.37);
        float undercarriage = (1.-smoothstep(.52,1.39,abs(local.x))) *
                              (1.-smoothstep(.5,1.21,abs(local.y)));
        shadow = max(shadow,.97*(1.-smoothstep(.26,1.46,dot(contact,contact))));
        shadow = max(shadow, .63*undercarriage);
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
      diffuseColor.rgb *= 1. - .89*shadow;
    `).replace("#include <emissivemap_fragment>", `
      #include <emissivemap_fragment>
      vec2 drive = vehicleFrame(p);
      float range = smoothstep(.94,1.4,drive.y) * (1.-smoothstep(3.9,7.4,drive.y));
      float width = .28+.156*max(0.,drive.y);
      float footprint = 1.-smoothstep(.04,width,abs(abs(drive.x)-.72));
      totalEmissiveRadiance += vec3(.062,.084,.11)*range*footprint;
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

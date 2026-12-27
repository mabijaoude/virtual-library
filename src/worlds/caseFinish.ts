import { CanvasTexture, type MeshStandardMaterial } from "three";
import type { WorldDefinition } from "./types";

// One white-on-black type plate per room, under 1 MiB before mipmaps. The
// two fields are the physical bay and drawer, independent of the book index.
// BoxGeometry's front face reads left to right in each bay's local space.
function locationSlips(world: WorldDefinition, modern: boolean) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 16 * 64;
  canvas.height = world.bays.length * 24;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#000";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = modern ? "bold 14px monospace" : "bold 16px Georgia, serif";
  for (let bay=0;bay<world.bays.length;bay++) {
    for (let k=0;k<16;k++) {
      const id = k<12 ? String(k+1).padStart(2,"0") : String.fromCharCode(65+k-12);
      ctx.fillText(String(bay+1).padStart(2,"0")+" · "+id,64*k+32,24*bay+12,56);
    }
  }
  const plate = new CanvasTexture(canvas);
  plate.anisotropy = 2;
  return plate;
}

export function caseFinish(world: WorldDefinition, visible: boolean) {
  if (!visible) return;
  const metal = ["lunar","arkship","foundry"].includes(world.id);
  const slips = locationSlips(world, metal || world.id === "modern");
  if (!slips) return;
  const compile: MeshStandardMaterial["onBeforeCompile"] = shader => {
    shader.uniforms.locationSlips = { value: slips };
    shader.uniforms.bays = { value: world.bays.length };
    shader.uniforms.alloy = { value: metal ? 1 : 0 };
    const varying = "varying vec4 drawer; varying float region;\n";
    shader.vertexShader = varying + "attribute float detail;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", `
        #include <begin_vertex>
        vec3 origin = instanceMatrix[3].xyz;
        drawer = vec4(uv, normal.z, dot(origin,vec3(.47,1.85,.591)));
        region = detail;
      `
    );
    shader.fragmentShader = varying + "uniform sampler2D locationSlips; uniform float bays, alloy;\n"
      + shader.fragmentShader.replace("#include <color_fragment>", `
        #include <color_fragment>
        vec2 face = drawer.xy;
        vec2 delta = abs(face - .5);
        vec2 edge = .5 - delta;
        float span = min(edge.x*1.9, edge.y);
        float sharp = 1. - smoothstep(.014,.095,fwidth(face.x));
        if (region > .5 && drawer.z > .5) {
          float index = floor(region-.5);
          vec2 cell = vec2(mod(index,16.), bays - 1. - floor(index/16.));
          vec2 atlas = (cell+face)/vec2(16.,bays);
          float ink = texture2D(locationSlips,atlas).r;
          float frame = smoothstep(.02,.136,span);
          vec3 textColor = diffuseColor.g < .16 ? vec3(.81,.87,.86) : vec3(.042,.024,.016);
          diffuseColor.rgb = mix(diffuseColor.rgb*(.68+.32*frame),textColor,ink);
        } else if (region < -.5 && region > -1.5) {
          // The narrow moulding changes tone across opposite bevels.
          float inner = smoothstep(.036,.054,span) - smoothstep(.057,.079,span);
          float inset = 1. - smoothstep(.069,.116,span);
          float wear = (1. - smoothstep(0.,.024,span)) * sharp;
          float fibre = 211. * face.y + 16.31 * drawer.w + 2.24*sin(6.*face.x+drawer.w);
          float curl = sin(fibre) + .51*sin(fibre*1.72+face.x*12.);
          float grain = (.078-.048*alloy)*curl*sharp;
          float handle = (1. - smoothstep(.128,.268,delta.x)) * (1. - smoothstep(.21,.4,delta.y));
          float rim = .71 + .38*smoothstep(0.,.046,span) - .13*inset;
          float shine = edge.y < edge.x*1.9 ? sign(face.y-.5) : sign(.5-face.x);
          diffuseColor.rgb *= rim + grain + .32*inner*shine - .29*handle;
          diffuseColor.rgb += vec3(.053,.049,.038) * wear;
        } else if (region < -1.5 && region > -2.5) {
          diffuseColor.rgb *= .59 + .26*face.y + .47*smoothstep(.922,.989,face.y)
                         + .084*sharp*sin(169.*face.y+drawer.w);
        }
      `).replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        if (region < -1.5 && region > -2.5) roughnessFactor = .39;
      `).replace("#include <metalnessmap_fragment>", `
        #include <metalnessmap_fragment>
        if (region < -1.5 && region > -2.5) metalnessFactor = .48;
      `);
  };
  return { slips, material: { onBeforeCompile: compile, customProgramCacheKey: () => "location-slips" } };
}

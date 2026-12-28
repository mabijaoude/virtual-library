import { agedMetal, limestone, walnut } from "./atelierFinishes";
import { finishMaterial } from "./surfaceFinish";
import { useFrame } from "@react-three/fiber";
import { useContext, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomClock, type SurfaceMotion } from "./roomTime";
import { atmosphere } from "./atmosphere";

const weather = `
  float skyLight(float t) {
    return .78 + .15*cos(.26*t) + .09*sin(.51*t-.92);
  }
`;

// Light enters through the existing 3.82 m glass disk. The same inclined
// parallel rays meet the runner and the tiny suspended particles above it.
const cast = `
  uniform sampler2D glassMap;
  uniform float seconds;
  varying vec3 room;
  ${weather}
  vec2 rose(vec3 p) {
    return vec2(p.x,p.y + (p.z + 13.)/1.12 - 5.95) / 3.82;
  }
`;
const vertex = `
  varying vec3 room;
  void main() {
    vec4 world = modelMatrix * vec4(position,1.);
    room = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export function RoseLight({ texture, lite }: { texture: THREE.Texture; lite: boolean }) {
  const seconds = useContext(RoomClock);
  const uniforms = useMemo(() => ({ glassMap: { value: texture } }), [texture]);
  return (
    <group raycast={() => null}>
      <mesh position={[0, .039, -6.38]} rotation-x={-Math.PI/2}>
        <planeGeometry args={[4.4, 4.96]} />
        <shaderMaterial transparent depthWrite={false} uniforms={uniforms} uniforms-seconds={seconds}
          blending={THREE.AdditiveBlending} vertexShader={vertex}
          fragmentShader={cast + `
            void main() {
              vec2 v = rose(room);
              float rim = 1.-smoothstep(.434,.505,length(v));
              vec3 c = texture2D(glassMap, v+.5, 2.18).rgb;
              c = c * vec3(.88,.86,1.22) + vec3(.009,.016,.043);
              gl_FragColor = vec4(c, .51*rim*skyLight(seconds));
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }
          `} />
      </mesh>
      {!lite && <mesh position={[0, 4., -8.56]} raycast={() => null}>
        <boxGeometry args={[4.15,7.99,8.87]} />
        <shaderMaterial side={THREE.BackSide} uniforms={uniforms} uniforms-seconds={seconds} transparent
          depthWrite={false} blending={THREE.AdditiveBlending} vertexShader={vertex}
          fragmentShader={cast + `
            void main() {
              // Integrate along the exact segment inside the slanted shaft.
              // A camera in the beam sees only the portion in front of it.
              vec3 ray = cameraPosition-room;
              vec2 a = rose(room);
              vec2 b = rose(cameraPosition)-a;
              float k = max(dot(b,b),.00001);
              float middle = -dot(a,b)/k;
              float radius = (.247 - dot(a,a))/k + middle*middle;
              if (radius<=0.) discard;
              float halfSpan = sqrt(radius);
              float lo = clamp(middle-halfSpan,0.,1.);
              float hi = clamp(middle+halfSpan,0.,1.);
              if (lo>=hi) discard;
              vec3 sum = vec3(0.);
              float len = (hi-lo)*length(ray);
              for (int j=0; j<5; j++) {
                float segment = mix(lo,hi,(float(j)+.5)*.2);
                vec3 p = room+ray*segment;
                vec2 v = rose(p);
                vec3 light = texture2D(glassMap,v+.5,3.6).rgb;
                float taper = 1.-smoothstep(.33,.504,length(v));
                sum += (light+vec3(.02,.034,.081))*taper*(.33+.69*smoothstep(0.,6.,p.y));
              }
              gl_FragColor = vec4(sum*.2,.027*min(5.,len)*skyLight(seconds));
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }
          `} />
      </mesh>}
    </group>
  );
}

const wax = [new THREE.Vector2(.001,0),new THREE.Vector2(.021,.023),
  new THREE.Vector2(.026,.044),new THREE.Vector2(.021,.071),
  new THREE.Vector2(.009,.105),new THREE.Vector2(.0005,.145)];

export function Waxlight({ x, z, halo }: { x: number; z: number; halo: THREE.Texture }) {
  const time = useContext(RoomClock);
  const flame = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const bloom = useRef<THREE.SpriteMaterial>(null);
  const phase = 1.41*x + 4.37*z;
  useFrame(() => {
    if (!flame.current || !light.current || !bloom.current) return;
    const t = time.value;
    const flutter = .094*Math.sin(7.8*t+phase) + .058*Math.sin(13.2*t-phase) + .048*Math.cos(t*5.2+.8*phase);
    flame.current.rotation.z = .13*Math.sin(2.16*t+phase) + flutter;
    flame.current.scale.y = 1 + flutter;
    light.current.intensity = 1.58 + 1.6*flutter;
    bloom.current.opacity = .51 + .45*flutter;
  });
  return (
    <group position={[x,1.638,z]} raycast={() => null}>
      <sprite position-y={.046} scale={[.87,1.07,1]} raycast={() => null}>
        <spriteMaterial ref={bloom} map={halo} color="#ff9839" transparent opacity={.51}
          depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <mesh ref={flame}>
        <latheGeometry args={[wax, 28]} />
        <shaderMaterial toneMapped={false}
          vertexShader={`varying float y, facing;
            void main(){
              y = position.y/.145;
              facing = abs(dot(normalize(normalMatrix*normal), normalize(-(modelViewMatrix*vec4(position,1.)).xyz)));
              gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`}
          fragmentShader={`varying float y, facing;
            void main(){
              float core = smoothstep(.18,.87,facing);
              vec3 tint = mix(vec3(.15,.29,.88),vec3(1.,.51,.12),smoothstep(.025,.215,y));
              float heat = smoothstep(.07,.32,y)*(1.-smoothstep(.45,.99,y));
              tint = mix(tint,vec3(1.,.98,.69),heat*(.35+.65*core));
              tint = mix(tint,vec3(.97,.125,.008),.83*smoothstep(.42,.99,y));
              gl_FragColor = vec4(tint,1.);
              #include <colorspace_fragment>
            }`} />
      </mesh>
      <pointLight ref={light} position={[0,.086,0]} color="#ffad67" intensity={1.58} distance={6} decay={2} />
    </group>
  );
}

const finishes: Record<string,string> = {
  "Web masonry": `
    vec2 p = vec2(localPoint.x+.46*localPoint.y,localPoint.z+.68*localPoint.y);
    float stone = turbulence(7.1*p) + .35*turbulence(29.3*p);
    diffuseColor.rgb *= .71+.37*stone;
    totalEmissiveRadiance += mix(vec3(.004,.009,.013),vec3(.028,.04,.089),
      pow(max(0.,1.-abs(localPoint.x)*.19),3.)*skyLight(seconds));`,
  "Cobalt lancets": `
    vec2 p = vec2(localPoint.z,localPoint.y);
    vec2 cut = fract(vec2(p.x+p.y*.58,p.x-p.y*.58)*2.73);
    float rim = smoothstep(.016,.077,min(min(cut.x,cut.y),min(1.-cut.x,1.-cut.y)));
    vec3 pane = diffuseColor.rgb;
    float cloud = turbulence(p*vec2(.52,2.18)+vec2(seconds*.093,0.));
    totalEmissiveRadiance = rim * (pane + vec3(.024,.039,.074)) * (.23+.64*cloud) * skyLight(seconds);
    diffuseColor.rgb *= .26 + .74*rim;`,
  "Lectern joinery": `totalEmissiveRadiance += diffuseColor.rgb * vec3(.128,.143,.23);`,
  "Ruled vellum": `
    float tooth = turbulence(localPoint.xz*116.);
    diffuseColor.rgb *= .91+.16*tooth;
    totalEmissiveRadiance += diffuseColor.rgb * vec3(.185,.213,.29) * skyLight(seconds);`,
  "Pooled beeswax": `
    float core = smoothstep(1.512,1.647,localPoint.y);
    float drips = turbulence(localPoint.xz*81.);
    diffuseColor.rgb *= .71 + .19*drips;
    totalEmissiveRadiance += vec3(.39,.186,.041)*(.2+core*core*1.9)*(.94+.08*sin(seconds*6.7+localPoint.z));
  `,
  "Crimson Runner": `
    float pile = turbulence(localPoint.xz*vec2(83.,116.));
    vec2 loom = vec2(abs(localPoint.x),localPoint.z);
    float warp = turbulence(loom*vec2(7.,2.6));
    vec2 leaf = fract(loom*vec2(4.8,2.5))-.5;
    float point = abs(leaf.x)+abs(leaf.y)+.046*cos(leaf.y*14.);
    float brocade = 1.-smoothstep(.017,.059,abs(point-.412));
    float braid = abs(loom.x-1.111+.031*sin(31.416*loom.y));
    float selvage = (1.-smoothstep(.013,.028,braid)) + .62*(1.-smoothstep(.006,.012,abs(loom.x-1.053)));
    diffuseColor.rgb *= (.61+.32*pile+.28*warp) * (.92 + .34*brocade);
    diffuseColor.rgb += vec3(.232,.123,.038)*selvage;`
};

export const gothicSurfaces = (ink: THREE.Texture | null): SurfaceMotion => (material, time) => {
  const fragment = finishes[material.name];
  if (!fragment) {
    if (["Gilded bosses","Chased candle stands","Wax and torch fittings","Forged grille","Manuscript fittings"].includes(material.name)) {
      finishMaterial(material, "chased", agedMetal);
    }
    if (material.name === "Vault mouldings") finishMaterial(material,"vault",limestone);
    return;
  }
  material.customProgramCacheKey = () => "nave-" + material.name;
  material.onBeforeCompile = shader => {
    const paper = material.name === "Ruled vellum" && ink;
    const varying = "varying vec3 localPoint;\n";
    if (paper) shader.uniforms.inkPlate = { value: ink };
    shader.uniforms.seconds = time;
    shader.vertexShader = varying + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      localPoint = (modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader = (paper ? "uniform sampler2D inkPlate;\n" : "") + varying + "uniform float seconds;\n" + weather + atmosphere +
      shader.fragmentShader.replace("#include <emissivemap_fragment>", `
        #include <emissivemap_fragment>
        ${paper ? `
          // Project along the lectern's normal. The chart follows the
          // curved paper right to the crease and never hovers above it.
          vec2 book = localPoint.yz - vec2(1.127,-11.69);
          float d = dot(book,vec2(-sin(.421),cos(.421)));
          vec2 coord = vec2(.5+localPoint.x,1.-(d+.319)/.685);
          vec3 pigment = texture2D(inkPlate,coord).rgb;
          float guard = smoothstep(.039,.057,abs(localPoint.x));
          diffuseColor.rgb *= mix(vec3(1.),pigment,guard);
        ` : ""}
        ${fragment}`);
  };
  if (material.name === "Lectern joinery") finishMaterial(material, "lectern", walnut);
  if (material.name === "Web masonry") finishMaterial(material, "cut-stone", `
    vec2 wall = vec2(pt.x+.86*pt.z,pt.y);
    vec2 course = wall/vec2(1.34,.598);
    course.x += .5*mod(floor(course.y),2.);
    vec2 edge = .5-abs(fract(course)-.5);
    float joint = min(edge.x*1.34,edge.y*.598);
    float shade = .22*(1.-smoothstep(.003,.014,joint))*(1.-smoothstep(2.91,6.43,pt.y));
    diffuseColor.rgb *= .96 + .16*grain(floor(course)*3.46) - shade;
    surfaceRelief = .00086*rawGrain(plane*97.);
  `);
};

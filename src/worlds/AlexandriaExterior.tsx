import { useFrame, useLoader } from "@react-three/fiber";
import { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ResolvedQuality } from "./types";
import { CoastalFlight } from "./CoastalFlight";
import { harborRig } from "./harborRig";
import { RoomClock, type RoomTime } from "./roomTime";
import { hullPosition, SEA_LEVEL, traders } from "./harborTraffic";
import { harborWater } from "./harborWater";

type Props = {
  quality: ResolvedQuality;
  backplateUrl: string;
};

export function AlexandriaHarborExterior({ quality, backplateUrl }: Props) {
  const backdrop = useLoader(THREE.TextureLoader, backplateUrl);
  useEffect(() => {
    backdrop.colorSpace = THREE.SRGBColorSpace;
    backdrop.wrapS = THREE.ClampToEdgeWrapping;
    backdrop.wrapT = THREE.ClampToEdgeWrapping;
    backdrop.anisotropy = quality === "lite" ? 2 : 8;
    backdrop.needsUpdate = true;
  }, [backdrop, quality]);
  return (
    <group name="Alexandria harbor diorama" userData={{ exteriorMode: "harbor-diorama" }}>
      <HarborCyclorama backdrop={backdrop} />
      <HarborTraffic quality={quality} backdrop={backdrop} />
      <CoastalFlight center={[0, 6.05, -35]} radius={[19, 9.6]} count={quality === "lite" ? 5 : 7} />
      <hemisphereLight color="#f6dfb8" groundColor="#3d7181" intensity={quality === "lite" ? 0.3 : 0.48} />
      <directionalLight position={[-24, 28, 15]} color="#ffd39a" intensity={quality === "cinematic" ? 1.08 : 0.88} castShadow={false} />
      <directionalLight position={[24, 12, 8]} color="#91c7d2" intensity={quality === "lite" ? 0.16 : 0.28} castShadow={false} />
    </group>
  );
}

// Preserve the old photograph's angular scale and waterline. A curved cap
// turns its blue upper margin into a sky that is continuous above the portico.
export function harborSky() {
  const dome = new THREE.CylinderGeometry(74, 74, 72, 144, 8, true);
  const { position, uv } = dome.attributes;
  for (let i = 0; i < position.count; i++) {
    const row = Math.round(uv.getY(i) * 8);
    const angle = Math.max(0, row - 2) * Math.PI / 12;
    const radius = row === 8 ? 0 : Math.cos(angle);
    const t = row === 0 ? 0 : row === 1 ? .886 : 1 + angle;
    const y = row <= 2 ? 72 * t - 36 : 36 + 35 * Math.sin(angle);
    position.setXYZ(i, position.getX(i) * radius, y, position.getZ(i) * radius);
    uv.setXY(i, (uv.getX(i) - .175) / .65, t);
  }
  return dome;
}

const skyFinish: THREE.MeshBasicMaterial["onBeforeCompile"] = shader => {
  shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
    #include <map_fragment>
    float air = smoothstep(.884, 1.21, vMapUv.y);
    vec3 blue = mix(vec3(.148,.274,.314),vec3(.069,.183,.268),smoothstep(.91,2.4,vMapUv.y));
    diffuseColor.rgb = mix(diffuseColor.rgb,blue,air);
  `);
};

function HarborCyclorama({ backdrop }: { backdrop: THREE.Texture }) {
  const sky = useMemo(harborSky, []);
  // This mesh owns the generated dome. The backdrop texture is shared.
  useEffect(() => () => sky.dispose(), [sky]);
  return (
    <group name="Continuous Alexandrian harbor cyclorama" raycast={() => null}>
      <mesh geometry={sky} position={[0, 10.5, 0]} renderOrder={-4}>
        <meshBasicMaterial map={backdrop} color="#d9d2bf" fog={false} toneMapped side={THREE.BackSide} onBeforeCompile={skyFinish} />
      </mesh>
    </group>
  );
}

function rigMaterial(time: RoomTime) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .81, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.roomTime = time;
    const varying = "varying vec4 rigCoord;\n";
    shader.vertexShader = varying + "uniform float roomTime; attribute float wind;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", `
        #include <begin_vertex>
        float phase = roomTime * 2.27 - position.x * 1.15 - modelMatrix[3].x * .41;
        rigCoord = vec4(position, wind);
        transformed.z += max(0., wind) * (.151 * sin(phase) + .065 * sin(3.1 * phase + position.y * 3.8));
        transformed.y += max(0., wind) * .036 * sin(1.67 * phase);
      `
    );
    shader.fragmentShader = varying + shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      vec3 p = rigCoord.xyz;
      float noise = fract(sin(dot(floor(185. * p.xy), vec2(12.9898,78.233))) * 43758.545);
      float detail = 1. - smoothstep(.016,.047,fwidth(p.x));
      if (rigCoord.w >= -.01) {
        float u = (p.x - .12 * rigCoord.w) / (1.56 - .077 * p.y);
        float panel = abs(fract((u + 1.) * 4.0) - .5);
        float seam = smoothstep(.452,.496,panel);
        float fold = sin(37.7 * u + .71 * p.y);
        float lift = sin(48.*u + 3.7*sin(4.9*u) + p.y);
        float wrinkle = lift * (.073+.15*abs(u)) * (1.-smoothstep(1.68,2.92,p.y));
        float stay = 1. - smoothstep(.04,.114,abs(p.x-.044*p.y+.08));
        float yard = 1. - smoothstep(0.,.19,3.19+.11*u-p.y);
        diffuseColor.rgb *= 1.23 + .13 * fold + .16 * rigCoord.w - .32 * seam
            + wrinkle - .16*stay - .28*yard + .15*detail*(noise-.5);
      } else {
        float plank = fract(9. * (p.y - .46 * pow(abs(p.x / 2.64), 4.)));
        float grain = sin(201.0 * p.y + 3. * sin(3. * p.x));
        float scum = 1.-smoothstep(-.316,-.136,p.y);
        float caulk = .31 * smoothstep(.84,1.,plank);
        diffuseColor.rgb *= (1.04 - caulk + .136 * grain * detail) * (1.-.54*scum);
      }
    `);
  };
  return material;
}

function HarborTraffic({ quality, backdrop }: { quality: ResolvedQuality; backdrop: THREE.Texture }) {
  const clock = useContext(RoomClock);
  const boats = useRef<THREE.Group>(null);
  const rigs = useMemo(() => traders.map(({ linen, band, lane }) => harborRig(linen, band, lane === 0)), []);
  const sailMaterial = useMemo(() => rigMaterial(clock), [clock]);
  // At most two boats from each lane can be in front of the cyclorama.
  const traffic = useMemo(() => Array.from({ length: 5 }, () => new THREE.Vector4()), []);
  const water = useMemo(() => harborWater(clock, backdrop, traffic), [clock, backdrop, traffic]);
  const line = useMemo(() => new THREE.BufferAttribute(new Float32Array(24 * 3), 3), []);
  const stern = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => () => rigs.forEach(rig => rig.dispose()), [rigs]);
  useEffect(() => () => sailMaterial.dispose(), [sailMaterial]);
  useEffect(() => () => water.dispose(), [water]);

  useFrame(() => {
    if (!boats.current) return;
    let visible = 0;
    boats.current.children.forEach((boat, i) => {
      const { x, y, z, scale, heading, pitch, roll } = hullPosition(i, clock.value);
      boat.visible = x * x + z * z < 79 * 79;
      if (!boat.visible) return;
      boat.position.set(x, y, z);
      boat.rotation.set(roll, heading, pitch, "YZX");
      traffic[visible++].set(x, z, scale, heading);
      if (i !== 0) return;
      // A slack stern line between the rocking gunwale and the fixed bollard.
      stern.set(-2.58, .97, 0).multiplyScalar(scale).applyQuaternion(boat.quaternion).add(boat.position);
      for (let j = 0; j < line.count; j++) {
        const u = Math.ceil(j / 2) / (line.count / 2);
        line.setXYZ(j, THREE.MathUtils.lerp(-2.68, stern.x, u),
          THREE.MathUtils.lerp(-.18, stern.y, u) - .58 * u * (1 - u),
          THREE.MathUtils.lerp(-19.17, stern.z, u));
      }
      line.needsUpdate = true;
    });
    while (visible < traffic.length) traffic[visible++].set(0, 0, 0, 0);
  });
  const divisions = quality === "cinematic" ? 160 : quality === "balanced" ? 112 : 72;
  return (
    <group name="Quay and coastal traffic" raycast={() => null}>
      <group ref={boats}>
        {rigs.map((geometry, i) => (
          <mesh key={i} geometry={geometry} material={sailMaterial} scale={traders[i].scale} raycast={() => null} />
        ))}
      </group>
      <lineSegments frustumCulled={false} raycast={() => null}>
        <bufferGeometry><primitive attach="attributes-position" object={line} /></bufferGeometry>
        <lineBasicMaterial color="#8a5b33" />
      </lineSegments>
      <mesh position={[0, SEA_LEVEL, -42.5]} rotation-x={-Math.PI / 2} raycast={() => null}>
        <planeGeometry args={[144, 65, divisions, divisions / 2]} />
        <primitive object={water} attach="material" />
      </mesh>
    </group>
  );
}

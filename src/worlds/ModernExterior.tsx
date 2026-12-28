import { useLoader } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { atmosphere } from "./atmosphere";
import { CAMPUS_LAYER } from "./campus";
import { WindowGlass } from "./WindowGlass";
import { RoomClock } from "./roomTime";
import { CoastalFlight } from "./CoastalFlight";
import { createPool } from "./reflectingPool";
import { InstancedBoxes } from "./shared";
import type { ResolvedQuality } from "./types";

type Props = {
  quality: ResolvedQuality;
  reducedMotion: boolean;
  backplateUrl: string;
};

export function ModernMuseumExterior({ quality, backplateUrl }: Props) {
  const backdrop = useLoader(THREE.TextureLoader, backplateUrl);
  useEffect(() => {
    backdrop.colorSpace = THREE.SRGBColorSpace;
    backdrop.wrapS = THREE.ClampToEdgeWrapping;
    backdrop.wrapT = THREE.ClampToEdgeWrapping;
    backdrop.anisotropy = quality === "lite" ? 2 : 8;
    backdrop.needsUpdate = true;
  }, [backdrop, quality]);

  return (
    <group name="Modern museum campus exterior" userData={{ exteriorMode: "museum-campus-diorama" }}>
      <MuseumGlazing quality={quality} />
      {quality !== "cinematic" && <AtriumSunlight />}
      <ReflectingPool quality={quality} />
      <ReflectedCampus quality={quality} backdrop={backdrop} />
    </group>
  );
}

function ReflectedCampus({ quality, backdrop }: { quality: ResolvedQuality; backdrop: THREE.Texture }) {
  const campus = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    campus.current?.traverse(object => object.layers.enable(CAMPUS_LAYER));
  }, [quality]);
  return <group ref={campus}>
    <CampusCyclorama backdrop={backdrop} />
    <MuseumTerrace quality={quality} />
    <CoastalFlight center={[0, 12.6, -11.5]} radius={[21, 18.2]} count={5} size={.82} speed={8.8} />
    <hemisphereLight color="#eaf6ff" groundColor="#7f8b79" intensity={quality === "lite" ? 0.2 : 0.28} />
    <directionalLight position={[-18, 24, 12]} color="#fff3d5" intensity={quality === "cinematic" ? 1.07 : .88} castShadow={false} />
  </group>;
}

export function CampusCyclorama({ backdrop }: { backdrop: THREE.Texture }) {
  const clock = useContext(RoomClock);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      clock,
      sourceMap: { value: backdrop },
      tint: { value: new THREE.Color("#d8e0df") },
      zenith: { value: new THREE.Color("#639ac4") }
    },
    vertexShader: `
      varying vec3 skyDirection;
      void main() {
        skyDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D sourceMap;
      uniform vec3 tint;
      uniform vec3 zenith;
      uniform float clock;
      varying vec3 skyDirection;
      ${atmosphere}
      vec3 cirrus(vec3 d, vec3 blue) {
        if (d.y < .21) return blue;
        vec2 field = d.xz / d.y;
        vec2 winds = vec2(field.x + .32*field.y, field.y - .32*field.x) * vec2(1.94,5.62);
        winds -= clock * vec2(.033,.012);
        winds.y += .77 * sin(winds.x * .93 - .031*clock);
        float high = billows(winds + vec2(1.85, 2.31));
        float veil = smoothstep(.36,.78, high) * smoothstep(.21,.6,d.y);
        return mix(blue, vec3(1.04, 1.06, 1.07), .73 * veil);
      }
      void main() {
        vec3 d = normalize(skyDirection);
        float azimuth = length(d.xz) < 0.001 ? 3.14159265 : mod(atan(d.x, d.z) + 6.2831853, 6.2831853);
        float u = (azimuth - 1.0681415) / 4.1469023;
        float v = (62.0 * d.y / max(length(d.xz), 0.001) - 11.5) / 54.0 + 0.5;
        vec3 horizon = texture2D(sourceMap, vec2(0.5, 0.98)).rgb * tint;
        vec3 sky = mix(horizon, zenith, smoothstep(0.08, 0.95, max(d.y, 0.0)));
        sky = cirrus(d, sky);
        vec3 campus = texture2D(sourceMap, clamp(vec2(1.0 - u, v), 0.002, 0.998)).rgb * tint;
        // Fade the photograph inside its borders. The closed sky continues
        // over the entire roof and behind the room without a rim or seam.
        float photograph = smoothstep(0.0, 0.09, u) * (1.0 - smoothstep(0.91, 1.0, u));
        photograph *= 1.0 - smoothstep(0.74, 0.98, v);
        gl_FragColor = vec4(mix(sky, campus, photograph), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide, depthWrite: false, fog: false
  }), [backdrop, clock]);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh name="Continuous campus sky" renderOrder={2} raycast={() => null}>
      <sphereGeometry args={[80, 64, 32]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

function MuseumGlazing({ quality }: { quality: ResolvedQuality }) {
  const urls = useMemo(() => ({
    map: "/worlds/assets/materials/shelf-concrete-color.webp",
    normalMap: "/worlds/assets/materials/shelf-concrete-normal.webp",
    roughnessMap: "/worlds/assets/materials/shelf-concrete-roughness.webp"
  }), []);
  const structure = useTexture(urls);
  useLayoutEffect(() => {
    for (const [key, texture] of Object.entries(structure)) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.colorSpace = key === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      texture.repeat.set(3.6, 1.4);
      texture.anisotropy = 8;
      texture.needsUpdate = true;
    }
  }, [structure]);
  const concrete = [
    { position: [0, 0.36, -9.64] as [number, number, number], scale: [25.4, 0.72, 0.42] as [number, number, number] },
    { position: [0, 7.72, -9.64] as [number, number, number], scale: [25.4, 0.66, 0.42] as [number, number, number] },
    { position: [-12.45, 4.04, -9.64] as [number, number, number], scale: [0.62, 7.42, 0.42] as [number, number, number] },
    { position: [12.45, 4.04, -9.64] as [number, number, number], scale: [0.62, 7.42, 0.42] as [number, number, number] }
  ];
  const mullions = [
    ...[-8.35, -4.18, 0, 4.18, 8.35].map((x) => ({ position: [x, 4.05, -9.4] as [number, number, number], scale: [0.11, 6.76, 0.13] as [number, number, number] })),
    ...[2.78, 5.38].map((y) => ({ position: [0, y, -9.4] as [number, number, number], scale: [24.2, 0.1, 0.13] as [number, number, number] }))
  ];
  return (
    <group name="Daylight Index glazing" raycast={() => null}>
      <InstancedBoxes transforms={concrete} color="#c5c7c2" map={structure.map} normalMap={structure.normalMap} roughnessMap={structure.roughnessMap} normalScale={0.16} roughness={0.72} castShadow={false} />
      <InstancedBoxes transforms={mullions} color="#26343e" roughness={0.3} metalness={0.72} castShadow={false} />
      <mesh position={[0, 4.05, -9.54]} renderOrder={-1} raycast={() => null}>
        <planeGeometry args={[24.15, 6.7]} />
        <WindowGlass
          color="#b9d7df"
          roughness={0.08}
          metalness={0.02}
          opacity={quality === "lite" ? 0.1 : 0.16}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

// Project the actual glazing rhythm and splayed roof lights onto the floor.
// Only the compact path needs a substitute for the directional shadow map.
function AtriumSunlight() {
  return <mesh position={[0,0.03,0]} rotation-x={-Math.PI/2} raycast={() => null}>
    <planeGeometry args={[21.02,18.63]} />
    <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending}
      vertexShader={`
        varying vec2 at;
        void main(){
          vec4 world = modelMatrix * vec4(position,1.);
          at = world.xz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`}
      fragmentShader={`
        varying vec2 at;
        float band(float v, float soft){return smoothstep(.054,.054+soft,abs(v));}
        void main(){
          float d = at.y+9.40;
          float h = d*1.18;
          float x = at.x-d*0.62;
          float soft = .028+d*.019;
          float muntin = mod(x+2.09,4.18)-2.09;
          float light = smoothstep(.72,.83,h)*(1.-smoothstep(7.19,7.4,h))*
            (1.-smoothstep(11.7,12.2,abs(x)))*band(muntin,soft)*band(h-2.78,soft)*band(h-5.38,soft);
          vec2 roof = at - vec2(3.17,3.82);
          float circle = length(vec2(abs(roof.x)-7.875,mod(roof.y,4.)-2.));
          float well = (1.-smoothstep(.49,1.34,circle)) * (1.-smoothstep(7.6,8.15,abs(roof.y)));
          float slot = (1.-smoothstep(2.72,2.93,abs(roof.x)))*
            (1.-smoothstep(8.8,9.24,abs(roof.y))) *
            band(roof.x,.18)*band(mod(roof.y+2.,4.)-2.,.16);
          float shade = smoothstep(2.57,3.3,length(at))*
            smoothstep(.55,1.8,length(at-vec2(-6.2,-5.7)))*
            smoothstep(.55,1.84,length(at-vec2(6.2,5.7)));
          gl_FragColor = vec4(1.,.86,.64,shade*(.16*light+.132*well+.096*slot));
        }`} />
  </mesh>;
}

function MuseumTerrace({ quality }: { quality: ResolvedQuality }) {
  const urls = useMemo(() => ({
    stoneMap: "/worlds/assets/materials/marble-color.webp",
    stoneNormal: "/worlds/assets/materials/marble-normal.webp",
    stoneRoughness: "/worlds/assets/materials/marble-roughness.webp",
    concreteMap: "/worlds/assets/materials/shelf-concrete-color.webp",
    concreteNormal: "/worlds/assets/materials/shelf-concrete-normal.webp",
    concreteRoughness: "/worlds/assets/materials/shelf-concrete-roughness.webp"
  }), []);
  const surfaces = useTexture(urls);
  useLayoutEffect(() => {
    for (const [key, texture] of Object.entries(surfaces)) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.colorSpace = key.endsWith("Map") ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      texture.repeat.set(key.startsWith("stone") ? 3.4 : 2.2, key.startsWith("stone") ? 4.8 : 2.0);
      texture.anisotropy = 8;
      texture.needsUpdate = true;
    }
  }, [surfaces]);
  const terrace = [
    { position: [0, -0.28, -20.5] as [number, number, number], scale: [25.2, 0.42, 21.5] as [number, number, number] },
    { position: [-8.8, 0.05, -18.2] as [number, number, number], scale: [5.1, 0.8, 11.4] as [number, number, number] },
    { position: [8.8, 0.05, -18.2] as [number, number, number], scale: [5.1, 0.8, 11.4] as [number, number, number] }
  ];
  const planters = [
    { position: [-8.8, 0.54, -15.2] as [number, number, number], scale: [4.5, 0.75, 3.1] as [number, number, number] },
    { position: [8.8, 0.54, -15.2] as [number, number, number], scale: [4.5, 0.75, 3.1] as [number, number, number] },
    { position: [-8.8, 0.54, -22.1] as [number, number, number], scale: [4.5, 0.75, 3.1] as [number, number, number] },
    { position: [8.8, 0.54, -22.1] as [number, number, number], scale: [4.5, 0.75, 3.1] as [number, number, number] }
  ];
  return (
    <group name="Modeled museum terrace" raycast={() => null}>
      <InstancedBoxes transforms={terrace} color="#bcb6aa" map={surfaces.stoneMap} normalMap={surfaces.stoneNormal} roughnessMap={surfaces.stoneRoughness} normalScale={0.12} roughness={0.74} castShadow={false} />
      <InstancedBoxes transforms={planters} color="#a9a59b" map={surfaces.concreteMap} normalMap={surfaces.concreteNormal} roughnessMap={surfaces.concreteRoughness} normalScale={0.16} roughness={0.78} castShadow={false} />
      {/* Each planter receives its own branching canopy in both GLB tiers. */}
      <CampusPavilion surfaces={surfaces} quality={quality} />
    </group>
  );
}

function ReflectingPool({ quality }: { quality: ResolvedQuality }) {
  const time = useContext(RoomClock);
  const pool = useMemo(() => createPool(quality, time), [quality, time]);
  useEffect(() => () => {
    pool.geometry.dispose();
    pool.dispose();
  }, [pool]);
  return (
    <group name="Wind garden reflecting pool">
      <primitive object={pool} position={[0, 0.08, -18.7]} rotation-x={-Math.PI / 2} raycast={() => null} />
      {[-2.52, 2.52].map((x) => (
        <mesh key={x} position={[x, 0.12, -18.7]}>
          <boxGeometry args={[0.28, 0.34, 13.8]} />
          <meshStandardMaterial color="#cbc3b4" roughness={0.68} />
        </mesh>
      ))}
    </group>
  );
}

function CampusPavilion({ surfaces, quality }: {
  surfaces: Record<string, THREE.Texture>;
  quality: ResolvedQuality;
}) {
  return (
    <group position={[12.5, 0, -29.5]} rotation-y={-0.08}>
      <mesh position={[0, 3.1, 0]}>
        <boxGeometry args={[15, 0.38, 6.8]} />
        <meshStandardMaterial color="#cbc5b9" map={surfaces.stoneMap} normalMap={surfaces.stoneNormal} roughnessMap={surfaces.stoneRoughness} normalScale={new THREE.Vector2(0.14, 0.14)} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.52, 0.12]}>
        <boxGeometry args={[14.2, 2.78, 0.16]} />
        <meshStandardMaterial color="#78a2a8" roughness={0.12} transparent opacity={quality === "cinematic" ? .43 : .52} depthWrite={false} />
      </mesh>
      {[-6.7, -4.45, -2.2, 0, 2.2, 4.45, 6.7].map((x) => (
        <mesh key={x} position={[x, 1.52, 0.25]}>
          <boxGeometry args={[0.11, 2.82, 0.12]} />
          <meshStandardMaterial color="#35444b" metalness={0.64} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

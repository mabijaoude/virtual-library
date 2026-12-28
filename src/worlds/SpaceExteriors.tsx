import { useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ResolvedQuality, WorldDefinition } from "./types";
import { createRockShade } from "./polarShade";
import { RoomClock } from "./roomTime";
import { breccia, clearSurveyLane, ejecta, planetWeather, regolithLight, stationAxis, surveyDistance, surveyPosition } from "./polarSurvey";
import { LunarSurveyRover } from "./LunarRover";
import { cloudSurface, cloudVertex, dustLane, ringSurface, ringVertex, satelliteSurface, skyVertex } from "./arkshipSky";
import { planetPosition, satellitePosition } from "./starboard";
import { createLunarTerrain, createLunarTracks, createRegolithGrain, lunarSurfaceSampler } from "./lunarTerrain";

const LUNAR_EXTERIOR_LAYER = 2;
// Stable keys let drei share decoded maps across reader, focus and HUD updates.
const lunarTextures = {
  color: "/worlds/assets/exteriors/lunar-surface-color.webp",
  earth: "/worlds/assets/exteriors/earth-blue-marble.webp"
};
const arkshipTextures = {
  nebula: "/worlds/assets/exteriors/arkship-nebula.webp",
  planet: "/worlds/assets/exteriors/arkship-planet.webp"
};

export const ARKSHIP_EXTERIOR_DESIGN = {
  starCount: { lite: 720, balanced: 1650, cinematic: 3000 },
  nearFieldCount: { lite: 88, balanced: 210, cinematic: 380 },
  travelStreakCount: { lite: 18, balanced: 42, cinematic: 72 },
  travelPulseSeconds: 18,
  travelPulseStrength: 1.1,
  planetPassSeconds: 150,
  planetStartPhase: 0.5,
  planetSurfaceOpacity: 1,
  motionRenderOrder: -4,
  nearFieldSpeed: 7.2,
  travelStreakSpeed: 16,
  planetWidthSegments: { lite: 40, balanced: 64, cinematic: 96 },
  planetHeightSegments: { lite: 24, balanced: 40, cinematic: 64 },
  ringSegments: { lite: 72, balanced: 128, cinematic: 192 }
} as const;

export function LunarExterior({ world, quality, reducedMotion }: {
  world: WorldDefinition;
  quality: ResolvedQuality;
  reducedMotion: boolean;
}) {
  const time = useContext(RoomClock);
  const location = useMemo(() => ({ value: surveyPosition(surveyDistance(0), new THREE.Vector2()) }), []);
  const shade = useMemo(() => createRockShade(quality === "lite"), [quality]);
  useEffect(() => () => shade.texture.dispose(), [shade]);
  const feed = useMemo(() => ({ value: stationAxis(0, new THREE.Vector3()) }), []);
  const illumination = useMemo(() => regolithLight(location, shade.texture, feed), [location, shade, feed]);
  const tracksLight = useMemo(() => regolithLight(location, shade.texture, feed, true), [location, shade, feed]);
  const weather = useMemo(() => planetWeather(time), [time]);
  const sourceMaps = useTexture(lunarTextures);
  const maps = useMemo(() => {
    const color = sourceMaps.color.clone();
    const grain = createRegolithGrain();
    const earth = sourceMaps.earth.clone();
    color.colorSpace = earth.colorSpace = THREE.SRGBColorSpace;
    grain.colorSpace = THREE.NoColorSpace;
    for (const texture of [color, grain]) {
      texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping;
      texture.anisotropy = quality === "cinematic" ? 8 : 3;
      texture.needsUpdate = true;
    }
    earth.wrapS = THREE.RepeatWrapping;
    earth.wrapT = THREE.ClampToEdgeWrapping;
    earth.anisotropy = quality === "cinematic" ? 8 : 3;
    earth.needsUpdate = true;
    return { color, grain, earth };
  }, [quality, sourceMaps]);
  useEffect(() => () => Object.values(maps).forEach((texture) => texture.dispose()), [maps]);

  const exterior = useRef<THREE.Group>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const earth = useRef<THREE.Group>(null);
  const camera = useThree((state) => state.camera);
  const stars = useMemo(() => createStarField(world.exterior.kind === "lunar" ? world.exterior.starSeed : 1, quality === "cinematic" ? 3200 : quality === "balanced" ? 1800 : 1000, true), [quality, world.exterior]);
  useEffect(() => () => stars.geometry.dispose(), [stars]);
  const terrain = useMemo(() => createLunarTerrain(quality), [quality]);
  const surfaceHeight = useMemo(() => lunarSurfaceSampler(terrain), [terrain]);
  const tracks = useMemo(() => createLunarTracks(surfaceHeight), [surfaceHeight]);
  useEffect(() => () => terrain.dispose(), [terrain]);
  useEffect(() => () => tracks.dispose(), [tracks]);

  useEffect(() => {
    exterior.current?.traverse((object) => object.layers.set(LUNAR_EXTERIOR_LAYER));
    sun.current?.layers.set(LUNAR_EXTERIOR_LAYER);
    camera.layers.enable(LUNAR_EXTERIOR_LAYER);
    return () => camera.layers.disable(LUNAR_EXTERIOR_LAYER);
  }, [camera, quality]);

  useFrame(() => {
    surveyPosition(surveyDistance(time.value), location.value);
    stationAxis(time.value, feed.value);
    if (!earth.current) return;
    // The observatory is too small to produce visible parallax on Earth.
    earth.current.position.copy(camera.position);
    earth.current.position.x += 7.2;
    earth.current.position.y += 12.08;
    earth.current.position.z -= 126;
    earth.current.rotation.y = -.78 + time.value * .007;
  }, -1);

  return (
    <group ref={exterior} raycast={() => null}>
      <ambientLight intensity={0.052} color="#82939a" />
      <directionalLight ref={sun} position={[-82, 12, -42]} color="#eef5f3" intensity={quality === "cinematic" ? 5 : 4.8} />
      <points geometry={stars.geometry} frustumCulled={false} renderOrder={-5}>
        <pointsMaterial vertexColors size={quality === "lite" ? 0.82 : 1.08} sizeAttenuation transparent opacity={0.86} depthWrite={false} fog={false} toneMapped={false} />
      </points>
      <group ref={earth} position={[7.2, 13.9, -126]} rotation-y={-0.78} renderOrder={-3}>
        <mesh>
          <sphereGeometry args={[4.2, quality === "cinematic" ? 64 : 36, quality === "cinematic" ? 40 : 24]} />
          <meshStandardMaterial map={maps.earth} onBeforeCompile={weather} color="#dcecf3" roughness={0.92} metalness={0} emissive="#9dcaf5" emissiveMap={maps.earth} emissiveIntensity={0.75} fog={false} />
        </mesh>
        <mesh scale={1.045}>
          <sphereGeometry args={[4.2, quality === "cinematic" ? 56 : 32, quality === "cinematic" ? 36 : 20]} />
          <shaderMaterial
            transparent
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
            vertexShader={earthAtmosphereVertexShader}
            fragmentShader={earthAtmosphereFragmentShader}
          />
        </mesh>
      </group>
      <mesh name="Continuous lunar ground" geometry={terrain} receiveShadow frustumCulled={false}>
        <meshStandardMaterial map={maps.color} onBeforeCompile={illumination} bumpMap={maps.grain} bumpScale={0.12}
          vertexColors roughness={1} metalness={0} envMapIntensity={0} color="#a6a7a5" fog={false} />
      </mesh>
      <mesh name="Survey rover wheel trails" geometry={tracks}>
        <meshStandardMaterial color="#53534f" onBeforeCompile={tracksLight} roughness={1} transparent opacity={0.48}
          depthWrite={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} fog={false} />
      </mesh>
      <LunarRockField quality={quality} height={surfaceHeight} shade={shade} maps={maps} />
      <LunarSurveyRover quality={quality} reducedMotion={reducedMotion} />
      <LunarLandingBeacons reducedMotion={reducedMotion} height={surfaceHeight} />
      <mesh position={[0, 2.95, -10.72]} renderOrder={1}>
        <planeGeometry args={[16.9, 5.55]} />
        <meshPhysicalMaterial color="#8eb5c4" transparent opacity={0.075} roughness={0.08} metalness={0.02} clearcoat={1} clearcoatRoughness={0.04} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.02, -10.68]}>
        <boxGeometry args={[17.3, 0.14, 0.18]} />
        <meshStandardMaterial color={world.scene.metal} metalness={0.65} roughness={0.28} />
      </mesh>
    </group>
  );
}

function LunarRockField({ quality, height, shade, maps }: {
  quality: ResolvedQuality;
  height: (x: number, z: number) => number;
  shade: ReturnType<typeof createRockShade>;
  maps: { color: THREE.Texture; grain: THREE.Texture };
}) {
  const rocks = useRef<THREE.InstancedMesh>(null);
  const block = useMemo(breccia, []);
  useEffect(() => () => block.dispose(), [block]);
  const contacts = useRef<THREE.Mesh>(null);
  const contactMap = useMemo(() => {
    const data = new Uint8Array(32 * 32 * 4);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const falloff = Math.max(0, 1 - Math.hypot((x - 15.5) / 15.5, (y - 15.5) / 15.5));
      data.set([255, 255, 255, Math.round(falloff * falloff * 220)], (y * 32 + x) * 4);
    }
    const texture = new THREE.DataTexture(data, 32, 32, THREE.RGBAFormat);
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }, []);
  useEffect(() => () => contactMap.dispose(), [contactMap]);
  const count = quality === "cinematic" ? 260 : quality === "balanced" ? 170 : 96;
  useEffect(() => {
    if (!rocks.current) return;
    shade.clear();
    const random = seededRandom(19721211);
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const shadowPositions: number[] = [], shadowUvs: number[] = [], shadowIndices: number[] = [];
    for (let index = 0; index < count; index += 1) {
      const z = -12 - Math.pow(random(), 1.5) * 175;
      const spread = 20 + (-z - 18) * 0.46;
      const seedX = (random() - 0.5) * spread;
      const size = 0.07 + random() * (index < 14 ? 1.18 : 0.34);
      const x = clearSurveyLane(seedX, z, size);
      const y = height(x, z);
      position.set(x, y + size * 0.18, z);
      quaternion.setFromEuler(new THREE.Euler(random() * Math.PI, random() * Math.PI, random() * Math.PI));
      scale.set(size * (0.72 + random() * 0.7), size * (0.42 + random() * 0.46), size * (0.74 + random() * 0.72));
      // Seat the rotated rock on the rendered ground instead of guessing its centre height.
      position.y = 0;
      matrix.compose(position, quaternion, scale);
      const vertices = rocks.current.geometry.getAttribute("position");
      const vertex = new THREE.Vector3();
      let support = -Infinity;
      for (let v = 0; v < vertices.count; v++) {
        vertex.fromBufferAttribute(vertices, v).applyMatrix4(matrix);
        support = Math.max(support, height(vertex.x, vertex.z) - vertex.y);
      }
      position.y = support - Math.min(.112, size * .225);
      matrix.compose(position, quaternion, scale);
      rocks.current.setMatrixAt(index, matrix);
      if (z > -91) shade.draw(rocks.current.geometry, matrix);
      const start = shadowPositions.length / 3;
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
        const px = x + (col - 1) * size * 1.35, pz = z + (row - 1) * size * 1.1;
        shadowPositions.push(px, height(px, pz) + 0.025, pz);
        shadowUvs.push(col / 2, row / 2);
        if (row < 2 && col < 2) { const a = start + row * 3 + col; shadowIndices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
      }
    }
    shade.texture.needsUpdate = true;
    rocks.current.instanceMatrix.needsUpdate = true;
    const contactGeometry = new THREE.BufferGeometry();
    contactGeometry.setAttribute("position", new THREE.Float32BufferAttribute(shadowPositions, 3));
    contactGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(shadowUvs, 2));
    contactGeometry.setIndex(shadowIndices);
    if (contacts.current) contacts.current.geometry = contactGeometry;
    return () => contactGeometry.dispose();
  }, [count, height, shade]);
  return (
    <>
      <instancedMesh ref={rocks} geometry={block} args={[block, undefined, count]} frustumCulled={false}>
        <meshStandardMaterial onBeforeCompile={ejecta} customProgramCacheKey={() => "breccia"} map={maps.color} bumpMap={maps.grain} bumpScale={.032} color="#b8b6af" roughness={1} metalness={0} envMapIntensity={0} />
      </instancedMesh>
      <mesh ref={contacts} name="Regolith rock contact shading" frustumCulled={false}>
        <meshBasicMaterial map={contactMap} color="#111211" transparent opacity={0.65} depthWrite={false}
          polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} fog={false} />
      </mesh>
    </>
  );
}

function LunarLandingBeacons({ reducedMotion, height }: { reducedMotion: boolean; height: (x: number, z: number) => number }) {
  const markers = useRef<THREE.Group>(null);
  const time = useContext(RoomClock);
  useFrame(() => {
    if (!markers.current || reducedMotion) return;
    markers.current.children.forEach((marker, index) => {
      marker.children[1]?.scale.setScalar(0.78 + Math.max(0, Math.sin(time.value * 1.45 - index * 0.72)) * 0.34);
    });
  });
  return (
    <group ref={markers}>
      {[
        [-5.8, -0.47, -24],
        [0.4, -0.98, -33],
        [7.4, -1.52, -43]
      ].map(([x, , z], index) => (
        <group key={z} position={[x, height(x, z), z]}>
          <mesh position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.035, 0.055, 0.56, 10]} />
            <meshStandardMaterial color="#7b8183" metalness={0.82} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <sphereGeometry args={[0.075 + index * 0.008, 12, 8]} />
            <meshBasicMaterial color={index === 1 ? "#70d5f3" : "#ffad52"} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const earthAtmosphereVertexShader = `
  varying vec3 vNormal;
  varying vec3 vViewDirection;
  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDirection = normalize(-viewPosition.xyz);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const earthAtmosphereFragmentShader = `
  varying vec3 vNormal;
  varying vec3 vViewDirection;
  void main() {
    float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDirection))), 2.35);
    gl_FragColor = vec4(0.18, 0.58, 1.0, rim * 0.72);
  }
`;

const arkshipAtmosphereVertexShader = `
  varying vec3 vNormal;
  varying vec3 vViewDirection;
  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDirection = normalize(-viewPosition.xyz);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const arkshipAtmosphereFragmentShader = `
  varying vec3 vNormal;
  varying vec3 vViewDirection;
  void main() {
    float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDirection))), 3.4);
    vec3 color = mix(vec3(0.16, 0.34, 0.62), vec3(0.46, 0.72, 0.92), rim);
    gl_FragColor = vec4(color, rim * 0.46);
  }
`;

export function DeepSpaceExterior({ world, quality, reducedMotion }: {
  world: WorldDefinition;
  quality: ResolvedQuality;
  reducedMotion: boolean;
}) {
  const sourceMaps = useTexture(arkshipTextures);
  const maps = useMemo(() => {
    const nebula = sourceMaps.nebula.clone();
    const planet = sourceMaps.planet.clone();
    nebula.colorSpace = planet.colorSpace = THREE.SRGBColorSpace;
    nebula.wrapS = THREE.RepeatWrapping;
    const anisotropy = quality === "cinematic" ? 12 : quality === "balanced" ? 8 : 3;
    nebula.anisotropy = anisotropy;
    planet.anisotropy = anisotropy;
    nebula.needsUpdate = planet.needsUpdate = true;
    // Soft opacity at every edge prevents the finite nebula cards reading as
    // rectangular pictures against the continuous star field.
    const fadeData = new Uint8Array(32 * 32 * 4);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const edge = Math.min(x, y, 31 - x, 31 - y) / 8;
      const t = Math.min(1, edge);
      const alpha = Math.round(t * t * (3 - 2 * t) * 255);
      fadeData.set([alpha, alpha, alpha, 255], (y * 32 + x) * 4);
    }
    const nebulaFade = new THREE.DataTexture(fadeData, 32, 32);
    nebulaFade.magFilter = nebulaFade.minFilter = THREE.LinearFilter;
    nebulaFade.needsUpdate = true;
    return { nebula, planet, nebulaFade };
  }, [quality, sourceMaps]);
  useEffect(() => () => Object.values(maps).forEach((texture) => texture.dispose()), [maps]);

  const seed = world.exterior.kind === "deep-space" ? world.exterior.starSeed : 1;
  const time = useContext(RoomClock);
  const stars = useMemo(() => createStarField(seed, ARKSHIP_EXTERIOR_DESIGN.starCount[quality], false), [quality, seed]);
  const nearField = useMemo(() => createNearField(seed + 17, ARKSHIP_EXTERIOR_DESIGN.nearFieldCount[quality]), [quality, seed]);
  const travelStreaks = useMemo(() => createTravelStreaks(seed + 43, ARKSHIP_EXTERIOR_DESIGN.travelStreakCount[quality]), [quality, seed]);
  useEffect(() => () => {
    stars.geometry.dispose();
    nearField.geometry.dispose();
    travelStreaks.geometry.dispose();
  }, [nearField, stars, travelStreaks]);
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.dataset.arkshipNearFieldCount = String(ARKSHIP_EXTERIOR_DESIGN.nearFieldCount[quality]);
    canvas.dataset.arkshipTravelStreakCount = String(ARKSHIP_EXTERIOR_DESIGN.travelStreakCount[quality]);
    canvas.dataset.arkshipTravelPulseSeconds = String(ARKSHIP_EXTERIOR_DESIGN.travelPulseSeconds);
    canvas.dataset.arkshipPlanetSegments = `${ARKSHIP_EXTERIOR_DESIGN.planetWidthSegments[quality]}x${ARKSHIP_EXTERIOR_DESIGN.planetHeightSegments[quality]}`;
    return () => {
      delete canvas.dataset.arkshipNearFieldCount;
      delete canvas.dataset.arkshipTravelStreakCount;
      delete canvas.dataset.arkshipTravelPulseSeconds;
      delete canvas.dataset.arkshipPlanetSegments;
    };
  }, [gl.domElement, quality]);
  const starsRef = useRef<THREE.Points>(null);
  const nearRef = useRef<THREE.Points>(null);
  const streakRef = useRef<THREE.Mesh>(null);
  const planetRef = useRef<THREE.Group>(null);
  const moonRef = useRef<THREE.Mesh>(null);
  const satellite = useMemo(() => ({ value: satellitePosition(0, new THREE.Vector3()) }), []);
  const moonUniforms = useMemo(() => ({ satellite }), [satellite]);
  const clouds = useMemo(() => ({ satellite, bands: { value: maps.planet }, drift: { value: 0 } }), [satellite, maps.planet]);
  const nebulaNear = useRef<THREE.Mesh>(null);
  const nebulaFar = useRef<THREE.Mesh>(null);

  useFrame((_, frame) => {
    const t = time.value;
    const delta = reducedMotion ? 0 : Math.min(frame, .1);
    const pulsePhase = (t % ARKSHIP_EXTERIOR_DESIGN.travelPulseSeconds) / ARKSHIP_EXTERIOR_DESIGN.travelPulseSeconds;
    const pulse = 1 + Math.pow(Math.sin(pulsePhase * Math.PI), 8) * ARKSHIP_EXTERIOR_DESIGN.travelPulseStrength;
    const position = nearRef.current?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (position && delta > 0) {
      for (let index = 0; index < position.count; index += 1) {
        // The library is a midships observation gallery. Stars travel laterally
        // across its side windows instead of rushing toward the camera like a
        // forward cockpit view.
        let x = position.getX(index) - delta * (ARKSHIP_EXTERIOR_DESIGN.nearFieldSpeed + (index % 9) * 0.62) * pulse;
        if (x < -142) x = 142 + (index % 23) * 1.9;
        position.setX(index, x);
      }
      position.needsUpdate = true;
    }
    const streakPosition = streakRef.current?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (streakPosition && delta > 0) {
      for (let index = 0; index < streakPosition.count / 6; index += 1) {
        const firstVertex = index * 6;
        const headX = streakPosition.getX(firstVertex);
        const tailX = streakPosition.getX(firstVertex + 1);
        const length = tailX - headX;
        const offset = delta * (ARKSHIP_EXTERIOR_DESIGN.travelStreakSpeed + (index % 11) * 1.15) * pulse;
        const nextTailX = tailX - offset;
        const resetHeadX = nextTailX < -146 ? 146 + (index % 19) * 2.15 : null;
        for (let vertex = 0; vertex < 6; vertex += 1) {
          const relativeX = streakPosition.getX(firstVertex + vertex) - headX;
          streakPosition.setX(firstVertex + vertex, resetHeadX === null ? headX + relativeX - offset : resetHeadX + Math.min(relativeX, length));
        }
      }
      streakPosition.needsUpdate = true;
    }
    if (starsRef.current) {
      starsRef.current.rotation.z = Math.sin(t * 0.011) * 0.004;
      starsRef.current.rotation.y = Math.sin(t * 0.006) * 0.008;
    }
    if (planetRef.current) {
      const design = ARKSHIP_EXTERIOR_DESIGN;
      planetPosition(t, design.planetPassSeconds, design.planetStartPhase, planetRef.current.position);
      clouds.drift.value = t * .002;
      satellitePosition(t, satellite.value);
      moonRef.current?.position.copy(satellite.value);
    }
    if (nebulaNear.current) nebulaNear.current.position.x = -34 + Math.sin(t * 0.018) * 18;
    if (nebulaFar.current) nebulaFar.current.position.x = 24 - Math.sin(t * 0.011) * 9;
  });

  return (
    <group rotation-y={-Math.PI / 2} raycast={() => null}>
      <mesh renderOrder={5}>
        <sphereGeometry args={[840, 48, 24]} />
        <shaderMaterial vertexShader={skyVertex} fragmentShader={dustLane} side={THREE.BackSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <points ref={starsRef} geometry={stars.geometry} frustumCulled={false} renderOrder={-6}>
        <pointsMaterial vertexColors size={quality === "lite" ? 0.62 : quality === "balanced" ? 0.78 : 0.88} sizeAttenuation transparent opacity={0.96} depthWrite={false} fog={false} toneMapped={false} />
      </points>
      {quality !== "lite" && (
        <points geometry={stars.geometry} frustumCulled={false} renderOrder={-7}>
          <pointsMaterial vertexColors size={quality === "cinematic" ? 1.72 : 1.42} sizeAttenuation transparent opacity={0.12} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
        </points>
      )}
      {quality !== "lite" && (
        <>
          <mesh ref={nebulaFar} position={[24, 12, -365]} renderOrder={-5}>
            <planeGeometry args={[240, 118]} />
            <meshBasicMaterial map={maps.nebula} alphaMap={maps.nebulaFade} color="#7491c3" transparent opacity={0.34} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
          </mesh>
          <mesh ref={nebulaNear} position={[-34, -8, -305]} scale={[1.25, 0.78, 1]} renderOrder={-4}>
            <planeGeometry args={[205, 102]} />
            <meshBasicMaterial map={maps.nebula} alphaMap={maps.nebulaFade} color="#a65b97" transparent opacity={0.24} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
          </mesh>
          {quality === "cinematic" && (
            <mesh position={[72, 28, -395]} rotation-z={-0.14} scale={[0.92, 0.56, 1]} renderOrder={-5}>
              <planeGeometry args={[210, 104]} />
              <meshBasicMaterial map={maps.nebula} alphaMap={maps.nebulaFade} color="#567fa5" transparent opacity={0.16} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
            </mesh>
          )}
        </>
      )}
      <group ref={planetRef} position={[0, 25, -250]} scale={1.48} rotation={[-.31, 0, -.22]}>
        <mesh renderOrder={-3}>
          <sphereGeometry args={[18, ARKSHIP_EXTERIOR_DESIGN.planetWidthSegments[quality], ARKSHIP_EXTERIOR_DESIGN.planetHeightSegments[quality]]} />
          <shaderMaterial vertexShader={cloudVertex} fragmentShader={cloudSurface} uniforms={clouds} toneMapped={false} />
        </mesh>
        <mesh scale={1.038} renderOrder={-2}>
          <sphereGeometry args={[18, ARKSHIP_EXTERIOR_DESIGN.planetWidthSegments[quality], ARKSHIP_EXTERIOR_DESIGN.planetHeightSegments[quality]]} />
          <shaderMaterial vertexShader={arkshipAtmosphereVertexShader} fragmentShader={arkshipAtmosphereFragmentShader} transparent side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} renderOrder={-3}>
          <ringGeometry args={[22, 30, ARKSHIP_EXTERIOR_DESIGN.ringSegments[quality]]} />
          <shaderMaterial vertexShader={ringVertex} fragmentShader={ringSurface} transparent side={THREE.DoubleSide} forceSinglePass depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh ref={moonRef} renderOrder={-3}>
          <sphereGeometry args={[2.3, quality === "cinematic" ? 32 : 20, quality === "cinematic" ? 20 : 12]} />
          <shaderMaterial vertexShader={cloudVertex} fragmentShader={satelliteSurface} uniforms={moonUniforms} toneMapped={false} />
        </mesh>
        <directionalLight position={[-42, 32, 28]} color="#b7d6ef" intensity={quality === "cinematic" ? 1.35 : 1.12} />
        <directionalLight position={[34, -12, 18]} color="#715c8e" intensity={0.32} />
      </group>
      <mesh ref={streakRef} geometry={travelStreaks.geometry} frustumCulled={false} renderOrder={ARKSHIP_EXTERIOR_DESIGN.motionRenderOrder}>
        <meshBasicMaterial vertexColors transparent opacity={quality === "lite" ? 0.38 : 0.54} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
      </mesh>
      <points ref={nearRef} geometry={nearField.geometry} frustumCulled={false} renderOrder={ARKSHIP_EXTERIOR_DESIGN.motionRenderOrder}>
        <pointsMaterial color="#c7e7f3" size={quality === "lite" ? 0.11 : quality === "balanced" ? 0.15 : 0.18} sizeAttenuation transparent opacity={0.78} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
      </points>
      <ArkshipExteriorHull world={world} />
      <mesh position={[-0.25, 3.25, -10.84]} renderOrder={1}>
        <planeGeometry args={[23.0, 4.92]} />
        <meshPhysicalMaterial color="#6e9cb0" transparent opacity={0.07} roughness={0.07} metalness={0.04} clearcoat={1} clearcoatRoughness={0.04} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function ArkshipExteriorHull({ world }: { world: WorldDefinition }) {
  const panelCenters = [-9.2, -4.6, 0, 4.6, 9.2];
  return (
    <group raycast={() => null}>
      <mesh position={[-0.25, -0.35, -14.1]} receiveShadow>
        <boxGeometry args={[29.5, 2.2, 5.8]} />
        <meshStandardMaterial color="#101923" roughness={0.53} metalness={0.68} />
      </mesh>
      <mesh position={[-0.25, 0.68, -12.42]} receiveShadow>
        <boxGeometry args={[28.8, 0.86, 2.15]} />
        <meshStandardMaterial color="#233541" roughness={0.4} metalness={0.78} />
      </mesh>
      <mesh position={[-0.25, 1.13, -12.08]} receiveShadow>
        <boxGeometry args={[29.2, 0.16, 2.5]} />
        <meshStandardMaterial color="#617782" roughness={0.36} metalness={0.82} />
      </mesh>
      {panelCenters.map((x, index) => (
        <group key={x} position={[x, 0.72, -11.25]}>
          <mesh rotation-x={-0.05}>
            <boxGeometry args={[4.15, 0.58, 0.34]} />
            <meshStandardMaterial color={index % 2 ? "#1d2a35" : "#243440"} roughness={0.46} metalness={0.62} />
          </mesh>
          <mesh position={[0, 0.02, 0.2]}>
            <boxGeometry args={[3.45, 0.12, 0.08]} />
            <meshStandardMaterial color={index % 2 ? world.scene.secondary : world.scene.accent} roughness={0.25} metalness={0.8} emissive={index % 2 ? world.scene.secondary : world.scene.accent} emissiveIntensity={0.22} />
          </mesh>
        </group>
      ))}
      {/* The outer flange carries the bolted optical guides in both GLB tiers. */}
    </group>
  );
}

export function createStarField(seed: number, count: number, lunar: boolean) {
  const random = seededRandom(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [new THREE.Color("#c8dcff"), new THREE.Color("#fff5df"), new THREE.Color("#ffe1bc"), new THREE.Color("#9fbfff")];
  for (let index = 0; index < count; index += 1) {
    const distance = lunar ? 520 + random() * 510 : 330 + random() * 190;
    // Cover the full observation hemisphere, including grazing views from the
    // ends of the gallery. Equal-area bands avoid both a rectangular cutoff
    // and accidental empty sectors with a bounded point budget.
    const columns = Math.ceil(Math.sqrt(count * 2));
    const rows = Math.ceil(count / columns);
    const angle = lunar ? (((index % columns) + random()) / columns - 0.5) * Math.PI * 1.18
      : (((index % columns) + random()) / columns - 0.5) * Math.PI;
    const height = lunar ? -0.12 + ((Math.floor(index / columns) + random()) / rows) * 1.12
      : ((Math.floor(index / columns) + random()) / rows - 0.5) * 2;
    const horizontal = distance * Math.sqrt(Math.max(0, 1 - height * height));
    positions[index * 3] = Math.sin(angle) * horizontal;
    positions[index * 3 + 1] = height * distance;
    positions[index * 3 + 2] = -Math.cos(angle) * horizontal;
    const color = palette[Math.floor(random() * palette.length)].clone().multiplyScalar(0.7 + random() * 0.3);
    color.toArray(colors, index * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  return { geometry };
}

function createNearField(seed: number, count: number) {
  const random = seededRandom(seed);
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = (random() - 0.5) * 284;
    positions[index * 3 + 1] = (random() - 0.5) * 22;
    positions[index * 3 + 2] = -280 - random() * 125;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  return { geometry };
}

function createTravelStreaks(seed: number, count: number) {
  const random = seededRandom(seed);
  const positions = new Float32Array(count * 18);
  const colors = new Float32Array(count * 18);
  const cool = new THREE.Color("#8fd9f0");
  const warm = new THREE.Color("#f1d4a1");
  for (let index = 0; index < count; index += 1) {
    const x = (random() - 0.5) * 292;
    const y = (random() - 0.5) * 20;
    const z = -276 - random() * 118;
    const depth = THREE.MathUtils.clamp((-z - 276) / 118, 0, 1);
    const length = THREE.MathUtils.lerp(2.8, 0.72, depth) * (0.72 + random() * 0.72);
    const width = THREE.MathUtils.lerp(0.11, 0.025, depth) * (0.72 + random() * 0.5);
    const color = cool.clone().lerp(warm, random() * 0.28).multiplyScalar(0.72 + random() * 0.28);
    const dimColor = color.clone().multiplyScalar(0.16);
    const offset = index * 18;
    const vertices = [
      [x, y - width, z, color], [x + length, y - width, z, dimColor], [x + length, y + width, z, dimColor],
      [x, y - width, z, color], [x + length, y + width, z, dimColor], [x, y + width, z, color]
    ] as const;
    vertices.forEach((vertex, vertexIndex) => {
      const vertexOffset = offset + vertexIndex * 3;
      positions[vertexOffset] = vertex[0];
      positions[vertexOffset + 1] = vertex[1];
      positions[vertexOffset + 2] = vertex[2];
      vertex[3].toArray(colors, vertexOffset);
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  return { geometry };
}

function seededRandom(seed: number) {
  let value = seed || 1;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

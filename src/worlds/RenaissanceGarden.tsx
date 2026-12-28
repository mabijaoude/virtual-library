import { useLoader } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { RoomClock } from "./roomTime";
import { bark, carvedStone, cypressWind, gardenShade, hedgerow, urnFinish } from "./gardenBreeze";
import { InstancedBoxes } from "./shared";
import { buildCypresses, buildGardenTerrace, gardenPart, RENAISSANCE_GARDEN, type GardenPart } from "./renaissanceGardenDesign";
import type { ResolvedQuality } from "./types";

// The terrace and reliefs use the marble already loaded by the entrance.
// Leave shared UV transforms untouched when another room uses the same maps.
export function useLoggiaStone() {
  const urls = useMemo(() => ({ map: "/worlds/assets/materials/marble-color.webp", normalMap: "/worlds/assets/materials/marble-normal.webp" }), []);
  const maps = useTexture(urls);
  useLayoutEffect(() => {
    for (const [texture, colorSpace] of [[maps.map, THREE.SRGBColorSpace], [maps.normalMap, THREE.NoColorSpace]] as const) {
      if (texture.colorSpace === colorSpace) continue;
      texture.colorSpace = colorSpace;
      texture.needsUpdate = true;
    }
  }, [maps]);
  return maps;
}

export function RenaissanceInstances({ parts, children, name }: { parts: GardenPart[]; children: ReactNode; name?: string }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    for (const [index, part] of parts.entries()) {
      quaternion.setFromEuler(new THREE.Euler(...(part.rotation || [0, 0, 0])));
      matrix.compose(new THREE.Vector3(...part.position), quaternion, new THREE.Vector3(...part.scale));
      mesh.current?.setMatrixAt(index, matrix);
    }
    if (mesh.current) {
      mesh.current.instanceMatrix.needsUpdate = true;
      mesh.current.computeBoundingSphere();
    }
  }, [parts]);
  return <instancedMesh name={name} ref={mesh} args={[undefined, undefined, parts.length]} castShadow={false} receiveShadow>{children}</instancedMesh>;
}

const BALUSTER_PROFILE = [[0.16, 0], [0.16, 0.1], [0.095, 0.14], [0.07, 0.3], [0.135, 0.5], [0.13, 0.65], [0.06, 0.81], [0.065, 0.91], [0.15, 0.95], [0.15, 1]].map(([x, y]) => new THREE.Vector2(x, y));
export const URN_PROFILE = [
  [0,0], [.242,0], [.249,.042], [.242,.081], [.19,.11], [.14,.14], [.106,.204],
  [.114,.247], [.204,.29], [.311,.414], [.362,.527], [.376,.622], [.36,.705],
  [.307,.797], [.288,.862], [.309,.907], [.309,.965], [.353,.987], [.376,1.02],
  [.349,1.06], [.295,1.059], [.279,1.037], [.235,.8], [0,.77]
].map(([x, y]) => new THREE.Vector2(x, y));

export function RenaissanceGarden({ quality, backplateUrl }: { quality: ResolvedQuality; backplateUrl: string }) {
  const clock = useContext(RoomClock);
  const shade = useMemo(() => gardenShade(clock), [clock]);
  const wind = useMemo(() => cypressWind(clock), [clock]);
  const source = useLoader(THREE.TextureLoader, backplateUrl);
  const backdrop = useMemo(() => {
    const texture = source.clone();
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(1, 1);
    texture.offset.set(0, 0);
    texture.rotation = 0;
    texture.anisotropy = quality === "lite" ? 2 : 8;
    texture.needsUpdate = true;
    return texture;
  }, [source, quality]);
  useEffect(() => () => backdrop.dispose(), [backdrop]);
  const maps = useLoggiaStone();
  const needles = useMemo(createCypressNeedleTexture, []);
  useEffect(() => () => needles.dispose(), [needles]);
  const layout = useMemo(buildGardenTerrace, []);
  const trees = useMemo(buildCypresses, []);
  const trunks = useMemo(() => trees.map((tree) => gardenPart(tree.x, 0.22, tree.z, 0.099, 1.72, 0.099)), [trees]);
  const foliage = useMemo(() => trees.map((tree,i) => ({
    ...gardenPart(tree.x, .285, tree.z, tree.radius, tree.height, tree.radius * (.906 + .075 * Math.sin(9.2*i))),
    rotation: [0, .32 * Math.sin(28.7 * i) + i * 1.553, 0] as [number, number, number]
  })), [trees]);
  const hedge = useMemo(() => [-7.1, 7.1].flatMap((x) => [-28.5, -36.5].flatMap((z) =>
    Array.from({ length: 8 }, (_, i) => gardenPart(x + ((i % 4) - 1.5) * 1.55, 0.097, z + (i < 4 ? -1.65 : 1.65), 1.12, .543 + .078 * Math.sin(i * 7.4 + x + z), .71))
  )), []);
  const vessels = useMemo(() => [-4.1, 4.1].map((x) => gardenPart(x, -0.18, -15, 0.82, 0.82, 0.82)), []);
  const contacts = useMemo(() => [
    ...trees.slice(0, 4).map((tree) => ({ ...gardenPart(tree.x, -0.175, tree.z, tree.radius * 2.6, tree.radius * 2.6, 1), rotation: [-Math.PI / 2, 0, 0] as [number, number, number] })),
    ...vessels.map((vessel) => ({ ...gardenPart(vessel.position[0], -0.174, -15, 0.95, 0.95, 1), rotation: [-Math.PI / 2, 0, 0] as [number, number, number] })),
    ...[-1, 1].flatMap(side => [3.34, 6.50, 9.66].map(x => ({ ...gardenPart(side * x, -.173, -20.08, 2.4, 3.45, 1), rotation: [-Math.PI / 2, 0, 0] as [number, number, number] })))
  ], [trees, vessels]);
  const panorama = RENAISSANCE_GARDEN.backdrop;
  return <group name="Renaissance terraced garden" userData={{ exteriorMode: "tuscan-garden-diorama" }} raycast={() => null}>
    <mesh position={[0, 0, panorama.centerZ]} renderOrder={-5}>
      <GardenBackdropGeometry />
      <meshBasicMaterial map={backdrop} color="#eee5cf" fog={false} side={THREE.BackSide} />
    </mesh>
    <RenaissanceInstances parts={layout.paving} name="Paving under the vines">
      <boxGeometry />
      <meshStandardMaterial color="#c9bda3" {...maps} onBeforeCompile={shade}
        normalScale={new THREE.Vector2(.12, .12)} roughness={.82} />
    </RenaissanceInstances>
    <InstancedBoxes transforms={layout.stone} color="#b1a58b" {...maps} normalScale={0.14} roughness={0.76} castShadow={false} />
    <RenaissanceInstances parts={layout.balusters} name="Garden balustrade spindles">
      <latheGeometry args={[BALUSTER_PROFILE, quality === "lite" ? 10 : 14]} />
      <meshStandardMaterial color="#d6c9aa" {...maps} roughness={0.73} onBeforeCompile={carvedStone} customProgramCacheKey={() => "stone-turning"} normalScale={new THREE.Vector2(0.1, 0.1)} />
    </RenaissanceInstances>
    <InstancedBoxes transforms={layout.beds} color="#666346" roughness={1} castShadow={false} />
    <mesh name="Rolling garden ground" position={[0, -0.61, -50]}>
      <GardenTerrainGeometry />
      <meshBasicMaterial map={backdrop} color="#eee5cf" fog={false} />
    </mesh>
    <InstancedBoxes transforms={[gardenPart(0, -0.55, -38, 5.8, 0.16, 29)]} color="#b7a17c" roughness={1} castShadow={false} />
    <RenaissanceInstances parts={trunks} name="Ribbed cypress bark">
      <cylinderGeometry args={[1, 1, 1, 16]} />
      <meshStandardMaterial color="#776147" roughness={.98} onBeforeCompile={bark} customProgramCacheKey={() => "bark"} />
    </RenaissanceInstances>
    <RenaissanceInstances parts={foliage} name="Cypress grove">
      <CypressGeometry />
      <meshBasicMaterial map={needles} color="#d1dbd6" onBeforeCompile={wind} alphaTest={0.35} side={THREE.DoubleSide} vertexColors fog={false} />
    </RenaissanceInstances>
    <RenaissanceInstances parts={hedge} name="Formal garden planting">
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial color="#56693f" roughness={1} onBeforeCompile={hedgerow} customProgramCacheKey={() => "boxwood"} />
    </RenaissanceInstances>
    <RenaissanceInstances parts={vessels} name="Terracotta garden vessels">
      <latheGeometry args={[URN_PROFILE, 26]} />
      <meshStandardMaterial color="#c5815c" roughness={.85} onBeforeCompile={urnFinish} customProgramCacheKey={() => "urn"} />
    </RenaissanceInstances>
    <RenaissanceInstances parts={contacts} name="Soft terrace contact shading">
      <planeGeometry />
      <shaderMaterial transparent depthWrite={false} vertexShader={`
        varying vec2 contactUv;
        void main() {
          contactUv = uv;
          vec4 point = vec4(position, 1.0);
          #ifdef USE_INSTANCING
            point = instanceMatrix * point;
          #endif
          gl_Position = projectionMatrix * modelViewMatrix * point;
        }
      `} fragmentShader={`
        varying vec2 contactUv;
        void main() {
          vec2 p = (contactUv - 0.5) * 2.0;
          gl_FragColor = vec4(0.035, 0.028, 0.018, 0.32 * pow(max(0.0, 1.0 - dot(p, p)), 2.0));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `} />
    </RenaissanceInstances>
  </group>;
}

// One instanced mesh. A shaded interior closes up the crown at a distance.
// Branches spiral upwards in uneven whorls, with the smaller sprays at the
// perimeter catching more light. Each grove instance has its own orientation.
export function createCypressGeometry() {
  const positions: number[] = [], uvs: number[] = [], colors: number[] = [], indices: number[] = [];
  const vertex = (a: number, r: number, y: number, u: number, v: number, tone: number, warmth = 0) => {
    const bend = .074 * y * y;
    positions.push(Math.cos(a) * r + bend, y, Math.sin(a) * r - .06 * Math.sin(4 * y));
    uvs.push(u, v);
    colors.push(tone * (.84 + warmth), tone, tone * (1.12 - warmth));
  };
  const crown = (h: number) => {
    const y = THREE.MathUtils.clamp(h, .001, .9999);
    return Math.pow(Math.sin(Math.PI * y ** .59), .75) * (.98 + .062 * Math.sin(y * 15));
  };
  const flank = (a: number, y: number) =>
    .06 * Math.sin(a * 5 + 4 * y) + .057 * Math.sin(a * 12 - 2.5 * y) + .043 * Math.cos(a * 3 - 19 * y);
  const segments = 11;
  for (let row = 0; row <= 10; row++) {
    const y = .006 + row * .0976;
    for (let i = 0; i < segments; i++) {
      const a = i * 2 * Math.PI / segments;
      const r = crown(y) * (.726 + flank(a, y));
      // UVs above one select the shaded interior in cypressWind.
      vertex(a, r, y, 2, .22, .52 + .143 * y - .12 * Math.cos(a));
      if (!row) continue;
      const k = row * segments + i, n = row * segments + (i + 1) % segments;
      indices.push(k - segments, k, n, k - segments, n, n - segments);
    }
  }
  const random = seeded(721);
  for (let i = 0; i < 295; i++) {
    const a = i * 2.399963 + .26 * random();
    const foot = .002 + (i + random()) / 295 * .923;
    const h = Math.min(.071 + random() * .095, .992 - foot);
    const shoulder = foot + .42 * h;
    const girth = crown(shoulder);
    const relief = flank(a, shoulder);
    const radius = crown(foot) * (.59 + .077 * random() + flank(a, foot));
    const size = (.197 + .126 * random()) * Math.min(1.5, .82 / girth);
    const tilt = (random() - .5) * .3;
    const edge = (random() - .5) * .105;
    const light = .53 + .235 * shoulder - .22 * Math.cos(a + .17) + 1.18 * relief + .29 * random();
    const warm = .042 - .12 * Math.cos(a);
    const k = positions.length / 3;
    const tipRadius = crown(foot + h) * (.91 + .92 * relief + .163 * random());
    const direction = random() > .5 ? 1 : 0;
    vertex(a - size, radius * (1 - edge), foot, direction, .038, light * .53, warm);
    vertex(a + size, radius * (1 + edge), foot, 1 - direction, .038, light * .62, warm);
    vertex(a - size * .74 + tilt, tipRadius, foot + h, direction, 1, light * 1.16, warm + .08);
    vertex(a + size * .74 + tilt, tipRadius, foot + h * .96, 1 - direction, 1, light * 1.27, warm + .08);
    indices.push(k, k + 2, k + 1, k + 2, k + 3, k + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// A speckled, forked spray with a woody rachis and side shoots. Draw it
// once in local texture memory. Its full RGBA base level is 60 KiB.
export function createCypressNeedleTexture() {
  const width = 96, height = 160;
  const pixels = new Uint8Array(width * height * 4);
  const random = seeded(3829);
  const stroke = (ax: number, ay: number, bx: number, by: number, radius: number, tone: number) => {
    const dx = bx - ax, dy = by - ay, lengthSq = dx * dx + dy * dy;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - radius)); y < Math.min(height, Math.ceil(Math.max(ay, by) + radius)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - radius)); x < Math.min(width, Math.ceil(Math.max(ax, bx) + radius)); x++) {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / Math.max(0.001, lengthSq)));
        const distance = Math.hypot(x - ax - t * dx, y - ay - t * dy);
        const alpha = Math.min(1, Math.max(0, radius * (1.16 - .64*t) + .55 - distance));
        const index = (y * width + x) * 4;
        if (alpha * 255 < pixels[index + 3]) continue;
        const value = tone * (.81 + .3*t + .27*(random() - .5));
        pixels[index] = .77 * value;
        pixels[index + 1] = value;
        pixels[index + 2] = .53 * value;
        pixels[index + 3] = alpha * 255;
      }
    }
  };
  stroke(48, 0, 47, 155, 3.9, 112);
  for (const sign of [-1, 1]) for (let branch = 0; branch < 22; branch++) {
    const root = branch * 5.92 + random() * 6;
    const dx = sign * (18 + random() * 18) * (1 - .65 * (root / 138) ** 2);
    const rise = Math.min(154 - root, 15 + 24 * random());
    stroke(48, root, 48 + dx, root + rise, 2, 97);
    for (let k = 0; k < 10; k++) {
      const t = (k + random()) * .099;
      const x = 48 + dx * t, y = root + rise * t;
      const side = k % 2 ? 1 : -.27;
      const len = Math.min(158 - y, 5 + 14 * random());
      const tip = x + side * sign * (4 + 7 * random());
      const light = 77 + 61 * random() + 12 * t;
      stroke(x, y, tip, y + len, 1.56, light);
      stroke((x + tip) / 2, y + .46 * len, tip - 2 * sign, y + .88 * len, 1.38, light + 8);
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// Continue the photograph's top sky row over a rounded cap. Unlike an open
// cylinder this has no visible upper edge when leaning close to the opening.
// Cylindrical UVs preserve the hills' proportions instead of stretching a
// widescreen photograph over a shallow, 180-degree strip.
export function createGardenBackdropGeometry() {
  const panorama = RENAISSANCE_GARDEN.backdrop;
  const geometry = new THREE.SphereGeometry(panorama.radius, 64, 24, Math.PI, Math.PI);
  const positions = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < positions.count; i++) {
    uv.setX(i, 1 - uv.getX(i));
    uv.setY(i, (positions.getY(i) - panorama.centerY) / panorama.height + 0.5);
  }
  return geometry;
}

function GardenBackdropGeometry() {
  const geometry = useMemo(createGardenBackdropGeometry, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <primitive object={geometry} attach="geometry" />;
}

export function createGardenTerrainGeometry() {
  const geometry = new THREE.PlaneGeometry(140, 77, 40, 28);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const panorama = RENAISSANCE_GARDEN.backdrop;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i) - 50;
    const distance = Math.hypot(x, z + 11);
    const rise = THREE.MathUtils.smoothstep(distance, 36, 61);
    // Keep the formal beds level; low outboard hills remove a straight ground
    // edge against the photograph when the window is viewed from an arcade.
    const hill = 1.8 + Math.sin(x * 0.17 + z * 0.08) * 0.7 + Math.sin(x * 0.39 - z * 0.13) * 0.34;
    const y = rise * hill;
    positions.setY(i, y);
    // Project the reused landscape over the outboard terrain so its far edge
    // meets matching fields, rather than a solid-color strip below the hills.
    const projectedY = 1.82 + (y - 0.61 - 1.82) * panorama.radius / Math.max(distance, 1);
    uv.setXY(i, 0.5 + Math.atan2(x, -(z + 11)) / Math.PI,
      (projectedY - panorama.centerY) / panorama.height + 0.5);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function GardenTerrainGeometry() {
  const geometry = useMemo(createGardenTerrainGeometry, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <primitive object={geometry} attach="geometry" />;
}

function CypressGeometry() {
  const geometry = useMemo(createCypressGeometry, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <primitive object={geometry} attach="geometry" />;
}

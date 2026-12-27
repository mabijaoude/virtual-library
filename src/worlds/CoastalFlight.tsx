import { useContext, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoomClock, type RoomTime } from "./roomTime";
import bird from "./seabird.json";

type Flight = {
  center: [number, number, number];
  radius: [number, number];
  count: number;
  size?: number;
  speed?: number;
  tint?: string;
};

export function glideGeometry() {
  const positions: number[] = [], shades: number[] = [];
  const palette = bird.palette.map(hex => new THREE.Color(hex));
  for (let j = 0; j < bird.points.length; j += 4) {
    const [x, y, z, shade] = bird.points.slice(j, j + 4);
    positions.push(.001 * x, .001 * y, .001 * z);
    shades.push(...palette[shade].toArray());
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  geometry.setIndex(bird.indices);
  geometry.computeVertexNormals();
  return geometry;
}

function wingMaterial(time: RoomTime, color: string) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, color, roughness: .92 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.roomTime = time;
    shader.vertexShader = "uniform float roomTime;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", `
        #include <begin_vertex>
        float id = float(gl_InstanceID);
        float beat = (14.8 + mod(id, 3.) * 1.93) * roomTime + id * 1.367;
        float effort = smoothstep(-.18,.5,sin(roomTime * 1.21 + 2.6 * id));
        float upper = .07 + (.026 + .56 * effort) * sin(beat);
        float lower = upper + (.035 + .43 * effort) * sin(beat - 1.21);
        float shoulder = clamp(abs(position.x) - .071, 0., .286);
        float wrist = max(abs(position.x) - .357, 0.);
        transformed.x += sign(position.x) * (shoulder * (cos(upper)-1.) + wrist * (cos(lower)-1.));
        transformed.y += shoulder * sin(upper) + wrist * sin(lower);
      `
    );
  };
  return material;
}

// Flight paths are expressed relative to the courtyard or bay. Orient each
// bird along its own tangent. The vertical rhythm is independent of its wings.
export function fly(target: THREE.Object3D, i: number, t: number, rx: number, rz: number, size: number, speed: number) {
  const rate = (.88 + .13 * Math.sin(i * 5.6)) * speed / rx;
  const a = t * rate + 2.4 * i - .28;
  const x = rx * (.9 + .09 * Math.sin(i + t * .22));
  const z = rz * (.94 + .06 * Math.cos(i * 7.1));
  const height = .8 * Math.sin(a * 2.1 + i) + .45 * Math.cos(t * 1.33 + i) + .44 * (i % 3);
  target.position.set(x * Math.sin(a), height * size, z * Math.cos(a));
  const yaw = Math.atan2(-x * Math.cos(a), z * Math.sin(a));
  const bank = .14 + .46 * Math.pow(Math.abs(Math.sin(a)), 6) + .091 * Math.sin(t * 1.4 + i);
  target.rotation.set(.092 * Math.cos(a * 2.1 + i), yaw, -bank, "YXZ");
  target.scale.setScalar(size * (.91 + .091 * Math.cos(i * 3.8)));
  target.updateMatrix();
}

export function CoastalFlight({ center, radius, count, size = 1, speed = 7.3, tint = "#ffffff" }: Flight) {
  const time = useContext(RoomClock);
  const flock = useRef<THREE.InstancedMesh>(null);
  const pose = useMemo(() => new THREE.Object3D(), []);
  const geometry = useMemo(glideGeometry, []);
  const material = useMemo(() => wingMaterial(time, tint), [time, tint]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => {
    if (!flock.current) return;
    for (let i = 0; i < count; i++) {
      fly(pose, i, time.value, radius[0], radius[1], size, speed);
      flock.current.setMatrixAt(i, pose.matrix);
    }
    flock.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh name="Coastal birds" args={[geometry, material, count]}
    ref={flock} position={center} frustumCulled={false} raycast={() => null} />;
}

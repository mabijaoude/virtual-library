import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FLOWS, SPILLWAYS, streamPoint } from "./fountainFlow";

const tau = Math.PI * 2;
const waterVertex = `
  varying vec2 p;
  void main() {
    p = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
// Fold the surface into eight angular sectors. Each wave front starts
// directly beneath a stream, even when the camera moves around the pool.
const waterFragment = `
  varying vec2 p;
  uniform float landing, time;
  void main() {
    float radius = length(p);
    float angle = mod(atan(p.y, p.x) + 0.392699, 0.785398) - 0.392699;
    float d = length(vec2(cos(angle), sin(angle)) * radius - vec2(landing, 0.));
    float wave = sin(d * 69. - time * 11.) * exp(-4.5 * d);
    float sky = sin(p.x * 11. + sin(p.y * 14. + time)) * cos(p.y * 18. + p.x * 8. - time);
    float glint = pow(max(0., sky * 0.23 + wave + 0.18), 5.);
    vec3 tint = mix(vec3(0.056, 0.22, 0.21), vec3(0.36, 0.67, 0.58),
      clamp(0.54 + sky * 0.18 + wave * 0.43 - 0.33 * d, 0., 1.));
    gl_FragColor = vec4(tint + glint * 0.37 + exp(-23. * d) * 0.81, 0.91);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function Cascade({ flow, reducedMotion }: { flow: typeof FLOWS[number]; reducedMotion: boolean }) {
  const streams = useRef<THREE.InstancedMesh>(null);
  const drops = useRef<THREE.InstancedMesh>(null);
  const uniforms = useMemo(() => ({ landing: { value: flow.landing }, time: { value: 0 } }), [flow]);
  const path = useMemo(() => new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => {
    const [r, y] = streamPoint(flow, i / 24);
    return new THREE.Vector3(r, y, 0);
  })), [flow]);
  const placeDrops = useMemo(() => {
    const matrix = new THREE.Matrix4();
    return (seconds: number) => {
      if (!drops.current) return;
      for (let i = 0; i < drops.current.count; i++) {
        const a = tau * (i % SPILLWAYS) / SPILLWAYS;
        const phase = (seconds / flow.flight + i * 0.618034) % 1;
        const [r, y] = streamPoint(flow, phase);
        const spread = Math.sin(i * 137.5) * Math.sin(phase * Math.PI) * 0.043;
        matrix.makeScale(0.012, 0.017 + 0.013 * phase, 0.012);
        matrix.setPosition(r * Math.cos(a) - spread * Math.sin(a), y, r * Math.sin(a) + spread * Math.cos(a));
        drops.current.setMatrixAt(i, matrix);
      }
      drops.current.instanceMatrix.needsUpdate = true;
    };
  }, [flow]);
  useLayoutEffect(() => {
    if (!streams.current) return;
    for (let i = 0; i < SPILLWAYS; i++) {
      streams.current.setMatrixAt(i, new THREE.Matrix4().makeRotationY(i * tau / SPILLWAYS));
    }
    streams.current.instanceMatrix.needsUpdate = true;
    streams.current.computeBoundingSphere();
    placeDrops(0);
  }, [placeDrops]);
  useFrame((_, delta) => {
    if (reducedMotion) return;
    uniforms.time.value += delta;
    placeDrops(uniforms.time.value);
  });
  return <>
    <mesh position-y={flow.level} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[flow.pool, 80]} />
      <shaderMaterial uniforms={uniforms} vertexShader={waterVertex} fragmentShader={waterFragment} transparent />
    </mesh>
    <instancedMesh ref={streams} args={[undefined, undefined, SPILLWAYS]}>
      <tubeGeometry args={[path, 28, flow.width, 8, false]} />
      <meshStandardMaterial color="#a6ddd8" roughness={0.14} envMapIntensity={1.4} transparent opacity={0.68} depthWrite={false} />
    </instancedMesh>
    <instancedMesh ref={drops} args={[undefined, undefined, SPILLWAYS * 8]} frustumCulled={false}>
      <sphereGeometry args={[1, 5, 4]} />
      <meshBasicMaterial color="#eefff9" transparent opacity={0.7} depthWrite={false} />
    </instancedMesh>
  </>;
}

export function RenaissanceFountain({ reducedMotion }: { reducedMotion: boolean }) {
  return <group name="Court of Letters fountain">
    {FLOWS.map(flow => <Cascade key={flow.level} flow={flow} reducedMotion={reducedMotion} />)}
    <pointLight position={[0, 1.25, 0]} color="#8fd0c7" intensity={0.28} distance={4.2} decay={2} />
  </group>;
}

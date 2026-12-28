import { useContext, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FLOWS, SPILLWAYS, streamPoint } from "./fountainFlow";
import { RoomClock } from "./roomTime";

const tau = Math.PI * 2;
const waterVertex = `
  varying vec3 pool;
  void main() {
    pool = (modelMatrix * vec4(position,1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(pool,1.);
  }`;
// Each impact starts below the corresponding spout. Light from the opening
// and the oculus breaks up as the viewing angle and ripple normals change.
const waterFragment = `
  varying vec3 pool;
  uniform float landing, time, radius;
  void main() {
    vec2 p = pool.xz;
    float sector = floor(.5 + atan(p.y,p.x) / .785398) * .785398;
    vec2 impact = landing * vec2(cos(sector),sin(sector));
    float phase = .91 * sin(sector * 3.) + .48 * cos(sector);
    vec2 q = p - impact;
    float d = length(q);
    float ripple = cos(d * 69. - time * 11. + phase) * exp(-5.7 * d);
    float crossWave = sin(14. * p.x + 1.3 * time + sin(19. * p.y - time));
    float flicker = cos(26. * p.y + 11. * p.x - 1.73 * time + crossWave);
    vec2 slope = q * ripple * .17 / max(d,.002) + vec2(crossWave, flicker) * .036;
    vec3 n = normalize(vec3(slope.x, 1., slope.y));
    vec3 eye = normalize(cameraPosition - pool);
    vec3 ray = reflect(-eye,n);
    float facing = pow(1. - clamp(dot(eye,n),0.,1.), 3.);
    vec2 sky = pool.xz + ray.xz * ((10.76 - pool.y) / max(.08,ray.y));
    vec2 windowHit = pool.xy + ray.xy * ((10.9 + pool.z) / max(.08,-ray.z));
    float windowLight = (1. - smoothstep(4.92,5.28,abs(windowHit.x)))
      * (1. - smoothstep(2.42,2.8,abs(windowHit.y - 3.8))) * step(ray.z,0.);
    float oculus = 1. - smoothstep(1.89,2.19,length(sky));
    float rim = smoothstep(radius * .77, radius, length(p));
    float pedestal = smoothstep(.0,radius * .56,length(p));
    vec3 water = mix(vec3(.013,.079,.079), vec3(.054,.245,.235), .24 + .7 * pedestal - .16 * rim);
    float caustic = pow(max(0.,.5 * (flicker + crossWave)),4.);
    water += vec3(.048,.105,.084) * (.51 + 1.69 * caustic + .38 * crossWave);
    water += mix(vec3(.21,.155,.092),vec3(.55,.76,.87),max(windowLight,oculus)) * (.139 + .48 * facing);
    float splash = exp(-31. * d) * (1.3 + .76 * flicker) + pow(max(0.,ripple),4.) * .64;
    gl_FragColor = vec4(water + vec3(.74,.93,.94) * splash, .96);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const jetVertex = `
  varying vec3 eye, outward;
  varying float run;
  uniform float time, width, flight, speedY, speedX;
  void main() {
    // Conservation of flow: the jet narrows as it accelerates on the way down.
    float vy = speedY - 9.81 * flight * uv.x;
    float ratio = length(vec2(speedX,speedY)) / length(vec2(speedX,vy));
    run = uv.x * flight - time + .013 * float(gl_InstanceID);
    float scale = clamp(sqrt(ratio),.48,1.42) * (1. + .075 * sin(83. * run));
    vec4 point = modelMatrix * instanceMatrix * vec4(position + normal * width * (scale-1.),1.);
    outward = mat3(modelMatrix * instanceMatrix) * normal;
    eye = cameraPosition - point.xyz;
    gl_Position = projectionMatrix * viewMatrix * point;
  }`;

const jetFragment = `
  varying vec3 eye, outward;
  varying float run;
  void main() {
    vec3 n = normalize(outward);
    vec3 view = normalize(eye);
    vec3 ray = reflect(-view,n);
    float edge = pow(1. - max(0.,dot(n,view)),2.);
    float streak = sin(72. * run + 1.21 * cos(53. * run));
    float highlight = smoothstep(.61,1.,ray.y + .144 * streak);
    vec3 tint = mix(vec3(.07,.24,.23), vec3(.66,.76,.71), .39 + .36 * ray.y);
    gl_FragColor = vec4(tint + .67 * edge + .67 * highlight, .44 + .34 * edge + .16 * highlight);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function Cascade({ flow, reducedMotion }: { flow: typeof FLOWS[number]; reducedMotion: boolean }) {
  const streams = useRef<THREE.InstancedMesh>(null);
  const drops = useRef<THREE.InstancedMesh>(null);
  const time = useContext(RoomClock);
  const uniforms = useMemo(() => ({
    landing: { value: flow.landing }, radius: { value: flow.pool },
    flight: { value: flow.flight }, speedY: { value: flow.speedY }, width: { value: flow.width },
    speedX: { value: (flow.landing - flow.radius) / flow.flight }
  }), [flow]);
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
        const lane = Math.floor(i / SPILLWAYS);
        const phase = (seconds / flow.flight + lane * .2567 + (i % SPILLWAYS) * .327) % 1;
        const [r, y] = streamPoint(flow, phase);
        const ca = Math.cos(a), sa = Math.sin(a);
        if (lane < 4) {
          const spread = Math.sin(i * 137.5) * Math.sin(phase * Math.PI) * .036;
          matrix.makeScale(.007, .008 + .014 * phase, .007);
          matrix.setPosition(r * ca - spread * sa, y, r * sa + spread * ca);
        } else {
          // Short secondary arcs with a different launch direction per drop.
          const t = (seconds * 4.2 + i * .372) % 1;
          const x = .118 * t * Math.cos(i * 23.4), z = .118 * t * Math.sin(i * 23.4);
          const h = .274 * t * (1 - t);
          matrix.makeScale(.007, .011, .007);
          matrix.setPosition(flow.landing * ca + x, flow.level + h, flow.landing * sa + z);
        }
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
    placeDrops(time.value);
  }, [placeDrops, time]);
  useFrame(() => {
    if (!reducedMotion) placeDrops(time.value);
  });
  return <>
    <mesh position-y={flow.level} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[flow.pool, 80]} />
      <shaderMaterial uniforms={uniforms} uniforms-time={time} vertexShader={waterVertex} fragmentShader={waterFragment} transparent />
    </mesh>
    <instancedMesh renderOrder={1} ref={streams} args={[undefined, undefined, SPILLWAYS]}>
      <tubeGeometry args={[path, 28, flow.width, 8, false]} />
      <shaderMaterial uniforms={uniforms} uniforms-time={time} vertexShader={jetVertex} fragmentShader={jetFragment} transparent depthWrite={false} />
    </instancedMesh>
    <instancedMesh renderOrder={2} ref={drops} args={[undefined, undefined, SPILLWAYS * 8]} frustumCulled={false}>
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

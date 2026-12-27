import { surface } from "./surfaceFinish";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { InstancedBoxes } from "./shared";
import { WHEEL, PINION, SPACING, pinionPhase, toothOutline } from "./foundryDrive";

const tau = Math.PI * 2;
const finish = { metalness: 0.39, roughness: 0.37 };

// Cutting marks turn with the wheel, including while slowing to rest.
const turning = surface(`
  float r = length(pt.xy);
  float a = atan(pt.y,pt.x);
  float scuff = rawGrain(pt.xy*144.);
  float oil = grain(pt.xy*8.1) + .19*sin(5.*a) + .21*scuff;
  float polish = sin(r*238.)*(1.-smoothstep(.005,.02,fwidth(r)));
  float lip = smoothstep(1.263,1.343,r);
  diffuseColor.rgb *= (.9 + .2*scuff + .11*polish + .28*lip);
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.096,.079,.042),.77*smoothstep(.159,.665,oil));
  surfaceRelief = .000776*scuff;
`,undefined,"mesh");

const beacon = surface(`
  float r = length(pt.xz);
  float ripple = cos(r*174.)*(1.-smoothstep(.006,.025,fwidth(r)));
  float bright = 1.-smoothstep(.07,.22,r);
  diffuseColor.rgb *= .25+.49*bright+.086*ripple;
`,undefined,"mesh");

function Wheel({ teeth }: { teeth: number }) {
  const big = teeth === WHEEL;
  const depth = big ? 0.21 : 0.184;
  const bore = big ? 1.142 : 0.231;
  const outline = useMemo(() => {
    const shape = new THREE.Shape(toothOutline(teeth).map(([x,y]) => new THREE.Vector2(x,y)));
    const hole = new THREE.Path();
    hole.absarc(0,0,bore,0,tau,true);
    shape.holes.push(hole);
    return shape;
  }, [teeth, bore]);
  const arms = big ? 8 : 5;
  return <group>
    <mesh castShadow position-z={-depth/2}>
      <extrudeGeometry args={[outline, { depth, bevelEnabled: false, curveSegments: big ? 48 : 16 }]} />
      <meshStandardMaterial color={big ? "#e69649" : "#dbb183"} onBeforeCompile={turning} customProgramCacheKey={() => "turning"} metalness={.54} roughness={.318} />
    </mesh>
    <InstancedBoxes color={big ? "#829da0" : "#a06637"} {...finish}
      transforms={Array.from({ length: arms }, (_, i) => {
        const a = i * tau / arms, radius = big ? 0.658 : 0.151;
        return { position: [radius * Math.cos(a),radius * Math.sin(a),0],
          rotation: [0,0,a], scale: big ? [1.028,0.113,0.145] : [0.209,0.056,0.137] };
      })} />
    <mesh rotation-x={Math.PI/2} castShadow>
      <cylinderGeometry args={big ? [0.313,0.313,0.348,36] : [0.092,0.092,0.4,16]} />
      <meshStandardMaterial color="#c37f46" {...finish} />
    </mesh>
    {big && <>
      <InstancedBoxes color="#45372c" metalness={0.32} castShadow={false}
        transforms={[-1,1].flatMap(side => Array.from({ length: 32 }, (_,i) => {
          const a = i * tau / 32;
          return { position: [1.211 * Math.cos(a),1.211 * Math.sin(a),0.107*side] as [number,number,number],
            rotation: [0,0,a] as [number,number,number], scale: [0.058,0.043,0.031] as [number,number,number] };
        }))} />
      <mesh>
        <torusGeometry args={[0.981,0.055,8,64]} />
        <meshStandardMaterial color="#17404e" {...finish} />
      </mesh>
      {[-1,1].map(side => <group key={side}>
        <mesh position-z={side * .104}>
          <torusGeometry args={[1.161,.011,8,96]} />
          <meshStandardMaterial color="#e6b064" metalness={.69} roughness={.25} />
        </mesh>
        <mesh position-z={side * 0.066}>
          <torusGeometry args={[0.98,0.022,8,64]} />
          <meshBasicMaterial color="#39e7ef" toneMapped={false} />
        </mesh>
        <mesh position-z={side * 0.191}>
          <torusGeometry args={[0.268,0.037,8,32]} />
          <meshStandardMaterial color="#ffd38b" {...finish} />
        </mesh>
      </group>)}
      <InstancedBoxes color="#ef498e" emissive="#ff227f" emissiveIntensity={1.52} castShadow={false}
        transforms={[-1,1].flatMap(side => Array.from({ length: 8 }, (_, i) => {
          const a = i * tau / 8;
          return { position: [0.642*Math.cos(a),0.642*Math.sin(a),side * 0.073] as [number,number,number],
            rotation: [0,0,a] as [number,number,number], scale: [0.438,0.037,0.019] as [number,number,number] };
        }))} />
    </>}
  </group>;
}

export function FoundryIndex({ reducedMotion }: { reducedMotion: boolean }) {
  const main = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const core = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((_, delta) => {
    if (reducedMotion || !main.current) return;
    const a = main.current.rotation.z += Math.min(delta,0.1) * 0.215;
    if (left.current) left.current.rotation.z = pinionPhase(a);
    if (right.current) right.current.rotation.z = pinionPhase(a);
    if (core.current) core.current.emissiveIntensity = 0.75 + 0.18 * Math.cos(a * 8);
  });
  return <group name="Aether Index gear train" position={[0,2.76,3.35]}>
    <group ref={main}><Wheel teeth={WHEEL} /></group>
    <group ref={left} position-x={-SPACING} rotation-z={pinionPhase(0)}><Wheel teeth={PINION} /></group>
    <group ref={right} position-x={SPACING} rotation-z={pinionPhase(0)}><Wheel teeth={PINION} /></group>
    {[-1,1].map(side => <mesh key={side} position-z={side * 0.388}>
      <torusGeometry args={[1.527,0.017,8,64,Math.PI]} />
      <meshBasicMaterial color="#ff559e" toneMapped={false} />
    </mesh>)}
    <mesh rotation-x={Math.PI/2} position-z={0.019}>
      <cylinderGeometry args={[0.23,0.23,0.477,32]} />
      <meshStandardMaterial ref={core} color="#affef4" onBeforeCompile={beacon} customProgramCacheKey={() => "beacon"} emissive="#18fce6" emissiveIntensity={0.93} toneMapped={false} />
    </mesh>
    {[-1,1].map(sign => <group key={sign} position-z={.019+sign*.239}>
      <mesh>
        <ringGeometry args={[.127,.192,48]} />
        <meshStandardMaterial color="#1d4551" metalness={.68} roughness={.32} side={THREE.DoubleSide} />
      </mesh>
      <mesh>
        <torusGeometry args={[.169,.006,8,48]} />
        <meshStandardMaterial color="#f9ca7d" metalness={.61} roughness={.29} />
      </mesh>
    </group>)}
    <pointLight color="#2bede0" intensity={2.75} position-z={0.538} distance={4.3} decay={2} />
  </group>;
}

import { RoundedBox } from "@react-three/drei";
import type { ComponentProps } from "react";
import { Color } from "three";
import { InstancedBoxes, InstancedCylinders } from "./shared";
import { surface } from "./surfaceFinish";

// Twin rows of lockstitch follow the insert. The weave moves with each
// cushion and its relief fades below a pixel at phone resolution.
const flightCloth = surface(`
  vec2 weave = vec2(pt.x, pt.y + pt.z);
  float cell = length(fract(weave * 83.) - .5);
  vec2 footprint = fwidth(weave);
  float visibility = 1. - smoothstep(.004, .012, max(footprint.x, footprint.y));
  float stitch = abs(abs(pt.x) - .343);
  float seam = 1. - smoothstep(.001, .009, stitch);
  float thread = (1. - smoothstep(.0005,.0028,abs(stitch-.009)))
               * smoothstep(.14,.25,abs(fract(weave.y * 76.) - .5)) * visibility;
  float fibre = .39 * grain(plane * 146.) + .07 * grain(plane * 13.);
  diffuseColor.rgb *= 1. + fibre - .34 * seam - .39 * visibility * (1.-smoothstep(.06,.24,cell));
  diffuseColor.rgb += vec3(.24,.17,.096) * thread;
  surfaceRelief = -.003 * seam + .0008 * thread + .0011 * fibre;
`, undefined, "mesh");

export const flightFinish = { onBeforeCompile: flightCloth, customProgramCacheKey: () => "flight-weave" };

type Part = ComponentProps<typeof InstancedBoxes>["transforms"][number];
const rubber = "#1b2a37";
const sides = [-1, 1];

export function FlightChairTrim({ upholstery, frame, castShadow }: {
  upholstery: string; frame: string; castShadow: boolean;
}) {
  const pads = new Color(upholstery).multiplyScalar(1.29);
  const fittings: Part[] = [];
  const feet: Part[] = [];
  const catches: Part[] = [
    { position: [0, .193, -.092], scale: [.36, .085, .046], color: rubber },
    { position: [0, .2, -.124], scale: [.247, .045, .042], color: "#e8a759" },
    { position: [0, .129, -.088], scale: [.795, .009, .014], color: "#78929d" }
  ];
  for (const side of sides) {
    const x = .63 * side;
    fittings.push(
      { position: [x, .656, .225], scale: [.075, .46, .085], color: frame },
      { position: [x, .867, -.025], scale: [.123, .064, .826], color: frame },
      { position: [x, .857, .273], scale: [.128, .04, .057], color: "#b97b45" },
      { position: [x, .621, .123], rotation: [.65, 0, 0], scale: [.066, .355, .04], color: rubber },
      { position: [.497 * side, .423, 0], scale: [.119, .061, .89], color: rubber }
    );
    for (const z of [-.36, .36]) {
      feet.push(
        { position: [.5 * side, .0275, z], scale: [.102, .054, .102] },
        { position: [.5 * side, .39, z], scale: [.087, .087, .087] }
      );
    }
    catches.push(
      { position: [.446 * side, .204, -.076], scale: [.043, .122, .045], color: frame },
      { position: [.325 * side, -.285, -.071], scale: [.165, .068, .085], color: frame },
      { position: [.325 * side, -.285, -.116], scale: [.098, .029, .01], color: rubber }
    );
  }
  for (let i=-2; i<=2; i++) {
    catches.push({ position: [0, -.072+.048*i, -.093], rotation: [-.36,0,0],
      scale: [.687, .021, .026], color: "#162631" });
  }
  return <group>
    <InstancedBoxes transforms={fittings} color="white" metalness={.39} roughness={.46} castShadow={castShadow} />
    <InstancedCylinders transforms={feet} color={rubber} metalness={.12} roughness={.72} castShadow={false} />
    <RoundedBox position={[0,.411,0]} args={[1.224,.075,.905]} radius={.035} smoothness={2}>
      <meshStandardMaterial color={frame} metalness={.45} roughness={.46} />
    </RoundedBox>
    {/* Stowed reading tray. The catches and slots share its tilt. */}
    <group position={[0, 1.105, -.551]} rotation-x={-.1}>
      <RoundedBox args={[1.13,.734,.082]} radius={.04} smoothness={2}>
        <meshStandardMaterial color={frame} metalness={.47} roughness={.42} />
      </RoundedBox>
      <RoundedBox args={[1.07,.67,.051]} position-z={-.041} radius={.025} smoothness={2}>
        <meshStandardMaterial color={rubber} roughness={.47} />
      </RoundedBox>
      <RoundedBox args={[.987,.57,.056]} position-z={-.058} radius={.028} smoothness={2}>
        <meshStandardMaterial color="#567388" metalness={.28} roughness={.46} />
      </RoundedBox>
      <InstancedBoxes transforms={catches} color="white" metalness={.45} roughness={.43} castShadow={false} />
    </group>
    <group position={[0,1.09,-.43]} rotation-x={-.1}>
      <RoundedBox position={[0,.278,.131]} args={[.86,.291,.173]} radius={.077} smoothness={3}>
        <meshStandardMaterial {...flightFinish} color={pads} roughness={.81} />
      </RoundedBox>
      <RoundedBox position={[0,-.127,.083]} args={[.86,.501,.152]} radius={.075} smoothness={3}>
        <meshStandardMaterial {...flightFinish} color={upholstery} roughness={.77} />
      </RoundedBox>
      {sides.map(s => <RoundedBox key={s} position={[s*.519,-.089,.119]} rotation-y={-s*.23}
        args={[.182,.564,.196]} radius={.087} smoothness={2}>
        <meshStandardMaterial {...flightFinish} color={pads} roughness={.84} />
      </RoundedBox>)}
    </group>
    {sides.map(s => <RoundedBox key={s} position={[s*.63,.928,-.041]} args={[.154,.106,.771]} radius={.049} smoothness={2}>
      <meshStandardMaterial {...flightFinish} color={rubber} roughness={.74} />
    </RoundedBox>)}
  </group>;
}

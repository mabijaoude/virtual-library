import type { ThreeElements } from "@react-three/fiber";
import * as THREE from "three";

// Thin, parallel glazing has very little optical displacement at room scale.
// Keep specular highlights and the increased reflection at grazing angles
// without a second, refracted render of every book and every exterior prop.
function pane(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `float edge = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.), 5.);
    diffuseColor.a = mix(diffuseColor.a, 0.58, edge);
    #include <opaque_fragment>`
  );
}

export function WindowGlass(props: ThreeElements["meshPhysicalMaterial"]) {
  return <meshPhysicalMaterial {...props} onBeforeCompile={pane} transparent depthWrite={false} forceSinglePass />;
}

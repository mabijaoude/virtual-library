import { useContext, useMemo } from "react";
import { RoomClock } from "./roomTime";
import { useSalonSurfaces } from "./salon";
import { atmosphere } from "./atmosphere";
import { AssetWorld } from "./AssetWorld";
import { DecoIndexTower } from "./DecoIndexTower";
import { getWorld } from "./registry";
import type { WorldEnvironmentProps } from "./types";

const world = getWorld("deco");

export default function DecoWorld(props: WorldEnvironmentProps) {
  const surfaces = useSalonSurfaces(props.reducedMotion);
  return (
    <AssetWorld world={world} surfaces={surfaces} {...props}>
      <DecoIndexTower />
      <CoffeeService />
    </AssetWorld>
  );
}

// Let the steam rise from the center of the coffee, below the gilt lip.
// Eye-facing wisps stay attached to the saucers as the reader walks past.
function CoffeeService() {
  const time = useContext(RoomClock);
  const uniforms = useMemo(() => ({ time }), [time]);
  return (
    <>
      {[-1,1].map(side => (
        <mesh key={side} position={[3.648*side,.945,-1.507]} raycast={() => null} renderOrder={2}>
          <planeGeometry args={[.224,.317]} />
          <shaderMaterial transparent depthWrite={false} uniforms={uniforms}
            vertexShader={`varying vec2 st; varying float seed;
              void main(){
                st = uv;
                seed = modelMatrix[3].x;
                vec4 p = modelViewMatrix*vec4(0.,position.y+.1585,0.,1.);
                p.x += position.x;
                gl_Position = projectionMatrix*p;
              }`}
            fragmentShader={atmosphere + `
              uniform float time;
              varying vec2 st;
              varying float seed;
              void main() {
                float h = st.y;
                float t = time + seed;
                float x = st.x - .5 + .17*h*sin(6.7*h-2.17*t);
                float drift = turbulence(vec2(2.5*x, 3.5*h-.93*t));
                x += .37*(.5-drift);
                float roll = turbulence(vec2(x*8.7, h*4.06-2.01*t));
                float alpha = (1.-smoothstep(.02,.175+.14*h,abs(x))) *
                  (1.-smoothstep(.056,.946,h))*smoothstep(.0,.137,h);
                gl_FragColor = vec4(.92,.83,.71, alpha*(.014+.224*roll*roll));
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
              }
            `}
          />
        </mesh>
      ))}
    </>
  );
}

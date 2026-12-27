import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import type { ResolvedQuality } from "./types";
import { CAMPUS_LAYER } from "./campus";
import type { RoomTime } from "./roomTime";

const reflectingSurface = {
  name: "Museum reflecting basin",
  uniforms: {
    tDiffuse: { value: null }, color: { value: new THREE.Color() },
    textureMatrix: { value: new THREE.Matrix4() }, time: { value: 0 }
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec3 water;
    void main() {
      projected = textureMatrix * vec4(position, 1.);
      water = (modelMatrix * vec4(position, 1.)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(water, 1.);
    }`,
  fragmentShader: `
    varying vec4 projected;
    varying vec3 water;
    uniform float time;
    uniform sampler2D tDiffuse;
    // A pair of low submerged returns disturb the otherwise calm pool.
    vec2 pulse(vec2 p, float t) {
      float d = length(p);
      float u = mod(t, 5.3);
      float wave = d - u * .82;
      float amplitude = exp(-4.3 * abs(wave)) * smoothstep(0.,.4,u) * (1.-smoothstep(.9,4.4,u));
      return p / max(.01,d) * cos(38. * wave) * amplitude;
    }
    void main() {
      vec2 p = water.xz + vec2(0., 18.7);
      float shore = min(2.35 - abs(p.x), 6.7 - abs(p.y));
      float roll = sin(p.y * 6. + p.x * 3.1 - 2.83 * time + sin(p.x * 2.9 - time));
      float capillary = cos(17. * p.y + 5.3 * p.x - 4.3 * time + roll * 1.83);
      float chop = sin(8. * p.x + 2.69 * time) * sin(p.y * 10. + roll);
      vec2 returns = pulse(p-vec2(-1.31,-6.03),time) + pulse(p-vec2(1.31,-6.03),time+1.66);
      vec2 slope = vec2(.013 * chop + .014 * roll, .025 * capillary + .016 * roll) + .079 * returns;
      vec3 normal = normalize(vec3(slope.x,1.,slope.y));
      vec3 view = normalize(cameraPosition - water);
      float fresnel = pow(1. - max(0.,dot(normal,view)),4.);
      vec2 coords = projected.xy / projected.w + slope * vec2(.31,.49);
      vec3 reflected = texture2D(tDiffuse,clamp(coords, .003, .997)).rgb;
      vec2 grout = abs(fract((p + vec2(2.35,6.70) + slope * .76) * vec2(3.4,3.43)) - .5);
      float joints = smoothstep(.463,.493,max(grout.x,grout.y));
      float caustic = pow(max(0., .6 * capillary + .4 * chop), 4.);
      vec3 stone = vec3(.036,.174,.194) * (1.0 + .097 * roll - .19 * joints + .43 * caustic);
      vec3 color = mix(stone, reflected * vec3(.81,.96,1.), .22 + .56 * fresnel);
      color *= .55 + .45 * smoothstep(-.026,.184,shore);
      color += vec3(.15,.19,.20) * dot(returns,returns);
      gl_FragColor = vec4(color, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
};

export function createPool(quality: ResolvedQuality, time: RoomTime) {
  const compact = quality === "lite";
  const size = compact ? 320 : quality === "balanced" ? 512 : 832;
  const mirror = new Reflector(new THREE.PlaneGeometry(4.78, 13.43), {
    textureWidth: size, textureHeight: Math.round(size * .625), multisample: 0,
    shader: reflectingSurface, clipBias: .001
  });
  // Use the small normalized target even on hardware without float color buffers.
  mirror.getRenderTarget().texture.type = THREE.UnsignedByteType;
  (mirror.material as THREE.ShaderMaterial).uniforms.time = time;
  // The installed Three runtime exposes its virtual camera on the instance.
  (mirror as Reflector & { camera: THREE.PerspectiveCamera }).camera.layers.set(CAMPUS_LAYER);
  const render = mirror.onBeforeRender.bind(mirror);
  const last = new THREE.Matrix4();
  let sampled = -1;
  mirror.onBeforeRender = (...args) => {
    const camera = args[2];
    // Normal animation runs at the display frame rate, while the projected
    // view updates on movement and less often when resting beside the glass.
    const moving = camera.matrixWorld.elements.some((v,i) => Math.abs(v - last.elements[i]) > .006);
    if (!moving && time.value - sampled < (compact ? .108 : .049)) return;
    last.copy(camera.matrixWorld);
    sampled = time.value;
    render(...args);
  };
  return mirror;
}

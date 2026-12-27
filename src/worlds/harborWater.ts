import * as THREE from "three";
import { waterDisplacement } from "./harborTraffic";
import type { RoomTime } from "./roomTime";

// The eye is never more than a few metres above the sea. Project the sails
// onto its moving surface instead of drawing a second scene on every frame.
export function harborWater(time: RoomTime, sky: THREE.Texture, traffic: THREE.Vector4[]) {
  return new THREE.ShaderMaterial({
    uniforms: { time, sky: { value: sky }, traffic: { value: traffic } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time;
      varying vec3 sea;
      void main() {
        sea = (modelMatrix * vec4(position, 1.0)).xyz;
        vec2 point = sea.xz;
        sea.y += ${waterDisplacement};
        gl_Position = projectionMatrix * viewMatrix * vec4(sea, 1.);
      }`,
    fragmentShader: `
      uniform float time;
      uniform sampler2D sky;
      uniform vec4 traffic[${traffic.length}];
      varying vec3 sea;

      float hash(vec2 p) {
        vec3 q = fract(p.xyx * vec3(0.1031, 0.11369, 0.13787));
        q += dot(q, q.yzx + 19.19);
        return fract((q.x + q.y) * q.z);
      }
      float noise(vec2 p) {
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        vec2 q = floor(p);
        return mix(mix(hash(q), hash(q + vec2(1,0)), f.x),
                   mix(hash(q + vec2(0,1)), hash(q + vec2(1,1)), f.x), f.y);
      }
      // Trace the reflected ray to the actual radius and height of the sky.
      vec3 environment(vec3 ray) {
        float a = dot(ray.xz, ray.xz);
        float b = dot(sea.xz, ray.xz);
        float t = (sqrt(max(0., b*b + a*(5476.0 - dot(sea.xz,sea.xz)))) - b) / max(a, .001);
        vec3 hit = sea + ray * t;
        vec2 uv = vec2(0.5 - atan(hit.x, -hit.z) / 4.08407, (hit.y + 25.5) / 72.0);
        return texture2D(sky, uv).rgb * vec3(.69,.65,.52);
      }
      float band(float x, float width, float feather) {
        return 1.0 - smoothstep(width - feather, width + feather, abs(x));
      }
      void main() {
        vec2 p = sea.xz;
        vec3 eye = cameraPosition - sea;
        vec3 view = normalize(eye);
        float distanceToEye = length(eye.xz);
        float far = smoothstep(12., 54., distanceToEye);
        vec2 drift = time * vec2(0.44, -0.23);
        float swell = noise(p * .41 - drift * .5);
        float ripple = noise(p * vec2(1.33,4.7) + vec2(swell * 2., swell * 5.) + drift * 2.8);
        float chop = noise(p * vec2(3.9,11.2) - vec2(1.3 * time, swell * 8. + time * 1.67));
        float small = mix(chop, 0.5, far);
        vec2 slope = vec2((ripple - .5) * .15 + (swell - .5) * .087,
                          (small - .5) * .25 + (ripple - .5) * .22);
        vec3 normal = normalize(vec3(slope.x, 1., slope.y));
        vec3 ray = reflect(-view, normal);
        vec3 skyColor = environment(normalize(vec3(ray.x, abs(ray.y), ray.z)));
        float grazing = pow(1. - clamp(dot(normal, view), 0., 1.), 4.);
        vec3 water = mix(vec3(.009, .126, .139), vec3(.025, .126, .191), far);
        water *= .67 + .54 * swell + .52 * (ripple - .5);
        vec3 color = mix(water, skyColor, .13 + .5 * grazing);
        float grain = .5 * ripple + .5 * small - .5;
        float west = max(p.x + 8.05, -20.95 - p.y);
        float east = max(8.55 - p.x, -22.93 - p.y);
        float jetty = max(abs(p.x + 5.27) - 2.93, abs(p.y + 20.) - 1.06);
        float bank = min(min(west,east),jetty);
        // Water laps against six piles, not the rectangular deck above them.
        vec2 post = vec2(p.x + 4.42, abs(p.y + 20.) - .83);
        post.x -= clamp(floor(post.x / 1.7 + .5), -1., 1.) * 1.7;
        float piles = length(post) - .145;
        float strand = min(min(west,east),piles) + grain * .35 + sea.y * .28 + .33;
        float foam = band(strand - .08, .075, .064) * (.1 + .46 * ripple);
        color *= .46 + .54 * smoothstep(-.04, 1.35, bank + grain * .42);
        // Thin broken reflections from the sunlit coping.
        color = mix(color, vec3(.38,.246,.126),
          (1. - smoothstep(.08,.88,bank)) * smoothstep(.38,.93,ripple) * .57);

        float waterline = 0.;
        for (int i = 0; i < ${traffic.length}; i++) {
          vec4 ship = traffic[i];
          if (ship.z <= 0.) continue;
          vec2 offset = (p - ship.xy) / ship.z;
          vec2 axis = vec2(cos(ship.w),-sin(ship.w));
          float along = dot(offset, axis);
          float across = abs(dot(offset, vec2(-axis.y, axis.x)));
          float body = max(abs(along) - 2.26, across - .58 + .103 * along * along);
          waterline = max(waterline, 1. - smoothstep(.0, .77, body));
          color *= .38 + .62 * smoothstep(-.2,.71,body + grain * .27);
          foam += band(body + grain * .21, .096, .078) * (.15 + .14 * grain);

          if (i > 0) {
            float run = 2.23 - along;
            float trail = smoothstep(.0,.77,run) * (1.-smoothstep(1.,12.,run));
            float crest = across - (.19 + .253 * run + .25 * grain);
            float wave = cos(crest * 10. + 2.6 * ripple);
            foam += trail * (band(crest,.176,.135) * (.64 + grain * .88)
                 + band(crest - .6,.115,.101) * .18);
            color += trail * wave * band(crest-.3,.66,.4) * .035;
          }
          vec2 forward = normalize(ship.xy - cameraPosition.xz);
          vec2 lateral = vec2(-forward.y,forward.x);
          vec2 sight = -eye.xz / distanceToEye;
          float toPlane = -dot(offset,forward) / max(.2,dot(sight,forward));
          float height = toPlane * eye.y / distanceToEye + grain * 1.48;
          float x = dot(offset + sight * toPlane, lateral) + grain * .83;
          float width = abs(dot(axis,lateral));
          float sail = band(x, 1.36 * max(.39, width), .19) * band(height - 2.39, 1.12, .18);
          float mast = band(x, .07, .065) * band(height - 2.,1.8,.1);
          float hull = band(x, max(.56, width * 2.36),.19) * band(height - .35, .44, .18);
          vec3 linen = mix(vec3(.77,.58,.34),vec3(.36,.098,.04),band(abs(height - 2.39) - .83,.11,.08));
          color = mix(color, linen, sail * (.23 + grain * .19));
          color = mix(color, vec3(.067,.027,.016), max(hull * .68, mast * .3));
        }
        vec3 light = normalize(vec3(-.38,.39,-1.0));
        float glitter = pow(max(0., dot(normal, normalize(view + light))), 420.);
        float spark = smoothstep(.66,.91,small * .63 + ripple * .37);
        color += vec3(1.0,.8,.49) * (glitter * (.34 + 1.9 * spark) + .078 * spark);
        color = mix(color, vec3(.55,.74,.69), clamp(foam,0.,.8));
        float edge = 1. - smoothstep(35.,69.,length(p));
        gl_FragColor = vec4(color, max(edge, waterline));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

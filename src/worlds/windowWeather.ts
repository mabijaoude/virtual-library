import * as THREE from "three";
import { atmosphere } from "./atmosphere";
import type { RoomTime } from "./roomTime";

// Two distinct scales of water. Distant rain crosses the whole view at an
// angle. A few slower beads refract the view as they run down the actual glass.
const rain = `
  vec2 u = vMapUv;
  vec2 field = vec2(u.x*1.778, u.y);
  vec2 rain = vec2(field.x+.18*field.y, field.y+seconds*.69);
  vec2 shower = rain*vec2(91.,5.1);
  float seed = airSample(floor(shower));
  vec2 drop = abs(fract(shower)-vec2(.25+.5*seed,.41));
  float line = (1.-smoothstep(.017,.198,drop.x)) * (1.-smoothstep(.014,.18,drop.y));
  line *= smoothstep(.31,.79,seed);

  vec2 pane = field*vec2(18.,5.1);
  float lane = airSample(vec2(floor(pane.x),71.));
  float t = seconds*(.34+.3*lane)+13.*lane;
  pane.y += t + .113*sin(3.8*t);
  vec2 bead = fract(pane)-.5;
  bead.x += .21*sin(lane*31.)+.01*sin(34.*field.y+lane);
  float wet = smoothstep(.39,.64,airSample(floor(pane)));
  float lens = wet*(1.-smoothstep(.011,.089,length(bead*vec2(1.,1.94))));
  float trail = wet*(1.-smoothstep(.0,.035,abs(bead.x))) *
                smoothstep(-.01,.04,bead.y) * (1.-smoothstep(.04,.46,bead.y));
  float breeze = sin(4.7*field.x - 1.62*seconds) + .53*sin(13.*field.y - 2.79*seconds);
  vec2 through = u - vec2(.11,.22)*lens*bead;
  through.x += breeze*.00165*smoothstep(.46,.78,u.y);
  vec3 garden = texture2D(map,through).rgb;
  float air = billows(vec2(field.x*4.1-.123*seconds,field.y*7.7));
  garden *= 1.19 + .79*air;
  garden += vec3(.119,.17,.23)*(.79*line + .23*trail + .81*lens + air*.24);
  diffuseColor.rgb *= garden;
`;

// Keep the masonry and peaks stationary. The cloud shadow on the window
// follows the same slow weather cycle as the rose and its pool of light.
const valley = `
  vec2 u = vMapUv + vec2(0.,.247);
  vec2 p = u * vec2(1.778,1.);
  float cover = billows(p*vec2(4.3,8.) + vec2(-.068,.003)*seconds);
  float cloud = smoothstep(.37,.83,cover) * smoothstep(.669,.97,p.y);
  float drift = billows(p*vec2(4.2,14.5) - vec2(.076,.028)*seconds + 77.);
  float mist = (1.-smoothstep(.04,.19,abs(p.y-.586)))*
    smoothstep(.22,.74,drift)*(1.-smoothstep(.57,.71,u.x));
  vec3 view = texture2D(map,u).rgb;
  // Extend the sky into the pointed head above the original horizon.
  vec3 high = mix(vec3(.009,.017,.038),vec3(.12,.168,.243),cover);
  view = mix(view,high,smoothstep(.962,1.038,p.y));
  float lamps = max(view.r - view.b*.97, 0.);
  float gilding = (.78 + .174*sin(seconds*2.7 + p.y*765.) + .097*cos(3.1*seconds + p.x*479.));
  float lunarDisk = 1.-smoothstep(.033,.051,length((u-vec2(.466,.919))*vec2(1.778,1.)));
  view *= .93 + .15*cos(seconds*.26) - .56*cloud;
  view += vec3(.54,.65,.92)*lunarDisk*(1.-.67*cloud);
  view += lamps * vec3(3.,1.08,.21) * gilding;
  view += vec3(.065,.101,.152) * mist;
  view += vec3(.023,.034,.055)*cover*smoothstep(.51,.89,p.y);
  diffuseColor.rgb *= max(view,vec3(.001));
`;

export function windowWeather(map: THREE.Texture, color: string, id: string, time: RoomTime) {
  const material = new THREE.MeshBasicMaterial({ map, color, side: THREE.DoubleSide });
  if (id !== "heritage" && id !== "gothic") return material;
  material.customProgramCacheKey = () => "weather-" + id;
  material.onBeforeCompile = shader => {
    shader.uniforms.seconds = time;
    shader.fragmentShader = "uniform float seconds;\n" + atmosphere +
      shader.fragmentShader.replace("#include <map_fragment>", id === "gothic" ? valley : rain);
  };
  return material;
}

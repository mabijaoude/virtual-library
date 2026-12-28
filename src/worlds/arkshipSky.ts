// Sample a continuous celestial sphere. Project the dust lane onto a tangent
// plane only inside its forward hemisphere, so neither side wall reveals a seam.
export const skyVertex = `
  varying vec3 bearing;
  void main() {
    bearing = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

export const dustLane = `
  varying vec3 bearing;
  float hash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3. - 2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
  float cloud(vec2 p) {
    float v = 0., a = .54;
    for (int i=0; i<5; ++i) {
      v += a * noise2(p);
      p = mat2(1.61,1.27,-1.27,1.61)*p + 5.7;
      a *= .49;
    }
    return v;
  }
  void main() {
    vec3 d = normalize(bearing);
    vec2 p = d.xy / max(.24, -d.z);
    p.y += p.x*.28 - .025;
    float f = cloud(p*vec2(3.,5.) + 23.);
    float g = cloud(p*vec2(10.,14.) + f*2.);
    float h = p.y + .22*(f-.48) + .085*(g-.5);
    float veil = exp(-abs(h)*6.) * smoothstep(.22,.65,-d.z);
    float extinction = .22 + .78 * smoothstep(.002, .066, abs(h+.012));
    vec3 tint = mix(vec3(.025,.16,.27), vec3(.27,.074,.18), smoothstep(.28,.76, f));
    vec3 sky = vec3(.0016,.003,.009) + tint * veil * extinction * (.06 + g*g*1.35);
    sky += vec3(.06,.105,.19) * pow(g, 5.) * veil;
    // A distant warm pair in the star-forming band. Angular radii stay
    // fixed while the observer moves along the gallery.
    float a = length(d - normalize(vec3(-.384,.187,-1.)));
    float b = length(d - normalize(vec3(-.373,.193,-1.)));
    vec3 primary = vec3(1.,.75,.49);
    sky += primary * (.000076/(.00024+a*a) + 1.4*exp(-a*275.));
    sky += vec3(.6,.78,1.) * .73*exp(-b*310.);
    gl_FragColor = vec4(sky, 1.);
    #include <colorspace_fragment>
  }
`;

// The sun is expressed in local planet space so interior lights and HDR
// environments cannot fill in the night side or bleach out the cloud bands.
export const cloudVertex = `
  varying vec2 st;
  varying vec3 n, eye;
  void main() {
    st = uv;
    n = normal;
    vec4 mv = modelViewMatrix * vec4(position, 1.);
    eye = -mv.xyz * mat3(modelViewMatrix);
    gl_Position = projectionMatrix * mv;
  }
`;

const sunlight = `
  const vec3 starDirection = vec3(-.66,.63,.42);
  float ringBands(float radius) {
    float p = (radius-22.)/8.;
    float edges = smoothstep(-.015,.07,p) * (1.-smoothstep(.93,1.008,p));
    float gap = smoothstep(.022,.05,abs(p-.57));
    float span = fwidth(p);
    float wave = .61 + .26 * sin(p*118.) * (1. - smoothstep(.012,.038,span))
                     + .095 * sin(p*257.) * (1. - smoothstep(.006,.019,span));
    return gap*edges*(.39+.43*wave);
  }
`;

export const cloudSurface = `
  ${sunlight}
  uniform sampler2D bands;
  uniform float time;
  varying vec2 st;
  varying vec3 n, eye;
  void main() {
    vec3 normal = normalize(n);
    vec3 sun = normalize(starDirection);
    float diffuse = dot(normal, sun);
    float rim = pow(1. - max(0.,dot(normal,normalize(eye))), 3.);
    float drift = .002 * time;
    vec2 uv = vec2(fract(st.x + drift), st.y);
    uv.x += .003 * sin(uv.y * 32. - drift*7.);
    uv.y += .006 * sin(uv.x*37.69911 + uv.y*42.) + .0018 * sin(uv.x*113.0973 - uv.y*71.);
    // A pale, winding storm stays on the same rotating latitude.
    vec2 vortex = vec2(fract(uv.x-.715+.5)-.5,uv.y-.53)*vec2(21.,42.);
    float spot = length(vortex);
    float curl = sin(spot*13. - 23.*drift + vortex.x*4.);
    uv.y += (.0055*curl + .017*vortex.x)*exp(-spot*spot);
    uv.x = fract(uv.x);
    vec3 color = texture2D(bands, uv).rgb;
    color = mix(color,vec3(.66,.51,.325)*(.86+.19*curl),.55*(1.-smoothstep(.24,1.05,spot)));
    float latitude = abs(normal.y);
    color *= mix(vec3(.43,.67,.93),vec3(1.25,1.1,.92),smoothstep(.18,.84,latitude));
    float day = smoothstep(-.1,.18,diffuse);
    vec3 surface = color * (.035 + 1.32 * max(0.,diffuse)) * (.3 + .7*day);
    vec3 p = normal*18.;
    float crossing = -p.y/sun.y;
    float dusk = ringBands(length(p + sun*crossing))*step(0.,crossing);
    surface *= 1.-.81*dusk;
    surface += vec3(.08,.36,.71)*rim*(.2+day);
    gl_FragColor = vec4(surface, 1.);
    #include <colorspace_fragment>
  }
`;

export const ringVertex = `
  varying vec3 sheet;
  void main() {
    sheet = vec3(position.x,0.,position.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;

export const ringSurface = `
  ${sunlight}
  varying vec3 sheet;
  void main() {
    vec3 sun = normalize(starDirection);
    float radius = length(sheet);
    float light = smoothstep(17.42,18.47,length(sheet + sun*max(0.,-dot(sheet,sun))));
    float ice = ringBands(radius);
    vec3 cool = vec3(.214,.262,.361), warm = vec3(.681,.54,.371);
    vec3 color = mix(cool,warm,smoothstep(22.,30.,radius)) * (.28+ice) * (.067+.94*light);
    gl_FragColor = vec4(color,ice);
    #include <colorspace_fragment>
  }
`;

// A fixed, distant star sphere and a separate layer of nearby particles.
// Only the latter moves through the ship's frame. Fade the edges before
// recycling a particle so no streak can jump across a side window.
export const starVertex = `
  uniform float density;
  varying vec3 spectrum;
  varying float radiance;
  void main() {
    vec4 p = modelViewMatrix * vec4(position,1.);
    float seed = fract(dot(position,vec3(.473, .729, .917)));
    radiance = .12 + .88 * pow(seed,4.);
    spectrum = color;
    gl_Position = projectionMatrix*p;
    gl_PointSize = density * (1.65 + 3.8 * pow(seed,9.));
  }
`;

export const starFragment = `
  varying vec3 spectrum;
  varying float radiance;
  void main() {
    vec2 q = gl_PointCoord * 2. - 1.;
    float r = dot(q,q);
    float glow = exp(-r * 14.) + .26 * exp(-r * 3.6);
    gl_FragColor = vec4(spectrum, radiance*glow);
    #include <colorspace_fragment>
  }
`;

export const flightVertex = `
  uniform float time, velocity, period, pulse, density;
  uniform vec3 planet;
  varying float alpha;
  varying vec3 tint;
  void main() {
    float spread = 2.45 * abs(position.z);
    float seed = fract(abs(position.z) * .753);
    float travel = velocity * (.85+.54*seed) * (time + pulse * sin(6.283185*time/period));
    vec3 p = position;
    p.x = mod(position.x - travel + spread, 2.*spread) - spread;
    alpha = 1.-smoothstep(.58,.92,abs(p.x)/spread);
    // Keep fast foreground specks off the dark disc as it recedes.
    vec3 eye = (viewMatrix * modelMatrix * vec4(planet,1.)).xyz;
    vec3 particle = (viewMatrix * modelMatrix * vec4(p,1.)).xyz;
    alpha *= smoothstep(26.,37.,length(normalize(particle)-normalize(eye))*length(eye));
    #ifdef TRAIL
      tint = color;
      alpha *= .53;
    #else
      tint = vec3(.55,.76,.94);
      alpha *= .34 + .54*seed;
      gl_PointSize = max(1., density*(.81+seed*.76));
    #endif
    gl_Position = projectionMatrix * vec4(particle,1.);
  }
`;

export const flightFragment = `
  varying float alpha;
  varying vec3 tint;
  void main() {
    gl_FragColor = vec4(tint,alpha);
    #include <colorspace_fragment>
  }
`;

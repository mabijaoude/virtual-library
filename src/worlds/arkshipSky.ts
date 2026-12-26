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

export const cloudSurface = `
  uniform sampler2D bands;
  uniform float drift;
  varying vec2 st;
  varying vec3 n, eye;
  void main() {
    vec3 normal = normalize(n);
    vec3 sun = normalize(vec3(-.66,.63,.42));
    float diffuse = dot(normal, sun);
    float rim = pow(1. - max(0.,dot(normal,normalize(eye))), 3.);
    vec2 uv = vec2(fract(st.x + drift), st.y);
    uv.y += .006 * sin(uv.x*37. + uv.y*42.) + .0018 * sin(uv.x*113. - uv.y*71.);
    vec3 color = texture2D(bands, uv).rgb;
    float latitude = abs(normal.y);
    color *= mix(vec3(.43,.67,.93),vec3(1.25,1.1,.92),smoothstep(.18,.84,latitude));
    float day = smoothstep(-.1,.18,diffuse);
    vec3 surface = color * (.035 + 1.32 * max(0.,diffuse)) * (.3 + .7*day);
    surface += vec3(.08,.36,.71)*rim*(.2+day);
    gl_FragColor = vec4(surface, 1.);
    #include <colorspace_fragment>
  }
`;

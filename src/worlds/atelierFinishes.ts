// Surface scales in metres. The long fibres and the finer open pores follow
// the same bend in a board, even on a turned spindle or curved chair rail.
export const walnut = `
  vec2 board = vec2(plane.x, .59*pt.y + .27*pt.z);
  float burr = grain(board*vec2(8.3,4.1));
  float cut = board.x + .036*burr + .009*sin(17.*board.y+5.*board.x);
  float pores = rawGrain(vec2(cut*236.,board.y*13.));
  float ray = grain(vec2(103.*cut,5.*board.y));
  float silk = sin(204.*cut + 18.6*burr)*(1.-smoothstep(.003,.019,fwidth(cut)));
  diffuseColor.rgb *= .86 + .58*ray + .39*burr + .12*silk;
  diffuseColor.rgb += vec3(.032,.014,.004)*(.5+burr);
  surfaceRelief = .00046*pores;
`;

export const agedMetal = `
  float oxide = grain(plane*7.6)+.54*grain(plane*41.);
  float brush = rawGrain(plane*vec2(29.,296.));
  float pits = smoothstep(.26,.52,oxide);
  diffuseColor.rgb *= mix(vec3(1.17,1.08,.94),vec3(.31,.57,.49),pits)
                     * (1.-.28*oxide+.124*brush);
  surfaceRelief = .00031*brush;
`;

export const leather = `
  vec2 hide = vec2(pt.x+.29*pt.z, pt.y-.73*pt.z+.12*pt.x);
  float undertone = grain(hide*7.8);
  float pebble = rawGrain(hide*153.);
  float polish = smoothstep(.44,.78,pt.y);
  diffuseColor.rgb *= (.79 + .29*polish + .39*undertone) * (1.+.18*pebble);
  surfaceRelief = .00113*pebble;
`;

export const limestone = `
  vec2 face = vec2(pt.x+.92*pt.z,pt.y-.216*pt.x+.39*pt.z);
  float cloud = grain(face*3.73) + .51*grain(face*11.7);
  float vein = grain(face*vec2(1.37,10.) + vec2(0.,1.41*cloud));
  float grit = rawGrain(plane*128.);
  diffuseColor.rgb *= (1.+.18*cloud+.19*grit)*(.954+.16*vein)
                     - .18*(1.-smoothstep(.006,.054,abs(vein-.18)));
  surfaceRelief = .00093*grit;
`;

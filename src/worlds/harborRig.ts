import * as THREE from "three";

type Point = [number, number, number];

// A moving coastal trader. Model the sheer, sail camber and stays in the
// boat's own frame so the whole rig rolls together in a single draw.
export function harborRig(linen: string, band = "#a34b33", moored = false) {
  const vertices: number[] = [], colors: number[] = [], wind: number[] = [];
  const pigment = new THREE.Color();
  function panel(a: Point, b: Point, c: Point, d: Point, color: string, cloth = false) {
    vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (const p of [a, b, c, a, c, d]) {
      // The yard and clews are fixed. The belly of the sail takes the wind.
      wind.push(cloth ? Math.max(0, (p[2] + 0.51 * p[0] - 0.12) / 0.54) : -1);
    }
    pigment.set(color);
    for (let k = 0; k < 6; k++) colors.push(pigment.r, pigment.g, pigment.b);
  }
  function spar(from: Point, to: Point, radius: number, color = "#492e21") {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const direction = b.clone().sub(a).normalize();
    const axis = Math.abs(direction.z) > .96 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
    const side = direction.clone().cross(axis).normalize().multiplyScalar(radius);
    const up = side.clone().cross(direction);
    for (const [p, q] of [[side, up], [up, side.clone().negate()], [side.clone().negate(), up.clone().negate()], [up.clone().negate(), side]]) {
      panel(a.clone().add(p).toArray(), b.clone().add(p).toArray(), b.clone().add(q).toArray(), a.clone().add(q).toArray(), color);
    }
  }
  // Revolve deck cargo in the hull frame. Every ring moves with the keel,
  // including during the small pitch and roll at the mooring.
  function turned(x: number, y: number, z: number, profile: Array<[number,number,string]>, steps = 12) {
    for (let j=1;j<profile.length;j++) {
      const ring = (k: number, i: number): Point => {
        const [r,h] = profile[k], a = 2*Math.PI*i/steps;
        return [x + Math.cos(a)*r, y+h, z + Math.sin(a)*r];
      };
      for (let i=0;i<steps;i++) {
        panel(ring(j-1,i),ring(j,i),ring(j,i+1),ring(j-1,i+1),profile[j][2]);
      }
    }
  }
  function deck(t: number) { return .24 + t ** 4 * (.54 - .19 * t); }
  const courses = [
    [-0.78, 0.02], [-0.44, 0.48], [-0.08, 0.64], [0.09, 0.69], [0.16, 0.7], [0.24, 0.67]
  ];
  function plank(t: number, course: number, side: number): Point {
    const [height, breadth] = courses[course];
    return [2.64 * t * (1 + (height - 0.24) * 0.25), height + t ** 4 * (0.54 - 0.19 * t), side * breadth * (1.02 - t * t)];
  }
  for (let i = -10; i < 10; i++) {
    const a = i / 10, b = (i + 1) / 10;
    for (const sign of [-1, 1]) {
      ["#43261c", "#76381e", "#253d48", "#dfa154", "#7b2f21"].forEach((color, j) =>
        panel(plank(a, j, sign), plank(b, j, sign), plank(b, j + 1, sign), plank(a, j + 1, sign), color));
    }
    const board = (t: number, row: number): Point => [2.64*t, deck(t), (row/4-1)*.67*(1.02-t*t)];
    const boards = ["#895130","#a2693d","#905632","#b77b48","#915d35","#a3693d","#955735","#794323"];
    for (let k=0;k<8;k++) panel(board(a,k),board(b,k),board(b,k+1),board(a,k+1),boards[k]);
  }
  for (const side of [-1, 1]) {
    for (let i = -10; i < 10; i++) spar(plank(i / 10, 5, side), plank((i + 1) / 10, 5, side), .038, "#583023");
    for (const x of [-1.62, -0.8, 0.8, 1.62]) {
      const seat: Point = [x, 0.264 + 0.5 * (x / 2.64) ** 4, side * 0.375];
      spar(seat, [x, seat[1] + .04, side * .08], .06, "#744226");
    }
    // An interrupted washboard above the sheer, with an open waist.
    const rail = (i: number, height: number): Point => {
      const [x,y,z] = plank(i/10,5,side);
      return [x,y+height,z*.95];
    };
    for (let i=-8;i<=8;i++) {
      if (Math.abs(i) < 3) continue;
      if (i%2===0 || Math.abs(i)===3) spar(rail(i,0),rail(i,.164),.026,"#66371d");
      if (i!==-3 && i!==8) spar(rail(i,.153),rail(i+1,.153),.023,"#bb8350");
    }
    // A painted eye follows the bow strakes. Lay the disks along the hull
    // tangent so the visible side never peels away from the stem.
    const eye = (i:number, r:number, lift:number): Point => {
      const a = i*Math.PI/8;
      const t = .828 + r*Math.cos(a)/2.64;
      const h = r*.71*Math.sin(a);
      return [2.64*t, deck(t)-.138+h, side*(.694*(1.02-(t/.965)**2) + lift + .25*h)];
    };
    for (const [r,inner,lift,color] of [[.129,.096,.026,"#2d2020"],[.096,.046,.029,"#f1d498"],
      [.046,.002,.033,"#112836"]] as const) {
      for (let i=0;i<16;i++) panel(eye(i,r,lift),eye(i+1,r,lift),
        eye(i+1,inner,lift),eye(i,inner,lift),color);
    }
    // Steering oars sit in thole pins on the aft quarters.
    spar([-1.72, .34, side * .38], [-1.72, .55, side * .43], .046);
    spar([-1.44, .73, side * .26], [-2.45, -.3, side * .84], .034);
    spar([-2.45, -.3, side * .84], [-2.7, -.63, side * .92], .076, "#774028");
  }
  // A stepped mast partner and cord binding above the deck.
  turned(0,.234,0,[[.19,0,""],[.172,.057,"#502c1a"],[.136,.067,"#cd9658"],
    [.11,.136,"#552813"],[.087,.164,"#b68752"],[.052,.297,"#704027"]]);
  for (let i=0;i<5;i++) turned(0,.403+i*.023,0,[[.079,0,""],[.092,.01,"#deb57a"],[.079,.022,"#94612e"]]);
  if (moored) {
    // Two low cradles keep the pointed amphorae nested under the sail.
    for (const side of [-1,1]) {
      const x = side * 1.21;
      for (const s of [-1,1]) {
        spar([x+s*.202,.364,-.411],[x+s*.202,.364,.411],.052,"#7c4a2b");
        spar([x-.253,.361,s*.386],[x+.253,.361,s*.386],.048,"#58321c");
        const clay = s*side>0 ? "#ce804c" : "#af512d";
        turned(x,.278,s*.174,[[.047,0,""],[.129,.143,clay],[.144,.311,clay],
          [.144,.334,"#4d3325"],[.133,.385,clay],[.064,.451,clay],[.058,.509,clay],
          [.083,.521,"#e6b578"],[.078,.549,clay],[.029,.554,"#542d19"]]);
        for (const hand of [-1,1]) {
          spar([x+hand*.104,.66,s*.174],[x+hand*.139,.751,s*.174],.021,clay);
          spar([x+hand*.139,.751,s*.174],[x+hand*.045,.789,s*.174],.019,clay);
        }
      }
      // The warp is coiled flat. Its free end meets the pin at the rail.
      const loop = (angle: number): Point => {
        const r = .067+angle*.0054;
        return [side*.462 + r*Math.cos(angle),.269,.197+r*Math.sin(angle)];
      };
      for(let i=0;i<52;i++) spar(loop(i*.48),loop((i+1)*.48),.019,i%3 ? "#d3a96f" : "#b38148");
      spar(loop(52*.48),[side*.815,.34,.398],.016,"#b38148");
    }
  }
  spar([-2.58, 0.91, 0], [-2.74, 1.37, 0], 0.07);
  spar([-2.72,1.335,0],[-2.894,1.38,0],.053,"#ad7121");
  spar([2.57,.56,0],[2.76,.819,0],.049,"#8e5031");
  spar([0, 0.22, 0], [0, 3.55, 0], 0.062);
  for (const x of [-.728,.728]) {
    spar([0,3.48,0],[x,.283,-.571],.012,"#644227");
    spar([x,.252,-.57],[x,.36,-.57],.027,"#c18b58");
  }
  spar([-2.5, .87, 0], [0, 3.46, 0], .013);
  // The yard is braced across the wind. Reef bands follow the curved linen.
  function cloth(u: number, v: number): Point {
    const x = u * (1.48 - 0.17 * v);
    const fullness = (1 - u * u) * Math.sin(Math.PI * v);
    const reef = moored ? .36 * (1 - v) : 0;
    return [x + fullness * 0.12, 1.03 + reef + 2.16 * v + u * 0.11 + 0.12 * (1 - u * u) * (1 - v),
      .12 - x * .51 + fullness * (moored ? .29 : .48) + .026 * Math.sin(u * Math.PI * 6) * (1 - v)];
  }
  for (let i = -16; i < 16; i++) for (let j = 0; j < 12; j++) {
    const u = i / 16, v = j / 12, s = u + 1 / 16, t = v + 1 / 12;
    panel(cloth(u, v), cloth(s, v), cloth(s, t), cloth(u, t), j === 1 || (j === 10 && moored) ? band : linen, true);
  }
  for (const u of [-.75, -.43, -.1, .23, .56, .88]) {
    const end = cloth(u, 1);
    spar(end, [end[0] * .8, 3.32, end[2] * .71], .011, "#805331");
  }
  spar([2.5, .54, 0], cloth(1.14, 1), .013);
  spar(cloth(-1.14, 1), cloth(1.14, 1), 0.045);
  for (const side of [-1, 1]) {
    spar([0, 3.5, 0], cloth(side, 1), 0.013);
    spar(cloth(side, 0), [side * 2, 0.43, 0], 0.014);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("wind", new THREE.Float32BufferAttribute(wind, 1));
  geometry.computeVertexNormals();
  return geometry;
}
